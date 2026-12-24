// Friends connect straight to each other. The free PeerJS server only makes
// the introduction; there is no relay, so nothing here can ever cost money.
import { Peer, type DataConnection, type PeerOptions } from 'peerjs';
import { VERSION } from '../ui/strings';

const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0 O 1 I L
const PRE = 'candydrift-v1-';
export const cleanCode = (s: string) => s.toUpperCase().split('').filter((c) => ABC.includes(c)).join('').slice(0, 4);
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => ABC[n % ABC.length]).join('');
const options = (): PeerOptions => { const o: PeerOptions = { debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } }; if (import.meta.env.MODE === 'test') { const t = (window as unknown as { __peer?: PeerOptions }).__peer; if (t) Object.assign(o, t); } return o; };

export type Msg = { t: string; [k: string]: unknown };
export interface Link { id: string; send(m: Msg): void; fast(a: ArrayBuffer): void; close(): void; heard: number; ping: number }
/** One friend: a dependable lane for facts, a fast lane for positions. */
class Wire implements Link {
  id = ''; heard = performance.now(); ping = 0; private lane: RTCDataChannel | null = null; onFast: (a: Float32Array) => void = () => {}; onMsg: (m: Msg) => void = () => {}; onClose: () => void = () => {}; private shut = false;
  constructor(readonly c: DataConnection) {
    c.on('data', (d) => { this.heard = performance.now(); if (d && typeof d === 'object' && typeof (d as Msg).t === 'string') { const m = d as Msg; if (m.t === 'ping') this.send({ t: 'pong', at: m.at }); else if (m.t === 'pong') this.ping = performance.now() - Number(m.at); else this.onMsg(m); } });
    c.on('close', () => this.gone()); c.on('error', () => this.gone()); c.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') this.gone(); });
    const open = () => { try { const l = c.peerConnection.createDataChannel('fast', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); l.binaryType = 'arraybuffer'; l.onmessage = (e) => { this.heard = performance.now(); if (e.data instanceof ArrayBuffer && e.data.byteLength % 4 === 0) this.onFast(new Float32Array(e.data)); }; this.lane = l; } catch { this.lane = null; } }; if (c.open) open(); else c.on('open', open);
  }
  private gone() { if (this.shut) return; this.shut = true; this.onClose(); }
  send(m: Msg) { if (this.c.open) try { void this.c.send(m); } catch { /* it is closing */ } }
  fast(a: ArrayBuffer) { const l = this.lane; if (l?.readyState === 'open' && l.bufferedAmount < 6000) try { l.send(a); } catch { /* the next one will do */ } }
  close() { this.c.close(); this.gone(); }
}

export class Host {
  code = ''; links = new Map<string, Wire>(); private peer: Peer | null = null; private n = 0;
  onJoin: (l: Link, hello: Msg) => void = () => {}; onMsg: (l: Link, m: Msg) => void = () => {}; onFast: (l: Link, a: Float32Array) => void = () => {}; onLeave: (l: Link) => void = () => {};
  open(tries = 6): Promise<string> {
    return new Promise((ok, no) => { const code = newCode(), p = new Peer(PRE + code, options()); let done = false; const give = setTimeout(() => { if (!done) { done = true; p.destroy(); no(new Error('slow')); } }, 10000);
      p.on('open', () => { if (done) return; done = true; clearTimeout(give); this.peer = p; this.code = code; ok(code); }); p.on('error', (e) => { if (done) return; done = true; clearTimeout(give); p.destroy(); if (e.type === 'unavailable-id' && tries > 0) this.open(tries - 1).then(ok, no); else no(e); });
      p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
      p.on('connection', (c) => { const w = new Wire(c); w.id = 'p' + ++this.n; let hi = false; w.onMsg = (m) => { if (!hi) { if (m.t !== 'hello') return; hi = true; this.links.set(w.id, w); this.onJoin(w, m); return; } this.onMsg(w, m); }; w.onFast = (a) => { if (hi) this.onFast(w, a); }; w.onClose = () => { if (this.links.delete(w.id)) this.onLeave(w); }; }); });
  }
  all(m: Msg, except?: string) { for (const [id, l] of this.links) if (id !== except) l.send(m); }
  fastAll(a: ArrayBuffer) { for (const l of this.links.values()) l.fast(a); }
  close() { for (const l of [...this.links.values()]) l.close(); this.peer?.destroy(); this.peer = null; }
}

export class Guest {
  private peer: Peer | null = null; wire: Wire | null = null; onMsg: (m: Msg) => void = () => {}; onFast: (a: Float32Array) => void = () => {}; onLost: () => void = () => {}; private quit = false;
  constructor(readonly code: string) {}
  /** Rejects with 'none' (no such room), 'net' (cannot get through) or 'server'. */
  join(hello: Msg): Promise<void> {
    return new Promise((ok, no) => { this.wire = null; this.peer?.destroy(); const p = (this.peer = new Peer(options())); let done = false; const end = (why?: string) => { if (done) return; done = true; clearTimeout(give); if (why) { p.destroy(); no(new Error(why)); } else ok(); }; const give = setTimeout(() => end('net'), 10000);
      p.on('error', (e) => end(e.type === 'peer-unavailable' ? 'none' : e.type === 'webrtc' ? 'net' : 'server')); p.on('open', () => { const c = p.connect(PRE + this.code, { reliable: true, serialization: 'json' }), w = new Wire(c); w.onMsg = (m) => this.onMsg(m); w.onFast = (a) => this.onFast(a); w.onClose = () => { if (!done) end('net'); else if (!this.quit && this.wire === w) { this.wire = null; this.onLost(); } }; c.on('open', () => { this.wire = w; w.send({ ...hello, t: 'hello', v: VERSION }); end(); }); }); });
  }
  send(m: Msg) { this.wire?.send(m); } fast(a: ArrayBuffer) { this.wire?.fast(a); }
  close() { this.quit = true; this.wire?.close(); this.peer?.destroy(); this.peer = null; }
}
