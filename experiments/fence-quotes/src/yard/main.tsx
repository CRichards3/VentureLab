import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/public-sans/latin-400.css'; import '@fontsource/public-sans/latin-600.css'; import '@fontsource/public-sans/latin-700.css';
import '@fontsource/zilla-slab/latin-700.css'; import '@fontsource/archivo/latin-800.css'; import '@fontsource/big-shoulders/latin-800.css';
import './yard.css';
import type { Supplier } from './model';
import { backend } from './backend';
import { Planner } from './Planner';
import { Admin } from './Admin';
import { Home, SampleSite } from './Home';
const read = () => location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
function App() {
  const [r, setR] = useState(read), [data, setData] = useState<{ key: string; s: Supplier | null; all: Supplier[] } | null>(null), [err, setErr] = useState(''), [page, slug, rest] = r, key = r.join('/');
  useEffect(() => { const f = () => setR(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { let on = true; setErr(''); (page && slug ? (page === 'admin' ? backend.full(slug) : backend.supplier(slug)).then(s => ({ key, s, all: [] as Supplier[] })) : backend.suppliers().then(all => ({ key, s: null, all }))).then(v => { if (on) { setData(v); window.scrollTo(0, 0); document.title = v.s ? `${v.s.brand.name}: ${page === 'admin' ? 'fence desk' : 'fence planner'}` : 'Postline for fence yards'; } }).catch(e => on && setErr(String(e.message ?? e))); return () => { on = false; }; }, [key]); // eslint-disable-line
  if (err) return <div className="msg"><h1>This page did not load.</h1><p>{err}</p><button type="button" className="ghost" onClick={() => location.reload()}>Try again</button></div>;
  if (!data || data.key !== key) return <div className="msg" role="status">Loading</div>;
  if (!page) return <Home all={data.all} />;
  if (!data.s) return <div className="msg"><h1>There is no yard at this address.</h1><p>Check the link, or <a href="#/">go to the start</a>.</p></div>;
  if (page === 'admin') return <Admin key={key} start={data.s} tab={rest} />;
  if (page === 'site') return <SampleSite s={data.s} />;
  return <Planner key={key} s={data.s} embed={page === 'e'} shared={rest} />;
}
createRoot(document.getElementById('root')!).render(<App />);
