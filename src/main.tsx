import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
// DM Sans, interface + body (variable weight and optical size). Nebula and Orange Avenue are
// self-hosted from /public/fonts; their faces live in styles/fonts.css.
import '@fontsource-variable/dm-sans/opsz.css';
import './styles/global.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
