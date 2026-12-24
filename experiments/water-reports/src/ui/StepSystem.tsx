import type { StepProps } from './App';
import type { SystemProfile, WaterSource } from '../engine/types';
import { checkPwsid } from '../engine/checks';
import { Field, Pick } from './bits';

export function StepSystem({ p, update }: StepProps) {
  const s = p.system; const set = (k: keyof SystemProfile) => (v: string) => update(x => { (x.system[k] as string) = v; });
  const pw = s.pwsid ? checkPwsid(s.pwsid) : null;
  const src = (i: number, k: keyof WaterSource) => (v: string) => update(x => { (x.system.sources[i][k] as string) = v; });
  return <>
    <fieldset><legend>About the system</legend><div className="grid">
      <Field id="f-name" label="System name" value={s.name} onChange={set('name')} wide />
      <div><Field id="f-pwsid" label="Water system number (PWSID)" hint="Two letters and seven digits" value={s.pwsid} onChange={v => set('pwsid')(v.toUpperCase())} />{pw === 'bad' && <p className="err" role="status">That does not look right. It should be your state’s two letters, then seven digits.</p>}{pw === 'sample' && <p className="hint">Sample number. Not a real system.</p>}</div>
      <Field id="f-population" label="People served" value={s.population?.toString() ?? ''} inputMode="numeric" onChange={v => update(x => { const n = parseInt(v.replace(/\D/g, ''), 10); x.system.population = Number.isFinite(n) ? n : null; })} hint="Decides how it may be delivered" />
      <Pick label="Year the report covers" value={String(p.year)} onChange={v => update(x => { x.year = +v; })} options={[2024, 2025, 2026, 2027].map(y => [String(y), `${y}, due July 1, ${y + 1}`])} />
      <Pick label="How you deliver it" value={s.delivery} onChange={v => update(x => { x.system.delivery = v as SystemProfile['delivery']; })} options={[['', 'Not decided'], ['mail', 'Mail or hand deliver'], ['electronic', 'Email or web link'], ['waiver', 'State mailing waiver']]} />
    </div></fieldset>
    <fieldset><legend>Who people should contact</legend><div className="grid">
      <Field id="f-contactName" label="Name" value={s.contactName} onChange={set('contactName')} /><Field label="Role" value={s.contactTitle} onChange={set('contactTitle')} />
      <Field id="f-phone" label="Phone" type="tel" value={s.phone} onChange={set('phone')} /><Field label="Email (optional)" type="email" value={s.email} onChange={set('email')} />
      <Field label="Address (optional)" value={s.address} onChange={set('address')} /><Field label="Web page (optional)" value={s.website} onChange={set('website')} />
      <Field id="f-paperCopy" label="How to ask for a paper copy" value={s.paperCopy} onChange={set('paperCopy')} area />
      <Field id="f-translation" label="How to get help in another language" hint="Write it in the languages your customers use" value={s.translation} onChange={set('translation')} area />
      <Field id="f-meetings" label="How the public can take part" hint="Meeting dates, time and place" value={s.meetings} onChange={set('meetings')} area />
    </div></fieldset>
    <fieldset><legend>Where the water comes from</legend>
      {s.sources.map((x, i) => <div className="grid three" key={i}><Field id={i ? undefined : 'f-sources'} label={`Source ${i + 1}`} value={x.name} onChange={src(i, 'name')} placeholder="Well 1" />
        <Pick label="Type" value={x.kind} onChange={src(i, 'kind')} options={[['groundwater', 'Groundwater (well or spring)'], ['surface water', 'Surface water (lake or river)'], ['purchased', 'Bought from another system']]} />
        <div className="with"><Field label="Where it is" value={x.where} onChange={src(i, 'where')} />{s.sources.length > 1 && <button type="button" onClick={() => update(q => { q.system.sources.splice(i, 1); })} aria-label={`Remove source ${i + 1}`}>Remove</button>}</div></div>)}
      <button type="button" style={{ marginBottom: 16 }} onClick={() => update(x => { x.system.sources.push({ name: '', kind: 'groundwater', where: '' }); })}>Add a source</button>
      <div className="grid"><Field label="Treatment, in a sentence (optional)" value={s.treatment} onChange={set('treatment')} area />
        <Field id="f-assessment" label="Source water assessment" hint="When it was done and how to see it" value={s.assessment} onChange={set('assessment')} area /></div>
    </fieldset>
    <fieldset><legend>Lead</legend><div className="grid">
      <Field id="f-leadEfforts" label="What you do to keep lead out of the water" hint="How often you sample taps, how you control corrosion, and any lines you replace" value={s.leadEfforts} onChange={set('leadEfforts')} area />
      <Field id="f-serviceLines" label="How to see the service line inventory" hint="Say it has been prepared and how to see it. Add the web link if it is online" value={s.serviceLines} onChange={set('serviceLines')} area /></div></fieldset>
  </>;
}
