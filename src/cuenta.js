/** Cuenta opcional con Supabase. Sin las dos variables de entorno, la app funciona igual pero solo en este dispositivo. */
import { useSyncExternalStore } from 'react';
import { almacen, enPrueba } from './almacen.js';
import { sincronizar } from './sincronia.js';

const URL = import.meta.env.VITE_SUPABASE_URL, LLAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const hayCuentas = !!(URL && LLAVE) && !enPrueba;
let foto = { lista: !hayCuentas, usuario: null, correo: null, copia: 'reposo' };
const oyentes = new Set();
const poner = (x) => { foto = { ...foto, ...x }; oyentes.forEach((f) => f()); };
export const usarCuenta = () => useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => foto);

let promesa = null;
const cliente = () => (promesa ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(URL, LLAVE)).catch((e) => { promesa = null; throw e; }));

export async function copiar() {
  if (!foto.usuario) return false;
  poner({ copia: 'copiando' });
  try { await sincronizar(await cliente(), foto.usuario); poner({ copia: 'hecha' }); return true; }
  catch { poner({ copia: 'pendiente' }); return false; }
}
const FRASES = {
  invalid_credentials: 'El correo o la contraseña no coinciden.', user_already_exists: 'Ese correo ya tiene cuenta. Prueba a entrar.', email_exists: 'Ese correo ya tiene cuenta. Prueba a entrar.',
  weak_password: 'Usa una contraseña más larga, de 8 caracteres o más.', email_address_invalid: 'Revisa el correo.', validation_failed: 'Revisa el correo.',
  email_not_confirmed: 'Falta confirmar el correo. Mira tu bandeja de entrada.', over_email_send_rate_limit: 'Se han enviado demasiados correos. Prueba dentro de una hora.', over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
  signup_disabled: 'Ahora mismo no se pueden crear cuentas.',
};
const frase = (e) => FRASES[e?.code] || 'No se ha podido conectar. Prueba otra vez.';
async function entrada(metodo, email, password) {
  try {
    const { data, error } = await (await cliente()).auth[metodo]({ email, password, ...(metodo === 'signUp' && { options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL + 'app' } }) });
    if (error) return { error: frase(error) };
    if (!data.session) return { aviso: 'Te hemos enviado un correo. Ábrelo para confirmar la cuenta y entra después.' };
    return {};
  } catch (e) { return { error: frase(e) }; }
}
export const entrar = (c, p) => entrada('signInWithPassword', c, p);
export const crear = (c, p) => entrada('signUp', c, p);
/** Al salir, este dispositivo se queda vacío. Antes se asegura la copia. */
export async function salir() {
  if (!(await copiar()) || Object.keys(almacen.estado().sucios).length) return { error: 'Aún hay cambios sin copiar. Conéctate y vuelve a intentarlo.' };
  await (await cliente()).auth.signOut({ scope: 'local' });
  almacen.vaciar();
  return {};
}
export async function borrarCuenta() {
  try {
    const c = await cliente(), { error } = await c.rpc('borrar_cuenta');
    if (error) return { error: frase(error) };
    await c.auth.signOut({ scope: 'local' }); almacen.vaciar();
    return {};
  } catch (e) { return { error: frase(e) }; }
}

export async function iniciarCuenta() {
  if (!hayCuentas) return;
  let c;
  try { c = await cliente(); } catch { poner({ lista: true }); return; }
  c.auth.onAuthStateChange((_, sesion) => {
    const u = sesion?.user, nuevo = u && u.id !== foto.usuario;
    poner({ lista: true, usuario: u?.id ?? null, correo: u?.email ?? null });
    if (nuevo) { almacen.adoptar(u.id); setTimeout(copiar, 0); } // fuera del aviso: supabase-js no admite llamadas dentro
  });
  let t = 0;
  almacen.alCambiar(() => { if (!foto.usuario) return; clearTimeout(t); t = setTimeout(copiar, 1200); });
  addEventListener('online', copiar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) copiar(); });
}
