import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './sistema/tokens.css';
import './sistema/sistema.css';
import './app.css';
import { App } from './App.jsx';
import { iniciarCuenta } from './cuenta.js';
import { recibirMudanza } from './mudanza.js';

registerSW({ immediate: true });
recibirMudanza().then(() => {
  iniciarCuenta();
  createRoot(document.getElementById('raiz')).render(<App />);
});
