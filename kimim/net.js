// Two browsers talk directly (WebRTC). PeerJS's public broker only introduces them to each other by room code.
export function connect({ code, host, onUp, onDown, onMsg, onError, onVideo }) {
  const id = 'buyucu-oda-tr-' + code; let peer, conn, seen = 0, stream = null, out = null, dead = false, timer;
  const send = m => { if (conn?.open) conn.send(m); };
  const share = () => { out?.close(); out = null; if (stream && conn?.open) out = peer.call(conn.peer, stream); };
  function drop(c) { if (c !== conn) return; conn = null; onVideo(null); onDown(); try { c.close(); } catch {} if (!host && !dead) retry(); }
  function use(c) {
    c.on('open', () => {
      if (host && conn?.open && conn.peer !== c.peer && Date.now() - seen < 5000) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      conn = c; seen = Date.now(); onUp(); share();
    });
    c.on('data', m => { if (c !== conn && m?.t !== 'full') return; seen = Date.now(); if (m && typeof m === 'object') { if (m.t === 'novid') onVideo(null); else if (m.t !== 'ping') onMsg(m); } });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  }
  const retry = () => { clearTimeout(timer); timer = setTimeout(() => { if (dead || conn) return; if (peer.destroyed) open(); else if (peer.disconnected) { peer.reconnect(); retry(); } else use(peer.connect(id, { reliable: true })), retry(); }, 3500); };
  function open() {
    peer = host ? new Peer(id) : new Peer();
    peer.on('open', () => { if (!host && !conn) { use(peer.connect(id, { reliable: true })); retry(); } });
    peer.on('connection', use);
    peer.on('call', c => { if (c.peer !== conn?.peer) return c.close(); c.answer(); c.on('stream', onVideo); });
    peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
    peer.on('error', e => {
      if (dead) return;
      if (e.type === 'peer-unavailable') return onError('wait');
      if (e.type === 'unavailable-id') { peer.destroy(); return setTimeout(() => dead || open(), 3000); } // our own old tab may still hold the id
      if (e.type === 'browser-incompatible') return onError('browser');
      onError('net'); if (peer.destroyed) setTimeout(() => dead || open(), 3000);
    });
  }
  open();
  const beat = setInterval(() => { send({ t: 'ping' }); if (conn && Date.now() - seen > 9000) drop(conn); }, 2000);
  return {
    send,
    async camera(on) {
      if (on) { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 }, audio: false }); share(); return stream; }
      stream?.getTracks().forEach(t => t.stop()); stream = null; out?.close(); out = null; send({ t: 'novid' });
    },
    stop() { dead = true; clearInterval(beat); clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); peer.destroy(); },
  };
}
