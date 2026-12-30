/**
 * Reglas de yearin. Funciones puras: no saben nada de React ni de la red.
 * Un día es un número entero (días desde 1970). Fuera de aquí, las fechas son 'AAAA-MM-DD'.
 */
export const INICIALES = 3;
export const TOPE = 5;
export const AL_MES = 2;
export const COSTE = { dia: 1, semana: 2 };
export const MAX_SEGUIDOS = { dia: 2, semana: 1 };
export const RECOMENDADOS = 3;
const HITOS = { dia: [3, 7, 14, 30, 60, 100, 180, 270, 365], semana: [2, 4, 8, 13, 26, 39, 52] };
const RANGO = { dia: 0, semana: 1, mes: 2 };

export const aDia = (t) => { const [a, m, d] = t.split('-').map(Number); return Date.UTC(a, m - 1, d) / 864e5; };
export const aTexto = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
export const diaDe = (fecha = new Date()) => Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / 864e5;
export const primero = (anio) => Date.UTC(anio, 0, 1) / 864e5;
export const ultimo = (anio) => primero(anio + 1) - 1;
export const diaSemana = (n) => (((n + 3) % 7) + 7) % 7; // 0 = lunes

/* ---------- Periodos ---------- */
const memoria = new Map();
/**
 * Los periodos de un año. Las semanas van de lunes a domingo y siempre son 52: los días sueltos
 * del principio se suman a la primera semana y, si aún sobran, los del final a la última.
 */
export function periodos(anio, unidad) {
  const k = anio + unidad;
  if (memoria.has(k)) return memoria.get(k);
  const a = primero(anio), z = ultimo(anio);
  let r = [];
  if (unidad === 'dia') for (let d = a; d <= z; d++) r.push({ ini: d, fin: d });
  else if (unidad === 'mes') r = Array.from({ length: 12 }, (_, m) => ({ ini: Date.UTC(anio, m, 1) / 864e5, fin: Date.UTC(anio, m + 1, 1) / 864e5 - 1 }));
  else {
    let ini = a, fin = a + 6 - diaSemana(a);
    if (diaSemana(a) !== 0) fin += 7;
    while (r.length < 52) { r.push({ ini, fin: Math.min(fin, z) }); ini = fin + 1; fin = ini + 6; }
    r[51].fin = z;
  }
  memoria.set(k, r);
  return r;
}
/** Índice del periodo que contiene el día: -1 antes del año, n después. */
export function indice(anio, unidad, dia) {
  const p = periodos(anio, unidad);
  if (dia < p[0].ini) return -1;
  const i = p.findIndex((x) => dia <= x.fin);
  return i < 0 ? p.length : i;
}

/* ---------- Un objetivo ---------- */
/** Veces que se piden en un periodo. Un cambio de frecuencia solo afecta a los periodos posteriores. */
export function vecesEn(o, p) {
  const v = o.versiones.filter((x) => aDia(x.desde) <= Math.max(p.ini, aDia(o.inicio)));
  const n = (v.at(-1) || o.versiones[0]).veces;
  return o.ritmo === 'dia' ? n : Math.min(n, p.fin - p.ini + 1);
}
const suma = (apuntes, a, z) => { let t = 0; for (let d = a; d <= z; d++) t += apuntes[aTexto(d)] || 0; return t; };
const cuenta = (apuntes, a, z) => { let t = 0; for (let d = a; d <= z; d++) if (apuntes[aTexto(d)] > 0) t++; return t; };

/**
 * Estado de cada periodo de un hábito, en su propio ritmo:
 * antes, neutro (se empezó a mitad y no se llegó), hecho, fallo, reparado, curso o futuro.
 */
