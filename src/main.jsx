import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './sistema/tokens.css';
import './sistema/sistema.css';
import './app.css';
import { App } from './App.jsx';
import { iniciarCuenta } from './cuenta.js';

registerSW({ immediate: true });
iniciarCuenta();
createRoot(document.getElementById('raiz')).render(<App />);
