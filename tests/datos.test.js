import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { almacen, apuntar, guardarObjetivo, nuevoId } = await import('../src/almacen.js');
const { sincronizar } = await import('../src/sincronia.js');

const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
  insert into auth.users values ('${A}'), ('${B}');`);
for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'));

/** Un cliente con la misma forma que supabase-js, sobre la base de datos de verdad y con sus permisos. */
const como = async (uid, sql, params = []) => db.transaction(async (tx) => {
  await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}; select set_config('app.uid', '${uid || ''}', true);`);
  return tx.query(sql, params);
});
const cliente = (uid) => ({
  from: (tabla) => ({
    upsert: async (filas, { onConflict }) => {
      try {
        const cols = Object.keys(filas[0]);
        await como(uid, `insert into ${tabla} (${cols}) select ${cols} from json_populate_recordset(null::${tabla}, $1::json) on conflict (${onConflict}) do update set ${cols.map((c) => `${c} = excluded.${c}`)}`, [JSON.stringify(filas)]);
        return { error: null };
      } catch (error) { return { error }; }
    },
    select: (cols) => { let desde; const q = { gt: (_, v) => { desde = v; return q; }, order: () => q, range: async (a, b) => {
      const { rows } = await como(uid, `select row_to_json(t) j from (select ${cols} from ${tabla} where guardado > $1 order by guardado, ctid limit ${b - a + 1} offset ${a}) t`, [desde]);
      return { data: rows.map((r) => r.j), error: null };
    } }; return q; },
  }),
});
const objetivo = (id = nuevoId()) => ({ id, anio: 2027, tipo: 'habito', titulo: 'Leer 20 páginas', categoria: 'estudios', ritmo: 'dia', versiones: [{ desde: '2027-01-01', veces: 1 }], inicio: '2027-01-01', orden: 0 });
const id = nuevoId();

test('lo creado sin cuenta pasa a la cuenta y llega a otro dispositivo', async () => {
  guardarObjetivo(objetivo(id));
  for (let d = 1; d <= 28; d++) for (const m of ['01', '02', '03']) apuntar(id, `2027-${m}-${String(d).padStart(2, '0')}`, 1);
  almacen.adoptar(A);
  await sincronizar(cliente(A), A);
  assert.deepEqual(almacen.estado().sucios, {});
  almacen.vaciar(); almacen.adoptar(A);
  await sincronizar(cliente(A), A);
  assert.equal(Object.keys(almacen.estado().apuntes).length, 84);
  assert.equal(almacen.estado().objetivos[id].titulo, 'Leer 20 páginas');
  assert.equal(almacen.estado().apuntes[id + '|2027-01-05'].valor, 1);
});
test('más filas que un lote', async () => {
  const x = nuevoId(); guardarObjetivo(objetivo(x));
  almacen.guardar('apuntes', Array.from({ length: 1100 }, (_, i) => ({ objetivo_id: x, fecha: new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), valor: 1 })));
  await sincronizar(cliente(A), A); almacen.vaciar(); almacen.adoptar(A); await sincronizar(cliente(A), A);
  assert.equal(Object.values(almacen.estado().apuntes).filter((a) => a.objetivo_id === x).length, 1100);
});
test('un cambio antiguo no pisa a uno nuevo', async () => {
  await como(A, `update apuntes set valor = 0, actualizado = now() + interval '1 hour' where objetivo_id = $1 and fecha = '2027-01-05'`, [id]);
  almacen.guardar('apuntes', [{ objetivo_id: id, fecha: '2027-01-05', valor: 7 }]);
  await sincronizar(cliente(A), A);
  assert.equal(almacen.estado().apuntes[id + '|2027-01-05'].valor, 0);
});
test('nadie ve ni toca lo de otra persona', async () => {
  assert.equal((await como(B, 'select * from objetivos')).rows.length, 0);
  assert.equal((await como(B, 'update apuntes set valor = 9 returning *')).rows.length, 0);
  await assert.rejects(como(B, `insert into apuntes (objetivo_id, fecha, valor, actualizado) values ('${id}', '2027-06-01', 1, now())`));
  await assert.rejects(como(B, `insert into objetivos (id, user_id, anio, tipo, titulo, categoria, ritmo, inicio, actualizado) values ('${nuevoId()}', '${A}', 2027, 'habito', 'x', 'x', 'dia', '2027-01-01', now())`));
  await assert.rejects(como(null, 'select * from objetivos'), /permission denied/);
  await assert.rejects(como(null, 'select borrar_cuenta()'), /permission denied/);
});
test('entrar con otra cuenta no arrastra los datos de la anterior', async () => {
  almacen.adoptar(B); assert.deepEqual(almacen.estado().objetivos, {}); assert.equal(almacen.estado().dueno, B);
});
test('borrar la cuenta borra sus datos y solo los suyos', async () => {
  const x = nuevoId(); guardarObjetivo(objetivo(x)); await sincronizar(cliente(B), B);
  await como(A, 'select borrar_cuenta()');
  assert.equal((await db.query('select * from apuntes')).rows.length, 0);
  assert.deepEqual((await db.query('select id from objetivos')).rows, [{ id: x }]);
});
