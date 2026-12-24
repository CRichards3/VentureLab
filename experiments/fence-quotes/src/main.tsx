import { createRoot } from 'react-dom/client';
import '@fontsource/sofia-sans-extra-condensed/latin-700.css';
import '@fontsource/sofia-sans-extra-condensed/latin-800.css';
import '@fontsource/sofia-sans-semi-condensed/latin-400.css';
import '@fontsource/sofia-sans-semi-condensed/latin-600.css';
import '@fontsource/sofia-sans-semi-condensed/latin-700.css';
import './styles.css';
import { App } from './ui/App';
createRoot(document.getElementById('root')!).render(<App />);
