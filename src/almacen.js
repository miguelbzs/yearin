/** Los datos viven primero en este dispositivo. La cuenta, si la hay, los copia (ver sincronia.js). */
import { useSyncExternalStore } from 'react';

const CLAVE = 'yearin-datos';
/** En /prueba los datos son inventados y solo viven en memoria. */
export const enPrueba = typeof location !== 'undefined' && /\/prueba\/?$/.test(location.pathname);
const vacio = () => ({ objetivos: {}, apuntes: {}, reparaciones: {}, sucios: {}, dueno: null, cursor: null });
const leer = () => { try { return { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE)) }; } catch { return vacio(); } };
let datos = enPrueba || typeof localStorage === 'undefined' ? vacio() : leer();
let falloGuardar = false;
const oyentes = new Set(), alCambiar = new Set();

function poner(n, propio = true) {
  datos = n;
  if (!enPrueba) try { localStorage.setItem(CLAVE, JSON.stringify(datos)); falloGuardar = false; } catch { falloGuardar = true; }
  oyentes.forEach((f) => f());
  if (propio) alCambiar.forEach((f) => f());
}
if (typeof window !== 'undefined' && !enPrueba) window.addEventListener('storage', (e) => { if (e.key === CLAVE || e.key === null) { datos = leer(); oyentes.forEach((f) => f()); } });

export const claveDe = { objetivos: (f) => f.id, apuntes: (f) => f.objetivo_id + '|' + f.fecha, reparaciones: (f) => f.objetivo_id + '|' + f.periodo };
export const almacen = {
  estado: () => datos,
  suscribir: (f) => { oyentes.add(f); return () => oyentes.delete(f); },
  alCambiar: (f) => { alCambiar.add(f); return () => alCambiar.delete(f); },
  hayFallo: () => falloGuardar,
  /** Guarda filas de una tabla y las marca como pendientes de subir. */
  guardar(tabla, filas) {
    const t = { ...datos[tabla] }, s = { ...datos.sucios };
    filas.forEach((f) => {
      const k = claveDe[tabla](f), previa = t[k]?.actualizado;
      // siempre posterior a la versión que se ve, aunque el reloj de este dispositivo vaya atrasado
      const sello = new Date(Math.max(Date.now(), previa ? Date.parse(previa) + 1 : 0)).toISOString();
      t[k] = { borrado: false, ...f, actualizado: sello }; s[tabla + '|' + k] = sello;
    });
    poner({ ...datos, [tabla]: t, sucios: s });
  },
  /** Mezcla lo que llega de la cuenta. Gana lo más reciente. */
  mezclar(tabla, filas, cursor) {
    const t = { ...datos[tabla] };
    filas.forEach((f) => { const k = claveDe[tabla](f); if (!t[k] || Date.parse(f.actualizado) >= Date.parse(t[k].actualizado)) t[k] = f; });
    poner({ ...datos, [tabla]: t, cursor: { ...datos.cursor, [tabla]: cursor ?? datos.cursor?.[tabla] ?? null } }, false);
  },
  limpiarSucios(hechos) {
    const s = { ...datos.sucios };
    Object.entries(hechos).forEach(([k, sello]) => { if (s[k] === sello) delete s[k]; });
    poner({ ...datos, sucios: s }, false);
  },
  /** Al entrar en una cuenta: lo que hubiera sin cuenta pasa a ella; lo de otra persona se retira. */
  adoptar(usuario) {
    if (datos.dueno === usuario) return;
    if (datos.dueno) { poner({ ...vacio(), dueno: usuario }, false); return; }
    const sucios = {};
    Object.keys(claveDe).forEach((t) => Object.entries(datos[t]).forEach(([k, f]) => { sucios[t + '|' + k] = f.actualizado; }));
    poner({ ...datos, dueno: usuario, sucios, cursor: null }, false);
  },
  /** Sustituye todos los datos. Solo para el año de prueba. */
  cargar: (n) => { if (enPrueba) poner(n, false); },
  /** Datos de la dirección antigua. Solo entran si aquí no hay ninguno. */
  traer(n) {
    if (enPrueba || Object.keys(datos.objetivos).length) return false;
    poner({ ...vacio(), objetivos: n.objetivos, apuntes: n.apuntes, reparaciones: n.reparaciones, sucios: n.sucios || {}, dueno: n.dueno || null, cursor: n.cursor || null }, false);
    return true;
  },
  vaciar: () => poner(vacio(), false),
};
export const usarDatos = () => useSyncExternalStore(almacen.suscribir, almacen.estado, almacen.estado);

export const nuevoId = () => crypto.randomUUID();
export const apuntar = (objetivo_id, fecha, valor) => almacen.guardar('apuntes', [{ objetivo_id, fecha, valor: Math.max(0, Math.round(valor * 100) / 100) }]);
export const reparar = (objetivo_id, periodos, coste, hecha) => almacen.guardar('reparaciones', periodos.map((periodo) => ({ objetivo_id, periodo, coste, hecha })));
export const deshacerReparar = (objetivo_id, periodos) => almacen.guardar('reparaciones', periodos.map((p) => ({ ...datos.reparaciones[objetivo_id + '|' + p], borrado: true })));
export const guardarObjetivo = (o) => almacen.guardar('objetivos', [o]);
