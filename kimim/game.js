// Kimim Ben inside the castle: rules, bot, table HUD, the friend's avatar and the invite link.
// Each side publishes only its own state object; the secret character stays in this browser until the round is over.
import * as THREE from 'three';
import { DECKS } from './desteler.js';
import { N, TOP, TZ, createTable } from './table.js';
import { connect, MAX } from './net.js';

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const store = (s, k, v) => { try { if (v === undefined) return JSON.parse(s.getItem(k)); s.setItem(k, JSON.stringify(v)); } catch { return null; } };
const touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; // phones cannot walk: they go straight to the table

export function createKimim(ctx) {
let pref = 'insan', deck = 'insan', { CH, QS } = DECKS.insan; try { const v = localStorage.getItem('kb-deste'); if (DECKS[v]) pref = v; } catch {}
const { camera, renderer } = ctx, $ = id => document.getElementById('kb-' + id);
document.body.insertAdjacentHTML('beforeend', `<div id="kb-tags"></div><div class="kb-bubble" id="kb-bOpp"></div>
<div id="kb-cams"><video id="kb-camOpp" autoplay playsinline hidden></video><video id="kb-camMe" autoplay playsinline muted hidden></video></div>
<div id="kb-inv" hidden><b>Arkadaşını davet et</b><p id="kb-invText"></p><div class="row"><button data-i="copy" class="go">Bağlantıyı kopyala</button><button data-i="table">Masaya git</button><button data-i="close">Kapat</button></div></div>
<button id="kb-bInv" hidden>Davet et (I)</button>
<div id="kb-game" hidden><div id="kb-top"><h1 id="kb-title">Kimim Ben?</h1><div id="kb-score"></div></div>
<div id="kb-tools"><button id="kb-bCam" hidden>Kameramı aç</button><button id="kb-bUp">Masadan kalk</button></div>
<div id="kb-log" aria-live="polite"></div><div id="kb-side" hidden><img id="kb-mineImg" alt=""><span>Senin karakterin</span></div><div id="kb-panel"></div></div>`);

const table = createTable(ctx), { mine, theirs, oppSecret, COLORS } = table, toast = t => ctx.toast(esc(t), 1900);
let mode = null, code = null, me = null, op = null, sec = null, over = null, net = null, up = false, notice = '', psel = null, gsel = null, guessing = false, log = [], draft = '';
let seated = false, isHost = false, saved = store(sessionStorage, 'kb-game'), html = '', usedQ = {};
let botBody = { hover: null }, gltf = null, makeAvatar = null, sage = null, watch = false, want = false, seats = [null, null], opId = null;
const members = new Map(), pool = []; // everyone else in the castle, by network id; bodies of people who left are reused
const playing = () => mode === 'net' && !!me, nameOf = id => id && id === net?.id ? ctx.name() : members.get(id)?.name || 'Arkadaşın';
const rival = () => mode === 'bot' ? (botBody.root ? botBody : null) : members.get(playing() ? opId : seats[1])?.body || null;
const zero = '0'.repeat(N);
const fresh = (o, round, vs) => ({ pid: o.pid, name: o.name, col: o.col, score: o.score || 0, lost: o.lost || 0, round, vs, set: o.set || pref, setN: o.setN || 0, closed: zero, ready: false, done: 0, act: '', q: null, a: null, g: null, r: null, rev: null });

// ---------------------------------------------------------------- rules
const linked = () => op && op.vs === me.pid && me.vs === op.pid && op.round === me.round && op.set === me.set;
const myTurn = () => linked() && me.ready && op.ready && ((me.done + op.done) % 2 === 0) === ((me.pid < op.pid) === (me.round % 2 === 1));
const answered = () => me.q && op?.a?.n === me.q.n ? op.a.v : null;
const asked = () => me.q && me.q.d === me.done && answered() !== 'idk' ? me.q : null;
const owed = () => linked() && op.q && op.q.n > (me.a?.n || 0) ? op.q : null;
const phase = () => !op || !me ? 'wait' : over ? 'end' : sec === null ? 'pick' : !linked() || !op.ready ? 'waitpick' : owed() ? 'answer' : !myTurn() ? 'their' : me.g && me.g.d === me.done ? 'guessing' : !asked() ? 'ask' : answered() ? 'flip' : 'asking';
const close = i => { me.closed = me.closed.slice(0, i) + '1' + me.closed.slice(i + 1); };
const note = (who, text) => { log.unshift([who, text]); log.length = Math.min(log.length, 6); };

function clean(s) { // the other browser's state is untrusted input
  if (!s || typeof s !== 'object') return null;
  const n = v => Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0, str = (v, k) => String(v ?? '').slice(0, k), ix = v => Number.isInteger(v) && v >= 0 && v < N ? v : null;
  return { pid: str(s.pid, 20), name: str(s.name, 14) || 'Rakip', col: COLORS[s.col] ? s.col : 'kartal', score: n(s.score), lost: n(s.lost), round: n(s.round), vs: s.vs ? str(s.vs, 20) : null, closed: /^[01]{24}$/.test(s.closed) ? s.closed : zero, ready: !!s.ready, set: DECKS[s.set] ? s.set : 'insan', setN: n(s.setN), done: n(s.done), act: str(s.act, 8),
    q: s.q ? { n: n(s.q.n), k: Number.isInteger(s.q.k) && (DECKS[s.set] || DECKS.insan).QS[s.q.k] ? s.q.k : null, text: str(s.q.text, 90), d: n(s.q.d) } : null, a: s.a ? { n: n(s.a.n), v: ['evet', 'hayir', 'idk'].includes(s.a.v) ? s.a.v : 'idk' } : null,
    g: s.g && ix(s.g.i) !== null ? { n: n(s.g.n), i: s.g.i, d: n(s.g.d) } : null, r: s.r ? { n: n(s.r.n), ok: !!s.r.ok } : null, rev: ix(s.rev) };
}
const SAY = { evet: 'Evet!', hayir: 'Hayır!', idk: 'Emin değilim' };
function receive(raw) {
  const was = op, s = clean(raw); if (!s || !s.pid || s.pid === me.pid) return;
  op = s; theirs.recolor(op.col);
  if (op.setN > me.setN || (op.setN === me.setN && op.set !== me.set && op.pid < me.pid)) { // the latest choice of deck wins on both sides
    if (op.set !== me.set) { me.ready = false; sec = psel = null; usedQ = {}; note(op.name, DECKS[op.set].name + ' destesini açtı'); } me.set = op.set; me.setN = op.setN; if (me.vs === op.pid) { publish(); }
  }
  if (me.vs !== op.pid) { const stale = op.vs === me.pid && (op.ready || op.done || op.round > 1); me = fresh({ ...me, score: 0, lost: 0 }, stale ? op.round + 1 : 1, op.pid); /* a higher round makes a returning rival drop their old game */ sec = over = psel = null; guessing = false; oppSecret.show(null); note(op.name, 'masaya oturdu'); sfx.chime(); publish(); return; }
  if (op.vs !== me.pid) return publish();
  const p = was?.pid === op.pid && was.round === op.round ? was : null;
  if (p) { // narrate what changed
    const n = [...op.closed].filter((c, i) => c === '1' && p.closed[i] === '0').length;
    if (n && !op.g) { const last = log[0]; if (last && last[2]) { last[2] += n; last[1] = last[2] + ' kart kapattı'; } else { note(op.name, n + ' kart kapattı'); log[0][2] = n; } }
    if (op.q && op.q.n > (p.q?.n || 0)) { note(op.name, op.q.text); bubble(op.q.text, 60); sfx.ask(); }
    if (op.a && op.a.n > (p.a?.n || 0)) { note(op.name, SAY[op.a.v]); bubble(SAY[op.a.v]); op.a.v === 'evet' ? sfx.yes() : sfx.no(); }
    if (op.done > p.done && op.act === 'pas') { note(op.name, 'pas geçti'); bubble('Pas'); }
    if (op.done > p.done) setTimeout(() => { if (phase() === 'ask') { toast('Sıra sende'); sfx.chime(); } }, 700);
    if (op.ready && !p.ready) note(op.name, 'karakterini seçti');
  }
  if (!over && op.lost === me.round) finish(true);
  if (over && op.round === me.round && op.rev !== null) { over.sec = op.rev; reveal(); }
  if (!over && op.round > me.round) { next(op.round); return; }
  if (linked() && !over) {
    if (op.g && op.g.n > (me.r?.n || 0) && sec !== null) {
      const ok = op.g.i === sec; me.r = { n: op.g.n, ok }; note(op.name, 'tahmini: ' + CH[op.g.i].name); bubble(CH[op.g.i].name + '!');
      if (ok) { me.lost = me.round; finish(false); } else toast('Yanlış tahmin etti'); publish(); return;
    }
    if (me.g && op.r?.n === me.g.n && !op.r.ok && me.g.d === me.done) { close(me.g.i); me.done++; me.act = 'tahmin'; note('Sen', CH[me.g.i].name + ' değilmiş'); toast('O değilmiş'); sfx.no(); publish(); return; }
  }
  render();
}
function finish(win) {
  over = { win, sec: op.rev }; me.rev = sec; if (win) me.score++; guessing = false;
  toast(win ? 'Bildin, kazandın!' : 'Rakibin bildi'); win ? sfx.win() : sfx.lose(); rival()?.play(win ? 'hit' : 'cheer'); reveal(); publish();
}
function reveal() { if (over?.sec != null) { oppSecret.show(over.sec); oppSecret.to = 0; } }
function next(round) { me = fresh(me, round, me.vs); sec = over = psel = gsel = null; guessing = false; log = []; oppSecret.show(null); oppSecret.g.rotation.y = oppSecret.to = Math.PI; publish(); }
function publish() {
  store(sessionStorage, 'kb-game', mode === 'net' ? { code, host: isHost, me, sec, over } : store(sessionStorage, 'kb-game'));
  render(); if (mode === 'net') net.send({ t: 's', s: me }); else bot.kick();
}

const act = {
  choose() { if (psel === null) return; sec = psel; me.ready = true; note('Sen', 'karakterini seçtin'); publish(); },
  set(id) {
    if (!DECKS[id]) return; pref = id; try { localStorage.setItem('kb-deste', id); } catch {}
    if (!me) { render(); return; } if (!['wait', 'pick', 'waitpick'].includes(phase()) || me.set === id) return;
    me.set = id; me.setN = Math.max(me.setN, op?.setN || 0) + 1; me.ready = false; sec = psel = null; usedQ = {}; publish();
  },
  random() { psel = Math.random() * N | 0; render(); },
  ask(k) { if (phase() !== 'ask') return; send(QS[k].text, k); },
  free() { const t = draft.trim(); if (!t || phase() !== 'ask') return; draft = ''; send(t.endsWith('?') ? t : t + '?', null); },
  answer(v) {
    const q = owed(); if (!q) return;
    if (q.k !== null && (QS[q.k].test(CH[sec]) ? 'evet' : 'hayir') !== v) { toast(CH[sec].name + ' kartına bir daha bak'); return; }
    me.a = { n: q.n, v }; note('Sen', SAY[v]); $('bOpp').classList.remove('on'); publish();
  },
  auto() { const q = asked(); if (!q || q.k === null) return; const y = answered() === 'evet'; CH.forEach((c, i) => { if (me.closed[i] === '0' && QS[q.k].test(c) !== y) setTimeout(() => { if (me && !over) { close(i); publish(); } }, 70 * (i % 8) + 40 * (i >> 3)); }); },
  end() { if (phase() !== 'flip') return; me.done++; me.act = 'bitti'; publish(); },
  pass() { if (phase() !== 'ask') return; me.done++; me.act = 'pas'; note('Sen', 'pas geçtin'); publish(); },
  guess() { guessing = true; gsel = null; render(); }, cancel() { guessing = false; gsel = null; render(); },
  fire() { if (gsel === null || phase() !== 'ask') return; me.g = { n: (me.g?.n || 0) + 1, i: gsel, d: me.done }; note('Sen', 'tahminin: ' + CH[gsel].name); guessing = false; gsel = null; publish(); },
  invite() { invite(); render(); }, take() { want = true; net?.sit(); }, bot() { startBot(); },
  again() { next(Math.max(me.round + 1, op?.round || 0)); },
  copy() { copyLink(); },
};
function send(text, k) { me.q = { n: (me.q?.n || 0) + 1, k, text, d: me.done }; note('Sen', text); sfx.ask(); publish(); }
function click(i) {
  const p = phase();
  if (p === 'pick') { psel = i; sfx.tick(); render(); }
  else if (guessing && p === 'ask') { if (me.closed[i] === '0') { gsel = i; sfx.tick(); render(); } }
  else if (sec !== null && !over && op && p !== 'waitpick') { me.closed[i] === '0' ? close(i) : me.closed = me.closed.slice(0, i) + '0' + me.closed.slice(i + 1); sfx.tick(); publish(); }
}

// ---------------------------------------------------------------- bot
const bot = {
  busy: false, gen: 0, sec: 0,
  start() { this.gen++; this.busy = false; op = null; this.s = fresh({ pid: 'm-bot', name: 'Alaz', col: me.col === 'yilan' ? 'kartal' : 'yilan', set: me.set, setN: me.setN }, 1, me.pid); receive({ ...this.s }); },
  async kick() { if (this.busy || mode !== 'bot') return; this.busy = true; const g = this.gen; try { while (g === this.gen && mode === 'bot' && await this.act(g)); } finally { if (g === this.gen) this.busy = false; } },
  async act(g) {
    const s = this.s, wait = ms => new Promise(r => setTimeout(r, ms)), out = () => receive(JSON.parse(JSON.stringify(s))), alive = () => g === this.gen && mode === 'bot';
    const left = () => CH.map((_, i) => i).filter(i => s.closed[i] === '0'), shut = i => { s.closed = s.closed.slice(0, i) + '1' + s.closed.slice(i + 1); };
    if (s.set !== me.set) { s.set = me.set; s.setN = me.setN; s.ready = false; out(); return true; }
    if (s.round < me.round) { this.s = fresh(s, me.round, me.pid); this.sec = Math.random() * N | 0; out(); return true; }
    if (me.lost === s.round && s.rev === null) { s.rev = this.sec; s.score++; out(); return true; }
    if (over) return false;
    if (!s.ready) { this.sec = Math.random() * N | 0; await wait(1500); if (!alive()) return false; s.ready = true; out(); return true; }
    if (!me.ready) return false;
    if (me.q && me.q.n > (s.a?.n || 0)) { await wait(1100); if (!alive()) return false; s.a = { n: me.q.n, v: QS[me.q.k].test(CH[this.sec]) ? 'evet' : 'hayir' }; out(); return true; }
    if (me.g && me.g.n > (s.r?.n || 0)) { await wait(1300); if (!alive()) return false; const ok = me.g.i === this.sec; s.r = { n: me.g.n, ok }; if (ok) { s.lost = s.round; s.rev = this.sec; } out(); return true; }
    if (s.g && s.g.d === s.done) { if (me.r?.n !== s.g.n || me.r.ok) return false; await wait(700); if (!alive()) return false; shut(s.g.i); s.done++; out(); return true; }
    if (((s.done + me.done) % 2 === 0) !== ((s.pid < me.pid) === (s.round % 2 === 1))) return false;
    const glance = async n => { for (let k = 0; k < n && alive(); k++) { const l = left(); botBody.hover = l[Math.random() * l.length | 0]; await wait(420 + Math.random() * 380); } };
    if (!s.q || s.q.d !== s.done) {
      await glance(4); if (!alive()) return false; const l = left();
      if (l.length <= 2) { s.g = { n: (s.g?.n || 0) + 1, i: l[Math.random() * l.length | 0], d: s.done }; botBody.hover = s.g.i; }
      else {
        const best = QS.map((q, k) => [Math.abs(l.filter(i => q.test(CH[i])).length / l.length - .5), k]).filter(x => x[0] < .5).sort((a, b) => a[0] - b[0]);
        const k = best[Math.min(best.length - 1, Math.random() * 3 | 0)][1]; s.q = { n: (s.q?.n || 0) + 1, k, text: QS[k].text, d: s.done }; botBody.hover = null;
      }
      out(); return true;
    }
    if (me.a?.n !== s.q.n) return false;
    await wait(500);
    for (const i of left().filter(i => QS[s.q.k].test(CH[i]) !== (me.a.v === 'evet'))) { if (!alive()) return false; botBody.hover = i; await wait(260 + Math.random() * 200); if (!alive()) return false; shut(i); out(); }
    await wait(500); if (!alive()) return false; botBody.hover = null; s.done++; s.act = 'bitti'; out(); return true;
  },
};

// ---------------------------------------------------------------- hud
function draw() {
  if (!seated) return boards();
  const p = phase(), name = op ? op.name : 'Rakip', B = (a, t, c = '', d = '') => `<button data-a="${a}" class="${c}" ${d}>${t}</button>`;
  let h = '', title = 'Kimim Ben?'; const decks = `<div class="row decks">${Object.entries(DECKS).map(([id, d]) => B('set:' + id, d.name, (me?.set || pref) === id ? 'sel' : '')).join('')}</div>`;
  if (p === 'wait' && !mode) h = `<h2>Kiminle oynayacaksın?</h2><p>Arkadaşın bağlantıya tıklayınca bu odaya gelir.</p><div class="row">${B('invite', 'Arkadaşını davet et', 'go')}${B('bot', 'Bilgisayara karşı')}</div>${decks}`;
  else if (watch) {
    const s = seats.map(id => members.get(id)?.last), full = !seats.includes(null), who = seats.filter(Boolean).map(id => esc(nameOf(id)));
    title = 'İzliyorsun';
    h = full ? `<h2>${who.join(' ve ')} oynuyor</h2><p>${s[0] && s[1] ? `Skor ${s[0].score} : ${s[1].score}. ` : ''}Biri kalkınca yerine oturabilirsin.</p>` : `<h2>Masada yer var</h2><p>${who.length ? who[0] + ' rakip bekliyor.' : 'İki sandalye de boş.'}</p><div class="row">${B('take', 'Masaya otur', 'go')}</div>`;
  }
  else if (p === 'wait' && up && members.size) h = `<h2>Rakip bekleniyor</h2><p>Şatoda: ${[...members.keys()].map(id => esc(nameOf(id))).join(', ')}. Biri masaya oturunca oyun başlar.</p><div class="row">${B('copy', 'Davet bağlantısını kopyala')}</div>`;
  else if (p === 'wait') h = mode === 'net' ? `<h2>${isHost ? 'Arkadaşın bekleniyor' : 'Arkadaşına bağlanılıyor'}</h2><p>${esc(notice || (isHost ? 'Bu bağlantıyı gönder, açınca buraya gelip karşına oturur.' : 'Birazdan başlıyoruz.'))}</p>${isHost ? `<div class="row"><input id="kb-lnk" readonly aria-label="Davet bağlantısı" value="${esc(link())}" style="flex:1 1 240px;max-width:440px">${B('copy', 'Bağlantıyı kopyala', 'go')}</div>` : ''}` : '';
  if (p === 'pick') { title = 'Karakterini seç'; h = `<h2>${psel === null ? 'Gizli karakterini seç' : esc(CH[psel].name) + ' olmak ister misin?'}</h2><p>Karttan birine dokun. Rakibin onu bulmaya çalışacak.</p><div class="row">${B('choose', 'Bunu seç', 'go', psel === null ? 'disabled' : '')}${B('random', 'Rastgele')}</div>${decks}`; }
  if (p === 'waitpick') { title = 'Hazırsın'; h = `<h2>${esc(name)} karakterini seçiyor</h2><p>Seçince oyun başlar.</p>${decks}`; }
  if (p === 'answer') { title = 'Soru sana'; const q = owed(); h = `<h2>${esc(q.text)}</h2><p>${esc(name)} senin karakterini soruyor: ${CH[sec].name}</p><div class="row">${B('answer:evet', 'Evet', 'go')}${B('answer:hayir', 'Hayır', 'go')}${q.k === null ? B('answer:idk', 'Emin değilim') : ''}</div>`; }
  if (p === 'their') { title = 'Sıra: ' + name; h = `<h2>${esc(name)} ${op.g && op.g.d === op.done ? 'tahmin ediyor' : op.q && op.q.d === op.done ? 'kartlarını kapatıyor' : 'düşünüyor'}</h2><p>Bu arada kendi kartlarını açıp kapatabilirsin.</p>`; }
  if (p === 'ask' && guessing) { title = 'Tahmin'; h = `<h2>${gsel === null ? 'Kim olduğunu düşünüyorsun?' : 'Tahminin: ' + CH[gsel].name}</h2><p>Karta dokun. Yanlışsa sıra rakibine geçer.</p><div class="row">${B('fire', 'Tahmin et', 'go', gsel === null ? 'disabled' : '')}${B('cancel', 'Vazgeç')}</div>`; }
  else if (p === 'ask') {
    title = 'Sıra sende'; const again = answered() === 'idk' && me.q.d === me.done;
    h = `<h2>${again ? 'Emin olamadı, başka bir şey sor' : 'Bir soru sor'}</h2><div class="row qs">${QS.map((q, k) => { const u = usedQ[k]; return `<button data-a="ask:${k}" class="${u ? 'used' : ''}" title="${q.text}">${q.label}${u ? ` <i>${u === 'evet' ? 'evet' : 'hayır'}</i>` : ''}</button>`; }).join('')}</div>
    <div class="row">${mode === 'net' ? `<input id="kb-free" maxlength="80" placeholder="Kendi sorunu yaz" aria-label="Kendi sorunu yaz" autocomplete="off">${B('free', 'Sor')}` : ''}${B('guess', 'Tahmin et', 'go')}${B('pass', 'Pas geç')}</div>`;
  }
  if (p === 'asking') { title = 'Sıra sende'; h = `<h2>${esc(me.q.text)}</h2><p>${esc(name)} cevaplıyor</p>`; }
  if (p === 'guessing') { title = 'Tahmin'; h = `<h2>${CH[me.g.i].name} mi?</h2><p>${esc(name)} kartına bakıyor</p>`; }
  if (p === 'flip') { title = 'Kartları kapat'; const y = answered() === 'evet'; h = `<h2>${esc(me.q.text)} ${y ? 'Evet' : 'Hayır'}</h2><p>Uymayan kartlara dokunup kapat, sonra sırayı bitir.</p><div class="row">${me.q.k !== null ? B('auto', 'Uymayanları kapat') : ''}${B('end', 'Sırayı bitir', 'go')}</div>`; }
  if (p === 'end') { title = over.win ? 'Kazandın' : 'Kaybettin'; h = `<h2>${over.win ? 'Bildin!' : esc(name) + ' seni buldu'}</h2><p>${over.sec != null ? 'Gizli karakter: ' + CH[over.sec].name : 'Kart açılıyor'}</p><div class="row">${B('again', 'Yeni el', 'go')}</div>`; }
  if (h !== html) { html = h; $('panel').innerHTML = h; $('panel').hidden = !h; if ($('free')) $('free').value = draft; }
  $('title').textContent = title;
  $('score').textContent = op ? `${me.name} ${me.score} : ${op.score} ${op.name}` : '';
  $('log').innerHTML = log.map(([w, t]) => `<div><b>${esc(w)}</b> ${esc(t)}</div>`).join('');
  const show = sec ?? psel; $('side').hidden = show === null; if (show !== null && $('mineImg').dataset.i !== deck + show) { const id = deck, k = id + show; $('mineImg').dataset.i = k; $('mineImg').alt = CH[show].name; table.setDeck(id).then(d => { if (d && $('mineImg').dataset.i === k) $('mineImg').src = d.cv[show].toDataURL('image/jpeg', .9); }, () => {}); }
  $('bCam').hidden = !(playing() && op); $('bUp').textContent = watch ? 'İzlemeyi bırak' : 'Masadan kalk';
  boards();
  if (op?.ready && !over && linked()) oppSecret.show(-1);
}
const track = () => { if (!me?.q) { usedQ = {}; return; } const v = answered(); if (v && v !== 'idk' && me.q.k !== null) usedQ[me.q.k] = v; };
function render() { track(); draw(); }

$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, v] = b.dataset.a.split(':'); sfx.tick(); act[a](a === 'ask' ? +v : v); });
$('panel').addEventListener('input', e => { if (e.target.id === 'kb-free') draft = e.target.value; });
$('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'kb-free') act.free(); });
let bt;
function bubble(t, s = 3.2) { const b = $('bOpp'); b.textContent = t; b.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('on'), s * 1000); }

