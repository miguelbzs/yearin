import { MESES } from './sistema/index.jsx';
import { diaSemana, periodos } from './motor.js';

export const CATEGORIAS = [
  { id: 'salud', texto: 'Salud', icono: 'heart' }, { id: 'deporte', texto: 'Deporte', icono: 'dumbbell' }, { id: 'estudios', texto: 'Estudios', icono: 'book-open' }, { id: 'trabajo', texto: 'Trabajo', icono: 'briefcase' },
  { id: 'familia', texto: 'Familia', icono: 'house' }, { id: 'dinero', texto: 'Dinero', icono: 'piggy-bank' }, { id: 'viajes', texto: 'Viajes', icono: 'plane' }, { id: 'otros', texto: 'Otros', icono: 'star' },
];
export const iconoDe = (id) => CATEGORIAS.find((c) => c.id === id)?.icono || 'star';
export const COLORES = ['rojo', 'azul', 'tinta'];
export const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const largo = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }), mes = new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' });
export const fechaLarga = (n) => largo.format(n * 864e5);
export const letra = (n) => LETRAS[diaSemana(n)];
export const mayus = (t) => t[0].toUpperCase() + t.slice(1);
/** "del 1 al 10 de enero", o con los dos meses si son distintos. */
export const tramoFechas = (a, z) => { const x = fechaLarga(a), y = fechaLarga(z), [d, ...m] = x.split(' '); return `del ${y.endsWith(' ' + m.join(' ')) ? d : x} al ${y}`; };
export const nombrePeriodo = (anio, unidad) => (i) => {
  const p = periodos(anio, unidad)[i];
  if (!p) return '';
  if (unidad === 'dia') return mayus(fechaLarga(p.ini));
  if (unidad === 'mes') return mayus(mes.format(p.ini * 864e5));
  return `Semana ${i + 1}, ${tramoFechas(p.ini, p.fin)}`;
};
export const num = (n) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 2 });
/** Admite "7,5" y "7.5". Devuelve NaN si no es un número. */
export const leerNumero = (t) => { const s = String(t).trim().replace(/\s/g, ''); return /^\d+([.,]\d{1,2})?$/.test(s) ? Number(s.replace(',', '.')) : NaN; };
export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
export const CORTOS = MESES;
export function frecuencia(o) {
  if (o.tipo === 'meta') return `Meta: ${num(o.meta_total)} ${o.unidad || ''}`.trim();
  const v = o.versiones.at(-1).veces;
  if (o.ritmo === 'dia') return v === 1 ? 'Cada día' : `${v} veces al día`;
  return `${plural(v, 'día', 'días')} ${o.ritmo === 'semana' ? 'por semana' : 'al mes'}`;
}
export const CERRADOS = { dia: ['día', 'días'], semana: ['semana', 'semanas'], mes: ['mes', 'meses'] };
export function avanceTexto(o, a) {
  if (o.tipo === 'meta') return `${num(a.hechos)} de ${num(a.de)} ${o.unidad || ''}`.trim();
  if (!a.de) return frecuencia(o);
  return `${num(a.hechos)} de ${plural(a.de, ...CERRADOS[o.ritmo])}`;
}
