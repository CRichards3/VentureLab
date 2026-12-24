import { useMemo, useState } from 'react';
import type { Supplier } from './model';
import { describeStyle, estimate } from './estimate';
import { freshDesign, shape } from './suppliers';
import { backend } from './backend';
import { Logo, theme, Yard3D } from './bits';
import { money, num } from '../engine/units';

const Demo = ({ s, sh }: { s: Supplier; sh: 'back' | 'around' }) => { const d = useMemo(() => ({ ...freshDesign(s), ...shape(sh) }), [s, sh]), e = useMemo(() => estimate(s, d), [s, d]);
  return <article className="demo" style={theme(s)}><div className="bar"><span className="who"><Logo s={s} /><span><b>{s.brand.name}</b><i>{s.place}</i></span></span></div><div className="dst"><Yard3D label={describeStyle(e) + '.'} scene={{ site: d.site, layout: e.layout, spec: e.spec, look: e.style.look, house: d.house }} /></div><div className="dlinks"><a className="go" href={`#/p/${s.slug}`}>Plan a fence</a><a className="ghost" href={`#/admin/${s.slug}`}>See the yard's side</a></div></article>; };
export function Home({ all }: { all: Supplier[] }) {
  const lead = all[0]!, d = useMemo(() => freshDesign(lead), [lead]), e = useMemo(() => estimate(lead, d), [lead, d]), [reset, setReset] = useState('');
  return <div className="home"><header className="htop"><span className="pl">Postline</span><nav><a href="#demos" onClick={x => { x.preventDefault(); document.getElementById('demos')?.scrollIntoView(); }}>Demo yards</a></nav></header>
    <section className="h1"><div><h1>The fence sketch, already worked out.</h1><p>A planner for your yard's website. Your customer lays out the fence on their phone. Your counter gets the plan and a parts list in your own SKUs, ready to price.</p><a className="go" href={`#/p/${lead.slug}`}>Try it as a customer</a></div>
      <figure className="ticket"><figcaption>What lands at the counter <i>sample</i></figcaption><table><tbody>{e.lines.slice(0, 9).map(l => <tr key={l.role}><td>{num(l.qty)}</td><td>{l.sku}</td><td>{l.name}</td></tr>)}</tbody></table><p><span>{Math.round(e.feet)} ft, {describeStyle(e)}</span><b>{money(Math.round(e.subtotal / 100) * 100, true)}</b></p></figure></section>
    <section id="demos" className="demos"><h2>Three invented yards to try</h2><p>Different stock, prices, colors and rules. The first shows exact prices, the second a range, the third none at all.</p><div>{all.filter(s => s.sample).map((s, i) => <Demo key={s.slug} s={s} sh={i === 1 ? 'around' : 'back'} />)}</div></section>
    <section className="know"><div><h2>What it does</h2><ul><li>Works out posts by type, rails, boards, panels, mesh, fittings, gates and concrete.</li><li>Uses your spacing, hole size, waste and frost depth.</li><li>Shows prices, a range, or nothing. You choose.</li><li>Takes a price update from a two-column spreadsheet.</li><li>Goes on your site with two lines of code.</li></ul></div><div><h2>What it does not do yet</h2><ul><li>Send email or text. Requests wait in the inbox, and the server writes an email draft.</li><li>Connect to your order system. You copy or export the list.</li><li>Take payment or place orders.</li><li>Check property lines, permits or engineering.</li><li>Look up satellite images.</li></ul></div><div><h2>Planned price</h2><p>$500 to load your catalogue and set it up, then $149 a month per yard. It is a price we want to test, and nothing is for sale yet.</p></div></section>
    <footer className="hfoot"><p>{backend.mode === 'server' ? 'Running from the local server. Requests are kept in a file on this computer.' : 'Running from a file. Requests stay in this browser.'}</p><button type="button" className="link" onClick={() => { if (confirm('Put all demo yards and requests back to how they started?')) backend.reset().then(() => setReset('Done. The demos are back to their starting point.')).catch(x => setReset(String(x.message ?? x))); }}>Reset the demos</button><span role="status">{reset}</span></footer></div>;
}
/** A made-up yard website with the planner embedded, the way a real one would carry it. */
export function SampleSite({ s }: { s: Supplier }) {
  const src = location.href.split('#')[0] + `#/e/${s.slug}`;
  return <div className="ssite" style={theme(s)}><p className="sample">Sample website for a business that does not exist, to show the planner in place.</p><header><span className="who"><Logo s={s} size={46} /><b>{s.brand.name}</b></span><span className="reach">{s.phone}<i>{s.hours}</i></span></header>
    <section className="intro"><h1>Plan it here. Pick it up when it is ready.</h1><p>{s.brand.tagline}. Lay out your fence below and we will have the list at the counter before you get here.</p></section><iframe title={`Fence planner from ${s.brand.name}`} src={src} /><section className="where">{s.branches.map(b => <div key={b.id}><b>{b.name}</b><span>{b.address}</span><span>{b.phone}</span></div>)}</section></div>;
}
