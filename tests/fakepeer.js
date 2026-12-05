// 테스트용 가짜 PeerJS: 같은 브라우저의 탭끼리 BroadcastChannel로 연결 (실제 WebRTC 아님)
(() => {
  const bc = new BroadcastChannel('fakepeer'), live = {};
  class Em { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } emit(e, ...a) { (this.h[e] || []).slice().forEach(f => f(...a)); } }
  class Conn extends Em {
    constructor(local, remote, cid) { super(); this.local = local; this.peer = remote; this.cid = cid; this.open = false; }
    send(d) { if (!this.open) return; bc.postMessage({ k: 'd', to: this.peer, cid: this.cid, d: JSON.parse(JSON.stringify(d)) }); }
    close() { if (!this.open) return; this.open = false; bc.postMessage({ k: 'c', to: this.peer, cid: this.cid }); this.emit('close'); }
  }
  class Peer extends Em {
    constructor(id) {
      super(); this.id = typeof id === 'string' ? id : 'g' + Math.random().toString(36).slice(2, 9); this.conns = {}; this.wait = {};
      setTimeout(() => { live[this.id] = this; this.emit('open', this.id); }, 60);
    }
    connect(id) {
      const cid = Math.random().toString(36).slice(2), c = new Conn(this.id, id, cid); this.conns[cid] = c;
      bc.postMessage({ k: 'o', to: id, from: this.id, cid });
      this.wait[cid] = setTimeout(() => { delete this.conns[cid]; this.emit('error', { type: 'peer-unavailable' }); }, 900);
      return c;
    }
    _msg(m) {
      if (m.k === 'o') { const c = new Conn(this.id, m.from, m.cid); this.conns[m.cid] = c; bc.postMessage({ k: 'a', to: m.from, cid: m.cid }); c.open = true; this.emit('connection', c); setTimeout(() => c.emit('open'), 0); }
      else if (m.k === 'a') { const c = this.conns[m.cid]; clearTimeout(this.wait[m.cid]); if (c) { c.open = true; c.emit('open'); } }
      else if (m.k === 'd') { const c = this.conns[m.cid]; if (c && c.open) c.emit('data', m.d); }
      else if (m.k === 'c') { const c = this.conns[m.cid]; if (c && c.open) { c.open = false; c.emit('close'); } }
    }
    reconnect() {}
    destroy() { Object.values(this.conns).forEach(c => c.close()); delete live[this.id]; }
  }
  bc.onmessage = e => { const m = e.data, p = live[m.to]; if (p) p._msg(m); };
  window.Peer = Peer;
})();
