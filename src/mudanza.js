/** Recoge los datos que trae la dirección antigua (ver mudanza/worker.js). Solo si aquí aún no hay nada: nunca pisa lo que ya existe. */
import { almacen } from './almacen.js';

const esTabla = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export async function recibirMudanza() {
  const m = /^#mudanza=([\w-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const d = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    if (['objetivos', 'apuntes', 'reparaciones'].every((t) => esTabla(d[t]) && Object.values(d[t]).every(esTabla))) almacen.traer(d);
  } catch { /* enlace cortado: la app empieza como siempre y los datos siguen en la dirección antigua */ }
}
