import { useEffect, useMemo, useRef, useState } from 'react';
import { Anio, Boton, Paso, Racha } from '../sistema/index.jsx';
import { hayCuentas, usarCuenta } from '../cuenta.js';
import { aTexto, estados, periodos, primero, racha, reserva } from '../motor.js';
import { Logo } from '../Logo.jsx';
import { fechaLarga, letra, nombrePeriodo } from '../textos.js';
import { Ajustes } from './Ajustes.jsx';
import { Reserva } from './Inicio.jsx';

const azar = (i, k) => { const x = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return x - Math.floor(x); };
const LLENAS = [1, 1, 0.7, 1, 0.4, 0.85, 1, 1, 0, 0.7, 1, 0.55, 1, 1, 0.85, 1, 0.7, 1, 1];

function Cuadricula({ anio }) {
  const [v, setV] = useState(() => Array(52).fill(0)), nombre = useMemo(() => nombrePeriodo(anio, 'semana'), [anio]);
  useEffect(() => { const t = setTimeout(() => setV((a) => a.map((x, i) => x || LLENAS[i] || 0)), 1100); return () => clearTimeout(t); }, []);
  return <Anio unidad="semana" valores={v} hoy={52} lee={LLENAS.length - 1} nombre={nombre} etiqueta={`${anio}, por semanas. Ejemplo`} onElegir={(i) => setV((a) => a.map((x, k) => (k === i ? (x >= 1 ? 0 : 1) : x)))} />;
}

const RITMOS = [
  { unidad: 'dia', color: 'rojo', titulo: 'Leer 20 páginas', texto: 'Cada día' },
  { unidad: 'semana', color: 'azul', titulo: 'Ir al gimnasio', texto: '3 días por semana' },
  { unidad: 'mes', color: 'tinta', titulo: 'Llamar a los abuelos', texto: '2 días al mes' },
];
function Ritmo({ anio, unidad, color, titulo, texto }) {
  const n = periodos(anio, unidad).length, hoy = Math.floor(n * 0.62);
  const valores = useMemo(() => Array.from({ length: n }, (_, i) => (i > hoy ? 0 : azar(i, 3) > 0.16 ? 1 : unidad === 'dia' ? 0 : 0.5)), [n]);
  return <li><div><h3 className="subtitulo">{titulo}</h3><p className="cuerpo yi-suave">{texto}</p></div><Anio unidad={unidad} valores={valores} hoy={hoy} color={color} estatico etiqueta={`Ejemplo: ${titulo.toLowerCase()}, ${texto.toLowerCase()}`} /></li>;
}

/** Un hueco de ejemplo que se puede salvar. Usa las mismas reglas que la app. */
function Demo({ anio }) {
  const [salvada, setSalvada] = useState(false), [hecho, setHecho] = useState(false);
  const a = primero(anio), hoy = a + 19, ayer = aTexto(hoy - 1), inicio = aTexto(a);
  const o = { tipo: 'habito', anio, ritmo: 'dia', inicio, versiones: [{ desde: inicio, veces: 1 }] };
  const apuntes = { ...(hecho && { [aTexto(hoy)]: 1 }) }; for (let d = hoy - 13; d < hoy - 1; d++) apuntes[aTexto(d)] = 1;
  const es = estados(o, apuntes, new Set(salvada ? [ayer] : []), hoy), r = racha(o, es, hoy);
  const quedan = reserva(anio, [{ o, es }], salvada ? [{ hecha: aTexto(hoy), coste: 1 }] : [], hoy);
  return (
    <div className="demo">
      <Racha r={r} estados={es} hoy={19} pies={(k) => letra(a + k)} />
      <div className="demo-mandos">
        <Paso hecho={hecho} onCambio={setHecho}>Leer 20 páginas hoy</Paso>
        <div className="fila"><Reserva n={quedan} />{salvada ? <Boton variante="secundario" onClick={() => { setSalvada(false); setHecho(false); }}>Repetir</Boton> : <Boton variante="tinta" mudo onClick={() => setSalvada(true)}>Restablecer el {fechaLarga(hoy - 1)}</Boton>}</div>
      </div>
    </div>
  );
}

function cierre(anio, hoy) {
  const q = primero(anio) - hoy;
  return q > 1 ? `Quedan ${q} días para ${anio}.` : q === 1 ? `${anio} empieza mañana.` : q === 0 ? `${anio} empieza hoy.` : `${anio} ya está en marcha.`;
}
export function Bienvenida({ anio, hoy, dentro, avisar, onEmpezar }) {
  const cuenta = usarCuenta(), [ajustes, setAjustes] = useState(false), boton = useRef(null), accion = dentro ? 'Ir a mi año' : 'Elegir mis objetivos';
  return (
    <main className="pagina bienvenida">
      <header>
        <div className="barra-alta"><Logo />{hayCuentas && !cuenta.usuario && !dentro && <button ref={boton} type="button" className="enlace etiqueta" onClick={() => setAjustes(true)}>Ya tengo cuenta</button>}</div>
        <h1 className="lema">Un año son 52&nbsp;casillas.</h1>
        <div className="entradilla"><p className="cuerpo">Elige tus objetivos, apunta lo que haces y mira cómo se llena {anio}. Prueba: toca una casilla.</p><Boton onClick={onEmpezar}>{accion}</Boton></div>
      </header>
      <section aria-label="Cuadrícula de ejemplo"><Cuadricula anio={anio} /></section>
      <section>
        <h2 className="titular">Cada objetivo, a su ritmo</h2>
        <p className="cuerpo yi-suave regla">Tú decides si se mide por días, semanas o meses. También puedes fijar una cifra, como correr 600 km.</p>
        <ul className="ritmos">{RITMOS.map((x) => <Ritmo key={x.unidad} anio={anio} {...x} />)}</ul>
      </section>
      <section>
        <h2 className="titular">Un mal día no borra los buenos</h2>
        <p className="cuerpo yi-suave regla">Empiezas con 3 restablecimientos para salvar una racha. Este ejemplo tiene un hueco: arréglalo.</p>
        <Demo anio={anio} />
      </section>
      <section className="cierre">
        <h2 className="titular">{cierre(anio, hoy)}</h2>
        <p className="cuerpo yi-suave regla">yearin es gratis y funciona sin conexión. Puedes empezar sin cuenta e instalarla en el móvil.</p>
        <Boton onClick={onEmpezar}>{accion}</Boton>
      </section>
      <Ajustes abierto={ajustes} onCerrar={() => setAjustes(false)} origen={boton} avisar={avisar} />
    </main>
  );
}