// ---------------------------------------------------------------- sound (procedural)
const sfx = (() => {
  let c, out;
  const tone = (f, d, g = .12, w = 0, type = 'triangle') => { if (!c || ctx.muted()) return; const t = c.currentTime + w, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .05); };
  const clack = v => { if (!c || ctx.muted()) return; const t = c.currentTime, n = c.createBufferSource(), b = c.createBuffer(1, 2400, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < 2400; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 700; const a = c.createGain(); a.gain.value = Math.min(.7, v * .09); n.connect(f).connect(a).connect(out); n.start(t); };
  return {
    init() { try { c ||= new (window.AudioContext || window.webkitAudioContext)(); out ||= (() => { const g = c.createGain(); g.gain.value = .8; g.connect(c.destination); return g; })(); c.resume(); } catch {} },
    clack, tick: () => tone(620, .06, .05), ask: () => { tone(440, .16); tone(587, .2, .1, .09); }, yes: () => { tone(659, .2); tone(880, .3, .12, .1); }, no: () => { tone(330, .2); tone(247, .3, .12, .12); },
    chime: () => [523, 659, 784].forEach((f, i) => tone(f, .7, .08, i * .09, 'sine')), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .8, .11, i * .12)), lose: () => [440, 392, 330, 262].forEach((f, i) => tone(f, .6, .1, i * .16)),
  };
})();
mine.onFall = (m, v) => seated && sfx.clack(v); theirs.onFall = (m, v) => seated && sfx.clack(v * .6);

