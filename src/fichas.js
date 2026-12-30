import { useEffect, useMemo, useState } from 'react';
import { enPrueba, usarDatos } from './almacen.js';
import { usarPrueba } from './prueba.js';
import * as M from './motor.js';
import { COLORES } from './textos.js';

/** Hoy, en el calendario de la persona. Se actualiza si la app se queda abierta y cambia el día. */
export const usarHoy = enPrueba ? () => usarPrueba().hoy : usarHoyReal;
function usarHoyReal() {
  const [hoy, setHoy] = useState(() => M.diaDe());
  useEffect(() => {
    const ver = () => setHoy(M.diaDe()), t = setInterval(ver, 30000);
    document.addEventListener('visibilitychange', ver);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ver); };
  }, []);
  return hoy;
}
/** Junta cada objetivo del año con sus apuntes, estados, racha y avance. */
export function usarAnio(anio, hoy) {
  const d = usarDatos();
  return useMemo(() => {
    const vivos = Object.values(d.objetivos).filter((o) => !o.borrado);
    const lista = vivos.filter((o) => o.anio === anio).sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : 1));
    const ap = {}, rep = {}, reparaciones = [];
    Object.values(d.apuntes).forEach((a) => { if (!a.borrado) (ap[a.objetivo_id] ??= {})[a.fecha] = a.valor; });
    const ids = new Set(lista.map((o) => o.id));
    Object.values(d.reparaciones).forEach((r) => { if (r.borrado || !ids.has(r.objetivo_id)) return; (rep[r.objetivo_id] ??= new Set()).add(r.periodo); reparaciones.push(r); });
    const fichas = lista.map((o, i) => {
      const apuntes = ap[o.id] || {}, habito = o.tipo === 'habito', es = habito ? M.estados(o, apuntes, rep[o.id], hoy) : [];
      return { o, apuntes, es, racha: habito && o.ritmo !== 'mes' ? M.racha(o, es, hoy) : null, avance: M.avance(o, apuntes, es), color: COLORES[i % 3], reparadas: new Set(es.flatMap((e, k) => (e.estado === 'reparado' ? [k] : []))) };
    });
    return { fichas, anios: [...new Set(vivos.map((o) => o.anio))].sort(), reserva: M.reserva(anio, fichas, reparaciones, hoy) };
  }, [d, anio, hoy]);
}
