import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { initTelegram } from './telegram.js';
import '@fontsource-variable/onest';
import '@fontsource/shojumaru/latin.css';
import '@fontsource-variable/source-serif-4';
import './styles.css';

initTelegram();
createRoot(document.getElementById('root')).render(<App />);
