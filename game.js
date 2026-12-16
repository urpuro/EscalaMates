/* =========================================================
   EscalaMates · Lògica del joc i desat del progrés
   El progrés es desa en una cookie (i també a localStorage
   com a còpia de seguretat) per continuar on s'havia quedat.
   ========================================================= */
(function () {
  'use strict';

  const { WORLDS, LEVELS, frac, plain, FR } = window.EM;
  const QUESTIONS_PER_LEVEL = 10;
  const PASS_MARK = 7;
  const COOKIE = 'escalamates_v1';
  const $ = (id) => document.getElementById(id);

  // ---------------- DESAT ----------------
  const defaultState = () => ({ name: '', unlocked: 0, stars: [], best: [], points: 0, run: null, last: null });
  let state = load();

  function readCookie(name) {
    const m = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
    return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
  }
  function load() {
    let raw = null;
    try { raw = readCookie(COOKIE); } catch (e) { /* res */ }
    if (!raw) { try { raw = localStorage.getItem(COOKIE); } catch (e) { /* res */ } }
    if (!raw) return defaultState();
    try { return Object.assign(defaultState(), JSON.parse(raw)); } catch (e) { return defaultState(); }
  }
  function save() {
    state.last = Date.now();
    const raw = JSON.stringify(state);
    try {
      const secure = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${COOKIE}=${encodeURIComponent(raw)}; max-age=${60 * 60 * 24 * 400}; path=/; SameSite=Lax${secure}`;
    } catch (e) { /* res */ }
    try { localStorage.setItem(COOKIE, raw); } catch (e) { /* res */ }
  }

  // ---------------- PANTALLES ----------------
  function show(id) {
    ['screen-map', 'screen-game', 'screen-result'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2200);
  }
  function totalStars() { return state.stars.reduce((a, b) => a + (b || 0), 0); }
  function updateStats() {
    $('stat-points').textContent = state.points;
    $('stat-stars').textContent = totalStars();
  }
  const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

  // ---------------- MAPA ----------------
  function renderMap() {
    updateStats();
    $('greeting').textContent = state.name ? `Hola, ${state.name}! 👋` : 'Hola! 👋';
    const done = Math.min(state.unlocked, LEVELS.length);
    if (state.run) {
      $('btn-continue').textContent = `Continuar nivell ${state.run.level + 1} (pregunta ${state.run.q + 1}/${QUESTIONS_PER_LEVEL}) ▶`;
    } else if (state.unlocked >= LEVELS.length) {
      $('btn-continue').textContent = 'Has acabat tots els nivells! Repassa 🔁';
    } else {
      $('btn-continue').textContent = state.unlocked === 0 && !state.last ? 'Comença! ▶' : `Continuar: nivell ${state.unlocked + 1} ▶`;
    }
    $('saved-note').textContent = state.last
      ? `💾 Progrés desat en aquest navegador · ${done} de ${LEVELS.length} nivells superats`
      : '💾 El teu progrés es desarà automàticament en aquest navegador.';

    const wrap = $('worlds');
    wrap.innerHTML = '';
    WORLDS.forEach((w) => {
      const sec = document.createElement('section');
      sec.className = 'world';
      sec.style.setProperty('--wc', w.color);
      const idxs = LEVELS.map((l, i) => i).filter((i) => LEVELS[i].w === w.id);
      const passed = idxs.filter((i) => i < state.unlocked).length;
      sec.innerHTML = `<h2><span class="w-emoji">${w.emoji}</span> ${w.name} <small>${passed}/${idxs.length}</small></h2>`;
      const grid = document.createElement('div');
      grid.className = 'level-grid';
      idxs.forEach((i) => {
        const L = LEVELS[i];
        const locked = i > state.unlocked;
        const current = i === state.unlocked;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'level' + (locked ? ' locked' : '') + (current ? ' current' : '') + (i < state.unlocked ? ' done' : '');
        b.disabled = locked;
        b.innerHTML = `<span class="l-num">${locked ? '🔒' : i + 1}</span>
          <span class="l-name">${L.name}</span>
          <span class="l-stars">${locked ? '' : starStr(state.stars[i] || 0)}</span>`;
        b.addEventListener('click', () => startLevel(i));
        grid.appendChild(b);
      });
      sec.appendChild(grid);
      wrap.appendChild(sec);
    });
    show('screen-map');
  }

  // ---------------- JOC ----------------
  let game = null; // { level, q, correct, results[], question, answered, hintUsed }

  function startLevel(i, resume) {
    game = resume
      ? { level: resume.level, q: resume.q, correct: resume.correct, results: resume.results.slice() }
      : { level: i, q: 0, correct: 0, results: [] };
    const L = LEVELS[game.level];
    const w = WORLDS.find((x) => x.id === L.w);
    document.documentElement.style.setProperty('--wc', w.color);
    $('game-level-tag').textContent = `Nivell ${game.level + 1} · ${w.emoji} ${w.name}`;
    $('game-level-name').textContent = L.name;
    persistRun();
    show('screen-game');
    nextQuestion();
  }
  function persistRun() {
    state.run = { level: game.level, q: game.q, correct: game.correct, results: game.results };
    save();
  }
  function renderDots() {
    const d = $('dots');
    d.innerHTML = '';
    for (let k = 0; k < QUESTIONS_PER_LEVEL; k++) {
      const s = document.createElement('span');
      const r = game.results[k];
      s.className = 'dot' + (r === true ? ' ok' : r === false ? ' ko' : '') + (k === game.q ? ' now' : '');
      d.appendChild(s);
    }
  }
  function nextQuestion() {
    const L = LEVELS[game.level];
    let q, tries = 0;
    do { q = L.gen(); tries++; } while (game.question && q.text === game.question.text && tries < 10);
    game.question = q;
    game.answered = false;
    game.hintUsed = false;
    $('q-instruction').innerHTML = q.instruction || 'Calcula';
    $('q-text').innerHTML = q.text + (q.text.includes('=') ? '' : ' = <span class="qmark">?</span>');
    $('answer').value = '';
    $('answer').disabled = false;
    $('btn-check').disabled = false;
    $('feedback').className = 'feedback hidden';
    $('hint').className = 'hint hidden';
    $('btn-hint').classList.remove('hidden');
    $('btn-next').classList.add('hidden');
    renderDots();
    if (!isTouch) $('answer').focus();
  }

  function parseAnswer(str) {
    let s = String(str).trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/^x=/i, '').replace(',', '.');
    if (s === '') return { empty: true };
    let m = s.match(/^(-?\d+)\/(-?\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10), d = parseInt(m[2], 10);
      if (d === 0) return { invalid: true };
      return { value: frac(n, d), raw: { n, d } };
    }
    m = s.match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (m) {
      const dec = m[3] || '';
      const p = Math.pow(10, dec.length);
      const n = parseInt(m[2] + dec, 10) * (m[1] ? -1 : 1);
      return { value: frac(n, p), raw: { n, d: p }, decimal: dec.length > 0 };
    }
    return { invalid: true };
  }

  const CHEERS = ['Molt bé! 🎉', 'Correcte! 💪', 'Genial! ⭐', 'Perfecte! 🙌', 'Ho has clavat! 🎯', 'Fantàstic! 🚀', 'Exacte! ✅'];
  const ENCOURAGE = ['No passa res, d\'errors se n\'aprèn! 💡', 'Gairebé! Mira com es fa 👇', 'Tranquil·la, mira la solució pas a pas 👇'];

  function check(e) {
    if (e) e.preventDefault();
    if (game.answered) { advance(); return; }
    const q = game.question;
    const p = parseAnswer($('answer').value);
    const fb = $('feedback');
    if (p.empty) { shake(); return; }
    if (p.invalid) {
      fb.className = 'feedback warn';
      fb.innerHTML = 'Escriu un nombre, per exemple <b>5</b>, <b>-3</b> o <b>3/4</b>.';
      shake();
      return;
    }
    const same = p.value.n === q.answer.n && p.value.d === q.answer.d;
    // si cal la fracció irreductible i la resposta és equivalent però no simplificada
    if (same && q.exact && p.raw && (Math.abs(p.raw.n) !== Math.abs(q.answer.n) || Math.abs(p.raw.d) !== q.answer.d)) {
      fb.className = 'feedback warn';
      fb.innerHTML = 'Vas bé, però encara es pot simplificar més! 🔍';
      return;
    }
    game.answered = true;
    game.results[game.q] = same;
    $('answer').disabled = true;
    $('btn-check').disabled = true;
    $('btn-hint').classList.add('hidden');
    if (same) {
      game.correct++;
      const pts = game.hintUsed ? 5 : 10;
      state.points += pts;
      fb.className = 'feedback ok';
      let extra = '';
      if (p.raw && !q.exact && (p.raw.n !== q.answer.n || p.raw.d !== q.answer.d) && q.answer.d !== 1 && !p.decimal) {
        extra = `<div class="small">També es pot escriure simplificada: ${FR(q.answer)}</div>`;
      }
      fb.innerHTML = `<div class="fb-title">${pickOne(CHEERS)} <span class="pts">+${pts}</span></div>${extra}`;
    } else {
      fb.className = 'feedback ko';
      fb.innerHTML = `<div class="fb-title">${pickOne(ENCOURAGE)}</div>
        <div>La resposta correcta és <b class="big">${FR(q.answer)}</b>${q.answer.d !== 1 ? ` <span class="small">(s'escriu ${plain(q.answer)})</span>` : ''}</div>
        <div class="explain">${q.explain || ''}</div>`;
    }
    $('btn-next').classList.remove('hidden');
    $('btn-next').textContent = game.q + 1 >= QUESTIONS_PER_LEVEL ? 'Veure resultat 🏁' : 'Següent →';
    $('btn-next').focus();
    game.q++;
    persistRun();
    updateStats();
    renderDots();
  }
  function advance() {
    if (game.q >= QUESTIONS_PER_LEVEL) finishLevel(); else nextQuestion();
  }
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  function shake() {
    const el = $('answer');
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  }

  function showHint() {
    game.hintUsed = true;
    const h = $('hint');
    h.className = 'hint';
    h.innerHTML = '💡 ' + LEVELS[game.level].hint + '<div class="small">(Amb pista, l\'encert val 5 punts en lloc de 10.)</div>';
  }

  // ---------------- RESULTAT ----------------
  function finishLevel() {
    const c = game.correct, i = game.level;
    const passed = c >= PASS_MARK;
    const stars = c >= 10 ? 3 : c >= 9 ? 2 : passed ? 1 : 0;
    state.run = null;
    state.best[i] = Math.max(state.best[i] || 0, c);
    state.stars[i] = Math.max(state.stars[i] || 0, stars);
    const firstTime = passed && i === state.unlocked;
    if (passed && state.unlocked <= i) state.unlocked = i + 1;
    if (firstTime) state.points += 50;
    save();
    updateStats();

    $('result-emoji').textContent = stars === 3 ? '🏆' : passed ? '🎉' : '💪';
    $('result-title').textContent = passed ? `Nivell ${i + 1} superat!` : 'Gairebé!';
    $('result-stars').innerHTML = `<span class="${passed ? 'on' : ''}">${starStr(stars)}</span>`;
    $('result-text').innerHTML = `Has encertat <b>${c} de ${QUESTIONS_PER_LEVEL}</b>.` +
      (passed
        ? (firstTime ? ' Has desbloquejat el següent nivell i guanyes <b>+50 punts</b> extra!' : '') +
          (stars < 3 ? '<br>Pots repetir-lo per aconseguir totes les estrelles.' : '<br>Perfecte, totes les estrelles!')
        : `<br>Necessites ${PASS_MARK} encerts per passar. Mira bé les pistes i torna-ho a provar: cada intent et fa més forta! 💪`);
    const hasNext = i + 1 < LEVELS.length;
    $('btn-result-next').classList.toggle('hidden', !(passed && hasNext));
    $('btn-result-next').onclick = () => startLevel(i + 1);
    $('btn-result-retry').onclick = () => startLevel(i);
    if (passed) confetti();
    show('screen-result');
  }
  function confetti() {
    const items = ['🎉', '⭐', '✨', '🎊', '💫'];
    for (let k = 0; k < 24; k++) {
      const s = document.createElement('span');
      s.className = 'confetti';
      s.textContent = items[k % items.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.fontSize = 16 + Math.random() * 18 + 'px';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 2600);
    }
  }

  // ---------------- OPCIONS ----------------
  function exportCode() {
    const { name, unlocked, stars, best, points } = state;
    return btoa(unescape(encodeURIComponent(JSON.stringify({ name, unlocked, stars, best, points }))));
  }
  function openSettings() {
    $('set-name').value = state.name || '';
    $('set-code').value = exportCode();
    $('set-import').value = '';
    $('settings').showModal();
  }

  // ---------------- TECLAT EN PANTALLA ----------------
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (isTouch) $('answer').setAttribute('inputmode', 'none');
  $('keypad').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || game.answered) return;
    const k = b.dataset.k, inp = $('answer');
    if (k === 'back') inp.value = inp.value.slice(0, -1);
    else if (k === 'clear') inp.value = '';
    else if (inp.value.length < 12) inp.value += k;
  });

  // ---------------- ESDEVENIMENTS ----------------
  $('answer-form').addEventListener('submit', check);
  $('btn-next').addEventListener('click', advance);
  $('btn-hint').addEventListener('click', showHint);
  $('btn-quit').addEventListener('click', renderMap);
  $('btn-home').addEventListener('click', renderMap);
  $('btn-result-map').addEventListener('click', renderMap);
  $('btn-continue').addEventListener('click', () => {
    if (state.run && state.run.level < LEVELS.length) startLevel(state.run.level, state.run);
    else startLevel(Math.min(state.unlocked, LEVELS.length - 1));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && game && game.answered && !$('screen-game').classList.contains('hidden') && document.activeElement !== $('btn-next')) {
      e.preventDefault(); advance();
    }
  });

  $('btn-settings').addEventListener('click', openSettings);
  $('set-name').addEventListener('input', () => {
    state.name = $('set-name').value.trim().slice(0, 20);
    save();
    if (!$('screen-map').classList.contains('hidden')) $('greeting').textContent = state.name ? `Hola, ${state.name}! 👋` : 'Hola! 👋';
  });
  $('btn-copy-code').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('set-code').value); toast('Codi copiat 📋'); }
    catch (e) { $('set-code').select(); toast('Selecciona el codi i copia\'l'); }
  });
  $('btn-import').addEventListener('click', () => {
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob($('set-import').value.trim()))));
      if (typeof data.unlocked !== 'number') throw new Error();
      state = Object.assign(defaultState(), data, { run: null });
      save();
      $('settings').close();
      toast('Progrés carregat ✅');
      renderMap();
    } catch (e) { toast('Aquest codi no és vàlid 😕'); }
  });
  $('btn-reset').addEventListener('click', () => {
    if (!confirm('Segur que vols esborrar tot el progrés? No es pot desfer.')) return;
    const name = state.name;
    state = defaultState(); state.name = name;
    save();
    $('settings').close();
    toast('Progrés esborrat');
    renderMap();
  });
  $('settings').addEventListener('close', () => { if (!$('screen-map').classList.contains('hidden')) renderMap(); });

  // ---------------- INICI ----------------
  renderMap();
  if (!state.name && !state.last) setTimeout(openSettings, 400);
})();
