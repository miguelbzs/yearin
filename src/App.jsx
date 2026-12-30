import { useEffect, useRef, useState } from 'react';
import { almacen, usarDatos } from './almacen.js';
import { usarCuenta } from './cuenta.js';
import { usarAnio, usarHoy } from './fichas.js';
import { anioInicial } from './motor.js';
import { Aviso } from './sistema/index.jsx';
import { Alta } from './pantallas/Alta.jsx';
import { Inicio } from './pantallas/Inicio.jsx';

const aniosDe = (d) => [...new Set(Object.values(d.objetivos).filter((o) => !o.borrado).map((o) => o.anio))];

export function App() {
  const hoy = usarHoy(), datos = usarDatos(), cuenta = usarCuenta();
  const [anio, setAnio] = useState(() => anioInicial(hoy, aniosDe(datos)));
  const vista = usarAnio(anio, hoy);
  const [alta, setAlta] = useState(!vista.fichas.length), tocada = useRef(false);
  const [aviso, setAviso] = useState({ visible: false, texto: '' }), reloj = useRef(0);
  const avisar = (texto, accion) => { clearTimeout(reloj.current); setAviso({ visible: true, texto, accion }); reloj.current = setTimeout(() => setAviso((a) => ({ ...a, visible: false })), accion ? 6000 : 3500); };

  // al entrar en una cuenta que ya tiene objetivos, se salta el alta
  useEffect(() => {
    if (!cuenta.usuario || tocada.current) return;
    const anios = aniosDe(datos);
    if (alta && anios.length) { setAnio(anioInicial(hoy, anios)); setAlta(false); }
  }, [cuenta.usuario, cuenta.copia]);
  // si no queda ningún objetivo, se vuelve al alta
  useEffect(() => { if (!vista.fichas.length) { tocada.current = false; setAlta(true); } }, [vista.fichas.length, anio]);
  useEffect(() => { scrollTo(0, 0); }, [alta, anio]);
  useEffect(() => { if (vista.fichas.length) navigator.storage?.persist?.().catch(() => {}); }, [vista.fichas.length > 0]);

  return (
    <>
      {alta
        ? <Alta key={anio} {...{ anio, hoy, avisar }} fichas={vista.fichas} otros={vista.anios.filter((a) => a !== anio)} onVolver={(a) => { setAnio(a); setAlta(false); }} onTocar={() => { tocada.current = true; }} onListo={() => { tocada.current = false; setAlta(false); }} />
        : <Inicio key={anio} {...{ anio, hoy, avisar }} {...vista} onAnio={(a) => { setAnio(a); if (!vista.anios.includes(a)) setAlta(true); }} />}
      {almacen.hayFallo() && <p className="fallo etiqueta" role="alert">Este navegador no deja guardar datos. Lo que apuntes se perderá al cerrar.</p>}
      <Aviso visible={aviso.visible} accion={aviso.accion && 'Deshacer'} onAccion={() => { aviso.accion?.(); setAviso((a) => ({ ...a, visible: false })); }}>{aviso.texto}</Aviso>
    </>
  );
}
