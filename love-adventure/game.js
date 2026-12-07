/* ملف اللعبة - مفيش داعي تعدّل فيه. كل التعديلات في config.js */
const C = CONFIG;
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن'];

function show(id) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  $('#' + id).classList.add('active');
}
function buildProgress(n) {
  $('#progress').innerHTML = '<i></i>'.repeat(n);
}
function setProgress(n) { $$('#progress i').forEach((d, i) => d.classList.toggle('on', i < n)); }

let toastT;
function toast(text, ms = 3200) {
  const t = $('#toast');
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- خلفية عامة: قلوب بتطير ---------- */
(function ambient() {
  const cv = $('#bg'), ctx = cv.getContext('2d');
  let W, H, dpr;
  const rs = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  addEventListener('resize', rs); rs();
  const hearts = Array.from({ length: 24 }, () => ({ x: Math.random(), y: Math.random(), s: rand(6, 18), v: rand(.01, .04), ph: Math.random() * 6, a: rand(.08, .22) }));
  function heart(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + s * .35);
    ctx.bezierCurveTo(x - s, y - s * .2, x - s * .6, y - s * .9, x, y - s * .45);
    ctx.bezierCurveTo(x + s * .6, y - s * .9, x + s, y - s * .2, x, y + s * .35); ctx.fill();
  }
  (function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const h of hearts) {
      h.y -= h.v / 60; if (h.y < -.05) { h.y = 1.05; h.x = Math.random(); }
      ctx.globalAlpha = h.a; ctx.fillStyle = '#ff8cb8';
      heart(h.x * W + Math.sin(t / 1500 + h.ph) * 18, h.y * H, h.s);
    }
    ctx.globalAlpha = 1; requestAnimationFrame(frame);
  })(0);
})();

/* ---------- موسيقى ---------- */
let audio = null;
if (C.music) {
  audio = new Audio(C.music); audio.loop = true; audio.volume = .6;
  const mb = $('#musicBtn'); mb.hidden = false;
  mb.onclick = () => { if (audio.paused) { audio.play(); mb.classList.remove('off'); } else { audio.pause(); mb.classList.add('off'); } };
}

/* ---------- كونفيتي ---------- */
function confetti(n = 50) {
  const em = ['💖', '💕', '🌹', '✨', '💗', '🥰', '💫'];
  for (let i = 0; i < n; i++) {
    const e = document.createElement('div');
    e.className = 'confetti'; e.textContent = em[i % em.length];
    const dur = rand(3, 6);
    e.style.cssText += `left:${Math.random() * 100}vw;font-size:${rand(18, 40)}px;transition:transform ${dur}s linear,opacity 1s ${dur - 1}s`;
    document.body.appendChild(e);
    requestAnimationFrame(() => { e.style.transform = `translateY(${innerHeight + 100}px) rotate(${rand(-540, 540)}deg)`; e.style.opacity = 0; });
    setTimeout(() => e.remove(), dur * 1000 + 800);
  }
}

/* ---------- بطاقة فصل ---------- */
function chapter(emoji, kicker, title, text, btn = 'يلا') {
  return new Promise(res => {
    $('#chEmoji').textContent = emoji; $('#chKicker').textContent = kicker;
    $('#chTitle').textContent = title; $('#chText').textContent = text;
    $('#chBtn').textContent = btn; show('chapter');
    $('#chBtn').onclick = () => res();
  });
}

