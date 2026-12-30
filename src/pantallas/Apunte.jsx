import { useState } from 'react';
import { Boton, BotonIcono, Campo, Cifra, Icono, Paso } from '../sistema/index.jsx';
import { apuntar } from '../almacen.js';
import { aTexto, editable, indice, vecesEn, periodos } from '../motor.js';
import { iconoDe, leerNumero, num, plural } from '../textos.js';

/** Una línea para apuntar un objetivo en un día: casilla, contador o cifra, según lo que pida. */
export function Apunte({ ficha, dia, hoy, onHecho }) {
  const { o, apuntes, es } = ficha, f = aTexto(dia), v = apuntes[f] || 0;
  const [abre, setAbre] = useState(false), [txt, setTxt] = useState(''), [err, setErr] = useState('');
  if (!editable(o, dia, hoy)) return null;
  if (o.tipo === 'meta') {
    const poner = (e) => { e.preventDefault(); const n = leerNumero(txt); if (!(n > 0)) { setErr('Escribe un número mayor que cero.'); return; } const antes = v; apuntar(o.id, f, v + n); setTxt(''); setErr(''); setAbre(false); onHecho(`${num(n)} ${o.unidad || ''}`.trim() + ' más', () => apuntar(o.id, f, antes)); };
    return (
      <li className="apunte">
        <div className="apunte-fila"><span className="apunte-icono"><Icono nombre={iconoDe(o.categoria)} /></span><span className="apunte-texto"><span className="cuerpo-fuerte">{o.titulo}</span><span className="nota yi-suave">{v ? `${num(v)} ${o.unidad || ''} ese día` : `${num(ficha.avance.hechos)} de ${num(o.meta_total)} ${o.unidad || ''}`}</span></span>
          <BotonIcono icono={abre ? 'cerrar' : 'mas'} etiqueta={abre ? 'Cerrar' : `Sumar a ${o.titulo}`} aria-expanded={abre} onClick={() => { setAbre(!abre); setErr(''); }} /></div>
        {abre && <form className="sumar" onSubmit={poner} noValidate><Campo etiqueta="Cuánto sumas" inputMode="decimal" autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} sufijo={o.unidad} error={err} autoComplete="off" /><Boton type="submit" variante="tinta">Sumar</Boton>{v > 0 && <Boton variante="texto" onClick={() => { apuntar(o.id, f, 0); setAbre(false); onHecho('Día vaciado', () => apuntar(o.id, f, v)); }}>Vaciar el día</Boton>}</form>}
      </li>
    );
  }
  const i = indice(o.anio, o.ritmo, dia), veces = vecesEn(o, periodos(o.anio, o.ritmo)[i]);
  if (o.ritmo === 'dia' && veces > 1) return (
    <li className="apunte"><div className="apunte-fila"><span className="apunte-icono"><Icono nombre={iconoDe(o.categoria)} /></span><span className="apunte-texto"><span className="cuerpo-fuerte">{o.titulo}</span><span className="nota yi-suave">{v >= veces ? 'Cumplido' : `${plural(veces - v, 'vez', 'veces')} más`}</span></span>
      <span className="mini-contador"><BotonIcono icono="menos" etiqueta="Quitar una" disabled={!v} onClick={() => apuntar(o.id, f, v - 1)} /><Cifra className="cifra-menor" valor={v} /><BotonIcono icono="mas" etiqueta="Sumar una" onClick={() => { apuntar(o.id, f, v + 1); if (v + 1 === veces) onHecho(); }} /></span></div></li>
  );
  const e = es[i], meta = o.ritmo === 'dia' ? null : `${e?.n ?? 0} de ${plural(veces, 'día', 'días')}`;
  return <li className="apunte"><Paso hecho={v > 0} meta={meta} onCambio={(x) => { apuntar(o.id, f, x ? 1 : 0); if (x) onHecho(); }}>{o.titulo}</Paso></li>;
}
