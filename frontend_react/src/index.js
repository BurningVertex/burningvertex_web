import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import App from './App';
import './index.css';

const container = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// The production page is prerendered at build time (same app, same look),
// so hydrate the existing markup when it is there; otherwise render fresh.
if (container.hasChildNodes()) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
