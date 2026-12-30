/**
 * El año de prueba (/prueba): la app de verdad con una fecha que se puede mover y datos inventados.
 * No lee ni escribe los datos de la persona ni su cuenta, salvo para copiar sus objetivos si lo pide.
 */
import { useSyncExternalStore } from 'react';
import { almacen, enPrueba } from './almacen.js';
import { aDia, aTexto, anioInicial, COSTE, diaDe, diaSemana, estados, huecoReparable, periodos, primero, reserva, ultimo, vecesEn } from './motor.js';

export const PERFILES = { constante: 0.96, normal: 0.85, irregular: 0.62 };
export const ANIO = anioInicial(diaDe(), []);
export const DESDE = primero(ANIO) - 2, HASTA = ultimo(ANIO) + 3;
const SELLO = '2020-01-01T00:00:00.000Z';

const azar = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export function ejemplos(anio = ANIO) {
  const inicio = aTexto(primero(anio)), id = (n) => `00000000-0000-4000-8000-00000000000${n}`, base = { anio, inicio, borrado: false, actualizado: SELLO, meta_total: null, unidad: null, ritmo: null, versiones: [] };
  const v = (veces) => [{ desde: inicio, veces }];
  return [
    { ...base, id: id(1), orden: 1, tipo: 'habito', titulo: 'Leer 20 páginas', categoria: 'estudios', ritmo: 'dia', versiones: v(1) },
    { ...base, id: id(2), orden: 2, tipo: 'habito', titulo: 'Ir al gimnasio', categoria: 'deporte', ritmo: 'semana', versiones: v(3) },
    { ...base, id: id(3), orden: 3, tipo: 'meta', titulo: 'Correr 600 km', categoria: 'salud', meta_total: 600, unidad: 'km' },
    { ...base, id: id(4), orden: 4, tipo: 'habito', titulo: 'Llamar a los abuelos', categoria: 'familia', ritmo: 'mes', versiones: v(2) },
  ];
}
/** Lo que alguien con esa constancia apuntaría en todo el año. Siempre sale igual para el mismo objetivo. */
export function inventar(o, f) {
  const r = {}, ini = aDia(o.inicio), z = ultimo(o.anio), h = (x) => azar(o.id + x);
  if (o.tipo === 'meta') {
    const media = (o.meta_total / (z - ini + 1)) * (0.35 + f * 0.75), p = Math.min(0.4, media < 1 && o.meta_total < 200 ? media : 0.4);
    for (let d = ini; d <= z; d++) if (h('m' + d) < p) { const n = (media / p) * (0.6 + 0.8 * h('n' + d)); r[aTexto(d)] = o.meta_total < 200 ? Math.max(1, Math.round(n)) : Math.round(n * 10) / 10; }
    return r;
  }
  periodos(o.anio, o.ritmo).forEach((p) => {
    if (p.fin < ini) return;
    const veces = vecesEn(o, p), va = h('p' + p.ini) < f, n = va ? veces : Math.floor(veces * h('q' + p.ini));
    if (o.ritmo === 'dia') { if (n) r[aTexto(p.ini)] = n; return; }
    const dias = []; for (let d = Math.max(p.ini, ini); d <= p.fin; d++) dias.push(d);
    dias.sort((a, b) => h('o' + diaSemana(a) + (o.ritmo === 'mes' ? a : '')) - h('o' + diaSemana(b) + (o.ritmo === 'mes' ? b : ''))).slice(0, n).forEach((d) => { r[aTexto(d)] = 1; });
  });
  return r;
}
/** Recorre el año gastando restablecimientos en cada hueco que se puede salvar, mientras queden. */
export function simular(objetivos, f) {
  const planes = objetivos.map((o) => ({ o, ap: inventar(o, f), rep: new Set() })), reparaciones = [];
  if (!planes.length) return { planes, reparaciones };
  const anio = objetivos[0].anio, ficha = (p, d) => ({ o: p.o, es: p.o.tipo === 'habito' ? estados(p.o, p.ap, p.rep, d) : [] });
  for (let d = primero(anio) + 1; d <= ultimo(anio); d++) planes.forEach((p) => {
    const { o } = p; if (o.tipo !== 'habito' || !COSTE[o.ritmo]) return;
    if (o.ritmo === 'dia' ? (p.ap[aTexto(d - 1)] || 0) >= vecesEn(o, { ini: d - 1, fin: d - 1 }) : !periodos(anio, 'semana').some((s) => s.ini === d)) return;
    const h = huecoReparable(o, ficha(p, d).es, d); if (!h) return;
    const visibles = planes.map((q) => ({ ...q, ap: Object.fromEntries(Object.entries(q.ap).filter(([t]) => aDia(t) < d)) }));
    if (reserva(anio, visibles.map((q) => ficha(q, d)), reparaciones, d) < h.coste) return;
    h.periodos.forEach((t) => { p.rep.add(t); reparaciones.push({ objetivo_id: o.id, periodo: t, coste: h.unitario, hecha: aTexto(d) }); });
  });
  return { planes, reparaciones };
}