/* ================= العالم (المغامرة) ================= */
function seeded(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function layout(room, idx) {
  const mem = room.memories || [], n = mem.length;
  const start = { x: .5, y: .88 }, goal = { x: .5, y: .14 };
  const spots = mem.map((m, i) => {
    if (m.x != null && m.y != null) return { x: m.x, y: m.y };
    const t = (i + 1) / (n + 1);
    return { x: .5 + Math.sin(t * Math.PI * 2.2 + idx * 1.3) * .3, y: .8 - t * .6 };
  });
  const keys = [start, goal, ...spots];
  const rnd = seeded(idx * 977 + 13), emojis = (room.theme && room.theme.decor) || ['✨'];
  const decor = [];
  for (let k = 0; k < 30; k++) {
    for (let tries = 0; tries < 12; tries++) {
      const x = rand01(rnd, .04, .96), y = rand01(rnd, .12, .96);
      if (keys.some(p => Math.hypot((p.x - x) * innerWidth, (p.y - y) * innerHeight) < 80)) continue;
      decor.push({ x, y, s: 22 + rnd() * 22, e: emojis[Math.floor(rnd() * emojis.length)], ph: rnd() * 6 });
      break;
    }
  }
  decor.sort((a, b) => a.y - b.y);
  return { start, goal, spots, decor };
}
const rand01 = (r, a, b) => a + r() * (b - a);

function playRoom(room, idx) {
  return new Promise(res => {
    show('world'); setProgress(idx + 1);
    const isHer = !!room.her, mem = room.memories || [];
    const sky = (room.theme && room.theme.sky) || ['#1d2a5e', '#4a2c6e'];
    const cv = $('#cv'), ctx = cv.getContext('2d');
    let W, H, dpr, speed, player = null;
    const rs = () => {
      const ow = W, oh = H;
      dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      speed = Math.max(170, Math.min(W, H) * .42);
      if (player && ow) { player.x *= W / ow; player.y *= H / oh; }
    };
    rs();
    const lay = layout(room, idx);
    const pos = r => ({ x: r.x * W, y: r.y * H });
    player = { x: lay.start.x * W, y: lay.start.y * H };

    const ac = new AbortController(), sig = { signal: ac.signal };
    addEventListener('resize', rs, sig);

    const got = mem.map(() => false); let nGot = 0;
    const isOpen = () => isHer || nGot === mem.length;
    let paused = false, running = true, moving = false, face = 1, lastWarn = 0, last = performance.now();
    let target = null, ptr = false; const keys = {};
    const dust = [], sparks = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), v: rand(.02, .06), s: rand(1, 2.6), ph: Math.random() * 6 }));

    const hud = () => {
      $('#chName').textContent = room.title;
      $('#memCount').hidden = isHer || !mem.length;
      $('#memCount').textContent = `💭 ${nGot} / ${mem.length}`;
    };
    hud();
    const tip = $('#tip'); tip.classList.remove('gone'); setTimeout(() => tip.classList.add('gone'), 5000);

    cv.addEventListener('pointerdown', e => { if (paused) return; ptr = true; target = { x: e.clientX, y: e.clientY }; }, sig);
    addEventListener('pointermove', e => { if (ptr && !paused) target = { x: e.clientX, y: e.clientY }; }, sig);
    addEventListener('pointerup', () => { ptr = false; }, sig);
    addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; }, sig);
    addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; }, sig);

    function finish() { running = false; ac.abort(); res(); }

    function openMemory(i) {
      const m = mem[i]; paused = true; target = null; ptr = false;
      $('#dEmoji').textContent = m.emoji || '💖'; $('#dTitle').textContent = m.title || '';
      $('#dText').textContent = m.text || '';
      const im = $('#dImg'); if (m.img) { im.src = m.img; im.hidden = false; } else im.hidden = true;
      $('#dlg').hidden = false;
      $('#dBtn').onclick = () => {
        $('#dlg').hidden = true; got[i] = true; nGot++; hud(); paused = false; last = performance.now();
        const s = pos(lay.spots[i]); for (let k = 0; k < 16; k++) dust.push({ x: s.x, y: s.y, vx: rand(-120, 120), vy: rand(-160, 40), life: 1, c: '#ffd1e3' });
        if (nGot === mem.length) { toast('البوابة اتفتحت ✨ كمّلي الطريق', 3600); confetti(16); }
        else toast(`فاضل ${mem.length - nGot} ذكريات 💭`, 2000);
      };
    }

    function update(dt, t) {
      if (paused) return;
      let dx = 0, dy = 0;
      if (keys.arrowleft || keys.a) dx -= 1; if (keys.arrowright || keys.d) dx += 1;
      if (keys.arrowup || keys.w) dy -= 1;   if (keys.arrowdown || keys.s) dy += 1;
      moving = false;
      if (dx || dy) { const l = Math.hypot(dx, dy); dx /= l; dy /= l; target = null; moving = true; }
      else if (target) {
        const ex = target.x - player.x, ey = target.y - player.y, d = Math.hypot(ex, ey);
        if (d > 8) { dx = ex / d; dy = ey / d; moving = true; } else if (!ptr) target = null;
      }
      if (moving) {
        player.x = Math.max(24, Math.min(W - 24, player.x + dx * speed * dt));
        player.y = Math.max(96, Math.min(H - 34, player.y + dy * speed * dt));
        if (dx < -.2) face = -1; else if (dx > .2) face = 1;
        if (Math.random() < dt * 16) dust.push({ x: player.x, y: player.y + 22, vx: rand(-25, 25), vy: rand(-30, -5), life: .8, c: '#ffffff' });
      }
      for (const p of dust) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt * 1.6; }
      for (let i = dust.length - 1; i >= 0; i--) if (dust[i].life <= 0) dust.splice(i, 1);

      for (let i = 0; i < mem.length; i++) {
        if (got[i]) continue;
        const s = pos(lay.spots[i]);
        if (Math.hypot(player.x - s.x, player.y - s.y) < 40) return openMemory(i);
      }
      const g = pos(lay.goal);
      if (Math.hypot(player.x - g.x, player.y - g.y) < (isHer ? 62 : 46)) {
        if (isOpen()) return finish();
        if (t - lastWarn > 2600) { toast('لسه فيه ذكريات متجمعتش 💭 دوري عليها', 2400); lastWarn = t; }
      }
    }

    function draw(t) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const gl = ctx.createRadialGradient(W / 2, H, 10, W / 2, H, H * .9); gl.addColorStop(0, 'rgba(255,170,200,.16)'); gl.addColorStop(1, 'rgba(255,170,200,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);

      // نجوم/لمعان
      for (const s of sparks) {
        s.y -= s.v / 60; if (s.y < -.02) { s.y = 1.02; s.x = Math.random(); }
        ctx.globalAlpha = .25 + .5 * Math.abs(Math.sin(t / 700 + s.ph)); ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.s, 0, 6.28); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // الطريق
      const pts = [lay.start, ...lay.spots, lay.goal].map(pos);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) / 2, yc = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 58; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 3; ctx.setLineDash([2, 15]); ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // ديكور
      for (const d of lay.decor) {
        ctx.font = d.s + 'px serif'; ctx.globalAlpha = .92;
        ctx.fillText(d.e, d.x * W + Math.sin(t / 1800 + d.ph) * 3, d.y * H);
      }
      ctx.globalAlpha = 1;

      // الهدف: بوابة أو هي
      const gp = pos(lay.goal);
      if (isHer) {
        const rg = ctx.createRadialGradient(gp.x, gp.y, 5, gp.x, gp.y, 90); rg.addColorStop(0, 'rgba(255,120,170,.55)'); rg.addColorStop(1, 'rgba(255,120,170,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(gp.x, gp.y, 90, 0, 6.28); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(gp.x, gp.y + 30, 24, 7, 0, 0, 6.28); ctx.fill();
        ctx.font = '58px serif'; ctx.fillText(C.herEmoji || '👩', gp.x, gp.y + Math.sin(t / 400) * 3);
        ctx.font = '26px serif'; ctx.fillText('💖', gp.x + Math.sin(t / 500) * 16, gp.y - 52 - (t / 25 % 30));
        label(C.herNick || C.herName, gp.x, gp.y + 46);
      } else {
        const open = isOpen(), pr = 40 + Math.sin(t / 300) * (open ? 4 : 1);
        const rg = ctx.createRadialGradient(gp.x, gp.y, 4, gp.x, gp.y, pr + 20);
        rg.addColorStop(0, open ? 'rgba(255,230,150,.75)' : 'rgba(180,180,200,.25)'); rg.addColorStop(1, 'rgba(255,230,150,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(gp.x, gp.y, pr + 20, 0, 6.28); ctx.fill();
        ctx.globalAlpha = open ? 1 : .55; ctx.font = '46px serif'; ctx.fillText(open ? '🚪' : '🔒', gp.x, gp.y); ctx.globalAlpha = 1;
      }

      // الذكريات
      mem.forEach((m, i) => {
        const s = pos(lay.spots[i]), fy = Math.sin(t / 500 + i) * 4;
        if (got[i]) { ctx.globalAlpha = .38; ctx.font = '28px serif'; ctx.fillText(m.emoji || '💖', s.x, s.y); ctx.globalAlpha = 1; return; }
        const pr = 34 + Math.sin(t / 300 + i) * 4;
        const rg = ctx.createRadialGradient(s.x, s.y, 3, s.x, s.y, pr); rg.addColorStop(0, 'rgba(255,215,235,.9)'); rg.addColorStop(.5, 'rgba(255,120,175,.4)'); rg.addColorStop(1, 'rgba(255,120,175,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(s.x, s.y, pr, 0, 6.28); ctx.fill();
        ctx.font = '30px serif'; ctx.fillText(m.emoji || '💖', s.x, s.y + fy);
      });

      // اللاعب
      const bob = moving ? Math.abs(Math.sin(t / 110)) * -6 : Math.sin(t / 500) * -2;
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(player.x, player.y + 24, 18, 6, 0, 0, 6.28); ctx.fill();
      ctx.save(); ctx.translate(player.x, player.y + bob); ctx.scale(face, 1);
      ctx.font = '48px serif'; ctx.fillText(C.playerEmoji || '👨', 0, 0); ctx.restore();
      label(C.yourName, player.x, player.y - 36 + bob);

      // جزيئات
      for (const p of dust) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 6.28); ctx.fill(); }
      ctx.globalAlpha = 1;
    }

    function label(text, x, y) {
      ctx.font = '700 13px Tajawal, sans-serif'; const w = ctx.measureText(text).width + 16;
      ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 11, w, 22, 11) : ctx.rect(x - w / 2, y - 11, w, 22); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(text, x, y + 1);
    }

    (function loop(ts) {
      if (!running) return;
      const dt = Math.min((ts - last) / 1000, .05); last = ts;
      update(dt, ts); if (running) draw(ts);
      requestAnimationFrame(loop);
    })(last);
  });
}

