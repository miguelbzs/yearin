// Campanas digitales por modulación de frecuencia (FM) con una reverb común. Sin archivos de audio.
const RAIZ = 587.33; // re5
const ESCALA = [0, 2, 4, 7, 9]; // pentatónica mayor: cualquier mezcla de notas suena afinada
const PROPORCION = 3.5; // moduladora / portadora. No es entera: de ahí el timbre de campana
const nota = (g) => { const o = Math.floor(g / 5); return RAIZ * 2 ** ((12 * o + ESCALA[g - o * 5]) / 12); };
// g: grado de la escala · t: inicio (s) · d: duración (s) · v: nivel · r: envío a reverb · i: brillo
const n = (g, t, d, v, r = 0.25, i = 1.6) => ({ g, t, d, v, r, i });
const RECETAS = {
  toque: () => [n(5, 0, 0.1, 0.13, 0.12, 1.1)],
  desliza: ({ valor = 0.5 }) => [n(Math.round(valor * 10), 0, 0.08, 0.1, 0.1, 0.9)],
  elegir: ({ indice = 0 }) => [n(3 + Math.min(indice, 5), 0, 0.22, 0.17, 0.25, 1.3)],
  activar: () => [n(3, 0, 0.18, 0.17), n(6, 0.075, 0.38, 0.19, 0.32)],
  desactivar: () => [n(6, 0, 0.16, 0.15), n(3, 0.075, 0.3, 0.14, 0.28, 1.1)],
  celda: ({ valor = 1 }) => valor <= 0 ? [n(2, 0, 0.2, 0.13, 0.25, 0.9)] : [n(2 + Math.round(valor * 5), 0, 0.55, 0.23, 0.35), ...(valor >= 1 ? [n(10, 0.09, 0.7, 0.14, 0.5, 1.2)] : [])],
  paso: () => [n(4, 0, 0.2, 0.18), n(8, 0.11, 0.6, 0.2, 0.4)],
  deshacer: () => [n(5, 0, 0.18, 0.15, 0.25, 1.1), n(2, 0.09, 0.32, 0.14, 0.3, 0.9)],
  ola: () => [2, 5, 3, 7, 4, 8, 6].map((g, k) => n(g, 0.43 + k * 0.07, 0.3, 0.055, 0.55, 1)),
  recorrido: () => [0, 1, 2, 3, 5, 6, 8].map((g, k) => n(g, k * 0.085, 0.34, 0.1, 0.4, 1.1)),
  abrir: () => [n(0, 0, 0.5, 0.16, 0.45, 1.2), n(3, 0.09, 0.55, 0.14, 0.5, 1.2), n(5, 0.19, 0.8, 0.13, 0.6, 1.2)],
  cerrar: () => [n(5, 0, 0.3, 0.12, 0.4, 1), n(0, 0.1, 0.45, 0.13, 0.45, 0.9)],
  aviso: () => [n(5, 0.2, 0.9, 0.17, 0.5, 1.5)],
  completar: () => [n(3, 0, 0.35, 0.17, 0.35), n(5, 0.08, 0.45, 0.17, 0.4), n(8, 0.17, 0.95, 0.19, 0.5)],
  racha: ({ largo = 3 }) => { const k = Math.min(8, Math.max(2, largo)); return Array.from({ length: k }, (_, j) => n(j + 1, 0.16 + j * 0.055, j === k - 1 ? 0.95 : 0.3, j === k - 1 ? 0.21 : 0.11, 0.4)); },
  hito: () => [...[0, 2, 3, 5, 7, 8, 10].map((g, j) => n(g, 0.1 + j * 0.062, 0.45, 0.13, 0.45)), n(0, 0.6, 1.6, 0.15, 0.6, 1.8), n(3, 0.6, 1.6, 0.13, 0.6, 1.8), n(7, 0.6, 1.8, 0.13, 0.7, 1.8), n(10, 0.63, 1.9, 0.12, 0.8, 1.4)],
  error: () => [n(-5, 0, 0.16, 0.2, 0.15, 0.7), n(-5, 0.13, 0.26, 0.17, 0.2, 0.7)],
};
// Un sonido menor no pisa a otro mayor que acaba de empezar
const RANGO = { toque: 0, desliza: 0, elegir: 1, ola: 1, aviso: 1, activar: 1, desactivar: 1, deshacer: 2, celda: 2, abrir: 2, cerrar: 2, recorrido: 2, error: 2, paso: 3, completar: 3, racha: 3, hito: 4 };

