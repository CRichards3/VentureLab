import { emptySite, freshDefaults, newJob, runFrom } from '../../src/engine/jobs';
import { optionFor, specFor } from '../../src/engine/systems';
import type { FenceSpec, Gate, Job, Run } from '../../src/engine/types';
export const site = (runs: Run[], gates: Gate[] = [], more = {}) => ({ ...emptySite(), runs, gates, ...more });
export const gate = (segmentId: string, offset: number, opening: number, kind: 'walk' | 'double' = 'walk', id = 'g' + offset): Gate => ({ id, segmentId, offset, opening, kind });
export const job = (p: Partial<Job> = {}): Job => newJob(freshDefaults(), p);
export const wood = (p: Partial<FenceSpec> = {}) => specFor('wood-pine', p);
export { runFrom, optionFor, specFor, emptySite, freshDefaults };
