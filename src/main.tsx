import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

class ErrorScreen extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <main className="view" id="who"><div><div><h1>Algo ha fallado</h1><p>Tus dibujos guardados siguen aquí.</p><div className="row"><button className="btn" onClick={() => location.reload()}>Volver a empezar</button></div></div></div></main> : this.props.children; }
}
// Safari ignora user-scalable en la web; sus eventos de gesto sí se pueden cancelar. El lienzo usa los suyos.
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
createRoot(document.getElementById('root')!).render(<StrictMode><ErrorScreen><App /></ErrorScreen></StrictMode>);
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => { /* sin él, la app sigue funcionando con conexión */ }); });
