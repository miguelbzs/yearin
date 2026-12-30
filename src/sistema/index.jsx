/* Componentes del sistema yearin, adaptados a la app: tres unidades en Anio, rachas por periodo y restablecimientos. */
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useId } from 'react';
import { sonido, sonar } from './sonido.js';
export { sonido, sonar };
import { TRAZOS, GRUPOS } from './iconos.js';

const cx = (...a) => a.filter(Boolean).join(' ');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const tk = (n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
const pct = (v) => Math.round(v * 100);

/* ---------- Icono (Lucide) ---------- */
const ALIAS = { mas: 'plus', menos: 'minus', cerrar: 'x', flecha: 'arrow-right', aviso: 'triangle-exclamation-point', racha: 'flame' };
export const iconos = GRUPOS;
export function Icono({ nombre, tam = 20, traza, trazo = 2, className }) {
  const nodos = TRAZOS[ALIAS[nombre] || nombre];
  if (!nodos) return null;
  return <svg className={cx('yi-icono', traza && 'yi-traza', className)} width={tam} height={tam} strokeWidth={trazo} viewBox="0 0 24 24" aria-hidden="true">{nodos.map(([T, at], i) => <T key={i} {...at} pathLength="1" />)}</svg>;
}

/* ---------- Boton ---------- */
export function Boton({ variante = 'principal', estado = 'reposo', icono, children, textoHecho = 'Hecho', mudo, className, ...p }) {
  const ocupado = estado === 'cargando', previo = useRef(estado);
  useEffect(() => { if (estado === 'hecho' && previo.current !== 'hecho' && !mudo) sonar('completar'); previo.current = estado; }, [estado]);
  return (
    <button type="button" {...p} className={cx('yi-boton', 'yi-boton-' + variante, className)} data-estado={estado}
      aria-busy={ocupado || undefined} aria-disabled={ocupado || undefined} onClick={ocupado ? undefined : (e) => { if (!mudo) sonar('toque'); p.onClick?.(e); }}>
      <span className="yi-boton-pila">
        <span className="yi-boton-cara" aria-hidden={estado !== 'reposo'}>{icono && <Icono nombre={icono} />}{children}</span>
        <span className="yi-boton-cara" aria-hidden={!ocupado}><Cargador /><span className="yi-oculto">Cargando</span></span>
        <span className="yi-boton-cara" aria-hidden={estado !== 'hecho'}><Icono nombre="check" traza />{textoHecho}</span>
      </span>
    </button>
  );
}
export function BotonIcono({ icono, etiqueta, variante = 'secundario', mudo, className, ...p }) {
  return <button type="button" aria-label={etiqueta} {...p} onClick={(e) => { if (!mudo) sonar('toque'); p.onClick?.(e); }} className={cx('yi-boton', 'yi-boton-icono', 'yi-boton-' + variante, className)}><Icono nombre={icono} /></button>;
}
export function Cargador() { return <span className="yi-cargador" aria-hidden="true"><i /><i /><i /><i /></span>; }

/* ---------- Cifra ---------- */
export function Cifra({ valor, sufijo = '', className = 'cifra', decimales = 0 }) {
  const txt = Number(valor).toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const cs = [...txt];
  return (
    <span className={cx('yi-cifra', className)}>
      <span className="yi-oculto">{txt + sufijo}</span>
      <span className="yi-cifra-fila" aria-hidden="true">
        {cs.map((c, i) => {
          const k = cs.length - i;
          return /\d/.test(c)
            ? <span className="yi-digito" key={'d' + k}><span className="yi-digito-col" style={{ '--n': +c, '--k': k }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <b key={n}>{n}</b>)}</span></span>
            : <span key={'s' + k}>{c}</span>;
        })}
        {sufijo && <span className="yi-cifra-suf">{sufijo}</span>}
      </span>
    </span>
  );
}

