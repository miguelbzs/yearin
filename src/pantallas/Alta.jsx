import { useRef, useState } from 'react';
import { Boton, BotonIcono, Icono, TextoRevelado } from '../sistema/index.jsx';
import { guardarObjetivo } from '../almacen.js';
import { hayCuentas, usarCuenta } from '../cuenta.js';
import { RECOMENDADOS } from '../motor.js';
import { frecuencia, iconoDe } from '../textos.js';
import { Logo } from '../Logo.jsx';
import { Formulario } from './Formulario.jsx';
import { Ajustes } from './Ajustes.jsx';

function consejo(fichas) {
  const n = fichas.length, distintas = new Set(fichas.map((f) => f.o.categoria)).size;
  if (n > RECOMENDADOS) return `Llevas ${n}. Puedes seguir, aunque con tres suele ser más fácil no soltar ninguno.`;
  if (n > 1 && distintas === 1) return 'Son de la misma categoría. Repartirlos ayuda a que no compitan entre sí.';
  if (n === RECOMENDADOS) return 'Tres es un buen punto de partida.';
  return 'Para empezar, tres propósitos de categorías distintas. Puedes añadir los que quieras.';
}
export function Alta({ anio, hoy, fichas, otros, avisar, onListo, onTocar, onVolver, onBienvenida }) {
  const [abierto, setAbierto] = useState(!fichas.length), [ajustes, setAjustes] = useState(false), cuenta = usarCuenta(), boton = useRef(null), lista = useRef(null);
  const quitar = (o) => { guardarObjetivo({ ...o, borrado: true }); avisar('Objetivo quitado', () => guardarObjetivo({ ...o, borrado: false })); if (fichas.length === 1) setAbierto(true); };
  return (
    <main className="pagina alta">
      <header>
        <div className="barra-alta"><button type="button" className="logo-boton" aria-label="yearin, ver la bienvenida" onClick={onBienvenida}><Logo /></button>{hayCuentas && !cuenta.usuario && <button ref={boton} type="button" className="enlace etiqueta" onClick={() => setAjustes(true)}>Ya tengo cuenta</button>}{otros.length > 0 && <button type="button" className="enlace etiqueta" onClick={() => onVolver(otros.at(-1))}>Volver a {otros.at(-1)}</button>}</div>
        <TextoRevelado como="h1" className="anio">{String(anio)}</TextoRevelado>
        <p className="titulo entrada">¿Qué quieres que ocurra este año?</p>
        <p className="cuerpo yi-suave" aria-live="polite">{consejo(fichas)}</p>
      </header>
      {fichas.length > 0 && <ul className="elegidos" ref={lista}>{fichas.map(({ o }) => (
        <li key={o.id}><span className="ficha-icono"><Icono nombre={iconoDe(o.categoria)} /></span><span className="elegido-texto"><span className="subtitulo">{o.titulo}</span><span className="nota yi-suave">{frecuencia(o)}</span></span><BotonIcono icono="cerrar" etiqueta={`Quitar ${o.titulo}`} onClick={() => quitar(o)} /></li>
      ))}</ul>}
      {abierto
        ? <section className="tarjeta"><Formulario key={fichas.length} anio={anio} hoy={hoy} orden={Date.now()} onGuardado={() => { onTocar(); setAbierto(false); requestAnimationFrame(() => lista.current?.scrollIntoView({ block: 'center' })); }} onCancelar={fichas.length ? () => setAbierto(false) : undefined} /></section>
        : <div className="fila"><Boton onClick={onListo}>Empezar el año</Boton><Boton variante="secundario" icono="mas" onClick={() => setAbierto(true)}>Añadir otro</Boton></div>}
      <Ajustes abierto={ajustes} onCerrar={() => setAjustes(false)} origen={boton} avisar={avisar} />
    </main>
  );
}
