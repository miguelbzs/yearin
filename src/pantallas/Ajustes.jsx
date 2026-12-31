import { useEffect, useState } from 'react';
import { AjusteSonido, Boton, Campo, Panel, Paso, Selector } from '../sistema/index.jsx';
import { almacen, enPrueba } from '../almacen.js';
import { borrarCuenta, crear, entrar, hayCuentas, salir, usarCuenta } from '../cuenta.js';

let instalador = null; const oyentes = new Set();
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalador = e; oyentes.forEach((f) => f()); });
  addEventListener('appinstalled', () => { instalador = null; oyentes.forEach((f) => f()); });
}
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const COPIA = { copiando: 'Copiando…', hecha: 'Todo está copiado en tu cuenta.', pendiente: 'Hay cambios por copiar. Se hará al recuperar la conexión.', reposo: '' };

function Cuenta({ avisar }) {
  const c = usarCuenta(), [modo, setModo] = useState('crear'), [correo, setCorreo] = useState(''), [clave, setClave] = useState(''), [err, setErr] = useState({}), [nota, setNota] = useState(''), [va, setVa] = useState(false), [borra, setBorra] = useState(false), [seguro, setSeguro] = useState(false);
  if (!c.lista) return null;
  if (c.usuario) return (
    <section className="bloque">
      <h3 className="titulo">Cuenta</h3><p className="cuerpo">{c.correo}<br /><span className="yi-suave" role="status">{COPIA[c.copia]}</span></p>
      {err.general && <p className="cuerpo-fuerte" role="alert">{err.general}</p>}
      <div className="fila"><Boton variante="secundario" estado={va ? 'cargando' : 'reposo'} onClick={async () => { setVa(true); const r = await salir(); setVa(false); setErr({ general: r.error }); if (!r.error) avisar('Sesión cerrada'); }}>Cerrar sesión</Boton><Boton variante="texto" onClick={() => setBorra(!borra)}>Borrar la cuenta</Boton></div>
      {borra && <div className="bloque"><Paso hecho={seguro} onCambio={setSeguro}>Entiendo que se borran todos mis datos</Paso><Boton variante="tinta" disabled={!seguro} onClick={async () => { const r = await borrarCuenta(); setErr({ general: r.error }); if (!r.error) avisar('Cuenta borrada'); }}>Borrar para siempre</Boton></div>}
    </section>
  );
  const enviar = async (e) => {
    e.preventDefault(); setNota('');
    const f = {}; if (!/^\S+@\S+\.\S+$/.test(correo)) f.correo = 'Escribe un correo completo.'; if (clave.length < 8) f.clave = 'Usa 8 caracteres o más.';
    setErr(f); if (Object.keys(f).length) return;
    setVa(true); const r = await (modo === 'crear' ? crear : entrar)(correo.trim(), clave); setVa(false);
    if (r.error) setErr({ general: r.error }); else if (r.aviso) setNota(r.aviso); else { setClave(''); avisar('Sesión iniciada'); }
  };
  return (
    <section className="bloque">
      <h3 className="titulo">Cuenta</h3><p className="cuerpo yi-suave regla">Sin cuenta, tus datos viven solo en este dispositivo. Con ella los tienes en todos.</p>
      <Selector etiqueta="Cuenta" opciones={[{ valor: 'crear', texto: 'Crear' }, { valor: 'entrar', texto: 'Entrar' }]} valor={modo} onCambio={(m) => { setModo(m); setErr({}); setNota(''); }} />
      <form className="formulario-cuenta" style={{ width: '100%' }} onSubmit={enviar} noValidate>
        <Campo etiqueta="Correo" type="email" name="email" autoComplete="email" autoCapitalize="none" value={correo} onChange={(e) => setCorreo(e.target.value)} error={err.correo} />
        <Campo etiqueta="Contraseña" type="password" name="password" autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} value={clave} onChange={(e) => setClave(e.target.value)} error={err.clave} ayuda={modo === 'crear' ? '8 caracteres o más.' : undefined} />
        {(err.general || nota) && <p className="cuerpo-fuerte" role="alert">{err.general || nota}</p>}
        <div><Boton type="submit" variante="tinta" estado={va ? 'cargando' : 'reposo'}>{modo === 'crear' ? 'Crear cuenta' : 'Entrar'}</Boton></div>
      </form>
    </section>
  );
}
function Instalar() {
  const [, pinta] = useState(0);
  useEffect(() => { const f = () => pinta((n) => n + 1); oyentes.add(f); return () => oyentes.delete(f); }, []);
  if (instalada()) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return (
    <section className="bloque"><h3 className="titulo">Instalar</h3>
      <p className="cuerpo yi-suave regla">{ios ? 'En Safari, pulsa Compartir y luego Añadir a pantalla de inicio. Si ya has apuntado algo sin cuenta, créala antes: la app instalada guarda sus datos aparte.' : instalador ? 'Tendrás yearin con su icono y podrás usarla sin conexión.' : 'Abre el menú del navegador y elige Instalar o Añadir a pantalla de inicio.'}</p>
      {instalador && <Boton variante="secundario" icono="download" onClick={async () => { const i = instalador; instalador = null; await i.prompt(); pinta((n) => n + 1); }}>Instalar yearin</Boton>}
    </section>
  );
}
export function Ajustes({ abierto, onCerrar, origen, avisar }) {
  const compartir = async () => {
    const url = location.origin + import.meta.env.BASE_URL;
    try { if (navigator.share) await navigator.share({ title: 'yearin', text: 'Tus objetivos del año en una cuadrícula que se llena.', url }); else { await navigator.clipboard.writeText(url); avisar('Enlace copiado'); } } catch (e) { if (e?.name !== 'AbortError') avisar('Copia la dirección del navegador'); }
  };
  const exportar = () => {
    const { objetivos, apuntes, reparaciones } = almacen.estado(), limpio = (t) => Object.values(t).filter((f) => !f.borrado);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ objetivos: limpio(objetivos), apuntes: limpio(apuntes), reparaciones: limpio(reparaciones) }, null, 2)], { type: 'application/json' })); a.download = 'yearin-datos.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <Panel abierto={abierto} onCerrar={onCerrar} origen={origen} titulo="Ajustes">
      {hayCuentas && <Cuenta avisar={avisar} />}
      <Instalar />
      <section className="bloque"><h3 className="titulo">Compartir</h3><p className="cuerpo yi-suave regla">Pasa el enlace para que otra persona use yearin. Tus objetivos no se comparten.</p><Boton variante="secundario" icono="share-2" onClick={compartir}>Compartir yearin</Boton></section>
      <section className="bloque"><h3 className="titulo">Sonido</h3><AjusteSonido /></section>
      <section className="bloque"><h3 className="titulo">Rachas</h3><div className="regla cuerpo yi-suave">
        <p>Empiezas con 3 restablecimientos. Ganas 2 cada mes y 1 más por cada hábito diario que pase el mes entero sin huecos ni ayudas. Puedes guardar hasta 5.</p>
        <p>Salvar un día cuesta 1, con un máximo de dos seguidos. Salvar una semana cuesta 2. Los meses no se restablecen.</p>
        <p>Una celda restablecida conserva la racha, pero no cuenta como cumplida. Si solo olvidaste apuntar ayer, hazlo gratis.</p></div></section>
      {!enPrueba && <section className="bloque"><h3 className="titulo">Año de prueba</h3><p className="cuerpo yi-suave regla">Mira cómo se verá tu año con datos inventados y mueve la fecha a tu gusto. No cambia nada de lo tuyo.</p><Boton variante="secundario" icono="calendar-days" onClick={() => location.assign(import.meta.env.BASE_URL + 'prueba')}>Abrir el año de prueba</Boton></section>}
      <section className="bloque"><h3 className="titulo">Tus datos</h3><Boton variante="secundario" icono="download" onClick={exportar}>Descargar mis datos</Boton></section>
    </Panel>
  );
}
