import { useMemo, useRef, useState } from 'react';
import { Anio, Boton, Cifra, sonar } from '../sistema/index.jsx';
import { hayCuentas, usarCuenta } from '../cuenta.js';
import { periodos, primero } from '../motor.js';
import { Logo } from '../Logo.jsx';
import { Ajustes } from './Ajustes.jsx';
import { Reserva } from './Inicio.jsx';

const azar = (i, k) => { const x = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return x - Math.floor(x); };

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

/** Una racha con un hueco, contada en tres pasos: una frase y un botón en cada uno. */
const PASOS = [
  { dias: 12, quedan: 3, texto: 'Llevabas 12 días leyendo, pero ayer se te pasó. Tienes 3 restablecimientos.', boton: 'Usar uno para ayer' },
  { dias: 12, quedan: 2, texto: 'La racha sigue viva. Ayer no cuenta como leído, pero ya no la corta. Te quedan 2.', boton: 'Marcar hoy como leído' },
  { dias: 13, quedan: 2, texto: 'Hoy has leído: ya son 13 días.', boton: 'Ver otra vez' },
];
const DIAS = ['J', 'V', 'S', 'D', 'L', 'Ayer', 'Hoy'];
function Demo() {
  const [n, setN] = useState(0), p = PASOS[n], hecho = (i) => i < 5 || (i === 6 && n === 2), une = (i) => i < 4 || (i < 6 && n === 2) || (i === 4 && n > 0);
  const seguir = () => { sonar(n === 0 ? 'completar' : n === 1 ? 'racha' : 'deshacer', { largo: 6 }); setN((n + 1) % 3); };
  return (
    <div className="demo" data-color="rojo">
      <div className="demo-alto"><div><h3 className="subtitulo">Ejemplo: leer cada día</h3><p className="demo-cifra"><Cifra valor={p.dias} /><span className="etiqueta yi-suave">días seguidos</span></p></div><Reserva n={p.quedan} /></div>
      <div role="img" aria-label={`Últimos 7 días. Ayer: ${n ? 'restablecido' : 'sin leer'}. Hoy: ${n === 2 ? 'leído' : 'sin marcar'}.`}>
        <div className="yi-cadena" style={{ '--n': 7 }}>{DIAS.map((d, i) => <span key={d} className="yi-eslabon" data-hecho={hecho(i) || undefined} style={{ '--k': i }}><i /><u style={i === 4 && n === 1 ? { width: 'calc(150% + 6px)' } : undefined} data-une={une(i) ? (i < 4 ? 'lleno' : 'fino') : undefined} /></span>)}</div>
        <div className="yi-cadena-pie nota" style={{ '--n': 7 }}>{DIAS.map((d, i) => <span key={d} data-hoy={i > 4 || undefined}>{d}</span>)}</div>
      </div>
      <div className="demo-pie"><p className="cuerpo" aria-live="polite"><span key={n}>{p.texto}</span></p><Boton mudo variante={n === 2 ? 'secundario' : 'tinta'} onClick={seguir}>{p.boton}</Boton></div>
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
        <h1 className="lema">Tu año, casilla a&nbsp;casilla.</h1>
        <div className="entradilla"><p className="cuerpo">Elige tus objetivos, apunta lo que haces y mira cómo se llena {anio}.</p><Boton onClick={onEmpezar}>{accion}</Boton></div>
      </header>
      <section>
        <h2 className="titular">Cada objetivo, a su ritmo</h2>
        <p className="cuerpo yi-suave regla">Cada casilla es un día, una semana o un mes, según lo que te propongas. También puedes fijar una cifra, como correr 600 km.</p>
        <ul className="ritmos">{RITMOS.map((x) => <Ritmo key={x.unidad} anio={anio} {...x} />)}</ul>
      </section>
      <section>
        <h2 className="titular">Un mal día no borra los buenos</h2>
        <p className="cuerpo yi-suave regla">Si un día se te pasa, usas un restablecimiento y la racha no se corta. Empiezas con 3 y ganas 2 cada mes.</p>
        <Demo />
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
