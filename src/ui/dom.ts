type Kid = Node | string | false | null | undefined;
/** A tiny helper to make elements: h('div.card', {onclick}, ...children). Text is always text, never markup. */
export function h<K extends keyof HTMLElementTagNameMap = 'div'>(tag: string, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k === 'svg') e.innerHTML = v as string; else if (k === 'style') for (const [a, b] of Object.entries(v as object)) e.style.setProperty(a, String(b)); else if (k.startsWith('on') || k in e) (e as unknown as Record<string, unknown>)[k] = v; else e.setAttribute(k, String(v)); }
  for (const c of kids) if (c) e.append(c); return e as HTMLElementTagNameMap[K];
}
/** Counts what people see as one letter: an emoji family is one. */
export function letters(s: string): string[] { const G = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter; return G ? Array.from(new G('zh', { granularity: 'grapheme' }).segment(s), (x) => x.segment) : Array.from(s); }
export const trimName = (s: string) => letters(s.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trimStart()).slice(0, 30).join('');
export const shortName = (s: string, n = 8) => { const l = letters(s); return l.length > n ? l.slice(0, n).join('') + '…' : s; };
export const clockText = (ticks: number) => { const t = ticks / 60, m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0'); return m ? `${m}:${s}` : s; };
/** Kept in this browser only; Safari may forget after a while and the game must not mind. */
export const store = { get<T>(k: string, d: T): T { try { const v = localStorage.getItem('candy-drift.' + k); return v === null ? d : (JSON.parse(v) as T); } catch { return d; } }, set(k: string, v: unknown) { try { localStorage.setItem('candy-drift.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