let foto = { hoy: primero(ANIO), perfil: 'normal', origen: 'ejemplo' }, plan = null, firma = '';
const oyentes = new Set();
/** Rehace los datos para la fecha: lo inventado hasta ayer, más lo que haya tocado la persona hasta hoy. */
function rehacer() {
  const d = almacen.estado(), hoy = foto.hoy, tocada = (t, k) => !!d.sucios[t + '|' + k];
  const objetivos = Object.fromEntries(Object.entries(d.objetivos).filter(([k, o]) => !tocada('objetivos', k) || o.inicio <= aTexto(Math.max(hoy, primero(o.anio)))));
  const vivos = Object.values(objetivos).filter((o) => !o.borrado && o.anio === ANIO), f = foto.perfil + JSON.stringify(vivos.map((o) => [o.id, o.inicio, o.versiones, o.meta_total]));
  if (f !== firma) { firma = f; plan = simular(vivos, PERFILES[foto.perfil]); }
  const apuntes = {}, reparaciones = {}, sucios = {}, T = aTexto(hoy);
  plan.planes.forEach(({ o, ap }) => Object.entries(ap).forEach(([fecha, valor]) => { if (fecha < T) apuntes[o.id + '|' + fecha] = { objetivo_id: o.id, fecha, valor, borrado: false, actualizado: SELLO }; }));
  plan.reparaciones.forEach((r) => { if (r.hecha < T) reparaciones[r.objetivo_id + '|' + r.periodo] = { ...r, borrado: false, actualizado: SELLO }; });
  Object.entries(d.apuntes).forEach(([k, a]) => { if (tocada('apuntes', k) && a.fecha <= T) { apuntes[k] = a; delete reparaciones[k]; } });
  Object.entries(d.reparaciones).forEach(([k, r]) => { if (tocada('reparaciones', k) && r.hecha <= T) reparaciones[k] = r; });
  Object.keys(d.sucios).forEach((k) => { const i = k.indexOf('|'); if ({ objetivos, apuntes, reparaciones }[k.slice(0, i)][k.slice(i + 1)]) sucios[k] = d.sucios[k]; });
  almacen.cargar({ ...d, objetivos, apuntes, reparaciones, sucios });
}
const avisar = () => oyentes.forEach((f) => f());
export const prueba = {
  estado: () => foto,
  suscribir: (f) => { oyentes.add(f); return () => oyentes.delete(f); },
  ir(hoy) { const h = Math.min(HASTA, Math.max(DESDE, hoy)); if (h === foto.hoy) return; foto = { ...foto, hoy: h }; rehacer(); avisar(); },
  empezar({ perfil = foto.perfil, origen = foto.origen, hoy = foto.hoy } = {}) {
    foto = { hoy, perfil, origen }; firma = '';
    const lista = (origen === 'mios' && propios()) || ejemplos();
    almacen.cargar({ objetivos: Object.fromEntries(lista.map((o) => [o.id, o])), apuntes: {}, reparaciones: {}, sucios: {}, dueno: null, cursor: null });
    rehacer(); avisar();
  },
};
/** Los objetivos guardados en este navegador, solo para copiarlos. */
export function propios() {
  try { const l = Object.values(JSON.parse(localStorage.getItem('yearin-datos')).objetivos).filter((o) => !o.borrado && o.anio === ANIO); return l.length ? l.map((o) => ({ ...o, inicio: aTexto(primero(ANIO)), versiones: o.versiones.slice(-1).map((v) => ({ ...v, desde: aTexto(primero(ANIO)) })) })) : null; } catch { return null; }
}
export const usarPrueba = () => useSyncExternalStore(prueba.suscribir, prueba.estado);
if (enPrueba) prueba.empezar({ hoy: primero(ANIO) + 77 });