/** Respuesta de sala sintética: ruido estéreo que decae en 1,8 s y se oscurece por el camino. */
function sala(ctx, seg = 1.8) {
  const sr = ctx.sampleRate, N = Math.floor(sr * seg), b = ctx.createBuffer(2, N, sr);
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c); let s = 7919 + c * 104729, y = 0; const pre = Math.floor(sr * 0.012);
    for (let i = pre; i < N; i++) { s = (s * 16807) % 2147483647; const u = i / N, k = 0.55 * (1 - u) + 0.06; y += k * ((s / 1073741823.5 - 1) - y); x[i] = y * Math.exp(-6.2 * u) * Math.min(1, (i - pre) / (sr * 0.006)); }
  }
  return b;
}
function mesa(ctx, volumen) {
  const salida = ctx.createGain(), tope = ctx.createWaveShaper(), rev = ctx.createConvolver(), graves = ctx.createBiquadFilter();
  // limitador suave: lineal hasta 0,6 y redondeado por encima. Un compresor se comería la primera nota.
  tope.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); });
  graves.type = 'highpass'; graves.frequency.value = 260; rev.buffer = sala(ctx); salida.gain.value = volumen;
  rev.connect(graves).connect(salida); salida.connect(tope).connect(ctx.destination);
  return { ctx, salida, rev };
}
function campana(m, { g, t, d, v, r, i }, t0, azar) {
  const { ctx } = m, f = nota(g) * 2 ** ((azar * 5) / 1200), t1 = t0 + t, cola = Math.max(d, 0.06);
  const por = ctx.createOscillator(), mod = ctx.createOscillator(), prof = ctx.createGain(), env = ctx.createGain(), aire = ctx.createOscillator(), envA = ctx.createGain(), envio = ctx.createGain();
  por.frequency.value = f; mod.frequency.value = f * PROPORCION; aire.frequency.value = f * 2.005;
  const p = i * f * PROPORCION * 0.5;
  prof.gain.setValueAtTime(p, t1); prof.gain.exponentialRampToValueAtTime(p * 0.02, t1 + cola * 0.45);
  env.gain.setValueAtTime(0, t1); env.gain.linearRampToValueAtTime(v * (1 + azar * 0.06), t1 + 0.003); env.gain.exponentialRampToValueAtTime(0.0001, t1 + cola); env.gain.linearRampToValueAtTime(0, t1 + cola + 0.01);
  envA.gain.setValueAtTime(0, t1); envA.gain.linearRampToValueAtTime(v * 0.2, t1 + 0.003); envA.gain.exponentialRampToValueAtTime(0.0001, t1 + cola * 0.6); envA.gain.linearRampToValueAtTime(0, t1 + cola * 0.6 + 0.01);
  envio.gain.value = r;
  mod.connect(prof).connect(por.frequency); por.connect(env); aire.connect(envA).connect(m.salida); envA.connect(envio);
  env.connect(m.salida); env.connect(envio).connect(m.rev);
  for (const o of [por, mod, aire]) { o.start(t1); o.stop(t1 + cola + 0.03); }
  por.onended = () => { env.disconnect(); envA.disconnect(); envio.disconnect(); prof.disconnect(); };
}

const CLAVE = 'yearin-sonido';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
let guardado = null, porDefecto = false, viva = null, ultimo = { nombre: '', rango: -1, t: -1e9 }, dormir = 0;
const oyentes = new Set();
const pref = () => (guardado ??= typeof localStorage === 'undefined' ? {} : leer());
const estado = () => ({ activo: pref().activo ?? porDefecto, volumen: pref().volumen ?? 0.6 });
let foto = null;
const avisar = () => { foto = null; oyentes.forEach((f) => f()); };
const AC = () => (typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext);

export const sonido = {
  nombres: Object.keys(RECETAS),
  /** Estado actual: { activo, volumen }. La misma referencia mientras no cambie. */
  estado: () => (foto ??= estado()),
  suscribir: (f) => { oyentes.add(f); return () => oyentes.delete(f); },
  /** activo y volumen (0 a 1) se recuerdan en este navegador. porDefecto solo vale si la persona no ha elegido. */
  configurar({ activo, volumen, porDefecto: pd } = {}) {
    if (pd !== undefined) porDefecto = pd;
    if (activo !== undefined || volumen !== undefined) {
      guardado = { ...pref(), ...(activo !== undefined && { activo }), ...(volumen !== undefined && { volumen: Math.min(1, Math.max(0, volumen)) }) };
      try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch { /* sin almacenamiento: vale para esta visita */ }
      if (viva) viva.salida.gain.setTargetAtTime(estado().activo ? estado().volumen : 0, viva.ctx.currentTime, 0.015);
    }
    avisar();
  },
  /** Toca un sonido. No hace nada si está apagado, si la pestaña está oculta o si aún no ha habido un gesto. */
  tocar(nombre, op = {}) {
    const e = estado(), C = AC();
    if (!e.activo || e.volumen === 0 || !RECETAS[nombre] || !C || document.hidden) return false;
    const ahora = performance.now(), rango = RANGO[nombre], pasado = ahora - ultimo.t;
    if ((nombre === ultimo.nombre && pasado < 45) || (rango < ultimo.rango && pasado < 450)) return false;
    try {
      if (!viva) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false; viva = mesa(new C({ latencyHint: 'interactive' }), e.volumen); }
      if (viva.ctx.state !== 'running') { if (navigator.userActivation && !navigator.userActivation.isActive) return false; viva.ctx.resume(); }
      const t0 = viva.ctx.currentTime + 0.005;
      RECETAS[nombre](op).forEach((x) => campana(viva, x, t0, Math.random() * 2 - 1));
      ultimo = { nombre, rango, t: ahora };
      clearTimeout(dormir); dormir = setTimeout(() => viva?.ctx.suspend(), 15000);
      return true;
    } catch { return false; }
  },
  /** Dibuja un sonido en un AudioBuffer, por si hace falta exportarlo a un archivo. */
  render(nombre, op = {}, sr = 44100) {
    const notas = RECETAS[nombre](op), fin = Math.max(...notas.map((x) => x.t + x.d)) + 1.9;
    const m = mesa(new OfflineAudioContext(2, Math.ceil(fin * sr), sr), op.volumen ?? 0.6);
    notas.forEach((x) => campana(m, x, 0, 0));
    return m.ctx.startRendering();
  },
};
export const sonar = (nombre, op) => sonido.tocar(nombre, op);