/* ---------- TextoRevelado ---------- */
export function TextoRevelado({ children, como: T = 'p', className, retardo = 0 }) {
  return (
    <T className={cx('yi-revelado', className)} aria-label={children}>
      {String(children).split(' ').map((w, i) => <React.Fragment key={i + w}><span className="yi-mascara" aria-hidden="true"><span style={{ animationDelay: retardo + i * 55 + 'ms' }}>{w}</span></span>{' '}</React.Fragment>)}
    </T>
  );
}

/* ---------- Selector ---------- */
export function Selector({ opciones, valor, onCambio, etiqueta }) {
  const ref = useRef(null);
  const [caja, setCaja] = useState(null);
  const i = opciones.findIndex((o) => o.valor === valor);
  useLayoutEffect(() => {
    const medir = () => {
      const b = ref.current.querySelectorAll('label')[i];
      if (!b) return;
      setCaja((a) => ({ l: b.offsetLeft, r: ref.current.clientWidth - b.offsetLeft - b.offsetWidth, dir: a && a.i !== i ? (i > a.i ? 'der' : 'izq') : a?.dir, i }));
    };
    medir();
    const ro = new ResizeObserver(medir); ro.observe(ref.current);
    return () => ro.disconnect();
  }, [i, opciones.length]);
  const nombre = useId();
  return (
    <div className="yi-selector" role="radiogroup" aria-label={etiqueta} ref={ref}>
      {caja && <span className="yi-selector-pastilla" data-dir={caja.dir} style={{ left: caja.l, right: caja.r }} />}
      {opciones.map((o, k) => (
        <label key={o.valor} className="etiqueta" data-activo={o.valor === valor || undefined}>
          <input type="radio" name={nombre} checked={o.valor === valor} onChange={() => { sonar('elegir', { indice: k }); onCambio?.(o.valor); }} />{o.texto}
        </label>
      ))}
    </div>
  );
}

/* ---------- Interruptor ---------- */
export function Interruptor({ activo, onCambio, children }) {
  return <label className="yi-interruptor cuerpo"><input type="checkbox" role="switch" checked={activo} onChange={(e) => { sonar(e.target.checked ? 'activar' : 'desactivar'); onCambio?.(e.target.checked); }} /><span className="yi-carril"><i /></span>{children}</label>;
}

/* ---------- Paso (casilla) ---------- */
export function Paso({ hecho, onCambio, children, meta }) {
  return (
    <label className="yi-paso cuerpo" data-hecho={hecho || undefined}>
      <input type="checkbox" checked={hecho} onChange={(e) => { sonar(e.target.checked ? 'paso' : 'deshacer'); onCambio?.(e.target.checked); }} />
      <span className="yi-casilla"><i /><Icono nombre="check" tam={18} /></span>
      <span className="yi-paso-texto"><span>{children}</span></span>
      {meta && <span className="yi-paso-meta nota">{meta}</span>}
    </label>
  );
}

/* ---------- Campo ---------- */
export function Campo({ etiqueta, ayuda, error, sufijo, className, ...p }) {
  const id = useId(), previo = useRef(error);
  useEffect(() => { if (error && !previo.current) sonar('error'); previo.current = error; }, [error]);
  return (
    <div className={cx('yi-campo', className)} data-error={!!error || undefined}>
      <label className="etiqueta" htmlFor={id}>{etiqueta}</label>
      <span className="yi-campo-caja"><input id={id} className="cuerpo" {...p} aria-invalid={!!error} aria-describedby={id + 'a'} />{sufijo && <span className="etiqueta yi-campo-suf">{sufijo}</span>}</span>
      <span className="nota yi-campo-ayuda" id={id + 'a'} aria-live="polite"><span key={error || ayuda}>{error && <Icono nombre="aviso" tam={16} />}{error || ayuda}</span></span>
    </div>
  );
}

/* ---------- Barra ---------- */
export function Barra({ valor, etiqueta, color = 'rojo' }) {
  return <div className="yi-barra" role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct(valor)} data-color={color}><i style={{ width: `max(${valor > 0 ? '100cqh' : '0px'}, ${clamp(valor) * 100}%)` }} /></div>;
}

