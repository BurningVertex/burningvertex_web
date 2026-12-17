import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import './index.css';

const container = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// The production page is prerendered at build time (same app, same look)
// so visitors and search engines get full content in the first HTML.
// React then renders fresh over it, seeded with the same Sanity data
// baked into the page (src/prerenderedData.js), so the content does not
// change or flash. Hydrating instead produced React #418 mismatch
// errors: the prerendered markup carries framer-motion's finished
// animation styles, which never match a first client render.
createRoot(container).render(app);
