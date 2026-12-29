// Up to MAX browsers in one castle. Everyone connects to the inviter ("host"), who passes messages on and decides
// who gets the two seats at the table. PeerJS's public broker only introduces the browsers to each other by room code.
// Member ids are PeerJS ids; the camera goes straight from one player to the other and never to spectators.
export const MAX = 8;
const RELAY = ['p', 's', 'c', 'd', 'doors', 'novid'];

export function connect({ code, host, onUp, onDown, onJoin, onLeave, onSeats, onRefused, onFull, onMsg, onError, onVideo }) {
  const hostId = 'buyucu-oda-tr2-' + code, links = new Map(); // links: host = every guest, guest = only the host
  let peer, stream = null, out = null, rival = null, dead = false, timer, seats = [null, null], members = [];
  const put = (l, m) => { if (l?.c.open) l.c.send(m); };
  const all = (m, but) => { for (const [id, l] of links) if (id !== but) put(l, m); };
  const obj = m => m && typeof m === 'object' && !Array.isArray(m);

  // ---- host side
  const setSeats = s => { seats = s; all({ t: 'seats', s }); onSeats(s); };
  function take(id) { if (!seats.includes(id)) { const k = seats.indexOf(null); if (k < 0) return id === hostId ? onRefused() : put(links.get(id), { t: 'no' }); seats = seats.with ? seats.with(k, id) : seats.map((v, i) => i === k ? id : v); } setSeats(seats); }
  function free(id) { if (seats.includes(id)) setSeats(seats.map(v => v === id ? null : v)); }
  function guestGone(id, c) { const l = links.get(id); if (!l || l.c !== c) return; links.delete(id); try { c.close(); } catch {} all({ t: 'out', id }); free(id); onLeave(id); }
  function admit(c) {
    const id = c.peer;
    c.on('open', () => {
      const old = links.get(id); if (old) guestGone(id, old.c); // the same browser came back before we noticed it was gone
      if (links.size >= MAX - 1) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      c.send({ t: 'hi', all: [hostId, ...links.keys()] }); all({ t: 'in', id });
      links.set(id, { c, seen: Date.now() }); c.send({ t: 'seats', s: seats }); onJoin(id, true);
    });
    c.on('data', m => {
      const l = links.get(id); if (!l || l.c !== c) return; l.seen = Date.now(); if (!obj(m)) return;
      if (m.t === 'sit') take(id); else if (m.t === 'up') free(id);
      else if (RELAY.includes(m.t)) { all({ t: 'm', f: id, m }, id); heard(id, m); }
    });
    c.on('close', () => guestGone(id, c)); c.on('error', () => guestGone(id, c));
  }

  // ---- guest side
  function hostGone(c) { const l = links.get(hostId); if (!l || l.c !== c) return; links.clear(); const was = members; members = []; seats = [null, null]; was.forEach(id => onLeave(id)); try { c.close(); } catch {} if (dead) return; onDown(); retry(); }
  function call() {
    const c = peer.connect(hostId, { reliable: true });
    c.on('data', m => {
      if (!obj(m)) return;
      if (m.t === 'full') { onFull(); return; }
      if (m.t === 'hi' && !links.has(hostId)) { links.set(hostId, { c, seen: Date.now() }); clearTimeout(timer); members = (Array.isArray(m.all) ? m.all : []).slice(0, MAX).map(String); onUp(); members.forEach(id => onJoin(id, false)); return; }
      const l = links.get(hostId); if (!l || l.c !== c) return; l.seen = Date.now();
      if (m.t === 'in') { const id = String(m.id); if (!members.includes(id) && members.length < MAX) { members.push(id); onJoin(id, true); } }
      else if (m.t === 'out') { members = members.filter(x => x !== m.id); onLeave(String(m.id)); }
      else if (m.t === 'seats') { if (Array.isArray(m.s)) { seats = [0, 1].map(i => typeof m.s[i] === 'string' ? m.s[i] : null); onSeats(seats); } }
      else if (m.t === 'no') onRefused();
      else if (m.t === 'm' && obj(m.m) && members.includes(m.f)) heard(m.f, m.m);
      else if (RELAY.includes(m.t)) heard(hostId, m);
    });
    c.on('close', () => hostGone(c)); c.on('error', () => hostGone(c));
  }
  const retry = () => { clearTimeout(timer); timer = setTimeout(() => { if (dead || links.has(hostId)) return; if (peer.destroyed) return open(); if (peer.disconnected) peer.reconnect(); else call(); retry(); }, 3500); };

  // ---- both
  function heard(id, m) { if (m.t === 'novid') { if (id === rival) onVideo(null); } else onMsg(id, m); }
  const share = () => { out?.close(); out = null; if (stream && rival) out = peer.call(rival, stream); };
  function open() {
    peer = host ? new Peer(hostId) : new Peer();
    peer.on('open', () => { if (host) onUp(); else if (!links.has(hostId)) { call(); retry(); } });
    peer.on('connection', c => { if (host) admit(c); else c.close(); });
    peer.on('call', c => { if (c.peer !== rival) return c.close(); c.answer(); c.on('stream', s => { if (c.peer === rival) onVideo(s); }); });
    peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
    peer.on('error', e => {
      if (dead) return;
      if (e.type === 'peer-unavailable') return host || links.has(hostId) ? undefined : onError('wait');
      if (e.type === 'unavailable-id') { peer.destroy(); return setTimeout(() => dead || open(), 3000); } // our own old tab may still hold the id
      if (e.type === 'browser-incompatible') return onError('browser');
      onError('net'); if (peer.destroyed) setTimeout(() => dead || open(), 3000);
    });
  }
  open();
  const beat = setInterval(() => { all({ t: 'ping' }); for (const [id, l] of [...links]) if (Date.now() - l.seen > 9000) host ? guestGone(id, l.c) : hostGone(l.c); }, 2000);
  return {
    get id() { return host ? hostId : peer.id; },
    send: m => all(m),
    sit() { host ? take(hostId) : all({ t: 'sit' }); },
    up() { host ? free(hostId) : all({ t: 'up' }); },
    rival(id) { if (id === rival) return; rival = id; onVideo(null); share(); },
    async camera(on) {
      if (on) { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 }, audio: false }); share(); return stream; }
      if (!stream) return; stream.getTracks().forEach(t => t.stop()); stream = null; out?.close(); out = null; all({ t: 'novid' });
    },
    stop() { dead = true; clearInterval(beat); clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); peer.destroy(); },
  };
}
