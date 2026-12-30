import { useMemo, useRef, useState } from 'react';
import { Anio, Boton, BotonIcono, celebrar, Cifra, Icono, Panel, RachaCorta, Selector, TextoRevelado } from '../sistema/index.jsx';
import { apuntar, deshacerReparar, reparar } from '../almacen.js';
import { aDia, aTexto, cabe, diaSemana, indice, juntar, periodos, primero, TOPE, ultimo, valoresEn } from '../motor.js';
import { avanceTexto, CORTOS, fechaLarga, frecuencia, iconoDe, mayus, nombrePeriodo, num, plural, tramoFechas } from '../textos.js';
import { Logo } from '../Logo.jsx';
import { Ajustes } from './Ajustes.jsx';
import { Apunte } from './Apunte.jsx';
import { Detalle } from './Detalle.jsx';
import { Dias } from './Dias.jsx';
import { Formulario } from './Formulario.jsx';

const UNIDADES = [{ valor: 'mes', texto: 'Meses' }, { valor: 'semana', texto: 'Semanas' }, { valor: 'dia', texto: 'Días' }];
const MEDIDA = { dia: 'por días', semana: 'por semanas', mes: 'por meses' };

function cuentaDias(anio, hoy) {
  const a = primero(anio), z = ultimo(anio);
  if (hoy < a) return a - hoy === 1 ? 'Empieza mañana.' : `Empieza dentro de ${a - hoy} días.`;
  if (hoy > z) return 'Año completo.';
  const q = z - hoy;
  return `${hoy === a ? 'Va 1 día' : `Van ${hoy - a + 1} días`}. ${q === 0 ? 'Es el último.' : q === 1 ? 'Queda 1.' : `Quedan ${q}.`}`;
}
export function Reserva({ n }) {
  return <span className="reserva etiqueta"><span className="reserva-celdas" aria-hidden="true">{Array.from({ length: TOPE }, (_, i) => <i key={i} data-si={i < n || undefined} />)}</span>{plural(n, 'restablecimiento', 'restablecimientos')}</span>;
}

/** Ofrece salvar un hueco. Primero pregunta si solo faltó apuntarlo, que es gratis. */
export function Rescate({ ficha, hoy, reserva, avisar, sinTitulo }) {
  const { o, racha: r } = ficha, h = r.hueco, hoyT = aTexto(hoy);
  const dias = h.periodos.map((p) => fechaLarga(aDia(p))), cuando = o.ritmo === 'semana' ? 'La semana pasada' : h.incluyeAyer && dias.length === 1 ? 'Ayer' : dias.length === 1 ? 'El ' + dias[0] : mayus(tramoFechas(aDia(h.periodos[0]), aDia(h.periodos.at(-1))));
  const racha = `Llevas ${r.actual} ${o.ritmo === 'dia' ? (r.actual === 1 ? 'día' : 'días') : r.actual === 1 ? 'semana' : 'semanas'}.`, alcanza = reserva >= h.coste;
  return (
    <section className="rescate" aria-label={`Hueco en ${o.titulo}`}>
      <div>{!sinTitulo && <h3 className="subtitulo">{o.titulo}</h3>}<p className="cuerpo">{cuando} {o.ritmo === 'semana' ? 'se quedó corta' : dias.length > 1 ? 'no hay datos' : 'quedó sin completar'}. {racha} {alcanza ? `Puedes conservar la racha con ${plural(h.coste, 'restablecimiento', 'restablecimientos')}; tienes ${reserva}.` : `Conservar la racha cuesta ${h.coste} y tienes ${reserva}.`}</p></div>
      <div className="fila">
        {alcanza && <Boton variante="tinta" mudo onClick={() => { reparar(o.id, h.periodos, h.unitario, hoyT); avisar('Racha a salvo', () => deshacerReparar(o.id, h.periodos)); }}>Restablecer</Boton>}
        {h.incluyeAyer && <Boton variante="secundario" onClick={() => { const f = aTexto(hoy - 1), antes = ficha.apuntes[f] || 0; apuntar(o.id, f, o.versiones.at(-1).veces); avisar('Ayer, apuntado', () => apuntar(o.id, f, antes)); }}>Ayer sí lo hice</Boton>}
      </div>
    </section>
  );
}