// ---------------------------------------------------------------- the castle's guests: invite link, avatars, doors, seats
const link = () => location.origin + location.pathname + '#oda=' + code;
function copyLink() { navigator.clipboard?.writeText(link()).then(() => toast('Davet bağlantısı kopyalandı'), () => {}); }
function join(c, host) {
  code = c; isHost = host; history.replaceState(null, '', location.pathname + location.search + '#oda=' + c);
  net = connect({
    code, host,
    onUp() { up = true; notice = ''; doorSeen = null; if (seated && want) net.sit(); sync(); },
    onDown() { up = false; onSeats([null, null]); toast('Şatoyla bağlantı koptu, yeniden deneniyor'); sync(); },
    onJoin(id, fresh) { addMember(id, fresh); pose.last = ''; if (isHost) net.send({ t: 'doors', d: ctx.doors.map(d => d.target ? 1 : 0) }); if (playing()) net.send({ t: 's', s: me }); sync(); },
    onLeave(id) { const m = members.get(id); if (!m) return; members.delete(id); m.tag.remove(); if (m.body) { m.body.root.visible = false; m.body.sit(null); m.body.pose = m.body.hover = null; pool.push(m.body); } if (m.known && up) toast(m.name + ' şatodan ayrıldı'); sync(); },
    onSeats, onRefused() { want = false; if (seated) startWatch(); },
    onFull() { net.stop(); net = null; code = null; up = false; history.replaceState(null, '', location.pathname + location.search); toast(`Bu şato dolu (en fazla ${MAX} kişi)`); if (seated) stand(); sync(); },
    onMsg(id, m) {
      const f = members.get(id); if (!f) return;
      if (m.t === 'p') pose(f, m);
      else if (m.t === 's') heardState(id, f, m.s);
      else if (m.t === 'c') { f.hover = Number.isInteger(m.i) && m.i >= 0 && m.i < N ? m.i : null; if (f.body) f.body.hover = f.hover; }
      else if (m.t === 'd') { const d = ctx.doors[m.i]; if (d) { d.target = m.v ? 1 : 0; if (doorSeen) doorSeen[m.i] = d.target; } }
      else if (m.t === 'doors' && Array.isArray(m.d)) { doorSeen ||= ctx.doors.map(d => d.target); ctx.doors.forEach((d, i) => { if (m.d[i]) doorSeen[i] = d.target = 1; }); }
    },
    onError(e) { notice = e === 'browser' ? 'Bu tarayıcı çevrimiçi oyunu desteklemiyor.' : e === 'net' ? 'Bağlantı kurulamadı, yeniden deneniyor.' : 'Arkadaşın şu an bağlı değil, yeniden deneniyor.'; sync(); },
    onVideo(s) { $('camOpp').srcObject = s; $('camOpp').hidden = !s; },
  });
}
function invite() {
  if (!net) { join(rid(6), true); saved = { code, host: true }; store(sessionStorage, 'kb-game', saved); if (seated) { leaveBot(); mode = 'net'; want = true; net.sit(); } }
  copyLink(); sync();
}
function addMember(id, fresh) {
  const tag = document.createElement('div'); tag.className = 'kb-tag'; document.getElementById('kb-tags').append(tag);
  const m = { name: 'Arkadaşın', known: false, fresh, key: '', last: null, body: null, hover: null, tag, say: '', sayT: 0 }; members.set(id, m); embody(m);
}
function embody(m) { // give a member an avatar as soon as the wizard model is loaded
  if (m.body || !gltf) return;
  const kind = m.kind === 'bilge' && sage ? 'bilge' : 'ogrenci', i = pool.findIndex(b => b.kind === kind);
  if (i >= 0) m.body = pool.splice(i, 1)[0];
  else if (kind === 'bilge') { const a = sage.make(); m.body = table.makeBody(sage.g, a.model, sage.scale, { scale: 1.12, y: .06 }); m.body.w = a.w; }
  else { const a = makeAvatar(); m.body = table.makeBody(gltf, a.model, .64); m.body.w = a.w; m.body.tails = a.w.tails; }
  m.body.kind = kind; m.key = ''; m.body.hover = m.hover;
}
function reshape(m) { // the member picked the other character (or its model has just loaded)
  if (!m.body || m.body.kind === (m.kind === 'bilge' && sage ? 'bilge' : 'ogrenci')) return;
  const b = m.body; b.root.visible = false; b.sit(null); b.pose = b.hover = null; pool.push(b); m.body = null; embody(m); layout();
}
function pose(f, m) { // where a member stands in the castle and what they look like
  const n = v => Number.isFinite(v) ? THREE.MathUtils.clamp(v, -60, 60) : 0;
  f.name = String(m.n || 'Arkadaşın').slice(0, 14);
  if (!f.known) { f.known = true; if (f.fresh) { toast(f.name + ' şatoya geldi'); sfx.chime(); } layout(); sync(); }
  f.kind = m.l?.tip === 'bilge' ? 'bilge' : 'ogrenci'; reshape(f);
  const p = { x: n(m.x), y: n(m.y), z: n(m.z), ry: n(m.r), m: Math.max(0, n(m.m)) }, key = [m.h, m.l?.ten, m.l?.sac, m.l?.stil].join(), b = f.body;
  if (!b) return; const first = !b.pose; b.pose = p; if (first && !b.sitting) b.root.position.set(p.x, p.y, p.z);
  if (key !== f.key) { f.key = key; ctx.dress(b.w, m.h, m.l || {}); } b.root.visible = true;
}
function onSeats(s) { // the host's word on who sits where
  const was = seats; seats = s;
  for (const [id, m] of members) if (!s.includes(id)) { m.last = null; m.hover = null; if (m.body) m.body.hover = null; }
  if (seated && want && net && s.includes(net.id)) { watch = false; if (!me) { ctx.onSit(false); seatNet(); } else publish(); }
  const id = playing() ? s.find(x => x && x !== net.id) || null : null;
  if (id !== opId) {
    const left = opId; opId = id; net?.rival(id);
    if (playing()) { op = null; oppSecret.show(null); $('bOpp').classList.remove('on'); if (left && up) toast(nameOf(left) + ' masadan kalktı'); const m = members.get(id); if (m?.last) receive(m.last); }
  }
  if (!playing() && started && up && was.every(Boolean) && s.includes(null)) toast('Masada yer açıldı');
  layout(); sync();
}
function layout() { // rivals always sit across; for everyone else seat 0 is the near chair and seat 1 the far one
  for (const [id, m] of members) { const k = seats.indexOf(id); m.body?.sit(k < 0 ? null : playing() || k === 1 ? 'far' : 'near'); }
}
function useDeck(id) { if (id === deck && useDeck.on) return; useDeck.on = true; deck = id; ({ CH, QS } = DECKS[id]); table.setDeck(id).catch(() => {}); }
function boards() {
  const [a, b] = me ? [me, op] : seats.map(id => members.get(id)?.last); useDeck(a?.set || b?.set || pref);
  mine.set(a ? a.closed : zero); theirs.set(b ? b.closed : zero);
  if (!me) { if (a && a.col !== boards.a) mine.recolor(boards.a = a.col); if (b && b.col !== boards.b) theirs.recolor(boards.b = b.col); } else boards.a = boards.b = null;
}
function heardState(id, f, raw) {
  const s = clean(raw), p = f.last; if (!s || !seats.includes(id)) return; f.last = s; if (!me) useDeck(s.set);
  if (playing()) { if (id === opId) receive(raw); return; }
  if (p?.pid === s.pid && p.round === s.round) { // spectators hear the questions and answers too
    const say = t => { f.say = t; f.sayT = performance.now() + 6000; note(f.name, t); };
    if (s.q && s.q.n > (p.q?.n || 0)) say(s.q.text);
    if (s.a && s.a.n > (p.a?.n || 0)) say(SAY[s.a.v]);
    if (s.g && s.g.n > (p.g?.n || 0)) say(CH[s.g.i].name + ' mi?');
    if (s.done > p.done && s.act === 'pas') say('Pas');
    if (s.lost === s.round && p.lost !== s.round) { const o = seats.find(x => x !== id); toast(nameOf(o) + ' kazandı'); }
  }
  render();
}
function sync() { $('bInv').hidden = seated || !started || members.size >= MAX - 1; if (!$('inv').hidden) $('invText').textContent = code ? link() + (members.size ? '\nŞatoda: ' + [...members.keys()].map(nameOf).join(', ') : '') : ''; render(); }
let started = false, sentAt = 0, sentI = null, poseAt = 0, doorSeen = null;
function sendHover(i) { if (playing() && i !== sentI && performance.now() - sentAt > 45) { sentI = i; sentAt = performance.now(); net.send({ t: 'c', i }); } }