/* ---------- Anio (cuadricula) ---------- */
/** Celdas por fila de cada unidad en pantalla ancha. En días la rejilla va por columnas de lunes a domingo. */
const COLS = { mes: 6, semana: 13 };
/**
 * valores: de 0 a 1 por celda, o null si aún no había objetivos. hoy: índice de la celda en curso (-1 si el año no ha empezado).
 * hueco: celdas vacías antes del día 1. nombre(i): la fecha en palabras. reparadas: índices salvados con un restablecimiento.
 */
export function Anio({ unidad = 'semana', valores = [], color = 'rojo', hoy = -1, hueco = 0, nombre, reparadas, cortos, onElegir, elegida = null, lectura = true, estatico = false, etiqueta, tramo = null, lee = null }) {
  const [u, setU] = useState(unidad);
  const [fase, setFase] = useState('entra');
  const [foco, setFoco] = useState(null);
  const raiz = useRef(null), previos = useRef(null), pulsada = useRef(-1e9), ult = useRef(null);
  const ahora = { valores, hoy, hueco, nombre, reparadas, cortos };
  if (u === unidad) ult.current = ahora;
  const V = u === unidad ? ahora : ult.current, vals = V.valores, n = vals.length, h = V.hoy;
  // cambio de unidad: la rejilla se recoge en ola y vuelve a brotar
  useEffect(() => {
    if (u === unidad) { setFase('entra'); return; }
    setFoco(null);
    if (quieto() || estatico) { setU(unidad); return; }
    sonar('ola'); setFase('sale');
    const t = setTimeout(() => { previos.current = null; setU(unidad); setFase('entra'); }, 430);
    return () => clearTimeout(t);
  }, [unidad]);
  const pos = (i) => (u === 'dia' ? [Math.floor((i + V.hueco) / 7), (i + V.hueco) % 7] : [i % COLS[u], Math.floor(i / COLS[u])]);
  const centro = pos(clamp(h, 0, n - 1));
  const dist = (i, c) => { const p = pos(i); return Math.hypot(p[0] - c[0], p[1] - c[1]); };
  const maxD = useMemo(() => { let m = 1; for (let i = 0; i < n; i++) m = Math.max(m, dist(i, centro)); return m; }, [u, n, V.hueco, centro[0], centro[1]]);
  // onda: al cambiar pocas celdas, las vecinas ceden y vuelven
  useEffect(() => {
    const a = previos.current; previos.current = { vals, u };
    if (!a || a.u !== u || a.vals.length !== n || estatico) return;
    const cambios = []; for (let i = 0; i < n; i++) if ((a.vals[i] || 0) !== (vals[i] || 0)) cambios.push(i);
    if (cambios.length === 0 || cambios.length > 2 || quieto()) return;
    if (performance.now() - pulsada.current < 400) sonar('celda', { valor: vals[cambios[0]] || 0 });
    const cel = raiz.current.querySelectorAll('.yi-celda'), radio = u === 'dia' ? 5 : 3.2, paso = u === 'dia' ? 34 : 58;
    cambios.forEach((c) => cel.forEach((el, i) => {
      const d = dist(i, pos(c)); if (d === 0 || d > radio) return;
      const f = 1 - 0.34 * (1 - d / (radio + 1));
      el.animate([{ scale: 1 }, { scale: f, offset: 0.28 }, { scale: 1 }], { duration: 620, delay: d * paso, easing: 'cubic-bezier(0.4, 0.14, 0.3, 1)' });
    }));
  }, [vals, u]);
  // tramo: una ola recorre la racha de principio a fin
  const clave = tramo ? tramo.join('-') : '';
  useEffect(() => {
    if (!tramo || estatico || u !== unidad) return;
    sonar('recorrido');
    if (quieto()) return;
    const cel = raiz.current.querySelectorAll('.yi-celda'), k = tramo[1] - tramo[0] + 1, paso = Math.min(70, 900 / k);
    const an = []; for (let i = tramo[0]; i <= tramo[1]; i++) an.push(cel[i]?.animate([{ scale: 1 }, { scale: u === 'dia' ? 1.7 : 1.18, offset: 0.35 }, { scale: 1 }], { duration: 520, delay: (i - tramo[0]) * paso, easing: tk('mueve') }));
    return () => an.forEach((x) => x?.cancel());
  }, [clave, u]);
  const masivo = useRef(null);
  const enMasa = useMemo(() => { const a = masivo.current; masivo.current = vals; if (!a) return false; let k = 0; for (let i = 0; i < n; i++) if ((a[i] || 0) !== (vals[i] || 0)) k++; return k > 2; }, [vals]);
  const activo = clamp(foco ?? (u === unidad ? elegida : null) ?? lee ?? h, 0, Math.max(0, n - 1));
  const mover = (e) => {
    const c = u === 'dia' ? 0 : getComputedStyle(raiz.current).gridTemplateColumns.split(' ').length;
    const vert = u === 'dia' && getComputedStyle(raiz.current).gridAutoFlow.includes('row');
    const m = vert ? { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 14, ArrowUp: -14 } : u === 'dia' ? { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: c, ArrowUp: -c };
    const d = m[e.key], dest = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : d ? clamp(activo + d, 0, n - 1) : null;
    if (dest == null) return; e.preventDefault(); setFoco(dest); raiz.current.querySelectorAll('.yi-celda')[dest].focus();
  };
  const props = (i) => {
    const v = clamp(vals[i] || 0), estilo = { '--d': (dist(i, centro) / maxD).toFixed(3), '--v': v > 0 ? (0.34 + 0.66 * v).toFixed(3) : 0 };
    if (i === 0 && u === 'dia') estilo.gridRowStart = 'var(--inicio)';
    return { style: estilo, className: 'yi-celda', 'data-corto': V.cortos?.[i], 'data-hoy': i === h || undefined, 'data-futuro': i > h || vals[i] == null || undefined, 'data-lleno': v > 0 || undefined, 'data-reparada': V.reparadas?.has(i) || undefined, 'data-elegida': (u === unidad && i === elegida) || undefined, 'data-tramo': (tramo && u === unidad && i >= tramo[0] && i <= tramo[1]) || undefined };
  };
  const desc = (i) => `${V.nombre?.(i) ?? ''}: ${V.reparadas?.has(i) ? 'restablecido' : vals[i] > 0 ? pct(vals[i]) + ' %' : i > h ? 'por llegar' : vals[i] == null ? 'antes de empezar' : 'sin datos'}`;
  const celdas = Array.from({ length: n }, (_, i) => estatico
    ? <span key={i} {...props(i)}><i /></span>
    : <button key={i} type="button" {...props(i)} tabIndex={i === activo ? 0 : -1} aria-label={desc(i)} aria-pressed={u === unidad && i === elegida} aria-current={i === h ? 'date' : undefined}
        onClick={() => { pulsada.current = performance.now(); setFoco(i); onElegir?.(i); }} onPointerEnter={(e) => e.pointerType === 'mouse' && setFoco(i)} onFocus={() => setFoco(i)}><i /></button>);
  return (
    <div className="yi-anio" data-unidad={u} data-color={color} data-estatico={estatico || undefined}>
      {!estatico && u === 'dia' && <div className="yi-meses nota" aria-hidden="true">{MESES.map((m, k) => { const d = DIAS_ANTES[k] + (n === 366 && k > 1 ? 1 : 0); return <span key={m} style={{ left: (Math.floor((d + V.hueco) / 7) / 54) * 100 + '%' }}>{m}</span>; })}</div>}
      <div key={u} ref={raiz} className="yi-rejilla" data-fase={fase} data-masa={enMasa || undefined} role={estatico ? 'img' : 'group'} aria-label={etiqueta} style={{ '--inicio': V.hueco + 1 }}
        onKeyDown={estatico ? undefined : mover} onPointerLeave={estatico ? undefined : () => setFoco(null)}>{celdas}</div>
      {lectura && !estatico && <p className="yi-lectura etiqueta"><span key={activo + u}>{desc(activo)}</span></p>}
    </div>
  );
}
export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS_ANTES = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/* ---------- Deslizador ---------- */
export function Deslizador({ valor, onCambio, etiqueta, mudo }) {
  const paso = useRef(Math.round(valor * 10));
  useEffect(() => { paso.current = Math.round(valor * 10); }, [valor]);
  const mover = (v) => { const p = Math.round(v * 10); if (!mudo && p !== paso.current) { paso.current = p; sonar('desliza', { valor: v }); } onCambio?.(v); };
  return (
    <span className="yi-desliza"><i style={{ width: `calc(28px + (100% - 28px) * ${valor})` }} /><b style={{ left: `calc((100% - 28px) * ${valor})` }} />
      <input type="range" min="0" max="100" value={pct(valor)} aria-label={etiqueta} aria-valuetext={pct(valor) + ' %'} onChange={(e) => mover(e.target.value / 100)} /></span>
  );
}
/* ---------- Ajustes de sonido ---------- */
export const usarSonido = () => React.useSyncExternalStore(sonido.suscribir, sonido.estado, sonido.estado);
export function AjusteSonido() {
  const { activo, volumen } = usarSonido(), t = useRef(0);
  const vol = (v) => { sonido.configurar({ volumen: v }); clearTimeout(t.current); t.current = setTimeout(() => sonar('celda', { valor: 0.6 }), 160); };
  return (
    <div className="yi-ajuste" data-color="rojo" data-activo={activo || undefined}>
      <Interruptor activo={activo} onCambio={(v) => { sonido.configurar({ activo: v }); if (v) sonar('activar'); }}>Sonido</Interruptor>
      <div className="yi-ajuste-vol"><div inert={activo ? undefined : ''}><Icono nombre="volume-2" /><Deslizador mudo valor={volumen} onCambio={vol} etiqueta="Volumen" /></div></div>
    </div>
  );
}
export function BotonSonido() {
  const { activo } = usarSonido();
  return <button type="button" className="yi-boton yi-boton-icono yi-boton-secundario" aria-label="Sonido" aria-pressed={activo} onClick={() => { if (activo) sonar('desactivar'); sonido.configurar({ activo: !activo }); if (!activo) sonar('activar'); }}><Icono key={String(activo)} nombre={activo ? 'volume-2' : 'volume-x'} traza /></button>;
}

