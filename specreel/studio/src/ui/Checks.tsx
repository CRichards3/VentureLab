import { claimSheet, review } from '../engine/claims';
import { act, title, useStore } from './store';
import { Section, save } from './bits';
import { slug } from './export';
export const RIGHTS = 'photo-rights';
export function Checks() {
  const p = useStore((s) => s.p), flags = review(p), left = flags.filter((f) => !f.proof).length, ok = p.proof?.[RIGHTS] === 'yes';
  return <>
    <Section title="Before you publish"><p>{flags.length ? <>{left ? `${left} of ${flags.length} lines still need a source.` : 'Every flagged line has a source.'}</> : 'No risky wording found.'}</p><p className="hint">This looks for words that ad platforms and regulators ask about, and for numbers you never entered. It cannot tell whether a claim is true or legal. You decide that.</p><label className="check"><input type="checkbox" checked={ok} onChange={(e) => act.proof(RIGHTS, e.target.checked ? 'yes' : '')} /><span>I own these photos and this logo, or have permission to use them in ads.</span></label></Section>
    {flags.map((f) => <article className={f.proof ? 'flag done' : 'flag'} key={f.key}><p className="q">{f.text}</p><p>{f.message}</p><label><span>Where it comes from</span><input value={f.proof ?? ''} placeholder="Test report, supplier sheet, link" onChange={(e) => act.proof(f.key, e.target.value)} /></label></article>)}
    <Section title="Sign-off sheet"><p className="hint">Every line on screen with its source, as a spreadsheet file.</p><button className="btn" disabled={!p.scenes.length} onClick={() => save(new Blob(['\ufeff' + claimSheet(p)], { type: 'text/csv' }), slug(title(p)) + '-claims.csv')}>Save sign-off sheet</button></Section>
  </>;
}
