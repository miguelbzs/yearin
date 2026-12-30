import { useMemo, useRef, useState } from 'react';
import { Anio, Barra, Boton, Cifra, Racha, Selector } from '../sistema/index.jsx';
import { guardarObjetivo } from '../almacen.js';
import { aDia, diaSemana, indice, periodos, primero, ultimo, valoresEn } from '../motor.js';
import { avanceTexto, CORTOS, frecuencia, letra, mayus, nombrePeriodo } from '../textos.js';
import { Dias } from './Dias.jsx';
import { Formulario } from './Formulario.jsx';
import { Rescate } from './Inicio.jsx';

const VISTAS = [{ valor: 'mes', texto: 'Meses' }, { valor: 'semana', texto: 'Semanas' }, { valor: 'dia', texto: 'Días' }];

export function Detalle({ ficha, hoy, reserva, avisar, onCerrar }) {
  const { o, apuntes, es, racha: r, avance: a, color } = ficha, propia = o.tipo === 'meta' ? 'semana' : o.ritmo;
  // nunca se baja de la unidad en la que se mide
  const vistas = VISTAS.slice(0, { mes: 1, semana: 2, dia: 3 }[propia]);
  const [unidad, setUnidad] = useState(propia), [tramo, setTramo] = useState(null), [edita, setEdita] = useState(false), rejilla = useRef(null);
  const valores = useMemo(() => valoresEn(o, apuntes, unidad), [ficha, unidad]), nombre = useMemo(() => nombrePeriodo(o.anio, unidad), [o.anio, unidad]);
  const i = indice(o.anio, unidad, hoy), abierto = hoy >= primero(o.anio) && hoy <= ultimo(o.anio);
  if (edita) return <Formulario anio={o.anio} hoy={hoy} objetivo={o} onGuardado={() => { setEdita(false); avisar('Cambios guardados'); }} onCancelar={() => setEdita(false)} />;
  return (
    <>
      <div className="detalle-cifra"><div><Cifra valor={Math.floor(a.valor * 100)} sufijo=" %" /><span className="cuerpo yi-suave">{avanceTexto(o, a)}</span></div><Barra valor={a.valor} color={color} etiqueta="Avance" />{o.tipo === 'habito' && a.de > 0 && <p className="nota yi-suave">{mayus(frecuencia(o))}</p>}</div>
      {r?.hueco && <Rescate sinTitulo ficha={ficha} {...{ hoy, reserva, avisar }} />}
      {o.tipo === 'habito' && o.ritmo !== 'dia' && abierto && hoy >= aDia(o.inicio) && <section className="bloque"><h3 className="subtitulo">{o.ritmo === 'semana' ? 'Esta semana' : 'Este mes'}</h3><div style={{ width: '100%', maxWidth: 372 }}><Dias ficha={ficha} indice={indice(o.anio, o.ritmo, hoy)} hoy={hoy} /></div></section>}
      <section ref={rejilla}>
        <Anio unidad={unidad} valores={valores} color={color} hoy={i} hueco={unidad === 'dia' ? diaSemana(primero(o.anio)) : 0} nombre={nombre} reparadas={unidad === o.ritmo ? ficha.reparadas : undefined} cortos={unidad === 'mes' ? CORTOS : undefined} tramo={unidad === o.ritmo ? tramo : null} etiqueta={o.titulo} />
        {vistas.length > 1 && <div className="vista"><Selector etiqueta="Ver por" opciones={vistas} valor={unidad} onCambio={(u) => { setTramo(null); setUnidad(u); }} /></div>}
      </section>
      {r && <Racha r={r} estados={es} hoy={indice(o.anio, o.ritmo, hoy)} unidad={o.ritmo} color={color} pies={(k) => (o.ritmo === 'dia' ? letra(periodos(o.anio, 'dia')[k].ini) : k + 1)} onVer={(t) => { setUnidad(o.ritmo); setTramo(t); rejilla.current.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }} />}
      <div className="fila"><Boton variante="secundario" icono="pencil" onClick={() => setEdita(true)}>Editar</Boton><Boton variante="secundario" icono="trash" mudo onClick={() => { onCerrar(); guardarObjetivo({ ...o, borrado: true }); avisar('Objetivo borrado', () => guardarObjetivo({ ...o, borrado: false })); }}>Borrar</Boton></div>
    </>
  );
}
