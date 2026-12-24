import { useEffect, useState } from 'react';
import { pictureUrl } from '../demo/pictures';
import { SAMPLE_AFTER, SAMPLE_BEFORE, SAMPLE_PROPERTY } from '../demo/build';
import { SAMPLE_ROOMS } from '../demo/sampleData';
import { getState, loadAll, errorText } from '../ui/store';
import { openSample } from '../ui/Home';
import { go } from '../ui/router';
import { State } from '../ui/bits';
import page1 from '../../fixtures/report-summary.png?inline';
import page2 from '../../fixtures/report-pair.jpg?inline';
import phone from '../../fixtures/app-room.jpg?inline';

const floor = SAMPLE_ROOMS[0].items.find((i) => i[0] === 'Floor')!;

export function Landing() {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { document.title = 'Asfound: property condition records'; }, []);
  const demo = async () => {
    setBusy(true); setErr('');
    try { await loadAll(); if (getState().status === 'failed') throw new Error(getState().error); if (!getState().properties.some((p) => p.id === SAMPLE_PROPERTY)) await openSample(); go(`/app/compare/${SAMPLE_BEFORE}/${SAMPLE_AFTER}`); }
    catch (e) { setErr(`The sample could not be opened. ${errorText(e)}`); setBusy(false); }
  };
  return (
    <div className="land">
      <header><div className="in"><a className="brand" href="#/">Asfound</a><a className="btn" href="#/app">Open the app</a></div></header>
      <main>
        <section className="hero"><div className="in">
          <div className="hero-top"><h1>The same spot, recorded on both dates.</h1>
            <div className="hero-cta"><p className="big">Asfound is a condition record for people who rent out a few homes themselves. Photograph each item at move-in, photograph it again at move-out, and get a report that lines the two up.</p><button type="button" className="primary" onClick={demo} disabled={busy}>{busy ? 'Opening the sample…' : 'Open the sample comparison'}</button>{err && <p className="err" role="alert">{err}</p>}</div></div>
          <div className="hero-pair">
            <figure><img src={pictureUrl('living-floor-a')} width={800} height={600} alt="Wood floor in an empty room, no marks." /><figcaption><State c={floor[1][0]} /><span className="dim">Move-in, 3 Mar 2025</span></figcaption></figure>
            <figure><img src={pictureUrl('living-floor-b')} width={800} height={600} alt="The same floor with a dark ring stain and two scratches." /><figcaption><State c={floor[2][0]} /><span className="dim">Move-out, 28 Feb 2026</span></figcaption></figure>
          </div>
          <p className="verdict">Living room, floor. Condition recorded: Good on 3 Mar 2025; Damaged on 28 Feb 2026.</p>
          <p className="fine">Sample unit. The pictures are computer-drawn, not photographs of a real home. The sentence is exactly what the app writes.</p>
        </div></section>
        <section className="dark"><div className="in report">
          <div><h2>Two pages from the sample report</h2><div className="notes">
            <p><b>Changed items come first.</b>Everything that was the same on both dates is listed at the back, so nobody has to hunt.</p>
            <p><b>Every photo carries its time and a code.</b>The code comes from the stored picture. Edit the picture and the code no longer matches.</p>
            <p><b>What was not checked is printed too.</b>Gaps in the record are shown, not hidden.</p>
            <p><b>Room to sign and to disagree.</b>Signature lines for both sides, a comments box, and the tenant's remarks in their own words.</p></div></div>
          <div className="report-pages"><img src={page1} alt="Report page: summary of the comparison, listing items with a different recorded condition." /><img src={page2} alt="Report page: paired photos of the same item on two dates with plain statements." /></div>
        </div></section>
        <section><div className="in walk">
          <div><h2>Made to be used standing up</h2><ol>
            <li><b>Pick the rooms</b><span>Two bedrooms, one bath, a garage. Each comes with a list of items you can change.</span></li>
            <li><b>Tap a word, take a photo</b><span>Good, Marked, Damaged or Missing. Anything you skip stays Not checked.</span></li>
            <li><b>At move-out, see the earlier photo first</b><span>Open it, stand in the same place, and take the matching one. The app keeps them paired.</span></li>
            <li><b>Lock it</b><span>The app stops accepting changes to the record. Later comments are added separately, with their own date.</span></li>
            <li><b>Save the PDF</b><span>Print it, sign it, send it. You can leave tenant names off.</span></li></ol></div>
          <img className="phone" src={phone} alt="The app on a phone: the floor item with four condition buttons, the earlier photo, and a take photo button." />
        </div></section>
        <section className="limits"><div className="in"><div className="says">
          <div><h2>What it writes</h2><ul><li>Condition recorded: Good on 3 Mar 2025; Missing on 28 Feb 2026.</li><li>Not checked on 28 Feb 2026.</li><li>Condition recorded: Marked on both dates.</li></ul></div>
          <div className="never"><h2>What it never writes</h2><ul><li>Who caused a change</li><li>Whether something counts as ordinary use</li><li>What anyone should pay</li></ul></div>
        </div><p className="after">Those are for the two of you, and if needed a mediator or a court. A record that sticks to what was seen is fairer to the tenant and easier for a landlord to stand behind.</p></div></section>
        <section><div className="in limits-list"><h2>Before you rely on it</h2><div className="limits" style={{ background: 'none' }}><dl>
          <div><dt>It all stays on your device</dt><dd>No account and no upload. If you lose the phone or clear the browser, the records are gone unless you saved a backup file.</dd></div>
          <div><dt>Codes show changes, not truth</dt><dd>A matching code means a copy is the same as the one the other side was given. It does not show when a photo was taken. Times come from the device clock.</dd></div>
          <div><dt>It is not legal advice</dt><dd>Rules on inspections, photos and deposits differ by place and change. In California, Civil Code 1950.5 as amended by AB 2801 calls for landlord photos at set points. Search results we read on 24 Dec 2026 give two start dates, 1 Apr 2025 and 1 Jul 2025, for different parts. Read the current law, or ask someone who knows it.</dd></div>
          <div><dt>This is a working prototype</dt><dd>There is nothing to buy or sign up for. Try it on the sample first.</dd></div>
        </dl></div></div></section>
      </main>
      <footer><div className="in"><b>Asfound</b><p>Records what was seen and photographed on the dates shown.</p><a href="#/app">Open the app</a></div></footer>
    </div>
  );
}