/* ---------- Rachas ---------- */
const UDS = { dia: ['día', 'días', 'seguido', 'seguidos'], semana: ['semana', 'semanas', 'seguida', 'seguidas'] };
export function RachaCorta({ actual, alDia, unidad = 'dia', color = 'rojo' }) {
  const u = UDS[unidad], uno = actual === 1;
  return <span className="yi-racha-corta etiqueta" data-color={color} data-hoy={alDia || undefined}><Icono nombre="flame" tam={18} /><Cifra className="etiqueta" valor={actual} />{uno ? u[0] + ' ' + u[2] : u[1] + ' ' + u[3]}</span>;
}
/** r y estados salen de motor.js. pies: la letra o el número bajo cada eslabón. */
export function Racha({ r, estados, hoy, unidad = 'dia', color = 'rojo', pies, onVer, textoVer = 'Ver en el año' }) {
  const d = unidad === 'dia', u = UDS[unidad], ref = useRef(null), cadena = useRef(null), antes = useRef(null);
  const n = d ? 14 : 13, c = clamp(hoy, 0, estados.length - 1), ini = clamp(c - n + 1, 0, estados.length - n), lista = Array.from({ length: n }, (_, k) => ini + k);
  const hecho = (i) => estados[i]?.estado === 'hecho', une = (i) => r.tramos.find((t) => i >= t.inicio && i <= t.fin);
  useEffect(() => {
    const a = antes.current; antes.current = r.actual;
    if (a == null || r.actual <= a) return;
    sonar(r.esHito ? 'hito' : 'racha', { largo: r.actual });
    if (quieto()) return;
    const cel = [...cadena.current.children].filter((_, k) => ini + k <= hoy && r.inicio != null && ini + k >= r.inicio).reverse();
    cel.forEach((el, k) => [...el.children].forEach((x) => x.animate([{ translate: '0 0' }, { translate: '0 -8px', offset: 0.35 }, { translate: '0 0' }], { duration: 520, delay: 160 + k * 38, easing: tk('mueve') })));
    if (r.esHito) celebrar(ref.current, { cantidad: 36 });
  }, [r.actual]);
  const este = d ? 'hoy' : 'esta semana';
  let msg;
  if (r.enEspera) msg = 'La racha te espera: aún puedes restablecer el hueco.';
  else if (!r.actual) msg = `Cumple ${este} y empieza una nueva.`;
  else if (r.esHito) msg = `${r.actual} ${u[1]}. ${r.siguienteHito ? 'La siguiente parada, ' + r.siguienteHito + '.' : 'El año entero.'}`;
  else if (r.alDia) msg = `${d ? 'Hoy' : 'Esta semana'} ya cuenta. ${r.siguienteHito ? `${r.siguienteHito - r.actual === 1 ? 'Falta' : 'Faltan'} ${r.siguienteHito - r.actual} para ${r.siguienteHito}.` : ''}`;
  else msg = `Cumple ${este} y llegas a ${r.actual + 1}.`;
  return (
    <section className="yi-racha" data-color={color} data-hoy={r.alDia || undefined} aria-label="Racha">
      <div className="yi-racha-alto">
        <span className="yi-racha-llama" ref={ref} key={r.alDia ? 'si' : 'no'}><Icono nombre="flame" tam={30} traza={r.alDia} /></span>
        <div className="yi-racha-num"><Cifra valor={r.actual} /><span className="etiqueta yi-suave">{r.actual === 1 ? u[0] + ' ' + u[2] : u[1] + ' ' + u[3]}</span></div>
        <div className="yi-racha-mejor"><span className="etiqueta yi-suave"><Icono nombre="trophy" tam={16} />Mejor</span><Cifra className="cifra-menor" valor={r.mejor} /></div>
      </div>
      <div className="yi-cadena-caja">
        <div className="yi-cadena" ref={cadena} role="img" aria-label={`${n} ${u[1]}: ${lista.filter(hecho).length} con el objetivo cumplido`} style={{ '--n': n }}>
          {lista.map((i, k) => {
            const t = une(i), sig = t && k < n - 1 && une(i + 1) === t, fino = sig && !(hecho(i) && hecho(i + 1));
            return <span key={i} className="yi-eslabon" data-hecho={hecho(i) || undefined} data-hoy={i === hoy || undefined} data-futuro={i > hoy || undefined} style={{ '--k': k }}><i /><u data-une={sig ? (fino ? 'fino' : 'lleno') : undefined} /></span>;
          })}
        </div>
        <div className="yi-cadena-pie nota" aria-hidden="true" style={{ '--n': n }}>{lista.map((i) => <span key={i} data-hoy={i === hoy || undefined}>{pies(i)}</span>)}</div>
      </div>
      <div className="yi-racha-bajo"><p className="cuerpo" aria-live="polite"><span key={msg}>{msg}</span></p>{onVer && r.actual > 1 && <Boton variante="secundario" onClick={() => onVer([r.inicio, r.fin])}>{textoVer}</Boton>}</div>
    </section>
  );
}

