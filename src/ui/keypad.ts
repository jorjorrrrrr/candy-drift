// A keyboard of our own for phones. The phone's keyboard follows the phone's idea
// of upright, not the picture's, so on a sideways game it came out standing up.
// This one is part of the picture and always lies the way the game does.
import { h, letters, store } from './dom';
import { S } from './strings';
let words: Map<string, string[]> | null = null, sounds: Map<string, string[]> | null = null, longest = 6;
const HEAD: Record<string, string> = { b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ', g: 'ㄍ', k: 'ㄎ', h: 'ㄏ', j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', zh: 'ㄓ', ch: 'ㄔ', sh: 'ㄕ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ' };
const TAIL: Record<string, string> = { a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ', eng: 'ㄥ', ong: 'ㄨㄥ', er: 'ㄦ', i: 'ㄧ', ia: 'ㄧㄚ', io: 'ㄧㄛ', ie: 'ㄧㄝ', iao: 'ㄧㄠ', iu: 'ㄧㄡ', iou: 'ㄧㄡ', ian: 'ㄧㄢ', in: 'ㄧㄣ', iang: 'ㄧㄤ', ing: 'ㄧㄥ', iong: 'ㄩㄥ', u: 'ㄨ', ua: 'ㄨㄚ', uo: 'ㄨㄛ', uai: 'ㄨㄞ', ui: 'ㄨㄟ', uei: 'ㄨㄟ', uan: 'ㄨㄢ', un: 'ㄨㄣ', uen: 'ㄨㄣ', uang: 'ㄨㄤ', ueng: 'ㄨㄥ', v: 'ㄩ', ve: 'ㄩㄝ', van: 'ㄩㄢ', vn: 'ㄩㄣ' };
/** A pinyin syllable in Taiwan's phonetic signs. */
export function zhuyin(p: string): string {
  if (/^([zcs]h|[zcsr])i$/.test(p)) return HEAD[p.slice(0, -1)]; if (p.startsWith('y')) p = /^yu/.test(p) ? 'v' + p.slice(2) : p === 'yong' ? 'iong' : /^yi/.test(p) ? p.slice(1) : 'i' + p.slice(1); else if (p.startsWith('w')) p = p === 'wu' ? 'u' : 'u' + p.slice(1);
  const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(.*)$/.exec(p)!; let f = m[2]; if (/^[jqx]$/.test(m[1] ?? '') && f.startsWith('u')) f = 'v' + f.slice(1); if (f === 'ue') f = 've'; const t = TAIL[f]; return t ? (m[1] ? HEAD[m[1]] : '') + t : '';
}
/** The table of syllables comes only when a name is typed. */
export async function learn() { if (words) return; const { PINYIN } = await import('./pinyin'); words = new Map(PINYIN.split(' ').map((w) => { const k = /^[a-z]+/.exec(w)![0]; longest = Math.max(longest, k.length); return [k, Array.from(w.slice(k.length))]; })); sounds = new Map(); for (const [k, l] of words) { const z = zhuyin(k); if (z) sounds.set(z, [...(sounds.get(z) ?? []), ...l]); } }
/** What the letters typed so far may mean: characters, and how many letters each uses up. */
export function guess(py: string): { use: number; list: string[] } {
  const zy = py >= 'ㄅ', book = zy ? sounds : words; if (!book || !py) return { use: 0, list: [] }; for (let n = Math.min(longest, py.length); n > 0; n--) { const hit = book.get(py.slice(0, n)); if (hit && (n > 1 || py.length === 1 || !'bcdfghjklpqrstwxyz'.includes(py[0]))) { if (n < py.length || !hit.length) return { use: n, list: hit }; const more = [...book].filter(([k]) => k !== py && k.startsWith(py)).flatMap(([, l]) => l.slice(0, 3)); return { use: n, list: [...hit, ...more] }; } }
  const l = [...book].filter(([k]) => k.startsWith(py)).map(([, x]) => x); const out: string[] = []; for (let i = 0; i < 6; i++) for (const x of l) if (x[i]) out.push(x[i]); return { use: py.length, list: out };
}
const EMO = ['😀', '😎', '🥳', '😈', '👻', '🐱', '🐶', '🐰', '🐼', '🦊', '🍓', '🍩', '🍦', '🍫', '🍭', '🧁', '🚗', '🔥', '⚡', '⭐', '💖', '👑', '🌈', '🏆'];
const key = (label: string, fn: () => void, cls = '', name = label) => h<'button'>('button.k' + cls, { type: 'button', tabIndex: -1, onclick: fn, 'data-k': name }, label);
/** Four letters or figures for a room: only those that a code can hold. */
export function codePad(full: (code: string) => void, tick: () => void) {
  let v = ''; const box = h('div.codebox', { id: 'code', role: 'textbox' }), show = () => { box.dataset.v = v; box.replaceChildren(...[0, 1, 2, 3].map((i) => h('i' + (i === v.length ? '.at' : ''), {}, v[i] ?? ''))); }; show();
  const add = (c: string) => { if (v.length >= 4) return; tick(); v += c; show(); if (v.length === 4) full(v); };
  return h('div.col.codepad', {}, box, h('div.keys.eight', {}, ...'23456789QWERTYUPASDFGHJKZXCVBNM'.split('').map((c) => key(c, () => add(c))), key('⌫', () => { tick(); v = v.slice(0, -1); show(); }, '.fn', 'del')));
}
/** A whole small keyboard for names: Chinese by pinyin, letters, figures, faces. */
export function namePad(inp: HTMLInputElement, changed: () => void, go: () => void, tick: () => void) {
  const WAYS = ['注', '拼', '英']; let way = inp.value ? (/^[\x20-\x7e]+$/.test(inp.value) ? 2 : store.get('way', 0)) : store.get('way', /^zh/i.test(navigator.language) ? (/TW|HK|MO|Hant/i.test(navigator.language) ? 0 : 1) : 2), page = 0, up = !inp.value, py = ''; const bar = h('div.cand', {}), body = h('div.col.rows4', {}), root = h('div.keypad', {}, bar, body);
  const add = (s: string) => { inp.value += s; changed(); }, press = (f: () => void) => () => { tick(); f(); draw(); };
  const letter = (c: string) => { if (way < 2) py = (py + c).slice(0, 24); else { add(up ? c.toUpperCase() : c); up = false; } }, del = () => { if (py) py = py.slice(0, -1); else { inp.value = letters(inp.value).slice(0, -1).join(''); changed(); } }, flush = () => { while (py) { const g = guess(py); if (py < 'ㄅ' || !g.list[0]) { if (py < 'ㄅ') add(py); py = ''; } else { add(g.list[0]); py = py.slice(g.use); } } };
  const draw = () => {
    const g = guess(py); bar.replaceChildren(...(py ? [key(py, press(flush), '.raw', 'raw'), ...g.list.slice(0, 60).map((c) => key(c, press(() => { add(c); py = py.slice(g.use); }), '.c'))] : [h('span', {}, page ? S.padMore : [S.padZhu, S.padZh, S.padEn][way])])); if (!py) bar.scrollLeft = 0;
    const L = (s: string) => s.split('').map((c) => key(way === 2 && up ? c.toUpperCase() : c, press(() => letter(c)), '', c)), back = key('⌫', press(del), '.fn', 'del');
    const rows = page ? [Array.from('1234567890', (c) => key(c, press(() => add(c)))), [...EMO.slice(0, 12)].map((c) => key(c, press(() => add(c)))), [...EMO.slice(12)].map((c) => key(c, press(() => add(c))))] : way === 0 ? [[...L('ㄅㄉㄓㄚㄞㄢㄦ'), back], L('ㄆㄊㄍㄐㄔㄗㄧㄛㄟㄣ'), L('ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ'), L('ㄈㄌㄏㄒㄖㄙㄩㄝㄡㄥ')] : [L('qwertyuiop'), L('asdfghjkl'), [way < 2 ? null : key('⇧', press(() => { up = !up; }), '.fn' + (up ? '.on' : ''), 'up'), ...L('zxcvbnm'), back]];
    const last = [key(WAYS[way] + ' ⇄', press(() => { flush(); way = (way + 1) % 3; store.set('way', way); page = 0; }), '.fn', 'lang'), key(page ? S.letters : '123 😀', press(() => { flush(); page = 1 - page; }), '.fn', 'page'), key(S.space, press(() => { if (py && g.list[0]) { add(g.list[0]); py = py.slice(g.use); } else { flush(); add(' '); } }), '.wide', 'space'), page ? back : null, key(S.next, () => { flush(); go(); }, '.go', 'go')];
    body.classList.toggle('five', !page && way === 0); body.replaceChildren(...[...rows, last].map((r) => h('div.kr', {}, ...r)));
  }; draw(); void learn().then(draw); return root;
}
