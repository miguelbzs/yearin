/** Copia los datos entre este dispositivo y la cuenta. Recibe el cliente para poder probarse sin red. */
import { almacen, claveDe } from './almacen.js';

const COLUMNAS = {
  objetivos: ['id', 'anio', 'tipo', 'titulo', 'categoria', 'ritmo', 'versiones', 'meta_total', 'unidad', 'inicio', 'orden', 'borrado', 'actualizado'],
  apuntes: ['objetivo_id', 'fecha', 'valor', 'borrado', 'actualizado'],
  reparaciones: ['objetivo_id', 'periodo', 'hecha', 'coste', 'borrado', 'actualizado'],
};
const CONFLICTO = { objetivos: 'id', apuntes: 'objetivo_id,fecha', reparaciones: 'objetivo_id,periodo' };
const LOTE = 500, SOLAPE = 60000;

async function subir(cliente, usuario) {
  for (const tabla of Object.keys(COLUMNAS)) {
    const d = almacen.estado(), pend = Object.entries(d.sucios).filter(([k]) => k.startsWith(tabla + '|'));
    for (let i = 0; i < pend.length; i += LOTE) {
      const lote = pend.slice(i, i + LOTE);
      const filas = lote.map(([k]) => d[tabla][k.slice(tabla.length + 1)]).filter(Boolean)
        .map((f) => ({ ...Object.fromEntries(COLUMNAS[tabla].map((c) => [c, f[c] ?? null])), user_id: usuario }));
      const { error } = await cliente.from(tabla).upsert(filas, { onConflict: CONFLICTO[tabla] });
      if (error) throw error;
      almacen.limpiarSucios(Object.fromEntries(lote));
    }
  }
}
async function bajar(cliente) {
  for (const tabla of Object.keys(COLUMNAS)) {
    const previo = almacen.estado().cursor?.[tabla];
    // se vuelve a mirar el último minuto, por si algo se guardó a la vez
    const desde = previo ? new Date(Date.parse(previo) - SOLAPE).toISOString() : '1970-01-01T00:00:00Z';
    let todas = [];
    for (let n = 0; ; n += LOTE) {
      const { data, error } = await cliente.from(tabla).select([...COLUMNAS[tabla], 'guardado'].join(',')).gt('guardado', desde)
        .order('guardado').order(CONFLICTO[tabla].split(',')[0]).range(n, n + LOTE - 1);
      if (error) throw error;
      todas = todas.concat(data);
      if (data.length < LOTE) break;
    }
    if (!todas.length) continue;
    const cursor = todas.at(-1).guardado;
    almacen.mezclar(tabla, todas.map(({ guardado, ...f }) => (tabla === 'apuntes' ? { ...f, valor: Number(f.valor) } : f)), cursor);
  }
}
let enCurso = null, otra = false;
/** Sube lo pendiente y baja lo nuevo. Si ya hay una en marcha, encadena otra al acabar. */
export function sincronizar(cliente, usuario) {
  if (enCurso) { otra = true; return enCurso; }
  enCurso = (async () => {
    try { do { otra = false; await subir(cliente, usuario); await bajar(cliente); } while (otra); }
    finally { enCurso = null; }
  })();
  return enCurso;
}
export { claveDe };