/* ---------- Panel (la tarjeta se abre) ---------- */
export function Panel({ abierto, onCerrar, origen, titulo, children }) {
  const ref = useRef(null);
  const [vivo, setVivo] = useState(abierto);
  const recorte = () => {
    const o = origen?.current?.getBoundingClientRect();
    if (!o) return 'inset(50% 50% 50% 50% round 40px)';
    return `inset(${Math.max(0, o.top)}px ${Math.max(0, innerWidth - o.right)}px ${Math.max(0, innerHeight - o.bottom)}px ${Math.max(0, o.left)}px round 40px)`;
  };
  useEffect(() => { if (abierto) setVivo(true); }, [abierto]);
  useLayoutEffect(() => {
    const d = ref.current; if (!d) return;
    if (abierto && !d.open) {
      d.showModal(); sonar('abrir');
      if (!quieto()) d.animate([{ clipPath: recorte() }, { clipPath: 'inset(-48px -48px -48px -48px round 48px)' }], { duration: 520, easing: tk('mueve') });
    } else if (!abierto && d.open) {
      sonar('cerrar');
      const fin = () => { d.close(); setVivo(false); };
      if (quieto()) return fin();
      d.dataset.sale = '1';
      const a = d.animate([{ clipPath: 'inset(-48px -48px -48px -48px round 48px)' }, { clipPath: recorte() }], { duration: 380, easing: tk('mueve'), fill: 'forwards' });
      a.onfinish = fin; return () => { a.onfinish = null; a.cancel(); delete d.dataset.sale; };
    }
  }, [abierto, vivo]);
  if (!vivo) return null;
  return (
    <dialog ref={ref} className="yi-panel" aria-label={titulo} onCancel={(e) => { e.preventDefault(); onCerrar?.(); }}>
      <div className="yi-panel-dentro"><BotonIcono mudo icono="cerrar" etiqueta="Cerrar" className="yi-panel-cerrar" onClick={onCerrar} /><TextoRevelado como="h2" className="titular" retardo={160}>{titulo}</TextoRevelado><div className="yi-cascada">{children}</div></div>
    </dialog>
  );
}

