/* Lovely's Birthday World. All user text is inserted with textContent (never as HTML). */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Default content and placeholders ---------- */
const DEFAULT_TEXT = {
  welcomeTitle: 'Hey Lovely! 💗',
  welcomeLine1: 'Someone has created a little world just for you...',
  welcomeLine2: 'Are you ready for a little surprise?',
  cakeTitle: 'Happy 16th Birthday, Lovely! 🎂',
  cakeWish: 'May every little dream of yours find its way to reality. 💗',
  movieOpen: 'Some pictures capture moments, but some moments stay in our hearts forever...',
  movieEnd: 'And today, all these little moments become a part of your special day. 💗',
  wishes: ['May your smile never fade.', 'May your dreams become reality.', 'May happiness always find you.',
    'Keep shining like the brightest star.', 'May every new chapter bring beautiful memories.', 'Never stop believing in yourself.',
    'May your life always be full of beautiful surprises.', 'May you be brave enough to try new things.',
    'May kind people always surround you.', 'May your laughter stay loud and free.', 'May hard days pass quickly and teach you gently.',
    'May you find joy in the smallest things.', 'May your hard work bloom beautifully.', 'May you always know you matter.'].join('\n'),
  letterIntro: 'A little letter, written especially for you...',
  letter: `Dear Lovely,

Some people make ordinary moments feel special without even trying. Today is your day, and I just want to wish you endless happiness, success, laughter, and beautiful memories.

May this new year of your life bring you countless reasons to smile. Never stop being the wonderful person you are.

Keep smiling, keep shining, and always believe in yourself.

Happy 16th Birthday, Lovely! 💗`,
  finalMessage: `Happy Birthday, Lovely! 💗

You deserve all the happiness, beautiful moments, and wonderful things this world has to offer.

Keep smiling, keep shining, and never forget how special you are.

Here's to another year of beautiful memories! ✨`,
  footer: 'Made with a little creativity and lots of good wishes. 💗'
};
const LABELS = { welcomeTitle: 'Welcome title', welcomeLine1: 'Welcome line 1', welcomeLine2: 'Welcome line 2', cakeTitle: 'Cake heading',
  cakeWish: 'Message after the wish', movieOpen: 'Film opening', movieEnd: 'Film ending', wishes: 'Star wishes (one per line, 14 lines)',
  letterIntro: 'Letter heading', letter: 'Birthday letter', finalMessage: 'Final message (blank line between parts)', footer: 'Closing line' };

