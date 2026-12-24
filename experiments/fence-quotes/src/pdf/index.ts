import type { Job } from '../engine/types';
import { buildProposal } from '../engine/proposal';
import { priceOption } from '../engine/pricing';
import { proposalPdf } from './proposalPdf';
import { crewPdf } from './crewPdf';
export function makeProposal(job: Job) {
  const on = job.options.filter(o => o.enabled), first = on[0] ?? job.options[0]!, l = priceOption(job, first).takeoff.layout;
  const counts = new Set(on.map(o => priceOption(job, o).takeoff.layout.posts.length));
  const note = `Posts are shown as squares; open squares are gate posts.${counts.size > 1 ? ` Post positions are for the ${first.tier} option; other options use a different spacing.` : ''} ${job.site.lengthBasis === 'ground' ? 'Lengths are measured along the ground.' : 'Lengths are level distances.'}${job.site.runs.some(r => r.segments.some(s => s.tearOut !== 'none')) ? ' Crosses mark old fence to be removed.' : ''} This is not a boundary survey.`;
  return proposalPdf(buildProposal(job), job.site, l, note);
}
export const makeCrew = (job: Job) => crewPdf(job, job.crewOptionId);
