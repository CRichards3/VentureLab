import { useEffect, useState } from 'react';
const read = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];
export function useRoute() {
  const [r, set] = useState(read);
  useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}
export const go = (path: string, replace = false) => { if (replace) location.replace('#' + path); else location.hash = path; };
