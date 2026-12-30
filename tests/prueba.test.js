import test from 'node:test';
import assert from 'node:assert/strict';
import { ejemplos, inventar, PERFILES, simular } from '../src/prueba.js';
import { aDia, estados, racha, reserva, TOPE, ultimo } from '../src/motor.js';

test('el año inventado cumple las reglas en todos los perfiles', () => {
  for (const f of Object.values(PERFILES)) {
    const { planes, reparaciones } = simular(ejemplos(2027), f);
    for (let d = aDia('2027-01-01'); d <= ultimo(2027); d += 5) {
      const fichas = planes.map((p) => ({ o: p.o, es: p.o.tipo === 'habito' ? estados(p.o, p.ap, p.rep, d) : [] })), n = reserva(2027, fichas, reparaciones.filter((r) => aDia(r.hecha) <= d), d);
      assert.ok(n >= 0 && n <= TOPE);
    }
    assert.equal(new Set(reparaciones.map((r) => r.objetivo_id + r.periodo)).size, reparaciones.length);
  }
});
test('inventar es estable', () => { const o = ejemplos(2027)[0]; assert.deepEqual(inventar(o, 0.8), inventar(o, 0.8)); });