/* ---------- Aviso ---------- */
export function Aviso({ visible, children, accion, onAccion, icono = 'check', mudo }) {
  const [vivo, setVivo] = useState(visible), previo = useRef(visible);
  useEffect(() => { if (visible && !previo.current && !mudo) sonar('aviso'); previo.current = visible; }, [visible]);
  useEffect(() => { if (visible) { setVivo(true); return; } const t = setTimeout(() => setVivo(false), quieto() ? 0 : 340); return () => clearTimeout(t); }, [visible]);
  return <div className="yi-aviso-zona" role="status">{vivo && <div className="yi-aviso etiqueta" data-sale={!visible || undefined}><span className="yi-aviso-punto"><Icono nombre={icono} tam={18} traza /></span><span className="yi-aviso-texto"><span>{children}</span></span>{accion && <button type="button" className="etiqueta" onClick={(e) => { sonar('deshacer'); onAccion?.(e); }}>{accion}</button>}</div>}</div>;
}

/* ---------- celebrar ---------- */
/** Lanza celdas de colores planos desde el centro de un elemento. Sin movimiento si la persona lo ha reducido. */
export function celebrar(el, { cantidad = 28 } = {}) {
  if (!el || quieto()) return;
  const o = el.getBoundingClientRect(), capa = document.createElement('div');
  capa.className = 'yi-fiesta'; capa.setAttribute('aria-hidden', 'true');
  (el.closest('dialog') || document.body).append(capa);
  const col = ['rojo-500', 'rojo-500', 'rojo-300', 'tinta-900', 'amarillo-500', 'azul-500'];
  const fin = Array.from({ length: cantidad }, (_, i) => {
    const p = document.createElement('i'), a = (i / cantidad) * Math.PI * 2 + (i % 3) * 0.2, r = 90 + ((i * 47) % 120), t = 10 + ((i * 7) % 5) * 4;
    p.style.cssText = `left:${o.left + o.width / 2 - t / 2}px;top:${o.top + o.height / 2 - t / 2}px;width:${t}px;height:${t}px;background:var(--${col[i % col.length]})`;
    capa.append(p);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    return p.animate([{ transform: 'translate(0,0) scale(0)' }, { transform: `translate(${x}px,${y}px) scale(1) rotate(${(i % 2 ? 1 : -1) * 90}deg)`, offset: 0.45, easing: 'cubic-bezier(0.4,0.14,1,1)' }, { transform: `translate(${x * 1.08}px,${y + 70}px) scale(0) rotate(${(i % 2 ? 1 : -1) * 200}deg)` }], { duration: 1050 + (i % 5) * 70, easing: 'cubic-bezier(0,0,0.3,1)', fill: 'both' }).finished;
  });
  Promise.allSettled(fin).then(() => capa.remove());
}
