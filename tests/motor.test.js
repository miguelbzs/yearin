import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/motor.js';

const D = M.aDia;
const hab = (ritmo, veces = 1, inicio = '2027-01-01') => ({ id: 'x', tipo: 'habito', anio: 2027, ritmo, inicio, versiones: [{ desde: inicio, veces }] });
const dias = (a, z, menos = []) => { const r = {}; for (let d = D(a); d <= D(z); d++) if (!menos.includes(M.aTexto(d))) r[M.aTexto(d)] = 1; return r; };
const ver = (o, ap, hoy, rep = []) => { const es = M.estados(o, ap, new Set(rep), D(hoy)); return { es, r: M.racha(o, es, D(hoy)) }; };

test('siempre 52 semanas, sin huecos, y cada una termina en domingo', () => {
  for (let a = 2024; a < 2060; a++) {
    const s = M.periodos(a, 'semana');
    assert.equal(s.length, 52); assert.equal(s[0].ini, M.primero(a)); assert.equal(s[51].fin, M.ultimo(a));
    s.forEach((p, i) => { assert.ok(p.fin >= p.ini); if (i) assert.equal(p.ini, s[i - 1].fin + 1); if (i < 51) assert.equal(M.diaSemana(p.fin), 6); });
  }
  const s = M.periodos(2027, 'semana');
  assert.equal(M.aTexto(s[0].fin), '2027-01-10'); assert.equal(M.aTexto(s[51].ini), '2027-12-27');
});
test('hoy sin apuntar no rompe la racha', () => {
  const { r } = ver(hab('dia'), dias('2027-01-01', '2027-01-09'), '2027-01-10');
  assert.equal(r.actual, 9); assert.equal(r.alDia, false); assert.equal(r.hueco, null);
});
test('un día perdido queda en espera, cuesta 1 y al reparar salva la racha sin sumar', () => {
  const o = hab('dia'), ap = dias('2027-01-01', '2027-01-08');
  const { r } = ver(o, ap, '2027-01-10');
  assert.equal(r.actual, 8); assert.equal(r.enEspera, true); assert.equal(r.hueco.coste, 1); assert.deepEqual(r.hueco.periodos, ['2027-01-09']);
  const b = ver(o, { ...ap, '2027-01-10': 1 }, '2027-01-10', ['2027-01-09']);
  assert.equal(b.r.actual, 9); assert.equal(b.r.enEspera, false);
  assert.deepEqual(M.avance(o, ap, b.es), { hechos: 9, de: 10, valor: 0.9 });
});
test('dos días seguidos cuestan 2; tres ya no se pueden salvar', () => {
  const o = hab('dia'), ap = dias('2027-01-01', '2027-01-07');
  assert.equal(ver(o, ap, '2027-01-10').r.hueco.coste, 2);
  const t = ver(o, ap, '2027-01-11').r; assert.equal(t.hueco, null); assert.equal(t.actual, 0); assert.equal(t.mejor, 7);
});
test('no se encadenan reparaciones para saltarse el máximo', () => {
  const o = hab('dia'), ap = dias('2027-01-01', '2027-01-07');
  assert.equal(ver(o, ap, '2027-01-11', ['2027-01-08', '2027-01-09']).r.hueco, null);
});
test('ayer apuntado tarde no quita el plazo del día anterior, pero luego caduca', () => {
  const o = hab('dia');
  assert.equal(ver(o, dias('2027-01-01', '2027-01-09', ['2027-01-08']), '2027-01-10').r.hueco.coste, 1);
  assert.equal(ver(o, dias('2027-01-01', '2027-01-10', ['2027-01-08']), '2027-01-11').r.hueco, null);
});
test('sin racha previa no hay nada que restablecer', () => assert.equal(ver(hab('dia'), {}, '2027-01-03').r.hueco, null));
test('una semana cuesta 2 y solo se salva durante la siguiente', () => {
  const o = hab('semana', 3), ap = { '2027-01-02': 1, '2027-01-05': 1, '2027-01-07': 1 };
  const a = ver(o, ap, '2027-01-20').r; assert.equal(a.hueco.coste, 2); assert.equal(a.actual, 1);
  const b = ver(o, ap, '2027-01-26').r; assert.equal(b.hueco, null); assert.equal(b.actual, 0);
});
test('un mes no se puede restablecer', () => {
  const o = hab('mes', 4), ap = dias('2027-01-01', '2027-01-04');
  const { es, r } = ver(o, ap, '2027-03-05'); assert.equal(r.hueco, null); assert.deepEqual(M.avance(o, ap, es), { hechos: 1, de: 2, valor: 0.5 });
});
test('empezar a mitad: lo anterior no existe y el primer periodo incompleto no cuenta', () => {
  const o = hab('semana', 3, '2027-03-18'), { es } = ver(o, {}, '2027-03-24');
  const i = M.indice(2027, 'semana', D('2027-03-18'));
  assert.equal(es[i - 1].estado, 'antes'); assert.equal(es[i].estado, 'neutro'); assert.equal(M.avance(o, {}, es).de, 0);
});
test('cambiar la frecuencia no altera el historial', () => {
  const o = hab('semana', 2), hoy = D('2027-02-03'), ap = { '2027-01-12': 1, '2027-01-13': 1 };
  assert.equal(M.cambioDesde(o, hoy), '2027-02-08');
  const n = { ...o, versiones: [...o.versiones, { desde: M.cambioDesde(o, hoy), veces: 5 }] };
  assert.equal(M.estados(n, ap, new Set(), D('2027-02-10'))[1].estado, 'hecho');
  assert.equal(M.vecesEn(n, M.periodos(2027, 'semana')[M.indice(2027, 'semana', D('2027-02-10'))]), 5);
});
test('la reserva empieza en 3, premia meses limpios y no pasa de 5', () => {
  const o = hab('dia'), f = (ap, hoy, rep = []) => [{ o, es: M.estados(o, ap, new Set(rep), D(hoy)) }];
  const lleno = dias('2027-01-01', '2027-12-31');
  assert.equal(M.reserva(2027, f(lleno, '2027-01-31'), [], D('2027-01-31')), 3);
  assert.equal(M.reserva(2027, f(lleno, '2027-02-01'), [], D('2027-02-01')), 5);
  assert.equal(M.reserva(2027, f(lleno, '2027-12-31'), [], D('2027-12-31')), 5);
  const ap = dias('2027-01-01', '2027-01-31', ['2027-01-10']);
  assert.equal(M.reserva(2027, f(ap, '2027-02-01', ['2027-01-10']), [{ hecha: '2027-01-11', coste: 1 }], D('2027-02-01')), 4, 'con una reparación solo llegan los 2 del mes');
  assert.equal(M.reserva(2027, f(lleno, '2027-02-05'), [{ hecha: '2027-02-03', coste: 2 }], D('2027-02-05')), 3);
});
test('antes de que empiece el año todo está por llegar', () => {
  const o = hab('dia'), { es, r } = ver(o, {}, '2026-12-30');
  assert.ok(es.every((e) => e.estado === 'futuro')); assert.equal(r.actual, 0); assert.equal(r.hueco, null);
  assert.equal(M.reserva(2027, [{ o, es }], [], D('2026-12-30')), 3); assert.equal(M.editable(o, D('2026-12-30'), D('2026-12-30')), false);
});
test('acabado el año, el resultado queda fijo', () => {
  const o = hab('dia'), { es, r } = ver(o, dias('2027-01-01', '2027-12-31'), '2028-03-01');
  assert.equal(es.filter((e) => e.estado === 'hecho').length, 365); assert.equal(r.actual, 365);
});
test('qué se puede apuntar', () => {
  const h = D('2027-01-20'), d = hab('dia'), s = hab('semana', 3), m = { ...hab('mes'), tipo: 'meta', ritmo: null };
  assert.equal(M.editable(d, h - 1, h), true); assert.equal(M.editable(d, h - 2, h), false); assert.equal(M.editable(d, h + 1, h), false);
  assert.equal(M.editable(s, D('2027-01-18'), h), true); assert.equal(M.editable(s, D('2027-01-17'), h), false);
  assert.equal(M.editable(s, D('2027-01-17'), D('2027-01-18')), true, 'ayer, aunque sea de la semana pasada');
  assert.equal(M.editable(m, D('2027-01-02'), h), true);
});
test('qué cabe en cada vista', () => {
  assert.deepEqual(['dia', 'semana', 'mes'].map((r) => ['dia', 'semana', 'mes'].map((u) => M.cabe(hab(r), u))), [[true, true, true], [false, true, true], [false, false, true]]);
  assert.equal(M.cabe({ tipo: 'meta' }, 'semana'), false);
});
test('valores por vista', () => {
  assert.equal(M.valoresEn(hab('dia'), dias('2027-01-11', '2027-01-17'), 'semana')[1], 1);
  assert.equal(M.valoresEn(hab('dia', 4), { '2027-01-01': 2 }, 'dia')[0], 0.5);
  assert.equal(M.valoresEn(hab('dia', 1, '2027-02-01'), {}, 'mes')[0], null);
  const meta = { tipo: 'meta', anio: 2027, inicio: '2027-01-01', meta_total: 365 };
  assert.equal(M.valoresEn(meta, { '2027-01-05': 31 }, 'mes')[0], 1);
  assert.deepEqual(M.juntar([[null, 1], [0.5, 0]]), [0.5, 0.5]);
});
test('año de apertura', () => {
  assert.equal(M.anioInicial(D('2026-12-30'), []), 2027); assert.equal(M.anioInicial(D('2027-12-30'), [2027]), 2027);
  assert.equal(M.anioInicial(D('2027-01-01'), [2027]), 2027); assert.equal(M.anioInicial(D('2027-05-01'), []), 2027);
});