/* ================= الرسالة الأخيرة ================= */
function playFinale() {
  return new Promise(res => {
    show('final');
    const letter = $('#letter'), ask = $('#ask'), yes = $('#yesBtn'), no = $('#noBtn'), F = C.finale;
    letter.classList.remove('done'); letter.textContent = ''; ask.hidden = true; $('#skipBtn').hidden = false;
    $('#askText').textContent = F.question; yes.textContent = F.yesText; yes.style.transform = '';
    no.className = 'btn ghost'; no.removeAttribute('style'); no.textContent = F.noTexts[0];

    let i = 0, timer, done = false;
    const text = F.letter;
    const finishTyping = () => {
      if (done) return; done = true; clearInterval(timer);
      letter.textContent = text; letter.classList.add('done');
      $('#skipBtn').hidden = true; ask.hidden = false;
      $('.letter').scrollTo({ top: 99999, behavior: 'smooth' });
    };
    timer = setInterval(() => {
      letter.textContent = text.slice(0, ++i);
      $('.letter').scrollTop = 99999;
      if (i >= text.length) finishTyping();
    }, 42);
    $('#skipBtn').onclick = finishTyping;

    let tries = 0, scale = 1;
    const dodge = e => {
      if (e) e.preventDefault();
      tries++; scale = Math.min(scale + .18, 2.1);
      yes.style.transform = `scale(${scale})`;
      no.textContent = F.noTexts[Math.min(tries, F.noTexts.length - 1)];
      no.classList.add('run');
      const r = no.getBoundingClientRect();
      no.style.left = rand(10, Math.max(20, innerWidth - r.width - 10)) + 'px';
      no.style.top = rand(70, Math.max(100, innerHeight - r.height - 20)) + 'px';
    };
    no.onpointerenter = dodge; no.onpointerdown = dodge; no.onclick = e => e.preventDefault();

    yes.onclick = () => { clearInterval(timer); no.className = 'btn ghost'; no.removeAttribute('style'); res(); };
  });
}

