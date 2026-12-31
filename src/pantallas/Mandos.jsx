import { useEffect, useRef, useState } from 'react';
import { Boton, BotonIcono, Selector } from '../sistema/index.jsx';
import { aTexto, primero } from '../motor.js';
import { ANIO, DESDE, HASTA, propios, prueba, usarPrueba } from '../prueba.js';
import { fechaLarga, mayus } from '../textos.js';

const semana = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' });
/** La barra que mueve la fecha en el año de prueba. */
export function Mandos() {
  const { hoy, perfil, origen } = usarPrueba(), [abre, setAbre] = useState(false), [anda, setAnda] = useState(false), caja = useRef(null), [mios] = useState(propios);
  useEffect(() => {
    if (!anda) return;
    if (hoy >= HASTA - 2) { setAnda(false); return; }
    const t = setTimeout(() => prueba.ir(Math.min(HASTA - 2, hoy + 7)), 420);
    return () => clearTimeout(t);
  }, [anda, hoy]);
  useEffect(() => { const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--mandos', caja.current.offsetHeight + 'px')); ro.observe(caja.current); return () => ro.disconnect(); }, []);
  const ir = (n) => { setAnda(false); prueba.ir(n); };
  const f = aTexto(hoy), p = (hoy - DESDE) / (HASTA - DESDE);
  return (
    <aside className="mandos" ref={caja} aria-label="Año de prueba">
      <div className="mandos-dentro">
        <div className="mandos-alto"><p aria-live={anda ? 'off' : 'polite'}><span className="nota">Año de prueba</span><span className="subtitulo">{mayus(semana.format(hoy * 864e5))}, {fechaLarga(hoy)}{+f.slice(0, 4) !== ANIO && ` de ${f.slice(0, 4)}`}</span></p>
          <BotonIcono icono={abre ? 'cerrar' : 'settings'} etiqueta={abre ? 'Cerrar opciones' : 'Opciones de la prueba'} aria-expanded={abre} onClick={() => setAbre(!abre)} /></div>
        <span className="yi-desliza"><i style={{ width: `calc(28px + (100% - 28px) * ${p})` }} /><b style={{ left: `calc((100% - 28px) * ${p})` }} /><input type="range" min={DESDE} max={HASTA} value={hoy} aria-label="Fecha" aria-valuetext={fechaLarga(hoy)} onChange={(e) => ir(+e.target.value)} /></span>
        <div className="mandos-botones">
          <Boton variante="secundario" aria-label="Un día atrás" disabled={hoy <= DESDE} onClick={() => ir(hoy - 1)}>−1 día</Boton>
          <Boton variante="secundario" aria-label="Un día adelante" disabled={hoy >= HASTA} onClick={() => ir(hoy + 1)}>+1 día</Boton>
          <Boton variante="secundario" aria-label="Una semana adelante" disabled={hoy >= HASTA} onClick={() => ir(hoy + 7)}>+7</Boton>
          <Boton onClick={() => { if (!anda && hoy >= HASTA - 2) prueba.ir(primero(ANIO)); setAnda(!anda); }}>{anda ? 'Parar' : 'Ver el año'}</Boton>
        </div>
        {abre && <div className="mandos-opciones">
          <div className="bloque"><span className="etiqueta">Constancia</span><Selector etiqueta="Constancia" opciones={[{ valor: 'constante', texto: 'Alta' }, { valor: 'normal', texto: 'Normal' }, { valor: 'irregular', texto: 'Baja' }]} valor={perfil} onCambio={(x) => prueba.empezar({ perfil: x })} /></div>
          {mios && <div className="bloque"><span className="etiqueta">Objetivos</span><Selector etiqueta="Objetivos" opciones={[{ valor: 'ejemplo', texto: 'De ejemplo' }, { valor: 'mios', texto: 'Los míos' }]} valor={origen} onCambio={(x) => prueba.empezar({ origen: x })} /></div>}
          <p className="nota">Los días pasados se inventan. Puedes tocar todo: nada se guarda ni cambia tus datos. Si vuelves atrás, se borra lo que hayas apuntado después.</p>
          <div className="fila"><Boton variante="secundario" onClick={() => prueba.empezar()}>Deshacer mis cambios</Boton><Boton variante="secundario" onClick={() => location.assign(import.meta.env.BASE_URL)}>Salir</Boton></div>
        </div>}
      </div>
    </aside>
  );
}