// ---------------------------------------------------------------- sitting down, watching and standing up
function seatNet() {
  mode = 'net'; log = []; usedQ = {}; psel = gsel = null; guessing = false; op = null; opId = null;
  if (saved?.code === code && saved.me) { me = { ...saved.me, set: DECKS[saved.me.set] ? saved.me.set : 'insan', setN: saved.me.setN || 0, name: ctx.name(), col: ctx.house() }; sec = saved.sec; over = saved.over; } else { me = fresh({ pid: rid(10), name: ctx.name(), col: ctx.house() }, 1, null); sec = over = null; }
  mine.recolor(me.col); publish();
}
function camOff() { if ($('camMe').hidden) return; net?.camera(false); $('camMe').srcObject = null; $('camMe').hidden = true; $('bCam').textContent = 'Kameramı aç'; }
function leaveSeat() { // drop the online game but keep it in this tab, so sitting down again resumes it
  if (playing()) { saved = store(sessionStorage, 'kb-game'); camOff(); net?.send({ t: 'c', i: null }); }
  op = me = null; sec = over = psel = gsel = null; guessing = false; opId = null; net?.rival(null); oppSecret.show(null); $('bOpp').classList.remove('on');
}
function startWatch() { leaveSeat(); mode = 'net'; watch = true; want = false; log = []; ctx.onSit(true); layout(); sync(); }
function startBot() { mode = 'bot'; log = []; usedQ = {}; psel = gsel = null; guessing = false; me = fresh({ pid: rid(10), name: ctx.name(), col: ctx.house() }, 1, null); sec = over = null; mine.recolor(me.col); if (botBody.root) { botBody.root.visible = true; botBody.sit('far'); } bot.start(); }
function leaveBot() { if (mode !== 'bot') return; bot.gen++; bot.busy = false; mode = null; op = me = null; sec = over = null; botBody.hover = null; if (botBody.root) botBody.root.visible = false; oppSecret.show(null); mine.set(zero); theirs.set(zero); $('bOpp').classList.remove('on'); }
function sit() {
  if (seated) return; seated = true; html = ''; document.exitPointerLock?.(); sfx.init(); ctx.onSit(false); document.body.classList.add('kb-on'); $('game').hidden = false; $('inv').hidden = true;
  eye.copy(camera.position).sub(table.at); at.set(0, 1, TZ); at.lerp(eye, .3); hov = -1;
  if (!net) mine.recolor(ctx.house());
  else if (!seats.includes(null)) startWatch();
  else { mode = 'net'; want = true; if (up || isHost) net.sit(); }
  sync();
}
function stand() {
  if (!seated) return; if (mode === 'bot') leaveBot(); else { leaveSeat(); mode = null; if (want) net?.up(); }
  seated = watch = want = false; hov = -1; mine.hover(-1); renderer.domElement.style.cursor = ''; document.body.classList.remove('kb-on'); $('game').hidden = true; $('bOpp').classList.remove('on');
  camera.clearViewOffset(); camera.fov = 50; camera.updateProjectionMatrix(); ctx.onStand(); layout(); sync();
}
$('bUp').onclick = stand; $('bUp').hidden = touch;
$('bInv').onclick = () => openInvite();
function openInvite() { if (seated) return; document.exitPointerLock?.(); $('inv').hidden = false; invite(); }
$('inv').onclick = e => { const a = e.target.dataset.i; if (a === 'copy') copyLink(); if (a === 'close') $('inv').hidden = true; if (a === 'table') { $('inv').hidden = true; ctx.toTable(); if (touch) sit(); } };
$('bCam').onclick = async () => {
  const on = $('camMe').hidden; $('bCam').disabled = true;
  try { const s = await net.camera(on); if (on && !playing()) { net?.camera(false); throw 0; } $('camMe').srcObject = s || null; $('camMe').hidden = !on; $('bCam').textContent = on ? 'Kameramı kapat' : 'Kameramı aç'; } catch (e) { if (e) toast('Kameraya izin verilmedi'); }
  $('bCam').disabled = false;
};
addEventListener('hashchange', () => { const m = location.hash.match(/^#oda=([a-z0-9]{6})$/); if (m && m[1] !== code) location.reload(); });

// ---------------------------------------------------------------- pointer + camera at the table
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), sway = new THREE.Vector2(), eye = new THREE.Vector3(), at = new THREE.Vector3(), to = new THREE.Vector3(), hp = new THREE.Vector3(); let hov = -1, downAt = -1, lift = 0;
const pick = e => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, camera); return ray.intersectObjects(mine.cards, false)[0]?.object.userData.i ?? -1; };
const el = renderer.domElement;
el.addEventListener('pointermove', e => { if (seated) hov = pick(e); });
el.addEventListener('pointerleave', () => { hov = -1; });
el.addEventListener('pointerdown', e => { hov = downAt = seated ? pick(e) : -1; });
el.addEventListener('pointerup', e => { if (seated && op && downAt >= 0 && pick(e) === downAt) click(downAt); downAt = -1; });
const project = v => { v.project(camera); return v.z < 1; };

