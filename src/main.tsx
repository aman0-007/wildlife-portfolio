import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/libre-caslon-condensed/wght.css';
import '@fontsource-variable/libre-caslon-condensed/wght-italic.css';
import '@fontsource-variable/instrument-sans/wght.css';
import './index.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
