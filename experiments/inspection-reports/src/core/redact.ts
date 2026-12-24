export const WITHHELD = '[name left off]';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Replaces tenant names in free text. Full names match in any case; single parts must match as
 * capitalised words so a tenant called Will does not blank out the verb.
 */
export function redactText(text: string, names: string[]): string {
  let out = text;
  const full = names.map((n) => n.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  const sub = (src: string, flags: string) => { out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${src}(?![\\p{L}\\p{N}])`, flags), WITHHELD); };
  for (const n of full) sub(n.split(/\s+/).map(esc).join('\\s+'), 'giu');
  for (const part of new Set(full.flatMap((n) => n.split(/\s+/)))) if (part.length >= 2) sub(esc(part), 'gu');
  return out;
}