function update(dt, t) { // after the castle has placed its own camera
  if (seated) {
    const sel = guessing ? gsel : sec === null ? psel : null, a = innerWidth / innerHeight, tall = a < 1, k = Math.min(1, dt * 3);
    mine.hover(hov >= 0 ? hov : sel ?? -1); el.style.cursor = hov >= 0 && op ? 'pointer' : ''; sendHover(hov >= 0 ? hov : null);
    sway.lerp(ptr, Math.min(1, dt * 2));
    if (watch) { eye.lerp(to.set(tall ? 3.1 : 2.3, 1.75 + sway.y * .05, TZ + sway.x * .2), k); at.lerp(to.set(0, .95, TZ), k); } // from the side: both players and both boards
    else { eye.lerp(to.set(sway.x * .05, (tall ? 1.7 : 1.56) + sway.y * .02, tall ? .34 : .1), k); at.lerp(to.set(sway.x * .03, .9, TZ), k); }
    camera.position.copy(eye).add(table.at); camera.lookAt(to.copy(at).add(table.at));
    // keep the whole board in view on any aspect ratio, and leave room for the panel underneath
    if (watch) camera.fov = tall ? 86 : 58; else {
    const h = 2 * Math.atan((tall ? 1.14 : 1.24) / 2 / (tall ? 1.34 : 1.08)); camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / a)), 54, 92); }
    lift += (($('panel').offsetHeight || 0) * .3 - lift) * Math.min(1, dt * 5); camera.setViewOffset(innerWidth, innerHeight, 0, lift, innerWidth, innerHeight);
  }
  const r = rival();
  for (const m of members.values()) m.body?.tick(dt, t); if (botBody.root) botBody.tick(dt, t); table.tick(dt, t, seated || !seats.includes(null), r);
  camera.updateMatrixWorld();
  if ($('bOpp').classList.contains('on') && r) { r.head(hp); hp.y += .3; hp.x += .36; project(hp); const b = $('bOpp'), w = b.offsetWidth; b.style.transform = `translate(${Math.min(innerWidth - w - 8, Math.max(8, (hp.x + 1) / 2 * innerWidth))}px,${Math.max(8, (1 - hp.y) / 2 * innerHeight - b.offsetHeight / 2)}px)`; }
  for (const m of members.values()) { // name tags, with what a player just said for the people watching
    let on = false; const talk = !playing() && performance.now() < m.sayT, text = talk ? m.name + ': ' + m.say : m.name;
    if (m.body?.root.visible && !(playing() && m.body.sitting)) { m.body.head(hp); hp.y += m.body.sitting ? .62 : .85; const d = hp.distanceTo(camera.position); if (project(hp) && d < 30) { on = true; if (m.tag.textContent !== text) m.tag.textContent = text; m.tag.classList.toggle('talk', talk); m.tag.style.transform = `translate(${(hp.x + 1) / 2 * innerWidth}px,${Math.max(30, (1 - hp.y) / 2 * innerHeight)}px) translate(-50%,-100%)`; } }
    m.tag.style.opacity = on ? 1 : 0;
  }
}
// the position report runs on a timer, not on frames, so it keeps going while this tab is in the background
setInterval(() => {
  if (!up || !started) return;
  const d = ctx.doors.map(x => x.target ? 1 : 0); if (doorSeen) d.forEach((v, i) => { if (v !== doorSeen[i]) net.send({ t: 'd', i, v }); }); doorSeen = d; // only doors moved in this browser are announced
  const p = ctx.me(), k = JSON.stringify(p), now = performance.now(); if (k === pose.last && now - poseAt < 1500) return; pose.last = k; poseAt = now; net.send({ t: 'p', ...p });
}, 80);

