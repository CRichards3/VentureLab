import type { Site } from '../engine/types';
import type { Layout } from '../engine/layout';
import { longDate, type ProposalView } from '../engine/proposal';
import { money } from '../engine/units';
import { Plan } from './Plan';
/** On-screen copy of the customer PDF. It is given the same whitelisted view and nothing else. */
export function ProposalSheet({ v, site, layout, brief }: { v: ProposalView; site: Site; layout: Layout; brief?: boolean }) {
  return <article className="paper" aria-label="Customer proposal preview">
    <header><div><h3 className="co">{v.company.name || 'Your company'}</h3><p>{v.company.phone}</p></div><div className="r"><h3>Fence proposal</h3><p>No. {v.number}<br />Prices hold until {longDate(v.validUntil)}</p></div></header>
    <StringRule />
    {v.sample && <p className="samplenote">Sample job with sample prices. Not an offer.</p>}
    <p className="for">{v.customer.name || 'Customer name'}<span>{v.customer.address}</span></p>
    <Plan site={site} layout={layout} still label="Scale drawing of the fence line" />
    <h4>The work</h4><ul>{v.scope.map((s, i) => <li key={i}>{s}</li>)}</ul>
    <h4>{v.options.length > 1 ? 'Pick one option' : 'Your fence'}</h4>
    <div className="opts" data-n={v.options.length}>{v.options.map(o => <section key={o.id}><h5>{o.tier}</h5><p className="t">{o.title}</p><p className="p">{money(o.totalCents, true)}</p>{v.taxPct > 0 && <p className="x">{money(o.priceCents, true)} + {money(o.taxCents)} tax</p>}<ul>{o.features.map(f => <li key={f}>{f}</li>)}</ul></section>)}</div>
    {!brief && <><div className="two"><div><h4>Included</h4><ul>{v.inclusions.map((s, i) => <li key={i}>{s}</li>)}</ul></div><div><h4>Not included</h4><ul>{v.exclusions.map((s, i) => <li key={i}>{s}</li>)}</ul></div></div>
      <h4>Before we dig</h4><ul>{v.beforeWeDig.map((s, i) => <li key={i}>{s}</li>)}</ul></>}
    <h4>Payments</h4>
    <div className="scroll" tabIndex={0} role="group" aria-label="Payment schedule"><table><thead><tr><th scope="col">Step</th>{v.options.map(o => <th scope="col" key={o.id}>{o.tier}</th>)}</tr></thead><tbody>{v.deposit.map((d, i) => <tr key={i}><td>{d.label} ({d.pct}%)</td>{d.amounts.map((a, k) => <td key={k}>{money(a)}</td>)}</tr>)}</tbody></table></div>
    <div className="signs"><span>Signature</span><span>Printed name</span><span>Date</span></div>
  </article>;
}
export const StringRule = ({ n = 11 }: { n?: number }) => <div className="rule" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>;
