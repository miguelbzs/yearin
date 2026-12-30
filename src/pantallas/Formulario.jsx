import { useState } from 'react';
import { Boton, BotonIcono, Campo, Cifra, Icono, Selector, sonar } from '../sistema/index.jsx';
import { guardarObjetivo, nuevoId } from '../almacen.js';
import { aDia, aTexto, cambioDesde, primero } from '../motor.js';
import { CATEGORIAS, fechaLarga, leerNumero, num } from '../textos.js';

const TIPOS = [{ valor: 'habito', texto: 'Hábito' }, { valor: 'meta', texto: 'Meta' }];
const RITMOS = [{ valor: 'dia', texto: 'Día' }, { valor: 'semana', texto: 'Semana' }, { valor: 'mes', texto: 'Mes' }];
const LIMITE = { dia: [1, 20, 1], semana: [1, 7, 3], mes: [1, 28, 4] };
const UNIDAD = { dia: ['vez al día', 'veces al día'], semana: ['día por semana', 'días por semana'], mes: ['día al mes', 'días al mes'] };
const EJEMPLO = { habito: 'Leer 20 páginas', meta: 'Correr 600 km' };

export function Formulario({ anio, hoy, objetivo, orden = 0, onGuardado, onCancelar }) {
  const o = objetivo;
  const [tipo, setTipo] = useState(o?.tipo || 'habito'), [titulo, setTitulo] = useState(o?.titulo || ''), [cat, setCat] = useState(o?.categoria || null);
  const [ritmo, setRitmo] = useState(o?.ritmo || 'dia'), [veces, setVeces] = useState(o?.versiones.at(-1)?.veces || 1);
  const [total, setTotal] = useState(o?.meta_total ? num(o.meta_total).replace(/\./g, '') : ''), [uni, setUni] = useState(o?.unidad || '');
  const [err, setErr] = useState({});
  const [min, max] = LIMITE[ritmo];
  const guardar = (e) => {
    e.preventDefault();
    const m = leerNumero(total), fallos = {};
    if (!titulo.trim()) fallos.titulo = 'Escribe qué quieres hacer.';
    if (!cat) fallos.cat = 'Elige una categoría.';
    if (tipo === 'meta' && !(m > 0)) fallos.total = 'Escribe un número mayor que cero.';
    setErr(fallos);
    if (Object.keys(fallos).length) { e.target.querySelector(fallos.titulo ? 'input[name=titulo]' : fallos.cat ? '.categorias input' : 'input[name=total]')?.focus(); return; }
    const inicio = o?.inicio || aTexto(Math.max(hoy, primero(anio)));
    let versiones = o?.versiones || [{ desde: inicio, veces }];
    if (o && tipo === 'habito' && versiones.at(-1).veces !== veces) {
      const desde = cambioDesde(o, hoy);
      versiones = [...versiones.filter((v) => v.desde < desde), { desde, veces }];
    }
    const fila = { ...(o || { id: nuevoId(), anio, orden, inicio }), tipo, titulo: titulo.trim(), categoria: cat, ritmo: tipo === 'habito' ? ritmo : null, versiones: tipo === 'habito' ? versiones : [], meta_total: tipo === 'meta' ? m : null, unidad: tipo === 'meta' ? uni.trim() || null : null };
    guardarObjetivo(fila); onGuardado(fila);
  };
  const cambia = o && tipo === 'habito' && o.versiones.at(-1).veces !== veces && hoy >= aDia(o.inicio);
  return (
    <form className="formulario" onSubmit={guardar} noValidate>
      {!o && <div className="bloque"><Selector etiqueta="Tipo de objetivo" opciones={TIPOS} valor={tipo} onCambio={setTipo} />
        <p className="nota yi-suave ayuda">{tipo === 'habito' ? 'Algo que se repite, como ir al gimnasio.' : 'Una cifra que alcanzar, como 600 km o 60 temas.'}</p></div>}
      <Campo etiqueta="Objetivo" name="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} error={err.titulo} ayuda="Empieza por un verbo." placeholder={EJEMPLO[tipo]} maxLength={80} autoComplete="off" />
      <fieldset className="categorias"><legend className="etiqueta">Categoría</legend>
        <div>{CATEGORIAS.map((c) => <label key={c.id} className="etiqueta" data-activo={cat === c.id || undefined}><input type="radio" name="categoria" checked={cat === c.id} onChange={() => { sonar('toque'); setCat(c.id); }} /><Icono nombre={c.icono} tam={18} />{c.texto}</label>)}</div>
        {err.cat && <p className="nota error"><Icono nombre="aviso" tam={16} />{err.cat}</p>}
      </fieldset>
      {tipo === 'habito' ? (
        <div className="bloque">
          <span className="etiqueta">{o ? 'Frecuencia' : 'Se mide por'}</span>
          {!o && <Selector etiqueta="Se mide por" opciones={RITMOS} valor={ritmo} onCambio={(r) => { setRitmo(r); setVeces(LIMITE[r][2]); }} />}
          <div className="contador">
            <BotonIcono icono="menos" etiqueta="Menos" disabled={veces <= min} onClick={() => setVeces(veces - 1)} />
            <span aria-live="polite"><Cifra valor={veces} /><span className="etiqueta yi-suave">{UNIDAD[ritmo][veces === 1 ? 0 : 1]}</span></span>
            <BotonIcono icono="mas" etiqueta="Más" disabled={veces >= max} onClick={() => setVeces(veces + 1)} />
          </div>
          {cambia && <p className="nota yi-suave ayuda">Vale desde el {fechaLarga(aDia(cambioDesde(o, hoy)))}. Lo anterior no cambia.</p>}
          {o && <p className="nota yi-suave ayuda">Para medirlo por otro periodo, crea un objetivo nuevo.</p>}
        </div>
      ) : (
        <div className="pareja">
          <Campo etiqueta="Cifra" name="total" inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} error={err.total} placeholder="600" autoComplete="off" />
          <Campo etiqueta="Unidad" value={uni} onChange={(e) => setUni(e.target.value)} placeholder="km" maxLength={20} autoComplete="off" autoCapitalize="none" />
        </div>
      )}
      <div className="fila"><Boton type="submit">{o ? 'Guardar cambios' : 'Añadir objetivo'}</Boton>{onCancelar && <Boton variante="texto" onClick={onCancelar}>Cancelar</Boton>}</div>
    </form>
  );
}