return {
  get seated() { return seated; }, get invited() { const c = location.hash.match(/^#oda=([a-z0-9]{6})$/)?.[1]; return c && !(saved?.code === c && saved.host) ? c : null; }, touch, sit, stand, update, openInvite, paint: () => render(),
  get label() { return net && !seats.includes(null) ? 'Kimim Ben oyununu izle' : 'Kimim Ben oyununa başla'; },
  sage(g, make, scale) { sage = { g, make, scale }; for (const m of members.values()) reshape(m); },
  botModel(g, model, scale, chair) { const old = botBody; botBody = table.makeBody(g, model, scale, chair); if (old.root) { old.root.visible = false; botBody.hover = old.hover; } if (mode === 'bot') { botBody.root.visible = true; botBody.sit('far'); } },
  models(g, avatar, botModel) { gltf = g; makeAvatar = avatar; if (!botBody.root) botBody = table.makeBody(g, botModel, .64); for (const m of members.values()) embody(m); layout(); if (mode === 'bot') { botBody.root.visible = true; botBody.sit('far'); } },
  start() { started = true; const c = location.hash.match(/^#oda=([a-z0-9]{6})$/)?.[1]; if (c) join(c, saved?.code === c && !!saved.host); sync(); if (touch) { ctx.toTable(); sit(); } },
  dbg: { act, click, get s() { return { me, op, sec, over, mode, up, code, seated, watch, members, seats, opId, id: net?.id, botBody, phase: me ? phase() : null, bot }; } },
};
}