export function estados(o, apuntes, reparados, hoy) {
  const c = indice(o.anio, o.ritmo, hoy), ini = aDia(o.inicio);
  return periodos(o.anio, o.ritmo).map((p, i) => {
    if (p.fin < ini) return { estado: 'antes', valor: 0 };
    if (i > c) return { estado: 'futuro', valor: 0 };
    const veces = vecesEn(o, p), n = o.ritmo === 'dia' ? apuntes[aTexto(p.ini)] || 0 : cuenta(apuntes, Math.max(p.ini, ini), p.fin);
    const valor = Math.min(1, n / veces), base = { valor, n, veces };
    if (valor >= 1) return { ...base, estado: 'hecho' };
    if (i === c) return { ...base, estado: 'curso' };
    if (reparados?.has(aTexto(p.ini))) return { ...base, estado: 'reparado' };
    return { ...base, estado: p.ini < ini ? 'neutro' : 'fallo' };
  });
}

/** El hueco que aún se puede restablecer, o null. */
export function huecoReparable(o, es, hoy) {
  if (o.tipo !== 'habito' || !COSTE[o.ritmo]) return null;
  const c = indice(o.anio, o.ritmo, hoy);
  let z = c - 1;
  if (o.ritmo === 'dia' && es[z]?.estado === 'hecho') z--; // ayer se pudo apuntar tarde
  if (es[z]?.estado !== 'fallo') return null;
  let a = z; while (es[a - 1]?.estado === 'fallo') a--;
  let seguidos = z - a + 1, j = a - 1;
  while (es[j]?.estado === 'reparado') { seguidos++; j--; }
  if (seguidos > MAX_SEGUIDOS[o.ritmo] || es[j]?.estado !== 'hecho') return null;
  const lista = []; for (let i = a; i <= z; i++) lista.push(i);
  const ps = periodos(o.anio, o.ritmo);
  return { indices: lista, periodos: lista.map((i) => aTexto(ps[i].ini)), coste: lista.length * COSTE[o.ritmo], unitario: COSTE[o.ritmo], incluyeAyer: o.ritmo === 'dia' && z === c - 1 };
}

/** Racha actual y mejor. Un hueco que aún se puede salvar deja la racha en espera, no la borra. */
export function racha(o, es, hoy) {
  const hueco = huecoReparable(o, es, hoy), c = indice(o.anio, o.ritmo, hoy);
  const tramos = []; let r = null;
  for (let i = 0; i <= Math.min(c, es.length - 1); i++) {
    const e = es[i].estado;
    if (e === 'hecho') { if (!r) tramos.push((r = { inicio: i, fin: i, largo: 0 })); r.largo++; r.fin = i; }
    else if (e === 'fallo' && !hueco?.indices.includes(i)) r = null;
  }
  const hitos = HITOS[o.ritmo] || [], actual = r?.largo || 0, enCurso = es[c]?.estado === 'hecho';
  return {
    actual, mejor: tramos.reduce((m, t) => Math.max(m, t.largo), 0), inicio: r?.inicio ?? null, fin: r?.fin ?? null, tramos,
    alDia: enCurso, enEspera: !!hueco && actual > 0, hueco, esHito: enCurso && hitos.includes(actual), siguienteHito: hitos.find((h) => h > actual) ?? null,
  };
}

/** Avance: en un hábito, periodos cumplidos entre los ya cerrados; en una meta, la cifra acumulada. */
export function avance(o, apuntes, es) {
  if (o.tipo === 'meta') {
    const t = Math.round(suma(apuntes, primero(o.anio), ultimo(o.anio)) * 100) / 100;
    return { hechos: t, de: Number(o.meta_total), valor: Math.min(1, t / o.meta_total) };
  }
  const hechos = es.filter((e) => e.estado === 'hecho').length;
  const de = hechos + es.filter((e) => e.estado === 'fallo' || e.estado === 'reparado').length;
  return { hechos, de, valor: de ? hechos / de : 0 };
}

