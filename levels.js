/* =========================================================
   EscalaMates · Generadors de preguntes i definició de nivells
   Cada nivell té 10 BLOCS de dificultat creixent (d = 0..9).
   Cada generador gen(d) retorna:
     { text: HTML de l'enunciat,
       answer: fracció {n, d} (els enters són d = 1),
       exact: true si cal escriure la fracció irreductible,
       instruction: (opcional) text de la consigna,
       explain: HTML amb la resolució pas a pas }
   Notació: multiplicació amb punt (·) i divisió amb ratlla de fracció.
   ========================================================= */

(function () {
  'use strict';

  // ---------- utilitats ----------
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chance = (p) => Math.random() < p;
  const rNonZero = (a, b) => { let v; do { v = r(a, b); } while (v === 0); return v; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
  const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
  // valor que creix amb el bloc: d = 0 → lo, d = 9 → hi
  const L = (d, lo, hi) => Math.round(lo + ((hi - lo) * d) / 9);

  // Fraccions
  function frac(n, d = 1) {
    if (d === 0) throw new Error('denominador 0');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  const fadd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
  const fsub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
  const int = (n) => ({ n, d: 1 });

  // Presentació
  const MUL = ' · ';
  const num = (n) => (n < 0 ? '−' + (-n) : String(n));          // −3
  const par = (n) => (n < 0 ? '(' + num(n) + ')' : String(n));  // (−3)
  const F = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
  const DIV = (a, b) => F(typeof a === 'number' ? num(a) : a, typeof b === 'number' ? num(b) : b); // divisió com a fracció
  const FR = (f) => (f.d === 1 ? num(f.n) : (f.n < 0 ? '−' + F(-f.n, f.d) : F(f.n, f.d)));
  const plain = (f) => (f.d === 1 ? num(f.n) : num(f.n) + '/' + f.d);
  const X = '<i>x</i>';
  const sup = (b, e) => `${b}<sup>${e}</sup>`;
  function termX(a, first) {
    const abs = Math.abs(a);
    const body = (abs === 1 ? '' : abs) + X;
    if (first) return (a < 0 ? '−' : '') + body;
    return (a < 0 ? ' − ' : ' + ') + body;
  }
  function termC(c, first) {
    if (c === 0) return first ? '0' : '';
    if (first) return num(c);
    return (c < 0 ? ' − ' : ' + ') + Math.abs(c);
  }
  const lin = (a, b) => (a === 0 ? termC(b, true) : termX(a, true) + termC(b, false)); // ax + b
  const step = (s) => `<div class="step">${s}</div>`;
  const sol = (f) => `<div class="step sol">${X} = ${FR(f)}</div>`;
  const EQ = 'Troba el valor de <i>x</i>';
  const FALTA = 'Quin nombre falta?';
  // pas final "kx = m → x = m/k"
  function aillar(k, m) {
    if (k === 1) return '';
    return step(`${termX(k, true)} = ${num(m)}`) + step(`${X} = ${DIV(m, k)}`);
  }
  const passa = (b) => (b > 0 ? 'restant' : 'sumant');
  const opInv = (b) => (b > 0 ? '−' : '+');

  // =======================================================
  //  MÓN 1 · SUMES I RESTES
  // =======================================================

  // Cadena de sumes i restes amb resultats parcials entre 0 i max
  function cadena(n, max, ops, minT = 1) {
    let total = r(Math.max(minT, 1), max - minT);
    const parts = [String(total)];
    let ex = '';
    for (let k = 1; k < n; k++) {
      let op = pick(ops);
      if (op === '+' && max - total < minT) op = '−';
      if (op === '−' && total < minT) op = '+';
      const t = op === '+' ? r(minT, max - total) : r(minT, total);
      const nt = op === '+' ? total + t : total - t;
      ex += step(`${total} ${op} ${t} = ${nt}`);
      parts.push(op, String(t));
      total = nt;
    }
    return { text: parts.join(' '), answer: int(total), explain: (n > 2 ? step('Ves d\'esquerra a dreta:') : '') + ex };
  }
  function falta(max, op) {
    if (op === '+') {
      const s = r(3, max), a = r(1, s - 1);
      return { text: `${a} + ? = ${s}`, answer: int(s - a), instruction: FALTA,
        explain: step(`Quant falta del ${a} fins al ${s}? Fes la resta: ${s} − ${a} = ${s - a}.`) + step(`Comprova-ho: ${a} + ${s - a} = ${s} ✔`) };
    }
    const a = r(3, max), b = r(0, a - 1);
    return { text: `${a} − ? = ${b}`, answer: int(a - b), instruction: FALTA,
      explain: step(`Quant he de treure del ${a} per quedar-me ${b}? ${a} − ${b} = ${a - b}.`) + step(`Comprova-ho: ${a} − ${a - b} = ${b} ✔`) };
  }

  function sumes10(d) {
    const max = L(d, 5, 10);
    if (d >= 7 && chance(0.4)) return falta(max, '+');
    if (d >= 4 && chance(0.4)) return cadena(3, max, ['+']);
    const a = r(1, max - 1), b = r(1, max - a);
    return { text: `${a} + ${b}`, answer: int(a + b),
      explain: step(`Comença pel ${Math.max(a, b)} i compta ${Math.min(a, b)} endavant: ${Math.max(a, b)} → ${a + b}.`) };
  }
  function restes10(d) {
    const max = L(d, 5, 10);
    if (d >= 7 && chance(0.4)) return falta(max, '−');
    if (d >= 4 && chance(0.4)) return cadena(3, max, d >= 6 ? ['+', '−'] : ['−']);
    const a = r(2, max), b = r(1, a);
    return { text: `${a} − ${b}`, answer: int(a - b),
      explain: step(`Compta ${b} enrere des del ${a}, o pensa: ${b} + ? = ${a}. Com que ${b} + ${a - b} = ${a}, la resposta és ${a - b}.`) };
  }
  function sumesRestes20(d) {
    const max = L(d, 13, 20);
    if (d >= 7 && chance(0.35)) return falta(max, pick(['+', '−']));
    if (d >= 4 && chance(0.4)) return cadena(d >= 8 ? 4 : 3, max, ['+', '−']);
    if (chance(0.5)) {
      const a = r(3, max - 3), b = r(2, max - a);
      const desena = a < 10 && a + b > 10;
      return { text: `${a} + ${b}`, answer: int(a + b),
        explain: step(desena ? `Completa la desena: ${a} + ${10 - a} = 10, i encara falten ${b - (10 - a)}: 10 + ${b - (10 - a)} = ${a + b}.` : `${a} + ${b} = ${a + b}.`) };
    }
    const a = r(10, max), b = r(2, a);
    return { text: `${a} − ${b}`, answer: int(a - b),
      explain: step(`Pensa: ${b} + ? = ${a}. La resposta és ${a - b}, perquè ${b} + ${a - b} = ${a}.`) };
  }
  function sumesRestes100(d) {
    if (d >= 8 && chance(0.4)) return falta(100, pick(['+', '−']));
    if (d >= 6 && chance(0.45)) return cadena(3, 100, ['+', '−'], 5);
    const portar = d >= 3; // a partir del bloc 4, "ens n'emportem"
    if (chance(0.5)) {
      let a, b;
      do { a = r(12, 79); b = r(11, 99 - a); } while (!portar && (a % 10) + (b % 10) >= 10);
      const ta = a - (a % 10), tb = b - (b % 10);
      return { text: `${a} + ${b}`, answer: int(a + b),
        explain: step(`Desenes: ${ta} + ${tb} = ${ta + tb}. Unitats: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}.`) + step(`Total: ${ta + tb} + ${(a % 10) + (b % 10)} = ${a + b}.`) };
    }
    let a, b;
    do { a = r(30, 99); b = r(11, a - 5); } while (!portar && (a % 10) < (b % 10));
    const bt = b - (b % 10);
    return { text: `${a} − ${b}`, answer: int(a - b),
      explain: step(`Primer resta les desenes: ${a} − ${bt} = ${a - bt}.`) + step(`Després les unitats: ${a - bt} − ${b % 10} = ${a - b}.`) };
  }

  // =======================================================
  //  MÓN 2 · MULTIPLICAR I DIVIDIR
  // =======================================================
  function taules(lo, hi) {
    return function (d) {
      const top = Math.min(hi, lo + L(d, 1, hi - lo));
      const a = r(lo, top), b = r(1, L(d, 5, 10));
      if (d >= 6 && chance(0.35)) {
        return { text: chance(0.5) ? `${a}${MUL}? = ${a * b}` : `?${MUL}${a} = ${a * b}`, answer: int(b), instruction: FALTA,
          explain: step(`Recorre la taula del ${a}: ${a}${MUL}${b} = ${a * b}.`) + step(`També ho pots fer dividint: ${DIV(a * b, a)} = ${b}.`) };
      }
      const [x, y] = chance(0.5) ? [a, b] : [b, a];
      return { text: `${x}${MUL}${y}`, answer: int(a * b),
        explain: step(`${x}${MUL}${y} vol dir sumar ${y} vegades el ${x}: ${Array(y).fill(x).join(' + ')} = ${a * b}.`) };
    };
  }
  function factorQueFalta(d) {
    const top = L(d, 6, 12);
    const a = r(2, top), b = r(2, top);
    const t = d >= 5 ? r(0, 2) : r(0, 1);
    const text = t === 0 ? `${a}${MUL}? = ${a * b}` : t === 1 ? `?${MUL}${a} = ${a * b}` : `${a * b} = ${a}${MUL}?`;
    return { text, answer: int(b), instruction: FALTA,
      explain: step(`Busca a la taula del ${a}: ${a}${MUL}${b} = ${a * b}.`) + step(`O divideix: ${DIV(a * b, a)} = ${b}.`) };
  }
  function divisions(d) {
    if (d >= 7 && chance(0.35)) {
      const b = r(2, 10), q = r(2, 10);
      return { text: `${DIV(b * q, '?')} = ${q}`, answer: int(b), instruction: FALTA,
        explain: step(`Busca el nombre que multiplicat per ${q} dona ${b * q}: ?${MUL}${q} = ${b * q}.`) + step(`${b}${MUL}${q} = ${b * q}, així que falta el ${b}.`) };
    }
    if (d >= 8 && chance(0.4)) {
      const b = r(2, 6), q = r(11, 25);
      return { text: DIV(b * q, b), answer: int(q),
        explain: step(`Separa el ${b * q} en ${b * 10} + ${b * (q - 10)}.`) + step(`${DIV(b * 10, b)} = 10 i ${DIV(b * (q - 10), b)} = ${q - 10}.`) + step(`10 + ${q - 10} = ${q}.`) };
    }
    const b = r(2, L(d, 5, 12)), q = r(1, L(d, 5, 12));
    return { text: DIV(b * q, b), answer: int(q),
      explain: step(`La ratlla vol dir <b>dividir</b>: quantes vegades hi cap el ${b} dins del ${b * q}?`) + step(`${b}${MUL}? = ${b * q} → ${b}${MUL}${q} = ${b * q}. La resposta és ${q}.`) };
  }
  function multDosXifres(d) {
    if (d < 6 && chance(0.2)) {
      const a = r(2, 99), z = pick([10, 100]);
      return { text: `${a}${MUL}${z}`, answer: int(a * z),
        explain: step(`Multiplicar per ${z} és afegir ${z === 10 ? 'un zero' : 'dos zeros'}: ${a * z}.`) };
    }
    if (d >= 8) {
      const a = r(11, 35), b = r(11, 19);
      const t = b - (b % 10), u = b % 10;
      return { text: `${a}${MUL}${b}`, answer: int(a * b),
        explain: step(`Separa el ${b} en ${t} + ${u}.`) + step(`${a}${MUL}${t} = ${a * t} i ${a}${MUL}${u} = ${a * u}.`) + step(`Suma: ${a * t} + ${a * u} = ${a * b}.`) };
    }
    let a, b;
    if (d >= 6) { a = r(101, 499); b = r(2, 6); }
    else if (d >= 3) { a = r(11, 99); b = r(2, 9); }
    else { a = r(11, 49); b = r(2, 5); }
    const c = a - (a % 100), t = (a % 100) - (a % 10), u = a % 10;
    const parts = [c, t, u].filter((v) => v > 0);
    return { text: `${a}${MUL}${b}`, answer: int(a * b),
      explain: step(`Separa el ${a} en ${parts.join(' + ')}.`) + step(parts.map((p) => `${p}${MUL}${b} = ${p * b}`).join(' &nbsp; ')) + step(`Suma: ${parts.map((p) => p * b).join(' + ')} = ${a * b}.`) };
  }

  // =======================================================
  //  MÓN 3 · ENTERS, JERARQUIA I POTÈNCIES
  // =======================================================
  function sumaEnters(a, op, b) {
    const res = op === '+' ? a + b : a - b;
    if (op === '−' && b < 0) return { res, ex: `Restar un negatiu és sumar: ${num(a)} − ${par(b)} = ${num(a)} + ${-b} = ${num(res)}` };
    if (op === '+' && b < 0) return { res, ex: `Sumar un negatiu és restar: ${num(a)} + ${par(b)} = ${num(a)} − ${-b} = ${num(res)}` };
    return { res, ex: `${num(a)} ${op} ${b} = ${num(res)} (comences a ${num(a)} i ${op === '+' ? 'puges' : 'baixes'} ${b})` };
  }
  function entersSumaResta(d) {
    const R = L(d, 6, 20);
    const negB = d >= 2; // als primers blocs, només el primer nombre pot ser negatiu
    const n = d >= 5 && chance(0.45) ? 3 : 2;
    let val = rNonZero(-R, R);
    const parts = [num(val)];
    let ex = n > 2 ? step('Ves d\'esquerra a dreta:') : '';
    for (let k = 1; k < n; k++) {
      const op = pick(['+', '−']);
      const b = negB ? rNonZero(-R, R) : r(1, R);
      const s = sumaEnters(val, op, b);
      ex += step(s.ex);
      parts.push(op, par(b));
      val = s.res;
    }
    return { text: parts.join(' '), answer: int(val), explain: step('Pensa en un termòmetre: + puja, − baixa.') + ex };
  }
  function entersMultDiv(d) {
    const R = L(d, 5, 12);
    const regla = step('Regla dels signes: signes iguals → <b>+</b>, signes diferents → <b>−</b>.');
    if (d >= 6 && chance(0.35)) {
      const a = rNonZero(-5, 5), b = rNonZero(-5, 5), c = rNonZero(-4, 4);
      const ab = a * b;
      return { text: `${num(a)}${MUL}${par(b)}${MUL}${par(c)}`, answer: int(ab * c),
        explain: regla + step(`${num(a)}${MUL}${par(b)} = ${num(ab)}`) + step(`${num(ab)}${MUL}${par(c)} = ${num(ab * c)}`) };
    }
    const a = rNonZero(-R, R), b = rNonZero(-R, R);
    if (d < 3 || chance(0.5)) {
      return { text: `${num(a)}${MUL}${par(b)}`, answer: int(a * b),
        explain: regla + step(`${Math.abs(a)}${MUL}${Math.abs(b)} = ${Math.abs(a * b)}, amb signe ${a * b < 0 ? '−' : '+'}: ${num(a * b)}.`) };
    }
    const p = a * b;
    return { text: DIV(p, b), answer: int(a),
      explain: regla + step(`${DIV(Math.abs(p), Math.abs(b))} = ${Math.abs(a)}, amb signe ${a < 0 ? '−' : '+'}: ${num(a)}.`) };
  }
  function jerarquia(d) {
    const pool = d < 3 ? [0, 1, 2] : d < 6 ? [0, 1, 2, 3, 4, 5, 9] : [3, 4, 5, 6, 7, 8, 9, 10];
    const t = pick(pool);
    const A = L(d, 10, 20);
    const a = r(2, A), b = r(2, 9), c = r(2, 9), e = r(1, 9);
    const ordre = step('Ordre: 1r <b>parèntesis</b>, 2n <b>potències</b>, 3r <b>multiplicacions i divisions</b>, 4t <b>sumes i restes</b>.');
    const R = (text, ans, ...steps) => ({ text, answer: int(ans), explain: ordre + steps.map(step).join('') });
    switch (t) {
      case 0: return R(`${a} + ${b}${MUL}${c}`, a + b * c, `${b}${MUL}${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`);
      case 1: return R(`${a}${MUL}${b} − ${c}`, a * b - c, `${a}${MUL}${b} = ${a * b}`, `${a * b} − ${c} = ${a * b - c}`);
      case 2: return R(`(${a} + ${b})${MUL}${c}`, (a + b) * c, `(${a} + ${b}) = ${a + b}`, `${a + b}${MUL}${c} = ${(a + b) * c}`);
      case 3: return R(`${a} − ${b}${MUL}${c}`, a - b * c, `${b}${MUL}${c} = ${b * c}`, `${a} − ${b * c} = ${num(a - b * c)}`);
      case 4: { const bb = b + c; return R(`${e}${MUL}(${bb} − ${c})`, e * b, `(${bb} − ${c}) = ${b}`, `${e}${MUL}${b} = ${e * b}`); }
      case 5: { const q = b * c; return R(`${a} + ${DIV(q, c)} − ${e}`, a + b - e, `${DIV(q, c)} = ${b}`, `${a} + ${b} − ${e} = ${num(a + b - e)}`); }
      case 6: return R(`${b}${MUL}${c} + ${e}${MUL}${a}`, b * c + e * a, `${b}${MUL}${c} = ${b * c} &nbsp; i &nbsp; ${e}${MUL}${a} = ${e * a}`, `${b * c} + ${e * a} = ${b * c + e * a}`);
      case 7: { const cc = c + e; return R(`(${a} + ${b})${MUL}(${cc} − ${e})`, (a + b) * c, `(${a} + ${b}) = ${a + b} &nbsp; i &nbsp; (${cc} − ${e}) = ${c}`, `${a + b}${MUL}${c} = ${(a + b) * c}`); }
      case 8: { const bb = b + e; return R(`${a} − (${bb} − ${b})${MUL}${c}`, a - e * c, `(${bb} − ${b}) = ${e}`, `${e}${MUL}${c} = ${e * c}`, `${a} − ${e * c} = ${num(a - e * c)}`); }
      case 9: { const p = r(2, d >= 6 ? 9 : 5); return R(`${a} + ${sup(p, 2)}`, a + p * p, `${sup(p, 2)} = ${p}${MUL}${p} = ${p * p}`, `${a} + ${p * p} = ${a + p * p}`); }
      default: { const s = c * b, x1 = r(1, s - 1); return R(`${DIV(x1 + ' + ' + (s - x1), c)} + ${e}`, b + e, `La ratlla fa de parèntesi: primer el de dalt, ${x1} + ${s - x1} = ${s}`, `${DIV(s, c)} = ${b}`, `${b} + ${e} = ${b + e}`); }
    }
  }
  function potencies(d) {
    const pool = d < 3 ? ['quad', 'pot'] : d < 6 ? ['quad', 'pot', 'arrel', 'pot'] : d < 8 ? ['quad', 'arrel', 'neg', 'zeroU', 'pot'] : ['prod', 'quoc', 'potpot', 'neg', 'arrel'];
    const t = pick(pool);
    if (t === 'quad') { const a = r(2, L(d, 6, 15)); return { text: sup(a, 2), answer: int(a * a), explain: step(`${sup(a, 2)} = ${a}${MUL}${a} = ${a * a}`) }; }
    if (t === 'pot') {
      const [b, e] = pick(d < 3 ? [[2, r(2, 4)], [10, r(2, 3)], [3, 2], [r(2, 5), 3]] : [[2, r(3, 6)], [3, r(2, 4)], [5, 3], [4, 3], [10, r(2, 6)]]);
      const v = Math.pow(b, e);
      return { text: sup(b, e), answer: int(v), explain: step(`${sup(b, e)} = ${Array(e).fill(b).join(MUL)} = ${v}`) };
    }
    if (t === 'arrel') { const a = r(2, L(d, 8, 15)); return { text: `√${a * a}`, answer: int(a), explain: step(`Busca el nombre que multiplicat per si mateix dona ${a * a}: ${a}${MUL}${a} = ${a * a}. Així doncs √${a * a} = ${a}.`) }; }
    if (t === 'neg') {
      const a = r(2, 5), e = pick([2, 3]); const v = Math.pow(-a, e);
      return { text: sup(`(−${a})`, e), answer: int(v), explain: step(`${sup('(−' + a + ')', e)} = ${Array(e).fill('(−' + a + ')').join(MUL)} = ${num(v)}`) + step(e === 2 ? 'Exponent parell → resultat positiu.' : 'Exponent senar → el signe − es manté.') };
    }
    if (t === 'zeroU') {
      const a = r(2, 30);
      return chance(0.5)
        ? { text: sup(a, 0), answer: int(1), explain: step('Qualsevol nombre (excepte el 0) elevat a 0 dona <b>1</b>.') }
        : { text: sup(a, 1), answer: int(a), explain: step(`Elevat a 1 és el mateix nombre: ${a}.`) };
    }
    const b = r(2, 9), m = r(2, 7), n = r(2, 6);
    const ins = 'Quin exponent falta?';
    if (t === 'prod') return { text: `${sup(b, m)}${MUL}${sup(b, n)} = ${sup(b, '?')}`, answer: int(m + n), instruction: ins,
      explain: step('Multiplicar potències de la mateixa base: es <b>sumen</b> els exponents.') + step(`${m} + ${n} = ${m + n} → ${sup(b, m + n)}`) };
    if (t === 'quoc') { const mm = m + n; return { text: `${DIV(sup(b, mm), sup(b, n))} = ${sup(b, '?')}`, answer: int(m), instruction: ins,
      explain: step('Dividir potències de la mateixa base: es <b>resten</b> els exponents.') + step(`${mm} − ${n} = ${m} → ${sup(b, m)}`) }; }
    const mm = r(2, 4), nn = r(2, 4);
    return { text: `${sup('(' + sup(b, mm) + ')', nn)} = ${sup(b, '?')}`, answer: int(mm * nn), instruction: ins,
      explain: step('Potència d\'una potència: es <b>multipliquen</b> els exponents.') + step(`${mm}${MUL}${nn} = ${mm * nn} → ${sup(b, mm * nn)}`) };
  }

  // =======================================================
  //  MÓN 4 · FRACCIONS
  // =======================================================
  function fraccioSimplificar(d) {
    let n, den;
    do { den = r(2, L(d, 5, 13)); n = r(1, den - 1); } while (gcd(n, den) !== 1);
    const k = r(2, L(d, 3, 12));
    const N = n * k, D = den * k;
    const ex = d >= 6 && k % 2 === 0 && k > 2
      ? step(`Pots anar a poc a poc: divideix per 2 → ${F(N / 2, D / 2)}, i continua fins que no es pugui més.`)
      : '';
    return { text: F(N, D), instruction: 'Simplifica la fracció (escriu-la com, per exemple, 2/3)',
      answer: frac(n, den), exact: true,
      explain: step(`Busca un nombre que divideixi dalt i baix. El més gran és ${k}.`) + ex + step(`${DIV(N, k)} = ${n} &nbsp; i &nbsp; ${DIV(D, k)} = ${den}`) + step(`Resultat: ${F(n, den)}`) };
  }
  // Suma/resta de fraccions genèrica amb explicació pel m.c.m.
  function cadenaFraccions(terms, ops) {
    const m = terms.reduce((acc, t) => lcm(acc, t.d), 1);
    const show = (t) => (t.d === 1 ? String(t.n) : F(t.n, t.d));
    const text = terms.map((t, i) => (i ? ` ${ops[i - 1]} ` : '') + show(t)).join('');
    let res = frac(terms[0].n, terms[0].d);
    ops.forEach((op, i) => { res = op === '+' ? fadd(res, terms[i + 1]) : fsub(res, terms[i + 1]); });
    const conv = terms.map((t) => F(t.n * (m / t.d), m));
    const nums = terms.map((t, i) => (i ? ` ${ops[i - 1]} ` : '') + t.n * (m / t.d)).join('');
    const totalN = res.n * (m / res.d);
    const same = terms.every((t) => t.d === m);
    let ex = '';
    if (same) ex += step(`Mateix denominador: es queda el ${m} i operem els numeradors.`);
    else ex += step(`Denominador comú: m.c.m.(${terms.map((t) => t.d).join(', ')}) = ${m}.`) + step(`${text} = ${conv.map((c, i) => (i ? ` ${ops[i - 1]} ` : '') + c).join('')}`);
    ex += step(`${nums} = ${totalN} → ${F(totalN, m)}`);
    if (res.d !== m) ex += step(`Simplificat: ${FR(res)}`);
    return { text, answer: res, explain: ex };
  }
  function fraccioMateixDen(d) {
    const den = r(3, L(d, 6, 12));
    for (;;) {
      if (d >= 7 && chance(0.35)) {
        const k = r(1, 2), a = r(1, den - 1);
        const q = cadenaFraccions([{ n: k * den, d: den }, { n: a, d: den }], ['−']);
        q.text = `${k} − ${F(a, den)}`;
        q.explain = step(`Escriu el ${k} com a fracció: ${k} = ${F(k * den, den)}.`) + q.explain;
        return q;
      }
      const n = d >= 6 && chance(0.5) ? 3 : 2;
      const terms = Array.from({ length: n }, () => ({ n: r(1, den - 1), d: den }));
      const ops = Array.from({ length: n - 1 }, () => (d >= 4 ? pick(['+', '−']) : '+'));
      const q = cadenaFraccions(terms, ops);
      if (q.answer.n < 0) continue;
      if (d < 3 && q.answer.n > q.answer.d) continue; // primers blocs: resultat ≤ 1
      return q;
    }
  }
  function fraccioDeQuantitat(d) {
    let n, den;
    do { den = r(2, L(d, 5, 10)); n = d < 3 ? 1 : r(1, den - 1); } while (gcd(n, den) !== 1);
    const q = den * r(2, L(d, 5, 12));
    const part = q / den;
    if (d >= 7 && chance(0.45)) {
      const val = part * n;
      return { text: `${F(n, den)} de ? = ${val}`, answer: int(q), instruction: FALTA,
        explain: step(`Si ${n} ${n === 1 ? 'part és' : 'parts són'} ${val}, una part és ${DIV(val, n)} = ${part}.`) + step(`El total són ${den} parts: ${part}${MUL}${den} = ${q}.`) };
    }
    return { text: `${F(n, den)} de ${q}`, instruction: 'Calcula',
      answer: int(part * n),
      explain: step(`Divideix pel denominador: ${DIV(q, den)} = ${part}.`) + (n === 1 ? '' : step(`Multiplica pel numerador: ${part}${MUL}${n} = ${part * n}.`)) };
  }
  function fraccioDifDen(d) {
    for (;;) {
      let terms, ops;
      if (d < 3) {
        const d1 = pick([2, 3, 4, 5]), d2 = d1 * pick([2, 3]);
        terms = [{ n: r(1, d1 - 1), d: d1 }, { n: r(1, d2 - 1), d: d2 }];
        if (chance(0.5)) terms.reverse();
        ops = [d < 2 ? '+' : pick(['+', '−'])];
      } else if (d >= 7 && chance(0.5)) {
        if (chance(0.5)) {
          const k = r(1, 3), den = pick([2, 3, 4, 5, 6, 8]);
          terms = [{ n: k, d: 1 }, { n: r(1, den - 1), d: den }];
          ops = [pick(['+', '−'])];
        } else {
          const dens = [2, 3, 4, 6];
          terms = [0, 1, 2].map(() => { const dd = pick(dens); return { n: r(1, dd - 1), d: dd }; });
          ops = [pick(['+', '−']), pick(['+', '−'])];
        }
      } else {
        const dens = d < 6 ? [2, 3, 4, 5, 6, 8, 10] : [3, 4, 5, 6, 7, 8, 9, 10, 12];
        let d1, d2; do { d1 = pick(dens); d2 = pick(dens); } while (d1 === d2);
        terms = [{ n: r(1, d1 - 1), d: d1 }, { n: r(1, d2 - 1), d: d2 }];
        ops = [pick(['+', '−'])];
      }
      if (terms.every((t) => t.d === terms[0].d)) continue;
      const q = cadenaFraccions(terms, ops);
      if (q.answer.n < 0) continue;
      return q;
    }
  }
  function fraccioMultDiv(d) {
    const T = L(d, 6, 12);
    if (d < 3 || (d < 6 && chance(0.3))) {
      const k = r(2, 9), a = r(1, 9), b = r(2, 9);
      const res = frac(k * a, b);
      return { text: `${k}${MUL}${F(a, b)}`, answer: res,
        explain: step(`Un enter multiplica només el numerador: ${F(k + MUL + a, b)} = ${F(k * a, b)}`) + (res.d !== b ? step(`Simplificat: ${FR(res)}`) : '') };
    }
    const a = r(1, T), b = r(2, T), c = r(1, T), e = r(2, T);
    if (d < 5 || chance(0.5)) {
      const res = frac(a * c, b * e);
      return { text: `${F(a, b)}${MUL}${F(c, e)}`, answer: res,
        explain: step('Multipliquem en línia: dalt per dalt i baix per baix.') + step(`${F(a + MUL + c, b + MUL + e)} = ${F(a * c, b * e)}`) + (res.d !== b * e ? step(`Simplificat: ${FR(res)}`) : '') };
    }
    // Divisió de fraccions com una fracció de fraccions
    const res = frac(a * e, b * c);
    return { text: `<span class="frac big-frac"><span>${F(a, b)}</span><span>${F(c, e)}</span></span>`, answer: res,
      explain: step('Dividir fraccions: multipliquem en creu (dalt per baix i baix per dalt).') + step(`${F(a + MUL + e, b + MUL + c)} = ${F(a * e, b * c)}`) + (res.d !== b * c || res.n !== a * e ? step(`Simplificat: ${FR(res)}`) : '') };
  }

  // =======================================================
  //  MÓN 5 · EQUACIONS DE PRIMER GRAU
  // =======================================================
  function eqSumaResta(d) {
    const x = d < 3 ? r(1, L(d, 10, 20)) : r(-10, L(d, 15, 30));
    const a = r(1, L(d, 9, 25));
    const t = d < 3 ? r(0, 1) : d < 6 ? r(0, 2) : r(0, 4);
    if (t === 0) { const b = x + a; return { text: `${X} + ${a} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`El +${a} passa a l'altre costat restant: ${X} = ${num(b)} − ${a}`) + sol(int(x)) }; }
    if (t === 1) { const b = x - a; return { text: `${X} − ${a} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`El −${a} passa a l'altre costat sumant: ${X} = ${num(b)} + ${a}`) + sol(int(x)) }; }
    if (t === 2) { const b = a + x; return { text: `${a} + ${X} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`El ${a} passa a l'altre costat restant: ${X} = ${num(b)} − ${a}`) + sol(int(x)) }; }
    if (t === 3) { const b = x + a; return { text: `${num(b)} = ${X} + ${a}`, answer: int(x), instruction: EQ,
      explain: step(`Gira l'equació: ${X} + ${a} = ${num(b)}.`) + step(`${X} = ${num(b)} − ${a}`) + sol(int(x)) }; }
    const b = a - x;
    return { text: `${a} − ${X} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`Passa el ${a} restant: −${X} = ${num(b)} − ${a} = ${num(-x)}`) + step(`Canvia el signe als dos costats: ${X} = ${num(x)}`) + sol(int(x)) };
  }
  function eqMultDiv(d) {
    const x = d < 3 ? r(1, 10) : rNonZero(-10, 10);
    const t = d < 3 ? 0 : d < 6 ? pick([0, 0, 1]) : pick([0, 1, 2]);
    if (t === 0) {
      let a = d < 3 ? r(2, 5) : d < 6 ? r(2, 9) : rNonZero(-9, 9);
      if (Math.abs(a) === 1) a *= 3;
      return { text: `${termX(a, true)} = ${num(a * x)}`, answer: int(x), instruction: EQ,
        explain: step(`${termX(a, true)} vol dir ${num(a)}${MUL}${X}. El ${num(a)} multiplica: passa a l'altre costat dividint.`) + step(`${X} = ${DIV(a * x, a)}`) + sol(int(x)) };
    }
    if (t === 1) {
      const a = r(2, 9);
      return { text: `${DIV(X, a)} = ${num(x)}`, answer: int(x * a), instruction: EQ,
        explain: step(`El ${a} divideix la ${X}: passa a l'altre costat multiplicant.`) + step(`${X} = ${num(x)}${MUL}${a}`) + sol(int(x * a)) };
    }
    return { text: `−${X} = ${num(x)}`, answer: int(-x), instruction: EQ,
      explain: step(`−${X} vol dir (−1)${MUL}${X}. Canvia el signe als dos costats.`) + sol(int(-x)) };
  }
  function eqDosPassos(d) {
    const x = d < 3 ? r(1, 10) : rNonZero(-10, 10);
    let a = d < 3 ? r(2, 5) : d < 6 ? r(2, 9) : rNonZero(-9, 9);
    if (Math.abs(a) === 1) a *= r(2, 6);
    const b = d < 3 ? r(1, 15) : rNonZero(-15, 15);
    const c = a * x + b;
    const t = d < 6 ? 0 : pick([0, 1, 2]);
    const resol = step(`1r. Passa el ${num(b)} a l'altre costat ${passa(b)}: ${termX(a, true)} = ${num(c)} ${opInv(b)} ${Math.abs(b)} = ${num(c - b)}`) +
      step(`2n. Passa el ${num(a)} dividint: ${X} = ${DIV(c - b, a)}`) + sol(int(x));
    if (t === 1) return { text: `${num(c)} = ${lin(a, b)}`, answer: int(x), instruction: EQ, explain: step(`Gira l'equació: ${lin(a, b)} = ${num(c)}`) + resol };
    if (t === 2) return { text: `${num(b)}${termX(a, false)} = ${num(c)}`, answer: int(x), instruction: EQ, explain: step(`És el mateix que ${lin(a, b)} = ${num(c)}`) + resol };
    return { text: `${lin(a, b)} = ${num(c)}`, answer: int(x), instruction: EQ, explain: resol };
  }
  function eqXDosCostats(d) {
    let a, c, x, b;
    if (d < 3) {
      do { a = r(2, 7); c = r(1, 6); } while (a <= c);
      x = r(1, 8); b = r(1, 10);
    } else {
      do { a = rNonZero(-6, 9); c = rNonZero(-6, 9); } while (a === c);
      x = rNonZero(-8, 8); b = r(-12, 12);
    }
    const dd = (a - c) * x + b;
    const k = a - c, m = dd - b;
    const agrupa = step(`Agrupa les ${X} a l'esquerra i els nombres a la dreta (el que canvia de costat, canvia de signe):`) +
      step(`${termX(a, true)}${termX(-c, false)} = ${num(dd)}${termC(-b, false)}`);
    if (d >= 6 && chance(0.5)) {
      // la x de la dreta partida en dos termes
      let c1; do { c1 = rNonZero(-5, 6); } while (c1 === c);
      const c2 = c - c1;
      if (c2 !== 0) {
        return { text: `${lin(a, b)} = ${termX(c1, true)}${termC(dd, false)}${termX(c2, false)}`, answer: int(x), instruction: EQ,
          explain: step(`Primer ajunta les ${X} de la dreta: ${termX(c1, true)}${termX(c2, false)} = ${termX(c, true)}`) + step(`${lin(a, b)} = ${lin(c, dd)}`) + agrupa + aillar(k, m) + sol(int(x)) };
      }
    }
    return { text: `${lin(a, b)} = ${lin(c, dd)}`, answer: int(x), instruction: EQ,
      explain: agrupa + aillar(k, m) + sol(int(x)) };
  }
  function eqParentesis(d) {
    const x = d < 3 ? r(1, 8) : rNonZero(-8, 8);
    const a = r(2, 6);
    const b = d < 3 ? r(1, 9) : rNonZero(-9, 9);
    const inner = `(${lin(1, b)})`;
    const t = d < 3 ? 0 : d < 6 ? pick([0, 1]) : pick([1, 2, 3]);
    if (t === 0) {
      const c = a * (x + b);
      return { text: `${a}${inner} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`Treu el parèntesi multiplicant: ${a}${MUL}${X} + ${a}${MUL}${par(b)} → ${lin(a, a * b)} = ${num(c)}`) +
          step(`${termX(a, true)} = ${num(c)} ${opInv(a * b)} ${Math.abs(a * b)} = ${num(c - a * b)}`) +
          step(`${X} = ${DIV(c - a * b, a)}`) + sol(int(x)) };
    }
    if (t === 3) {
      // −a(x + b) = c
      const c = -a * (x + b);
      return { text: `−${a}${inner} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`Treu el parèntesi (compte amb el signe −, canvia els signes de dins): ${lin(-a, -a * b)} = ${num(c)}`) +
          step(`${termX(-a, true)} = ${num(c)} ${opInv(-a * b)} ${Math.abs(a * b)} = ${num(c + a * b)}`) +
          step(`${X} = ${DIV(c + a * b, -a)}`) + sol(int(x)) };
    }
    let c; do { c = d >= 6 ? r(2, 5) : rNonZero(-5, 8); } while (c === a);
    if (t === 2) {
      // a(x + b) = c(x + e)
      const e = r(-9, 9);
      // a x + ab = c x + ce → (a−c)x = ce − ab → triem e perquè x sigui enter: recalculem b
      const bb = ((c * (x + e)) - a * x) / a;
      if (Number.isInteger(bb) && bb !== 0) {
        const ce = c * e, ab = a * bb;
        return { text: `${a}(${lin(1, bb)}) = ${c}(${lin(1, e)})`, answer: int(x), instruction: EQ,
          explain: step(`Treu els dos parèntesis: ${lin(a, ab)} = ${lin(c, ce)}`) +
            step(`Agrupa: ${termX(a, true)}${termX(-c, false)} = ${num(ce)}${termC(-ab, false)}`) + aillar(a - c, ce - ab) + sol(int(x)) };
      }
    }
    const dd = (a - c) * x + a * b;
    const k = a - c, m = dd - a * b;
    return { text: `${a}${inner} = ${lin(c, dd)}`, answer: int(x), instruction: EQ,
      explain: step(`Treu el parèntesi: ${lin(a, a * b)} = ${lin(c, dd)}`) +
        step(`Agrupa: ${termX(a, true)}${termX(-c, false)} = ${num(dd)}${termC(-a * b, false)}`) + aillar(k, m) + sol(int(x)) };
  }
  function eqFraccions(d) {
    const t = d < 3 ? r(0, 1) : d < 6 ? r(0, 2) : pick([1, 2, 3, 3]);
    if (t === 0) {
      const a = r(2, 6), y = d < 3 ? r(1, 8) : rNonZero(-6, 8), b = d < 3 ? r(1, 9) : rNonZero(-9, 9);
      const x = a * y, c = y + b;
      return { text: `${DIV(X, a)}${termC(b, false)} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`Passa el ${num(b)}: ${DIV(X, a)} = ${num(c)} ${opInv(b)} ${Math.abs(b)} = ${num(y)}`) +
          step(`El ${a} divideix: passa multiplicant. ${X} = ${num(y)}${MUL}${a}`) + sol(int(x)) };
    }
    if (t === 1) {
      const a = r(2, 6), c = d < 3 ? r(1, 8) : rNonZero(-6, 8), b = d < 3 ? r(1, 9) : rNonZero(-9, 9);
      const x = a * c - b;
      return { text: `${DIV(lin(1, b), a)} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`El ${a} divideix tot el numerador: passa multiplicant. ${lin(1, b)} = ${num(c)}${MUL}${a} = ${num(a * c)}`) +
          step(`${X} = ${num(a * c)} ${opInv(b)} ${Math.abs(b)}`) + sol(int(x)) };
    }
    if (t === 2) {
      let a, c, b;
      do { a = r(2, 9); c = r(2, 9); b = rNonZero(-9, 9); } while (a === c || (a * b) % c !== 0 || gcd(b, c) !== 1);
      const x = (a * b) / c;
      return { text: `${DIV(X, a)} = ${b < 0 ? '−' + F(-b, c) : F(b, c)}`, answer: int(x), instruction: EQ,
        explain: step(`Multiplica en creu: ${c}${MUL}${X} = ${a}${MUL}${par(b)} → ${c}${X} = ${num(a * b)}`) +
          step(`${X} = ${DIV(a * b, c)}`) + sol(int(x)) };
    }
    // x/a + x/b = c
    let a, b; do { a = r(2, 6); b = r(2, 6); } while (a === b);
    const m = lcm(a, b), tt = rNonZero(-3, 4), x = m * tt;
    const c = x / a + x / b;
    return { text: `${DIV(X, a)} + ${DIV(X, b)} = ${num(c)}`, answer: int(x), instruction: EQ,
      explain: step(`Multiplica tota l'equació pel m.c.m.(${a}, ${b}) = ${m} per treure els denominadors:`) +
        step(`${termX(m / a, true)}${termX(m / b, false)} = ${num(c)}${MUL}${m} → ${termX(m / a + m / b, true)} = ${num(c * m)}`) +
        step(`${X} = ${DIV(c * m, m / a + m / b)}`) + sol(int(x)) };
  }
  function eqSolucioFraccio(d) {
    const ins = EQ + ' (pot ser una fracció, com 3/4)';
    for (;;) {
      const t = d < 3 ? 0 : d < 6 ? pick([0, 1]) : pick([1, 2]);
      if (t === 0) {
        const a = r(2, 9), b = rNonZero(-12, 15), s = frac(b, a);
        if (s.d === 1) continue;
        return { text: `${termX(a, true)} = ${num(b)}`, answer: s, instruction: ins,
          explain: step(`El ${a} passa dividint: ${X} = ${DIV(b, a)}`) + (s.d !== a ? step('Simplifiquem.') : '') + sol(s) };
      }
      if (t === 1) {
        const a = r(2, 9), b = rNonZero(-10, 10), c = r(-10, 15), s = frac(c - b, a);
        if (s.d === 1) continue;
        return { text: `${lin(a, b)} = ${num(c)}`, answer: s, instruction: ins,
          explain: step(`${termX(a, true)} = ${num(c)} ${opInv(b)} ${Math.abs(b)} = ${num(c - b)}`) +
            step(`${X} = ${DIV(c - b, a)}`) + (s.d !== a ? step('Simplifiquem.') : '') + sol(s) };
      }
      let a, c; do { a = rNonZero(-5, 9); c = rNonZero(-5, 9); } while (a === c);
      const b = r(-10, 10), dd = r(-10, 10), s = frac(dd - b, a - c);
      if (s.d === 1) continue;
      return { text: `${lin(a, b)} = ${lin(c, dd)}`, answer: s, instruction: ins,
        explain: step(`Agrupa: ${termX(a, true)}${termX(-c, false)} = ${num(dd)}${termC(-b, false)}`) +
          step(`${termX(a - c, true)} = ${num(dd - b)}`) + step(`${X} = ${DIV(dd - b, a - c)}`) + sol(s) };
    }
  }
  function repteFinal(d) {
    return pick([eqDosPassos, eqXDosCostats, eqParentesis, eqFraccions, eqSolucioFraccio])(d);
  }
  function repasGeneral(d) {
    const pool = d < 3
      ? [sumesRestes100, taules(2, 10), divisions, entersSumaResta, fraccioDeQuantitat, eqSumaResta]
      : [sumesRestes100, multDosXifres, divisions, entersSumaResta, entersMultDiv, jerarquia, potencies, fraccioDifDen, fraccioMultDiv, fraccioDeQuantitat, eqDosPassos, eqXDosCostats];
    return pick(pool)(d);
  }

  // =======================================================
  //  NIVELLS
  // =======================================================
  const WORLDS = [
    { id: 'm1', name: 'Sumes i restes', emoji: '➕', color: '#22c55e' },
    { id: 'm2', name: 'Multiplicar i dividir', emoji: '✖️', color: '#3b82f6' },
    { id: 'm3', name: 'Nombres enters i potències', emoji: '🌡️', color: '#a855f7' },
    { id: 'm4', name: 'Fraccions', emoji: '🍕', color: '#f97316' },
    { id: 'm5', name: 'Equacions de primer grau', emoji: '🧩', color: '#ef4444' },
  ];

  const LEVELS = [
    { w: 'm1', name: 'Sumes fins a 10', gen: sumes10, hint: 'Pots comptar amb els dits o començar pel nombre més gran i anar sumant d\'un en un.' },
    { w: 'm1', name: 'Restes fins a 10', gen: restes10, hint: 'Restar és treure. També pots pensar: quant em falta per arribar al nombre gran?' },
    { w: 'm1', name: 'Sumes i restes fins a 20', gen: sumesRestes20, hint: 'Intenta completar el 10: per exemple 8 + 5 = 8 + 2 + 3 = 10 + 3 = 13.' },
    { w: 'm1', name: 'Sumes i restes fins a 100', gen: sumesRestes100, hint: 'Separa desenes i unitats: 34 + 25 → (30 + 20) + (4 + 5) = 50 + 9 = 59.' },

    { w: 'm2', name: 'Taules del 2 al 5', gen: taules(2, 5), hint: 'El punt (·) vol dir multiplicar. Multiplicar és sumar el mateix nombre diverses vegades: 4 · 3 = 4 + 4 + 4.' },
    { w: 'm2', name: 'Taules del 6 al 10', gen: taules(6, 10), hint: 'Truc: l\'ordre no importa (7 · 3 = 3 · 7). Fes servir la taula que et sàpigues millor!' },
    { w: 'm2', name: 'El nombre que falta', gen: factorQueFalta, hint: 'Recorre la taula: 6 · 1, 6 · 2, 6 · 3… fins arribar al resultat.' },
    { w: 'm2', name: 'Divisions exactes', gen: divisions, hint: 'La ratlla de fracció vol dir dividir: 24/6 → quantes vegades hi cap el 6 dins del 24? 6 · 4 = 24, per tant és 4.' },
    { w: 'm2', name: 'Multiplicacions grans', gen: multDosXifres, hint: 'Separa el nombre gran: 23 · 4 = 20 · 4 + 3 · 4 = 80 + 12 = 92.' },

    { w: 'm3', name: 'Sumes i restes amb negatius', gen: entersSumaResta, hint: 'Pensa en un termòmetre. Recorda: − (−3) = + 3 i + (−3) = − 3.' },
    { w: 'm3', name: 'Multiplicar i dividir amb signes', gen: entersMultDiv, hint: 'Signes iguals → resultat positiu. Signes diferents → resultat negatiu. Val per multiplicar i per dividir.' },
    { w: 'm3', name: 'Jerarquia d\'operacions', gen: jerarquia, hint: 'Ordre: 1r parèntesis, 2n potències, 3r multiplicacions i divisions, 4t sumes i restes. La ratlla de fracció fa de parèntesi.' },
    { w: 'm3', name: 'Potències i arrels', gen: potencies, hint: '5² = 5 · 5. L\'arrel quadrada és el contrari: √25 = 5 perquè 5 · 5 = 25. Mateixa base: multiplicar → sumar exponents; dividir → restar-los.' },

    { w: 'm4', name: 'Simplificar fraccions', gen: fraccioSimplificar, hint: 'Divideix el numerador i el denominador pel mateix nombre fins que no es pugui més.' },
    { w: 'm4', name: 'Sumar i restar (mateix denominador)', gen: fraccioMateixDen, hint: 'Si els denominadors són iguals, es deixa el denominador i se sumen o resten els numeradors. Escriu el resultat com 5/7.' },
    { w: 'm4', name: 'Fracció d\'una quantitat', gen: fraccioDeQuantitat, hint: 'Per calcular 3/4 de 20: divideix per baix (20/4 = 5) i multiplica per dalt (5 · 3 = 15).' },
    { w: 'm4', name: 'Sumar i restar (diferent denominador)', gen: fraccioDifDen, hint: 'Busca un denominador comú (el m.c.m.), transforma les fraccions i després suma o resta els numeradors.' },
    { w: 'm4', name: 'Multiplicar i dividir fraccions', gen: fraccioMultDiv, hint: 'Multiplicar: dalt · dalt i baix · baix. Dividir (una fracció sobre una altra): multiplica en creu.' },

    { w: 'm5', name: 'x + a = b', gen: eqSumaResta, hint: 'El que suma passa a l\'altre costat restant, i el que resta passa sumant.' },
    { w: 'm5', name: 'ax = b', gen: eqMultDiv, hint: 'El que multiplica la x passa a l\'altre costat dividint, i el que divideix passa multiplicant.' },
    { w: 'm5', name: 'ax + b = c', gen: eqDosPassos, hint: 'Dos passos: 1r mou el nombre que suma o resta, 2n mou el que multiplica la x.' },
    { w: 'm5', name: 'x als dos costats', gen: eqXDosCostats, hint: 'Posa totes les x a l\'esquerra i tots els nombres a la dreta. Quan un terme canvia de costat, canvia de signe.' },
    { w: 'm5', name: 'Equacions amb parèntesis', gen: eqParentesis, hint: 'Primer treu el parèntesi multiplicant: 3(x + 2) = 3x + 6. Si davant hi ha un −, canvien tots els signes de dins.' },
    { w: 'm5', name: 'Equacions amb fraccions', gen: eqFraccions, hint: 'El denominador que divideix passa a l\'altre costat multiplicant. Si n\'hi ha diversos, multiplica-ho tot pel m.c.m.' },
    { w: 'm5', name: 'Solucions fraccionàries', gen: eqSolucioFraccio, hint: 'De vegades la x no és un nombre enter. Si et queda 3x = 2, la solució és x = 2/3.' },
    { w: 'm5', name: '🏆 Repte final d\'equacions', gen: repteFinal, hint: 'Barreja de tots els tipus d\'equacions. Ves pas a pas: parèntesis, agrupar, aïllar la x.' },
    { w: 'm5', name: '🔁 Repàs de tot', gen: repasGeneral, hint: 'Barreja de tot el que has après. Llegeix bé cada pregunta!' },
  ];

  const BLOCKS = 10;
  const BLOCK_LABELS = ['Inici', 'Inici', 'Inici', 'Mitjà', 'Mitjà', 'Mitjà', 'Difícil', 'Difícil', 'Difícil', 'Expert'];

  window.EM = { WORLDS, LEVELS, BLOCKS, BLOCK_LABELS, frac, plain, FR, gcd };
})();