const art = (a, b, symbol, label) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><text x="400" y="420" font-size="230" text-anchor="middle" fill="#fff">${symbol}</text><text x="400" y="620" font-size="42" font-family="sans-serif" text-anchor="middle" fill="#fff">${label}</text></svg>`);
const PLACEHOLDERS = () => [
  ['#ff9cc4', '#c9b6ff', '✿', 'A sweet moment'], ['#b79cff', '#ffc2dc', '★', 'That happy day'],
  ['#ffb3a7', '#d6a4ee', '♥', 'Smiles forever'], ['#9db8ff', '#e7b4f5', '☾', 'Little adventures']
].map(([a, b, s, c]) => ({ src: art(a, b, s, 'Add your photo'), caption: c }));
const FINAL_PLACEHOLDER = art('#3b1d6e', '#ff6fa8', '✦', 'Your surprise photo goes here');

/* ---------- 2. Storage (IndexedDB) ---------- */
const DB = 'lovely-world';
const openDB = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
async function idb(mode, fn) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', mode), req = fn(tx.objectStore('kv'));
    tx.oncomplete = () => { db.close(); res(req.result); };
    tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); };
  });
}

const published = window.LOVELY_CONTENT;
const editing = () => /(^#edit$)/.test(location.hash) || /[?&]edit\b/.test(location.search);
const isLocal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let data;

function normalise(src) {
  return { text: { ...DEFAULT_TEXT, ...(src && src.text) }, photos: src && src.photos ? src.photos : PLACEHOLDERS(),
    final: (src && src.final) || null, music: (src && src.music) || null, musicName: (src && src.musicName) || '' };
}
async function load() {
  let draft = null;
  // Visitors to a published site always see content.js. Drafts are used while editing or before publishing.
  if (editing() || isLocal || !published) { try { draft = await idb('readonly', s => s.get('data')); } catch (e) { /* private mode */ } }
  data = normalise(draft || published);
}
async function save() {
  try { await idb('readwrite', s => s.put(data, 'data')); status('Saved in this browser ✓'); }
  catch (e) { status('Could not save (storage full or blocked). Download content.js now so you do not lose changes.'); }
}
const status = msg => { $('#status').textContent = msg; };

/* ---------- 3. Audio: built-in music box, custom song, sound effects ---------- */
const Sound = {
  ctx: null, gain: null, timer: null, step: 0, next: 0, el: null, playing: false, volume: 0.5,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      this.ctx = new AC(); this.gain = this.ctx.createGain(); this.gain.gain.value = this.volume; this.gain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  tone(freq, at, len, level, out, type = 'sine') {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(level, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.05);
  },
  schedule() { // original gentle arpeggio: C - Am - F - G
    const chords = [[60,64,67,72,76,72,67,64],[57,60,64,69,72,69,64,60],[53,57,60,65,69,65,60,57],[55,59,62,67,71,74,71,62]];
    const hz = m => 440 * 2 ** ((m - 69) / 12);
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 1.5) {
      const chord = chords[Math.floor(this.step / 8) % 4], i = this.step % 8;
      this.tone(hz(chord[i] + 12), this.next, 1.6, 0.11, this.gain);
      if (i === 0) this.tone(hz(chord[0] - 12), this.next, 3, 0.12, this.gain, 'triangle');
      this.next += 0.4; this.step++;
    }
  },
  start() {
    if (!this.init()) return;
    this.stop(); this.playing = true;
    if (data.music) {
      if (!this.el) { this.el = new Audio(); this.el.loop = true; this.ctx.createMediaElementSource(this.el).connect(this.gain); }
      if (this.el.dataset.src !== String(data.music.length)) { this.el.src = data.music; this.el.dataset.src = data.music.length; }
      this.el.play().catch(() => { this.playing = false; this.sync(); });
    } else { this.gain.gain.value = this.volume; this.schedule(); this.timer = setInterval(() => this.schedule(), 400); }
    this.sync();
  },
  stop() { clearInterval(this.timer); this.timer = null; if (this.el) this.el.pause(); this.playing = false; this.sync(); },
  toggle() {
    if (!this.playing) return this.start();
    this.stop();
    if (this.ctx) { // silence notes already scheduled
      this.gain.disconnect(); const g = this.ctx.createGain(); g.gain.value = this.volume; g.connect(this.ctx.destination);
      if (this.el) { this.el = null; } this.gain = g;
    }
  },
  setVolume(v) { this.volume = v; if (this.gain) this.gain.gain.value = v; $$('.volume').forEach(i => i.value = v); },
  sync() { $$('.music-toggle').forEach(b => { b.classList.toggle('playing', this.playing); b.setAttribute('aria-pressed', this.playing); b.textContent = b.closest('.controls') ? (this.playing ? '❚❚ Music' : '♫ Music') : (this.playing ? '❚❚' : '♫'); }); },
  effect(kind) {
    if (!this.init()) return;
    const t = this.ctx.currentTime, out = this.ctx.destination;
    const notes = { envelope: [784, 988, 1175, 1568], gift: [523, 659, 784, 1047, 1319, 1568, 2093], star: [1319, 1760], wish: [880, 1109, 1319] }[kind];
    notes.forEach((f, i) => this.tone(f, t + i * 0.09, 0.9, 0.1, out));
  },
  boom() { if (this.ctx) this.tone(90 + Math.random() * 60, this.ctx.currentTime, 0.5, 0.12, this.ctx.destination, 'triangle'); }
};

/* ---------- 4. Canvas effects ---------- */
const sky = $('#sky'), fx = $('#fx'), sc = sky.getContext('2d'), fc = fx.getContext('2d');
let W, H, ambient = [], bits = [], fxRunning = false, fireworkTimers = [];
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  [[sky, sc], [fx, fc]].forEach(([c, x]) => { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); });
  const n = Math.min(70, Math.round(W / 14));
  ambient = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, s: 7 + Math.random() * 11,
    v: 0.1 + Math.random() * 0.35, p: Math.random() * 7, g: ['✦', '♥', '✧', '•'][i % 4], c: ['#ff7fb5', '#a98bf0', '#ffffff', '#e59be8'][(i * 3) % 4] }));
  if (calm) drawAmbient(0);
}
function drawAmbient(t) {
  sc.clearRect(0, 0, W, H); sc.textAlign = 'center';
  for (const a of ambient) {
    if (!calm) { a.y -= a.v; if (a.y < -20) { a.y = H + 20; a.x = Math.random() * W; } }
    sc.globalAlpha = 0.3 + 0.35 * (1 + Math.sin(t / 700 + a.p)); sc.fillStyle = a.c; sc.font = a.s + 'px serif';
    sc.fillText(a.g, a.x + Math.sin(t / 1800 + a.p) * 12, a.y);
  }
  if (!calm) requestAnimationFrame(drawAmbient);
}
const COLORS = ['#ff6fa8', '#c9b6ff', '#ffe08a', '#8fe3ff', '#ffffff', '#ff9c6e', '#a5f2b8'];
const pick = a => a[Math.random() * a.length | 0];
function burst(x, y, count, type, speed = 7) {
  if (calm) count = Math.ceil(count / 5);
  const colour = pick(COLORS);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * speed + 1;
    bits.push({ x, y, type, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (type === 'confetti' ? 4 : 0), r: Math.random() * 6,
      c: type === 'spark' && Math.random() < 0.7 ? colour : pick(COLORS), life: 1,
      fade: type === 'spark' ? 0.012 + Math.random() * 0.01 : 0.006 + Math.random() * 0.005 });
  }
  if (!fxRunning) { fxRunning = true; requestAnimationFrame(drawFx); }
}
function drawFx() {
  fc.clearRect(0, 0, W, H);
  bits = bits.filter(b => b.life > 0 && b.y < H + 40);
  for (const b of bits) {
    const g = b.type === 'confetti' ? 0.14 : b.type === 'heart' ? -0.04 : 0.06;
    b.vx *= 0.975; b.vy = b.vy * 0.975 + g; b.x += b.vx; b.y += b.vy; b.r += 0.12; b.life -= b.fade;
    fc.globalAlpha = Math.max(0, b.life); fc.fillStyle = b.c;
    if (b.type === 'confetti') { fc.save(); fc.translate(b.x, b.y); fc.rotate(b.r); fc.fillRect(-4, -3, 8, 6 * Math.abs(Math.cos(b.r)) + 1); fc.restore(); }
    else if (b.type === 'heart') { fc.font = '18px serif'; fc.fillText('♥', b.x, b.y); }
    else { fc.beginPath(); fc.arc(b.x, b.y, 2.2, 0, 7); fc.fill(); }
  }
  if (bits.length) requestAnimationFrame(drawFx); else { fxRunning = false; fc.clearRect(0, 0, W, H); }
}

function addButterflies() {
  if (calm) return;
  ['#ff8fc0', '#a98bf0', '#d79bf5', '#ffb0d6'].forEach((c, i) => {
    const b = make('div', 'fly'); b.style.cssText = `top:${15 + i * 22}%;animation-duration:${22 + i * 6}s;animation-delay:${-i * 7}s`;
    b.innerHTML = `<svg viewBox="0 0 40 30" fill="${c}"><ellipse cx="12" cy="10" rx="11" ry="9"/><ellipse cx="28" cy="10" rx="11" ry="9"/><ellipse cx="14" cy="22" rx="7" ry="6"/><ellipse cx="26" cy="22" rx="7" ry="6"/><rect x="19" y="4" width="2" height="24" rx="1" fill="#5b3b7c"/></svg>`;
    $('#butterflies').append(b);
  });
}

/* ---------- 5. Page rendering ---------- */
function renderText() {
  $$('[data-text]').forEach(el => {
    const value = data.text[el.dataset.text];
    if (el.classList.contains('final-msg')) {
      el.replaceChildren(...value.split(/\n\s*\n/).map((part, i) => { const p = make('p', '', part); p.style.animationDelay = `${2.8 + i * 1.5}s`; return p; }));
    } else el.textContent = value;
  });
  if ($('#cake').classList.contains('out')) $('#wishMsg').textContent = data.text.cakeWish;
}
function renderGallery() {
  const box = $('#polaroids');
  box.replaceChildren(...data.photos.map((p, i) => {
    const b = make('button', 'polaroid'); b.style.setProperty('--r', `${[-3, 2, -1.5, 3][i % 4]}deg`);
    const img = make('img'); img.src = p.src; img.alt = p.caption || `Memory ${i + 1}`; img.loading = 'lazy';
    b.append(img, make('span', '', p.caption)); b.onclick = () => showLight(i); return b;
  }));
  if (!data.photos.length) box.append(make('p', '', 'New memories are coming soon ✨'));
}
function renderStars() {
  const lines = data.text.wishes.split('\n').map(s => s.trim()).filter(Boolean);
  const defaults = DEFAULT_TEXT.wishes.split('\n');
  let found = 0;
  $('#starCount').textContent = '0 of 14 wishes found';
  $('#night').replaceChildren(...defaults.map((fallback, i) => {
    const b = make('button', 'star'); b.style.setProperty('--d', `${(i % 5) * 0.4}s`); b.setAttribute('aria-label', `Wish ${i + 1}`);
    const star = make('b', '', '★'), text = make('span'); text.setAttribute('aria-live', 'polite'); b.append(star, text);
    b.onclick = () => {
      if (b.classList.contains('open')) return;
      b.classList.add('open'); b.removeAttribute('aria-label'); text.textContent = lines[i] || fallback;
      const r = star.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, 24, 'spark', 4); Sound.effect('star');
      $('#starCount').textContent = ++found === 14 ? 'All 14 wishes are yours 💗' : `${found} of 14 wishes found`;
    };
    return b;
  }));
}

/* ---------- 6. Countdown (viewer's local time) ---------- */
const BIRTHDAY = new Date(2027, 0, 4, 0, 0, 0);
function countdown() {
  const left = BIRTHDAY - Date.now();
  $('#clock').hidden = left <= 0; $('#arrived').hidden = left > 0;
  if (left > 0) {
    const s = Math.ceil(left / 1000);
    [['#cdD', Math.floor(s / 86400)], ['#cdH', Math.floor(s / 3600) % 24], ['#cdM', Math.floor(s / 60) % 60], ['#cdS', s % 60]].forEach(([id, v], i) => {
      const el = $(id), t = i ? String(v).padStart(2, '0') : String(v);
      if (el.textContent !== t) { el.textContent = t; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
    });
    setTimeout(countdown, (left % 1000) || 1000);
  }
}

/* ---------- 7. Lightbox ---------- */
let lightIndex = 0;
function showLight(i) {
  const n = data.photos.length; lightIndex = (i + n) % n;
  const p = data.photos[lightIndex], box = $('#lightbox');
  $('img', box).src = p.src; $('img', box).alt = p.caption; $('figcaption', box).textContent = p.caption;
  box.hidden = false; $('.close', box).focus();
}
$('#lightbox .close').onclick = () => $('#lightbox').hidden = true;
$('#lightbox .prev').onclick = () => showLight(lightIndex - 1);
$('#lightbox .next').onclick = () => showLight(lightIndex + 1);
$('#lightbox').onclick = e => { if (e.target.id === 'lightbox') e.target.hidden = true; };

/* ---------- 8. Memory film ---------- */
const Film = {
  index: 0, time: 0, playing: false, last: 0, LEN: 5200,
  slides() { return [{ card: data.text.movieOpen }, ...data.photos, { card: data.text.movieEnd }]; },
  show(i) {
    const s = this.slides()[i], stage = $('#stage'), el = make('div', 'slide' + (s.card ? ' card' : ''));
    if (s.card) el.append(make('p', '', s.card));
    else {
      const back = make('div', 'back'); back.style.backgroundImage = `url("${s.src}")`;
      const img = make('img'); img.src = s.src; img.alt = s.caption; el.append(back, img, make('p', '', s.caption));
    }
    this.index = i; stage.append(el); void el.offsetWidth; el.classList.add('on');
    [...stage.children].slice(0, -1).forEach(old => { old.classList.remove('on'); setTimeout(() => old.remove(), 1500); });
  },
  reset() { this.pause(); this.time = 0; $('#stage').replaceChildren(); this.show(0); this.bar(); $('#bigPlay').hidden = false; },
  bar() { $('#progress').style.width = Math.min(100, this.time / (this.slides().length * this.LEN) * 100) + '%'; },
  play() {
    if (this.time >= this.slides().length * this.LEN) this.reset();
    if (this.playing) return;
    this.playing = true; this.last = performance.now(); $('#cinema').classList.remove('paused'); $('#bigPlay').hidden = true;
    $('#mvPlay').textContent = '❚❚ Pause';
    if (!Sound.playing) Sound.start();
    requestAnimationFrame(t => this.tick(t));
  },
  pause() { this.playing = false; $('#cinema').classList.add('paused'); $('#mvPlay').textContent = '▶ Play'; },
  tick(now) {
    if (!this.playing) return;
    this.time += Math.max(0, Math.min(now - this.last, 200)); this.last = now;
    const total = this.slides().length, i = Math.min(total - 1, Math.floor(this.time / this.LEN));
    if (i !== this.index) this.show(i);
    this.bar();
    if (this.time >= total * this.LEN) { this.pause(); return; }
    requestAnimationFrame(t => this.tick(t));
  },
  seek(fraction) { const n = this.slides().length; const i = Math.min(n - 1, Math.floor(fraction * n)); this.time = i * this.LEN; this.show(i); this.bar(); }
};
$('#bigPlay').onclick = () => Film.play();
$('#mvPlay').onclick = () => Film.playing ? Film.pause() : Film.play();
$('#mvReplay').onclick = () => { Film.reset(); Film.play(); };
$('#seek').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); Film.seek((e.clientX - r.left) / r.width); };
$('#mvFull').onclick = () => {
  const c = $('#cinema');
  if (document.fullscreenElement) document.exitFullscreen();
  else if (c.requestFullscreen) c.requestFullscreen().catch(() => {});
};
if (!$('#cinema').requestFullscreen) $('#mvFull').hidden = true;

/* ---------- 9. Welcome, cake, envelope ---------- */
$('#openWorld').onclick = () => {
  $('#welcome').classList.add('gone'); document.body.classList.remove('locked'); $('#world').inert = false; $('#player').hidden = false;
  scrollTo(0, 0); Sound.start();
  for (let i = 0; i < 5; i++) setTimeout(() => { burst(Math.random() * W, H * (0.4 + Math.random() * 0.5), 18, 'heart', 5); burst(W / 2, H / 2, 25, 'spark', 8); }, i * 220);
};
$('#wishBtn').onclick = () => {
  const cake = $('#cake'), msg = $('#wishMsg'), btn = $('#wishBtn');
  if (cake.classList.contains('out')) {
    cake.classList.remove('out'); msg.textContent = ''; msg.classList.remove('show'); btn.textContent = 'Make a Wish ✨'; return;
  }
  cake.classList.add('out'); btn.disabled = true; Sound.effect('wish');
  setTimeout(() => {
    msg.textContent = data.text.cakeWish; msg.classList.add('show'); btn.disabled = false; btn.textContent = 'Light the candles again 🕯️';
    const r = cake.getBoundingClientRect(); burst(r.x + r.width / 2, r.y, 140, 'confetti', 9);
  }, 1200);
};
$('#envelope').onclick = () => {
  const env = $('#envelope'); if (env.classList.contains('open')) return;
  env.classList.add('open'); Sound.effect('envelope'); $('#envHint').textContent = '';
  setTimeout(() => { $('#paper').hidden = false; $('#paper').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 1600);
};

/* ---------- 10. Final surprise ---------- */
let giftBusy = false;
function fireworks() {
  fireworkTimers.forEach(clearTimeout);
  fireworkTimers = Array.from({ length: calm ? 4 : 26 }, (_, i) => setTimeout(() => {
    burst(W * (0.1 + Math.random() * 0.8), H * (0.08 + Math.random() * 0.45), 80, 'spark', 7); Sound.boom();
    if (i % 3 === 0) burst(Math.random() * W, H, 14, 'heart', 6);
  }, 700 + i * 380 + (i < 3 ? 0 : Math.random() * 200)));
}
function playFinale() {
  const f = $('#finale'), img = $('#heroImg');
  img.src = data.final || FINAL_PLACEHOLDER; // the photo is only attached to the page now
  const start = () => {
    f.hidden = false; f.scrollTop = 0; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    burst(W / 2, H / 2, 220, 'confetti', 13); fireworks(); Sound.effect('gift'); $('#finaleClose').focus();
  };
  (img.decode ? img.decode() : Promise.resolve()).then(start, start);
}
function openGift() {
  const gift = $('#gift'); if (giftBusy) return; giftBusy = true;
  Film.pause(); gift.classList.remove('opened'); gift.classList.add('shake');
  setTimeout(() => {
    gift.classList.remove('shake'); gift.classList.add('opened');
    const r = gift.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 3, 160, 'confetti', 11);
    setTimeout(() => { playFinale(); giftBusy = false; }, 600);
  }, 800);
}
$('#gift').onclick = openGift; $('#giftBtn').onclick = openGift; $('#again').onclick = playFinale;
$('#finaleClose').onclick = () => {
  $('#finale').hidden = true; fireworkTimers.forEach(clearTimeout); bits = []; $('#gift').classList.remove('opened');
};
addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('#lightbox').hidden = true; if (!$('#finale').hidden) $('#finaleClose').click(); }
  if (!$('#lightbox').hidden && e.key === 'ArrowLeft') showLight(lightIndex - 1);
  if (!$('#lightbox').hidden && e.key === 'ArrowRight') showLight(lightIndex + 1);
});

/* ---------- 11. Studio ---------- */
const readURL = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
async function shrink(file, max = 1400) { // resize and compress so the site stays fast
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = make('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
const isPlaceholder = p => p.src.startsWith('data:image/svg');
function photosChanged() { renderGallery(); Film.reset(); renderPhotoList(); save(); }
function fileInput(label, accept, onFile) {
  const l = make('label', 'file', label), i = make('input'); i.type = 'file'; i.accept = accept;
  i.onchange = () => i.files[0] && onFile(i.files[0]); l.append(i); return l;
}
const badImage = name => status(`Could not read "${name}". Use JPG, PNG or WebP (convert iPhone HEIC photos first).`);
function renderPhotoList() {
  $('#photoList').replaceChildren(...data.photos.map((p, i) => {
    const row = make('div', 'row'), img = make('img'), col = make('div'), cap = make('input');
    img.src = p.src; img.alt = ''; cap.type = 'text'; cap.value = p.caption; cap.placeholder = 'Caption'; cap.setAttribute('aria-label', 'Caption');
    cap.onchange = () => { p.caption = cap.value; renderGallery(); Film.reset(); save(); };
    const replace = fileInput('Replace', 'image/*', async f => { try { p.src = await shrink(f); photosChanged(); } catch (e) { badImage(f.name); } });
    const up = make('button', 'small', '↑ Move up'); up.disabled = !i; up.onclick = () => { data.photos.splice(i - 1, 0, ...data.photos.splice(i, 1)); photosChanged(); };
    const del = make('button', 'small', 'Delete'); del.onclick = () => { data.photos.splice(i, 1); photosChanged(); };
    col.append(cap, replace, up, del); row.append(img, col); return row;
  }));
}
function renderStudio() {
  renderPhotoList();
  $('#finalPreview').src = data.final || FINAL_PLACEHOLDER;
  $('#musicName').textContent = data.music ? `Your song: ${data.musicName}` : 'Using the built-in music box melody.';
  $('#textFields').replaceChildren(...Object.keys(LABELS).map(key => {
    const l = make('label', '', LABELS[key]), t = make('textarea'); t.value = data.text[key];
    t.rows = /letter$|finalMessage|wishes/.test(key) ? 9 : 2;
    t.onchange = () => { data.text[key] = t.value; renderText(); if (key === 'wishes') renderStars(); if (key.startsWith('movie')) Film.reset(); save(); };
    l.append(t); return l;
  }));
}
$('#addPhotos').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; const failed = []; let added = 0;
  for (const [i, f] of files.entries()) {
    status(`Preparing photo ${i + 1} of ${files.length}…`);
    try {
      const src = await shrink(f);
      data.photos = data.photos.filter(p => !isPlaceholder(p)); // first real photo replaces placeholders
      data.photos.push({ src, caption: '' }); added++;
    } catch (err) { failed.push(f.name); }
  }
  if (added) { photosChanged(); await save(); }
  if (failed.length) badImage(failed.join(', '));
};
$('#finalPhoto').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { data.final = await shrink(f, 1800); $('#finalPreview').src = data.final; save(); } catch (err) { badImage(f.name); }
};
$('#finalRemove').onclick = () => { data.final = null; $('#finalPreview').src = FINAL_PLACEHOLDER; save(); };
function setMusic(src, name) {
  const was = Sound.playing; if (was) Sound.toggle();
  data.music = src; data.musicName = name;
  $('#musicName').textContent = src ? `Your song: ${name}` : 'Using the built-in music box melody.';
  if (was) Sound.start(); save();
}
$('#musicFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 12e6) return status('That song is over 12 MB. Please use a shorter or smaller MP3.');
  if (!new Audio().canPlayType(f.type)) return status('This browser cannot play that file type. MP3 works best.');
  setMusic(await readURL(f), f.name);
};
$('#musicRemove').onclick = () => setMusic(null, '');
$('#exportBtn').onclick = () => {
  const blob = new Blob(['window.LOVELY_CONTENT = ' + JSON.stringify(data) + ';\n'], { type: 'text/javascript' });
  const a = make('a'); a.href = URL.createObjectURL(blob); a.download = 'content.js'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  const mb = blob.size / 1048576;
  status(`Downloaded content.js (${mb.toFixed(1)} MB).` + (mb > 24 ? ' Too big for GitHub browser upload (25 MB): use fewer photos or a smaller song.' : ' Replace the old file in your folder.'));
};
$('#resetBtn').onclick = async () => {
  if (!confirm('Discard the draft saved in this browser? Download content.js first if you want to keep it.')) return;
  await idb('readwrite', s => s.delete('data')).catch(() => {}); location.reload();
};
$('#studioBtn').onclick = () => { $('#studio').hidden = false; };
$('#studioClose').onclick = () => { $('#studio').hidden = true; };

/* ---------- 12. Start ---------- */
$$('.music-toggle').forEach(b => b.onclick = () => Sound.toggle());
$$('.volume').forEach(i => { i.value = Sound.volume; i.oninput = () => Sound.setVolume(+i.value); });
addEventListener('hashchange', () => { if (editing()) location.reload(); });
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastW || Math.abs(innerHeight - H) > 120) { lastW = innerWidth; resize(); } });

(async () => {
  await load();
  renderText(); renderGallery(); renderStars(); Film.reset(); renderStudio();
  resize(); if (!calm) requestAnimationFrame(drawAmbient); addButterflies(); countdown();
  $('#studioBtn').hidden = !(editing() || isLocal);

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.08 });
  $$('.reveal').forEach(s => io.observe(s));
  const last = $('#surprise');
  const gio = new IntersectionObserver(es => {
    if (!es[0].isIntersecting || document.body.classList.contains('locked')) return;
    gio.disconnect(); last.classList.add('s1'); setTimeout(() => last.classList.add('s2'), 1800);
  }, { threshold: 0.4 });
  gio.observe(last);
  document.body.dataset.ready = '1';
})();
})();
