import { sonar } from '../sistema/index.jsx';
import { aDia, aTexto, diaSemana, editable, periodos } from '../motor.js';
import { apuntar } from '../almacen.js';
import { fechaLarga, LETRAS } from '../textos.js';

/** Los días de un periodo en filas de lunes a domingo. Se pueden tocar los que aún admiten cambios. */
export function Dias({ ficha, indice, unidad = ficha.o.ritmo, hoy, fijo }) {
  const { o, apuntes, color } = ficha, p = periodos(o.anio, unidad)[indice];
  if (!p) return null;
  const dias = Array.from({ length: p.fin - p.ini + 1 }, (_, k) => p.ini + k), v = (d) => apuntes[aTexto(d)] || 0;
  return (
    <div className="dias" data-color={color} role="group" aria-label={`Días de ${o.titulo}`}>
      {LETRAS.map((l) => <span key={l} className="nota yi-suave" aria-hidden="true">{l}</span>)}
      {dias.map((d, k) => {
        const puede = !fijo && editable(o, d, hoy), hecho = v(d) > 0, col = k === 0 ? { gridColumnStart: diaSemana(d) + 1 } : undefined;
        return <button key={d} type="button" className="dia etiqueta" style={col} disabled={!puede} data-hecho={hecho || undefined} data-hoy={d === hoy || undefined} data-futuro={d > hoy || d < aDia(o.inicio) || undefined} aria-pressed={hecho} aria-label={`${fechaLarga(d)}: ${hecho ? 'hecho' : d > hoy ? 'por llegar' : 'sin datos'}`}
          onClick={() => { sonar(hecho ? 'deshacer' : 'paso'); apuntar(o.id, aTexto(d), hecho ? 0 : 1); }}><i /><span>{+aTexto(d).slice(8)}</span></button>;
      })}
    </div>
  );
}
