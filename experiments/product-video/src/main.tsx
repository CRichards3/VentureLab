import './fonts.css';
import '@fontsource-variable/archivo/wdth.css';
import './ui/app.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './engine/api';
import type { Project } from './engine/types';
import { SAMPLES } from './samples';
import { Landing } from './ui/Landing';
import { readSaved, validProject } from './ui/store';
import { Studio } from './ui/Studio';

window.specreel = api;
function App() {
  const [hash, setHash] = useState(location.hash); const [start, setStart] = useState<Project | null>(null); const app = hash.startsWith('#/app');
  useEffect(() => { const f = () => { setHash(location.hash); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (!app) { setStart(null); return; } let live = true; void readSaved().then((p) => { if (live) setStart(p && validProject(p) ? p : SAMPLES[0]!.make()); }); return () => { live = false; }; }, [app]);
  if (hash.startsWith('#/engine')) return null; if (!app) return <Landing />; if (!start) return <p className="boot">Opening the studio…</p>; return <Studio initial={start} />;
}
createRoot(document.getElementById('root')!).render(<App />);
