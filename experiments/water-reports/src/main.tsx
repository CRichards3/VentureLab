import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import fontUri from '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?inline';
import monoUri from '@fontsource-variable/overpass-mono/files/overpass-mono-latin-wght-normal.woff2?inline';
import './ui/app.css';
import { Landing } from './ui/Landing';
import { App } from './ui/App';

const st = document.createElement('style');
st.textContent = `@font-face{font-family:Overpass;src:url(${fontUri}) format("woff2");font-weight:100 900;font-display:block}@font-face{font-family:"Overpass Mono";src:url(${monoUri}) format("woff2");font-weight:300 700;font-display:block}`;
document.head.append(st);

function Root() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const f = () => { setHash(location.hash); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (!hash.startsWith('#/app')) return <Landing />;
  const which = hash.split('/')[2];
  return <App key={which ?? 'own'} source={which === 'larkmoor' || which === 'quarry-bend' ? which : 'own'} fontUri={fontUri} />;
}
createRoot(document.getElementById('root')!).render(<Root />);