function Tarjeta({ ficha, hoy, onAbrir, refe }) {
  const { o, avance: a, racha: r, color } = ficha, unidad = o.tipo === 'meta' ? 'semana' : o.ritmo;
  const valores = useMemo(() => valoresEn(o, ficha.apuntes, unidad), [ficha]);
  return (
    <button type="button" className="tarjeta-objetivo" onClick={onAbrir} ref={refe}>
      <span className="tarjeta-alto"><Icono nombre={iconoDe(o.categoria)} tam={24} /><span className="subtitulo">{o.titulo}</span><Icono nombre="chevron-right" /></span>
      <Anio unidad={unidad} valores={valores} color={color} hoy={indice(o.anio, unidad, hoy)} reparadas={ficha.reparadas} estatico etiqueta={`${o.titulo}, ${MEDIDA[unidad]}`} />
      <span className="tarjeta-pie"><Cifra className="cifra-menor" valor={Math.floor(a.valor * 100)} sufijo=" %" /><span className="nota yi-suave">{avanceTexto(o, a)}</span></span>
      {r && r.actual > 0 && <RachaCorta {...r} unidad={o.ritmo} color={color} />}
    </button>
  );
}

function Periodo({ unidad, i, anio, fichas, hoy, onCerrar }) {
  return (
    <section className="tarjeta periodo" aria-label="Detalle de la celda">
      <div className="periodo-alto"><h2 className="subtitulo">{nombrePeriodo(anio, unidad)(i)}</h2><BotonIcono icono="cerrar" etiqueta="Cerrar" onClick={onCerrar} /></div>
      <ul>{fichas.map((f) => {
        const { o, apuntes, es } = f, p = periodos(anio, unidad)[i];
        let t = 0, n = 0; for (let d = p.ini; d <= p.fin; d++) { const v = apuntes[aTexto(d)] || 0; t += v; if (v > 0) n++; }
        const propio = o.tipo === 'habito' && o.ritmo === unidad ? es[i]?.estado : null;
        const txt = p.fin < aDia(o.inicio) ? 'Antes de empezar' : p.ini > hoy ? 'Por llegar' : o.tipo === 'meta' ? `${num(Math.round(t * 100) / 100)} ${o.unidad || ''}` : propio === 'reparado' ? 'Restablecido' : unidad === 'dia' ? (propio === 'hecho' ? 'Hecho' : t ? `${num(t)} de ${es[i].veces}` : 'Sin datos') : n ? plural(n, 'día', 'días') : 'Sin datos';
        return <li key={o.id}><span className="periodo-linea"><span className="etiqueta">{o.titulo}</span><span className="etiqueta yi-suave">{txt}</span></span>{unidad === 'semana' && p.ini <= hoy && <Dias ficha={f} indice={i} unidad="semana" hoy={hoy} fijo />}</li>;
      })}</ul>
    </section>
  );
}

