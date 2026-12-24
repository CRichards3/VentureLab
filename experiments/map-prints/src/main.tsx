import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/style.css';
import { loadUiFonts } from './fonts/ui';
import { Landing } from './ui/Landing';
import { App } from './ui/App';
loadUiFonts();
function Root() {
  const [h, setH] = useState(location.hash); useEffect(() => { const f = () => { setH(location.hash); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const app = h.startsWith('#/app'); useEffect(() => { if (app || h === '#/' || !h) scrollTo(0, 0); document.body.classList.toggle('in-app', app); }, [app]); // eslint-disable-line
  return app ? <App query={new URLSearchParams(h.split('?')[1] ?? '')} /> : <Landing />;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
