import { createRoot } from 'react-dom/client';
import '@fontsource/national-park/latin-400.css';
import '@fontsource/national-park/latin-600.css';
import '@fontsource/national-park/latin-700.css';
import '@fontsource/share-tech-mono/latin-400.css';
import './ui/style.css';
import { App } from './ui/App';

createRoot(document.getElementById('root')!).render(<App />);