/* ================= النهاية ================= */
function playEnd() {
  show('end');
  $('#endTitle').textContent = C.finale.yesTitle;
  $('#endText').textContent = C.finale.yesMessage;
  const d = $('#days'); d.hidden = true;
  if (C.startDate) {
    const days = Math.floor((Date.now() - new Date(C.startDate)) / 864e5);
    if (days > 0) { d.hidden = false; d.innerHTML = `مر على حبنا <b>${days}</b> يوم 💞`; }
  }
  const ph = $('#photos'); ph.innerHTML = '';
  (C.photos || []).slice(0, 6).forEach((src, k) => {
    const im = document.createElement('img'); im.src = src; im.style.setProperty('--r', (k % 2 ? 1 : -1) * rand(2, 6) + 'deg'); ph.appendChild(im);
  });
  confetti(70); setTimeout(() => confetti(40), 1800);
}

/* ================= التشغيل ================= */
async function run() {
  const rooms = [...C.chapters, { ...C.finale, her: true, memories: [] }];
  buildProgress(rooms.length); setProgress(0);
  $('#dlg').hidden = true;
  await new Promise(r => { show('start'); $('#startBtn').onclick = () => { audio && audio.play().catch(() => {}); r(); }; });

  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i], last = i === rooms.length - 1;
    await chapter(r.emoji || '💞', last ? 'الفصل الأخير' : `الفصل ${ORD[i] || i + 1}`, r.title, r.story || '', last ? 'أكمل الطريق' : 'يلا نمشي');
    await playRoom(r, i);
    if (!last) confetti(20);
  }
  await playFinale();
  playEnd();
}

document.title = C.title;
$('#nHer').textContent = C.herName; $('#nYou').textContent = C.yourName;
$('#gameTitle').textContent = C.title; $('#introText').textContent = C.intro;
$('#againBtn').onclick = () => run();
run();
