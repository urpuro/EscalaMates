/* =========================================================
   EscalaMates · Lògica del joc i desat del progrés
   - Cada nivell té 10 blocs de dificultat creixent.
   - Superar el bloc 1 d'un nivell desbloqueja el nivell següent
     (i el bloc 2 del mateix nivell).
   - Superar els 10 blocs d'un nivell dona una SUPERESTRELLA 🌟.
   El progrés es desa en una cookie (i a localStorage com a còpia).
   ========================================================= */
(function () {
  'use strict';

  const { WORLDS, LEVELS, BLOCKS, BLOCK_LABELS, frac, plain, FR } = window.EM;
  const QUESTIONS = 10;
  const PASS_MARK = 7;
  const COOKIE = 'escalamates_v1';
  const $ = (id) => document.getElementById(id);

  // ---------------- DESAT ----------------
  // prog[i] és un text de fins a 10 dígits: estrelles (0-3) de cada bloc del nivell i.
  const defaultState = () => ({ v: 2, name: '', unlocked: 0, prog: [], points: 0, run: null, last: null });
  let state = load();

  function migrate(s) {
    if (s.v === 2) return s;
    // versió 1: un sol "bloc" per nivell
    const prog = [];
    for (let i = 0; i < (s.unlocked || 0); i++) prog[i] = String(Math.max(1, (s.stars && s.stars[i]) || 1));
    return { v: 2, name: s.name || '', unlocked: s.unlocked || 0, prog, points: s.points || 0, run: null, last: s.last || null };
  }
  function readCookie(name) {
    const m = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
    return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
  }
  function load() {
    let raw = null;
    try { raw = readCookie(COOKIE); } catch (e) { /* res */ }
    if (!raw) { try { raw = localStorage.getItem(COOKIE); } catch (e) { /* res */ } }
    if (!raw) return defaultState();
    try { return Object.assign(defaultState(), migrate(JSON.parse(raw))); } catch (e) { return defaultState(); }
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

  // ---- consultes de progrés ----
  const blockStars = (i, b) => parseInt((state.prog[i] || '')[b] || '0', 10);
  const blockPassed = (i, b) => blockStars(i, b) > 0;
  const blockUnlocked = (i, b) => i <= state.unlocked && (b === 0 || blockPassed(i, b - 1));
  function blocksDone(i) { let c = 0; for (let b = 0; b < BLOCKS; b++) if (blockPassed(i, b)) c++; return c; }
  const isSuper = (i) => blocksDone(i) === BLOCKS;
  function levelStars(i) { let s = 0; for (let b = 0; b < BLOCKS; b++) s += blockStars(i, b); return s; }
  function nextBlock(i) { for (let b = 0; b < BLOCKS; b++) if (!blockPassed(i, b)) return b; return BLOCKS - 1; }
  function setBlockStars(i, b, s) {
    const cur = (state.prog[i] || '').padEnd(BLOCKS, '0').split('');
    cur[b] = String(Math.max(parseInt(cur[b], 10) || 0, s));
    state.prog[i] = cur.join('').replace(/0+$/, '');
  }
  const totalStars = () => LEVELS.reduce((a, l, i) => a + levelStars(i), 0);
  const totalSuper = () => LEVELS.reduce((a, l, i) => a + (isSuper(i) ? 1 : 0), 0);

  // ---------------- PANTALLES ----------------
  const SCREENS = ['screen-map', 'screen-level', 'screen-game', 'screen-result'];
  function show(id) {
    SCREENS.forEach((s) => $(s).classList.toggle('hidden', s !== id));
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2200);
  }
  function updateStats() {
    $('stat-points').textContent = state.points;
    $('stat-stars').textContent = totalStars();
    $('stat-super').textContent = totalSuper();
  }
  const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  const worldOf = (i) => WORLDS.find((w) => w.id === LEVELS[i].w);
  function setWorldColor(i) { document.documentElement.style.setProperty('--wc', worldOf(i).color); }

  // ---------------- MAPA ----------------
  function renderMap() {
    updateStats();
    document.documentElement.style.removeProperty('--wc');
    $('greeting').textContent = state.name ? `Hola, ${state.name}! 👋` : 'Hola! 👋';
    const passed = Math.min(state.unlocked, LEVELS.length);
    const c = continueTarget();
    $('btn-continue').textContent = state.run
      ? `Continuar nivell ${state.run.level + 1} · bloc ${state.run.block + 1} (pregunta ${state.run.q + 1}/${QUESTIONS}) ▶`
      : state.unlocked === 0 && !state.last ? 'Comença! ▶' : `Continuar: nivell ${c.level + 1} · bloc ${c.block + 1} ▶`;
    $('saved-note').textContent = state.last
      ? `💾 Progrés desat en aquest navegador · ${passed} de ${LEVELS.length} nivells superats · ${totalSuper()} superestrelles`
      : '💾 El teu progrés es desarà automàticament en aquest navegador.';

    const wrap = $('worlds');
    wrap.innerHTML = '';
    WORLDS.forEach((w) => {
      const sec = document.createElement('section');
      sec.className = 'world';
      sec.style.setProperty('--wc', w.color);
      const idxs = LEVELS.map((l, i) => i).filter((i) => LEVELS[i].w === w.id);
      const done = idxs.filter((i) => i < state.unlocked).length;
      sec.innerHTML = `<h2><span class="w-emoji">${w.emoji}</span> ${w.name} <small>${done}/${idxs.length}</small></h2>`;
      const grid = document.createElement('div');
      grid.className = 'level-grid';
      idxs.forEach((i) => {
        const L = LEVELS[i];
        const locked = i > state.unlocked;
        const nb = blocksDone(i);
        const sup = isSuper(i);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'level' + (locked ? ' locked' : '') + (i === state.unlocked ? ' current' : '') + (nb > 0 ? ' done' : '') + (sup ? ' super' : '');
        b.disabled = locked;
        b.innerHTML = `${sup ? '<span class="super-badge" title="Superestrella">🌟</span>' : ''}
          <span class="l-num">${locked ? '🔒' : i + 1}</span>
          <span class="l-name">${L.name}</span>
          ${locked ? '' : `<span class="l-blocks" title="Blocs superats">${blockBar(i)}</span><span class="l-sub">${nb}/${BLOCKS} blocs</span>`}`;
        b.addEventListener('click', () => openLevel(i));
        grid.appendChild(b);
      });
      sec.appendChild(grid);
      wrap.appendChild(sec);
    });
    show('screen-map');
  }
  function blockBar(i) {
    let h = '';
    for (let b = 0; b < BLOCKS; b++) h += `<i class="${blockPassed(i, b) ? 'on' : ''}"></i>`;
    return h;
  }
  function continueTarget() {
    if (state.unlocked < LEVELS.length) return { level: state.unlocked, block: 0 };
    for (let i = 0; i < LEVELS.length; i++) if (!isSuper(i)) return { level: i, block: nextBlock(i) };
    return { level: LEVELS.length - 1, block: BLOCKS - 1 };
  }

  // ---------------- PANTALLA DE NIVELL (BLOCS) ----------------
  let currentLevel = 0;
  function openLevel(i) {
    currentLevel = i;
    setWorldColor(i);
    const L = LEVELS[i], w = worldOf(i);
    $('lv-tag').textContent = `Nivell ${i + 1} · ${w.emoji} ${w.name}`;
    $('lv-name').textContent = L.name;
    $('lv-hint').textContent = '💡 ' + L.hint;
    const nb = blocksDone(i);
    $('lv-super').innerHTML = isSuper(i)
      ? '<span class="super-big">🌟</span> <b>Superestrella aconseguida!</b> Has dominat aquest nivell.'
      : `Has superat <b>${nb} de ${BLOCKS}</b> blocs. Supera'ls tots per guanyar la <b>superestrella 🌟</b>.`;
    $('lv-super').className = 'lv-super' + (isSuper(i) ? ' got' : '');
    const grid = $('block-grid');
    grid.innerHTML = '';
    for (let b = 0; b < BLOCKS; b++) {
      const un = blockUnlocked(i, b);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = !un;
      const passedB = blockPassed(i, b);
      btn.className = 'block' + (un ? '' : ' locked') + (passedB ? ' done' : '') + (un && !passedB ? ' current' : '');
      btn.innerHTML = `<span class="b-num">${un ? b + 1 : '🔒'}</span>
        <span class="b-label">${BLOCK_LABELS[b]}</span>
        <span class="l-stars">${un ? starStr(blockStars(i, b)) : ''}</span>`;
      btn.addEventListener('click', () => startBlock(i, b));
      grid.appendChild(btn);
    }
    show('screen-level');
  }

  // ---------------- JOC ----------------
  let game = null; // { level, block, q, correct, results[], question, answered, hintUsed }

  function startBlock(i, b, resume) {
    game = resume
      ? { level: resume.level, block: resume.block || 0, q: resume.q, correct: resume.correct, results: resume.results.slice() }
      : { level: i, block: b, q: 0, correct: 0, results: [] };
    setWorldColor(game.level);
    const L = LEVELS[game.level], w = worldOf(game.level);
    $('game-level-tag').textContent = `Nivell ${game.level + 1} · Bloc ${game.block + 1}/${BLOCKS} · ${BLOCK_LABELS[game.block]}`;
    $('game-level-name').textContent = `${w.emoji} ${L.name}`;
    persistRun();
    show('screen-game');
    nextQuestion();
  }
  function persistRun() {
    state.run = { level: game.level, block: game.block, q: game.q, correct: game.correct, results: game.results };
    save();
  }
  function renderDots() {
    const d = $('dots');
    d.innerHTML = '';
    for (let k = 0; k < QUESTIONS; k++) {
      const s = document.createElement('span');
      const r = game.results[k];
      s.className = 'dot' + (r === true ? ' ok' : r === false ? ' ko' : '') + (k === game.q ? ' now' : '');
      d.appendChild(s);
    }
  }
  function nextQuestion() {
    const L = LEVELS[game.level];
    let q, tries = 0;
    do { q = L.gen(game.block); tries++; } while (game.question && q.text === game.question.text && tries < 10);
    game.question = q;
    game.answered = false;
    game.hintUsed = false;
    $('q-instruction').innerHTML = q.instruction || 'Calcula';
    const plainText = q.text.replace(/<[^>]+>/g, '');
    $('q-text').innerHTML = q.text + (plainText.includes('=') ? '' : ' = <span class="qmark">?</span>');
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
    const s = String(str).trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/^x=/i, '').replace(',', '.');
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
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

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
    $('btn-next').textContent = game.q + 1 >= QUESTIONS ? 'Veure resultat 🏁' : 'Següent →';
    $('btn-next').focus();
    game.q++;
    persistRun();
    updateStats();
    renderDots();
  }
  function advance() {
    if (game.q >= QUESTIONS) finishBlock(); else nextQuestion();
  }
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
  function finishBlock() {
    const c = game.correct, i = game.level, b = game.block;
    const passed = c >= PASS_MARK;
    const stars = c >= 10 ? 3 : c >= 9 ? 2 : passed ? 1 : 0;
    const wasSuper = isSuper(i);
    const firstBlockPass = passed && !blockPassed(i, b);
    state.run = null;
    if (passed) setBlockStars(i, b, stars);
    const newLevel = passed && b === 0 && state.unlocked <= i;
    if (newLevel) state.unlocked = i + 1;
    const gotSuper = !wasSuper && isSuper(i);
    let bonus = 0;
    if (firstBlockPass) bonus += newLevel ? 50 : 20;
    if (gotSuper) bonus += 200;
    state.points += bonus;
    save();
    updateStats();

    const msgs = [];
    if (newLevel && i + 1 < LEVELS.length) msgs.push(`🔓 Has desbloquejat el <b>nivell ${i + 2}</b>!`);
    if (firstBlockPass && b + 1 < BLOCKS) msgs.push(`🔓 Has obert el <b>bloc ${b + 2}</b> d'aquest nivell (una mica més difícil).`);
    if (bonus) msgs.push(`Punts extra: <b>+${bonus}</b>`);

    $('result-emoji').textContent = gotSuper ? '🌟' : stars === 3 ? '🏆' : passed ? '🎉' : '💪';
    $('result-title').textContent = gotSuper ? 'SUPERESTRELLA!' : passed ? `Bloc ${b + 1} superat!` : 'Gairebé!';
    $('result-super').classList.toggle('hidden', !gotSuper);
    $('result-super').innerHTML = gotSuper ? `Has completat els ${BLOCKS} blocs de «${LEVELS[i].name}». Ets una crack! 🌟` : '';
    $('result-stars').innerHTML = `<span class="${passed ? 'on' : ''}">${starStr(stars)}</span>`;
    $('result-text').innerHTML = `Nivell ${i + 1} · Bloc ${b + 1}: has encertat <b>${c} de ${QUESTIONS}</b>.` +
      (msgs.length ? '<br>' + msgs.join('<br>') : '') +
      (passed
        ? (stars < 3 ? '<br><span class="small">Pots repetir-lo per aconseguir totes les estrelles.</span>' : '')
        : `<br>Necessites ${PASS_MARK} encerts per passar. Mira bé les pistes i torna-ho a provar: cada intent et fa més forta! 💪`);

    const canNextBlock = b + 1 < BLOCKS && blockUnlocked(i, b + 1);
    const canNextLevel = i + 1 < LEVELS.length && i + 1 <= state.unlocked;
    const nb = $('btn-result-block'), nl = $('btn-result-next');
    nb.classList.toggle('hidden', !(passed && canNextBlock));
    nb.textContent = `Bloc ${b + 2} (més difícil) ▶`;
    nb.onclick = () => startBlock(i, b + 1);
    nl.classList.toggle('hidden', !(passed && canNextLevel));
    nl.textContent = `Nivell ${i + 2}: ${LEVELS[i + 1] ? LEVELS[i + 1].name : ''} ▶`;
    nl.onclick = () => startBlock(i + 1, nextBlock(i + 1));
    // el botó principal: si s'acaba de desbloquejar un nivell, avançar de nivell; si no, el bloc següent
    nl.classList.toggle('btn-primary', newLevel || !canNextBlock);
    nb.classList.toggle('btn-primary', !(newLevel || !canNextBlock));
    $('btn-result-retry').onclick = () => startBlock(i, b);
    $('btn-result-level').onclick = () => openLevel(i);
    if (gotSuper) confetti(60, ['🌟', '⭐', '✨', '💫', '🏆']);
    else if (passed) confetti(24, ['🎉', '⭐', '✨', '🎊', '💫']);
    show('screen-result');
  }
  function confetti(n, items) {
    for (let k = 0; k < n; k++) {
      const s = document.createElement('span');
      s.className = 'confetti';
      s.textContent = items[k % items.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDelay = Math.random() * 0.8 + 's';
      s.style.fontSize = 16 + Math.random() * 20 + 'px';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 3200);
    }
  }

  // ---------------- OPCIONS ----------------
  function exportCode() {
    const { v, name, unlocked, prog, points } = state;
    return btoa(unescape(encodeURIComponent(JSON.stringify({ v, name, unlocked, prog, points }))));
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
    const b = e.target.closest('button'); if (!b || !game || game.answered) return;
    const k = b.dataset.k, inp = $('answer');
    if (k === 'back') inp.value = inp.value.slice(0, -1);
    else if (k === 'clear') inp.value = '';
    else if (inp.value.length < 12) inp.value += k;
  });

  // ---------------- ESDEVENIMENTS ----------------
  $('answer-form').addEventListener('submit', check);
  $('btn-next').addEventListener('click', advance);
  $('btn-hint').addEventListener('click', showHint);
  $('btn-quit').addEventListener('click', () => openLevel(game ? game.level : currentLevel));
  $('btn-level-back').addEventListener('click', renderMap);
  $('btn-home').addEventListener('click', renderMap);
  $('btn-result-map').addEventListener('click', renderMap);
  $('btn-continue').addEventListener('click', () => {
    if (state.run && state.run.level < LEVELS.length) startBlock(state.run.level, state.run.block || 0, state.run);
    else { const c = continueTarget(); startBlock(c.level, c.block); }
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
      state = Object.assign(defaultState(), migrate(data), { run: null });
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
