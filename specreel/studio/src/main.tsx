import { createRoot } from 'react-dom/client';
import './fonts.css';
import '@fontsource-variable/archivo/wdth.css';
import './ui/app.css';
import { App } from './ui/App';
createRoot(document.getElementById('root')!).render(<App />);