/* ---------- Vistas ---------- */
/** La unidad más fina en la que se puede ver un objetivo. Las metas se miden por mes en la vista del año. */
export const cabe = (o, unidad) => (o.tipo === 'meta' ? 2 : RANGO[o.ritmo]) <= RANGO[unidad];
/** De 0 a 1 por celda; null donde el objetivo aún no había empezado. */
export function valoresEn(o, apuntes, unidad) {
  const ini = aDia(o.inicio), dias = ultimo(o.anio) - ini + 1;
  return periodos(o.anio, unidad).map((p) => {
    if (p.fin < ini) return null;
    const a = Math.max(p.ini, ini), n = p.fin - a + 1;
    if (o.tipo === 'meta') return Math.min(1, suma(apuntes, a, p.fin) / ((o.meta_total * n) / dias));
    const veces = vecesEn(o, p);
    if (o.ritmo === 'dia') { let t = 0; for (let d = a; d <= p.fin; d++) t += Math.min(1, (apuntes[aTexto(d)] || 0) / vecesEn(o, { ini: d, fin: d })); return t / n; }
    const pide = o.ritmo === unidad ? veces : Math.max(1, (o.versiones.filter((x) => aDia(x.desde) <= a).at(-1) || o.versiones[0]).veces * n / 7);
    return Math.min(1, cuenta(apuntes, a, p.fin) / pide);
  });
}
/** La media de varios objetivos en cada celda. */
export function juntar(listas) {
  if (!listas.length) return [];
  return listas[0].map((_, i) => { const v = listas.map((l) => l[i]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
}

/* ---------- Restablecimientos ---------- */
/**
 * Reserva común del año. Empieza en 3, suma 2 cada mes y 1 más por cada hábito diario que pasó
 * el mes entero sin huecos ni reparaciones. Nunca pasa de 5.
 */
export function reserva(anio, fichas, reparaciones, hoy) {
  if (!fichas.length) return INICIALES;
  const inicio = Math.min(...fichas.map((f) => aDia(f.o.inicio)));
  const sucesos = reparaciones.map((r) => ({ dia: aDia(r.hecha), orden: 1, n: -r.coste }));
  periodos(anio, 'mes').forEach((p) => {
    if (p.fin < inicio || p.fin >= hoy) return;
    const limpios = fichas.filter(({ o, es }) => o.tipo === 'habito' && o.ritmo === 'dia' && aDia(o.inicio) <= p.ini
      && es.slice(p.ini - primero(anio), p.fin - primero(anio) + 1).every((e) => e.estado === 'hecho')).length;
    sucesos.push({ dia: p.fin + 1, orden: 0, n: AL_MES + limpios });
  });
  sucesos.sort((a, b) => a.dia - b.dia || a.orden - b.orden);
  return sucesos.reduce((s, x) => Math.max(0, Math.min(TOPE, s + x.n)), INICIALES);
}

/** Días que se pueden apuntar: los del periodo en curso y siempre ayer. En una meta, cualquiera ya pasado. */
export function editable(o, dia, hoy) {
  if (dia > hoy || dia < aDia(o.inicio) || dia > ultimo(o.anio)) return false;
  if (o.tipo === 'meta' || dia >= hoy - 1) return true;
  if (o.ritmo === 'dia') return false;
  return indice(o.anio, o.ritmo, dia) === indice(o.anio, o.ritmo, hoy);
}
/** Desde cuándo vale un cambio de frecuencia: el periodo siguiente, o ya mismo si el objetivo aún no ha empezado. */
export function cambioDesde(o, hoy) {
  if (hoy < aDia(o.inicio)) return o.inicio;
  const p = periodos(o.anio, o.ritmo)[indice(o.anio, o.ritmo, hoy)];
  return aTexto((p ? p.fin : hoy) + 1);
}
/** El año con el que se abre la app. Desde el 15 de diciembre, si el actual está vacío, propone el siguiente. */
export function anioInicial(hoy, anios) {
  const t = aTexto(hoy), a = +t.slice(0, 4);
  if (anios.includes(a)) return a;
  if (anios.includes(a + 1) || t.slice(5) >= '12-15') return a + 1;
  return a;
}
