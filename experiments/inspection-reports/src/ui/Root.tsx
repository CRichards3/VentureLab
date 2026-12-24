import { useEffect } from 'react';
import { useRoute } from './router';
import { loadAll, useStore } from './store';
import { Landing } from '../landing/Landing';
import { Home } from './Home';
import { PropertyPage } from './PropertyPage';
import { NewInspection, NewProperty } from './Forms';
import { InspectionPage } from './InspectionPage';
import { RoomPage } from './RoomPage';
import { ComparePage } from './ComparePage';
import { DataPage } from './DataPage';
import { Shell } from './bits';

export function Root() {
  const route = useRoute(), s = useStore(), inApp = route.startsWith('/app');
  useEffect(() => { if (inApp) void loadAllOnce(); }, [inApp]);
  if (!inApp) return <Landing />;
  if (s.status === 'loading') return <Shell title="Opening your records"><p role="status">Reading what is stored on this device…</p></Shell>;
  if (s.status === 'failed') return (
    <Shell title="Storage is not available"><p>Asfound keeps everything on this device and could not open its storage. The browser said: {s.error}</p>
      <p>This usually happens in a private window, or when site data is blocked. Open the page in a normal window and try again.</p><button type="button" className="strong" onClick={() => void loadAll()}>Try again</button></Shell>
  );
  const p = route.split('/').slice(2).map(decodeURIComponent);
  if (!p[0]) return <Home />;
  if (p[0] === 'new') return <NewProperty />;
  if (p[0] === 'data') return <DataPage />;
  if (p[0] === 'p' && p[1]) { const prop = s.properties.find((x) => x.id === p[1]); if (prop) return p[2] === 'new' ? <NewInspection key={prop.id} property={prop} /> : <PropertyPage key={prop.id} property={prop} />; }
  if (p[0] === 'i' && p[1]) {
    const i = s.inspections.find((x) => x.id === p[1]), prop = i && s.properties.find((x) => x.id === i.propertyId);
    if (i && prop) { const base = s.inspections.find((x) => x.id === i.baselineId), room = p[2] === 'r' ? i.rooms.find((r) => r.id === p[3]) : undefined; return room ? <RoomPage key={room.id} inspection={i} room={room} baseline={base} focusItem={p[4]} /> : <InspectionPage key={i.id} inspection={i} property={prop} baseline={base} />; }
  }
  if (p[0] === 'compare' && p[1] && p[2]) {
    const a = s.inspections.find((x) => x.id === p[1]), b = s.inspections.find((x) => x.id === p[2]), prop = a && s.properties.find((x) => x.id === a.propertyId);
    if (a && b && prop && a.id !== b.id && a.propertyId === b.propertyId) return <ComparePage key={a.id + b.id} a={a} b={b} property={prop} />;
  }
  return <Shell title="Not found on this device" back="/app" backLabel="Properties"><p>This record is not stored here. It may have been deleted, or made on another device. Records only move between devices through a backup file.</p></Shell>;
}
let once: Promise<void> | null = null;
const loadAllOnce = () => (once ??= loadAll());
