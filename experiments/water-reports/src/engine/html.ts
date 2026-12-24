export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = (d: string) => (/^\d{4}-\d\d-\d\d$/.test(d) ? `${M[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : d);
export const monthYear = (d: string) => (/^\d{4}-\d\d/.test(d) ? `${M[+d.slice(5, 7) - 1].slice(0, 3)} ${d.slice(0, 4)}` : d);
export const monthName = (m: number) => M[m - 1];
export const listText = (a: string[]) => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const W = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
export const numWord = (n: number) => W[n] ?? String(n);
