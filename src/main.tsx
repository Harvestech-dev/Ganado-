import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { createAppContainer } from './app/composition-root';
import { applyColorScheme, loadColorScheme } from './shared/ui/color-scheme';
import './index.css';

// Before the first render, so the page never flashes Día while the lot loads.
applyColorScheme(loadColorScheme());

const root = createRoot(document.getElementById('root')!);

createAppContainer()
  .then((container) =>
    root.render(
      <StrictMode>
        <App container={container} />
      </StrictMode>,
    ),
  )
  .catch((error: unknown) => {
    console.error(error);
    root.render(
      <p className="p-6 text-center text-error">
        No se pudo abrir el almacenamiento local del dispositivo. Revisá que el navegador no esté en modo privado.
      </p>,
    );
  });
