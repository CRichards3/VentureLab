// Writes the sample PDFs and job files to fixtures/ from the same code the app runs: npm run samples
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { exportJob, freshDefaults, sampleJobs } from '../src/engine/jobs';
import { makeCrew, makeProposal } from '../src/pdf';
it('writes fixtures', () => { sampleJobs(freshDefaults()).forEach((j, i) => { const n = `fixtures/sample-${i + 1}-${['straight', 'l-shape-gate', 'slope-double-gate'][i]}`; writeFileSync(`${n}.postline.json`, exportJob(j)); writeFileSync(`${n}-proposal.pdf`, Buffer.from(makeProposal(j).output('arraybuffer'))); writeFileSync(`${n}-crew.pdf`, Buffer.from(makeCrew(j).output('arraybuffer'))); }); });
