import { useEffect, useRef, useState } from 'react';
import { almacen, enPrueba, usarDatos } from './almacen.js';
import { usarCuenta } from './cuenta.js';
import { usarAnio, usarHoy } from './fichas.js';
import { anioInicial } from './motor.js';
import { Aviso } from './sistema/index.jsx';
import { Bienvenida } from './pantallas/Bienvenida.jsx';
import { Alta } from './pantallas/Alta.jsx';
import { Mandos } from './pantallas/Mandos.jsx';
import { Inicio } from './pantallas/Inicio.jsx';

const BASE = import.meta.env.BASE_URL, RUTA = BASE + 'bienvenida', instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const aniosDe = (d) => [...new Set(Object.values(d.objetivos).filter((o) => !o.borrado).map((o) => o.anio))];

export function App() {
  const hoy = usarHoy(), datos = usarDatos(), cuenta = usarCuenta();
  const [anio, setAnio] = useState(() => anioInicial(hoy, aniosDe(datos)));
  const vista = usarAnio(anio, hoy);
  const [alta, setAlta] = useState(!vista.fichas.length), tocada = useRef(false);
  const [aviso, setAviso] = useState({ visible: false, texto: '' }), reloj = useRef(0);
  const avisar = (texto, accion) => { clearTimeout(reloj.current); setAviso({ visible: true, texto, accion }); reloj.current = setTimeout(() => setAviso((a) => ({ ...a, visible: false })), accion ? 6000 : 3500); };

  // la bienvenida recibe a quien llega sin objetivos; en /bienvenida se ve siempre
  const [saluda, setSaluda] = useState(() => location.pathname === RUTA || (!enPrueba && !aniosDe(datos).length && !instalada()));
  useEffect(() => {
    if (saluda && location.pathname !== RUTA) history.replaceState(null, '', RUTA);
    const f = () => setSaluda(location.pathname === RUTA);
    addEventListener('popstate', f); return () => removeEventListener('popstate', f);
  }, []);
  const ir = (ruta) => {
    if (enPrueba) { location.assign(ruta); return; } // salir del año de prueba recarga la app con los datos reales
    history.pushState(null, '', ruta); setSaluda(ruta === RUTA); };

  // al entrar en una cuenta que ya tiene objetivos, se salta el alta
  useEffect(() => {
    if (!cuenta.usuario || tocada.current) return;
    const anios = aniosDe(datos);
    if (alta && anios.length) { setAnio(anioInicial(hoy, anios)); setAlta(false); if (saluda) ir(BASE); }
  }, [cuenta.usuario, cuenta.copia]);
  // si no queda ningún objetivo, se vuelve al alta
  useEffect(() => { if (!vista.fichas.length) { tocada.current = false; setAlta(true); } }, [vista.fichas.length, anio]);
  useEffect(() => { scrollTo(0, 0); }, [alta, anio, saluda]);
  useEffect(() => { if (vista.fichas.length && !enPrueba) navigator.storage?.persist?.().catch(() => {}); }, [vista.fichas.length > 0]);

  return (
    <>
      {saluda
        ? <Bienvenida {...{ anio, hoy, avisar }} dentro={!alta} onEmpezar={() => ir(BASE)} />
        : alta
        ? <Alta key={anio} {...{ anio, hoy, avisar }} onBienvenida={() => ir(RUTA)} fichas={vista.fichas} otros={vista.anios.filter((a) => a !== anio)} onVolver={(a) => { setAnio(a); setAlta(false); }} onTocar={() => { tocada.current = true; }} onListo={() => { tocada.current = false; setAlta(false); }} />
        : <Inicio key={anio} {...{ anio, hoy, avisar }} {...vista} onBienvenida={() => ir(RUTA)} onAnio={(a) => { setAnio(a); if (!vista.anios.includes(a)) setAlta(true); }} />}
      {almacen.hayFallo() && <p className="fallo etiqueta" role="alert">Este navegador no deja guardar datos. Lo que apuntes se perderá al cerrar.</p>}
      {enPrueba && <Mandos />}
      <Aviso visible={aviso.visible} accion={aviso.accion && 'Deshacer'} onAccion={() => { aviso.accion?.(); setAviso((a) => ({ ...a, visible: false })); }}>{aviso.texto}</Aviso>
    </>
  );
}