export function Inicio({ anio, hoy, fichas, anios, reserva, avisar, onAnio, onBienvenida }) {
  const finas = ['dia', 'semana', 'mes'].find((u) => fichas.some((f) => cabe(f.o, u))) || 'mes';
  const [unidad, setUnidad] = useState(finas === 'dia' ? 'semana' : finas), [celda, setCelda] = useState(null), [cual, setCual] = useState('hoy');
  const [abierto, setAbierto] = useState(null), [nuevo, setNuevo] = useState(false), [ajustes, setAjustes] = useState(false);
  const refs = useRef({}), refNuevo = useRef(null), refAjustes = useRef(null), refHoy = useRef(null);
  const visibles = fichas.filter((f) => cabe(f.o, unidad)), fuera = fichas.length - visibles.length;
  const valores = useMemo(() => (visibles.length ? juntar(visibles.map((f) => valoresEn(f.o, f.apuntes, unidad))) : periodos(anio, unidad).map(() => null)), [fichas, unidad]);
  const nombre = useMemo(() => nombrePeriodo(anio, unidad), [anio, unidad]);
  const empezado = hoy >= primero(anio), acabado = hoy > ultimo(anio), dia = cual === 'hoy' ? hoy : hoy - 1;
  const rescates = fichas.filter((f) => f.racha?.hueco);
  const cambiar = (u) => { setCelda(null); setUnidad(u); };
  const hecho = (texto, deshacer) => { if (texto) avisar(texto, deshacer); else setTimeout(() => ultimaRef.current(), 0); };
  // al completar todos los hábitos diarios de hoy, se celebra
  const ultimaRef = useRef(() => {});
  ultimaRef.current = () => { const di = fichas.filter((f) => f.o.ritmo === 'dia' && aDia(f.o.inicio) <= dia); if (di.length && di.every((f) => f.es[indice(anio, 'dia', dia)]?.estado === 'hecho')) { celebrar(refHoy.current); avisar('Día completado'); } };
  const sig = +aTexto(hoy).slice(0, 4) + 1, prepara = !anios.includes(sig) && aTexto(hoy).slice(5) >= '12-15' && anio === sig - 1;
  const actual = fichas.find((f) => f.o.id === abierto), ult = useRef(null); if (actual) ult.current = actual;
  const otroAnio = anios.length > 1 || (acabado && !anios.includes(sig - 1));
  return (
    <main className="pagina">
      <header className="cabecera">
        <div><TextoRevelado como="h1" className="anio">{String(anio)}</TextoRevelado><p className="cuerpo yi-suave">{cuentaDias(anio, hoy)}</p></div>
        <div className="fila"><span ref={refAjustes}><BotonIcono icono="settings" etiqueta="Ajustes" mudo onClick={() => setAjustes(true)} /></span></div>
      </header>

      <section aria-label="El año">
        <Anio unidad={unidad} valores={valores} hoy={indice(anio, unidad, hoy)} hueco={unidad === 'dia' ? diaSemana(primero(anio)) : 0} nombre={nombre} cortos={unidad === 'mes' ? CORTOS : undefined} elegida={celda} onElegir={(i) => setCelda(i === celda ? null : i)} etiqueta={`${anio}, ${MEDIDA[unidad]}`} />
        <div className="vista"><Selector etiqueta="Ver el año por" opciones={UNIDADES} valor={unidad} onCambio={cambiar} />
          {fuera > 0 && <p className="nota yi-suave">{visibles.length === 0 ? 'Ningún objetivo se mide por este periodo. Prueba con uno más largo.' : `${fuera === 1 ? '1 objetivo no se ve aquí: se mide' : `${fuera} objetivos no se ven aquí: se miden`} por periodos más largos.`}</p>}</div>
        {celda != null && visibles.length > 0 && <Periodo {...{ unidad, anio, hoy }} i={celda} fichas={visibles} onCerrar={() => setCelda(null)} />}
      </section>

      {empezado && !acabado && (
        <section ref={refHoy}>
          <div className="titulo-seccion"><h2 className="titulo">{cual === 'hoy' ? 'Hoy' : 'Ayer'}</h2>{hoy > primero(anio) && <Selector etiqueta="Día que apuntas" opciones={[{ valor: 'ayer', texto: 'Ayer' }, { valor: 'hoy', texto: 'Hoy' }]} valor={cual} onCambio={setCual} />}</div>
          <ul className="apuntes">{fichas.map((f) => <Apunte key={f.o.id + dia} ficha={f} dia={dia} hoy={hoy} onHecho={hecho} />)}{fichas.every((f) => aDia(f.o.inicio) > dia) && <li className="apunte cuerpo yi-suave">Aún no habías empezado.</li>}</ul>
        </section>
      )}
      {rescates.length > 0 && <div className="rescates">{rescates.map((f) => <Rescate key={f.o.id} ficha={f} {...{ hoy, reserva, avisar }} />)}</div>}

      <section>
        <div className="titulo-seccion"><h2 className="titulo">Objetivos</h2>{fichas.some((f) => f.racha) && <Reserva n={reserva} />}</div>
        <div className="lista">{fichas.map((f) => <Tarjeta key={f.o.id} ficha={f} hoy={hoy} refe={(e) => { refs.current[f.o.id] = { current: e }; }} onAbrir={() => setAbierto(f.o.id)} />)}</div>
        <div className="fila" style={{ marginTop: 'var(--e-5)' }}>
          {!acabado && <span ref={refNuevo}><Boton variante="secundario" icono="mas" mudo onClick={() => setNuevo(true)}>Añadir objetivo</Boton></span>}
          {prepara && <Boton variante="secundario" onClick={() => onAnio(sig)}>Preparar {sig}</Boton>}
          {otroAnio && anios.filter((a) => a !== anio).map((a) => <Boton key={a} variante="secundario" onClick={() => onAnio(a)}>Ver {a}</Boton>)}
          {acabado && !anios.includes(sig - 1) && <Boton onClick={() => onAnio(sig - 1)}>Empezar {sig - 1}</Boton>}
        </div>
      </section>

      <footer><button type="button" className="logo-boton" aria-label="yearin, ver la bienvenida" onClick={onBienvenida}><Logo /></button></footer>

      <Panel abierto={!!actual} onCerrar={() => setAbierto(null)} origen={refs.current[ult.current?.o.id]} titulo={ult.current?.o.titulo || ''}>
        {ult.current && <Detalle key={ult.current.o.id} ficha={ult.current} {...{ hoy, reserva, avisar }} onCerrar={() => setAbierto(null)} />}
      </Panel>
      <Panel abierto={nuevo} onCerrar={() => setNuevo(false)} origen={refNuevo} titulo="Nuevo objetivo"><Formulario anio={anio} hoy={hoy} orden={Date.now()} onGuardado={(o) => { setNuevo(false); avisar(`Añadido: ${frecuencia(o).toLowerCase()}`); }} /></Panel>
      <Ajustes abierto={ajustes} onCerrar={() => setAjustes(false)} origen={refAjustes} avisar={avisar} />
    </main>
  );
}
