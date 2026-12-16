/* =========================================================
   EscalaMates · Generadors de preguntes i definició de nivells
   Cada generador retorna:
     { text: HTML de l'enunciat,
       answer: fracció {n, d} (els enters són d = 1),
       exact: true si cal escriure la fracció irreductible,
       explain: HTML amb la resolució pas a pas }
   ========================================================= */

(function () {
  'use strict';

  // ---------- utilitats ----------
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const rNonZero = (a, b) => { let v; do { v = r(a, b); } while (v === 0); return v; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
  const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

  // Fraccions
  function frac(n, d = 1) {
    if (d === 0) throw new Error('denominador 0');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  const fadd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
  const fsub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
  const fmul = (a, b) => frac(a.n * b.n, a.d * b.d);
  const fdiv = (a, b) => frac(a.n * b.d, a.d * b.n);
  const int = (n) => ({ n, d: 1 });

  // Presentació
  const num = (n) => (n < 0 ? '−' + (-n) : String(n));          // −3
  const par = (n) => (n < 0 ? '(' + num(n) + ')' : String(n));  // (−3)
  const F = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
  const FR = (f) => (f.d === 1 ? num(f.n) : (f.n < 0 ? '−' + F(-f.n, f.d) : F(f.n, f.d)));
  const plain = (f) => (f.d === 1 ? num(f.n) : num(f.n) + '/' + f.d); // per text pla
  const X = '<i>x</i>';
  // terme ax (amb signe davant si no és el primer)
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

  // =======================================================
  //  GENERADORS
  // =======================================================

  // ---- Món 1: sumes i restes ----
  function sumes10() {
    const a = r(1, 9), b = r(1, 10 - a);
    return { text: `${a} + ${b}`, answer: int(a + b),
      explain: step(`Compta ${b} endavant des del ${a}: ${a} → ${a + b}.`) };
  }
  function restes10() {
    const a = r(2, 10), b = r(1, a);
    return { text: `${a} − ${b}`, answer: int(a - b),
      explain: step(`Compta ${b} enrere des del ${a}, o pensa: quant he de sumar a ${b} per arribar a ${a}? ${b} + ${a - b} = ${a}.`) };
  }
  function sumesRestes20() {
    if (Math.random() < 0.5) {
      const a = r(3, 15), b = r(2, 20 - a);
      return { text: `${a} + ${b}`, answer: int(a + b),
        explain: step(a + b > 10 && a < 10 ? `Completa la desena: ${a} + ${10 - a} = 10, i encara falten ${b - (10 - a)}: 10 + ${b - (10 - a)} = ${a + b}.` : `${a} + ${b} = ${a + b}.`) };
    }
    const a = r(11, 20), b = r(2, a);
    return { text: `${a} − ${b}`, answer: int(a - b),
      explain: step(`Pensa: ${b} + ? = ${a}. La resposta és ${a - b}, perquè ${b} + ${a - b} = ${a}.`) };
  }
  function sumesRestes100() {
    if (Math.random() < 0.5) {
      const a = r(12, 79), b = r(8, 99 - a);
      const ta = a - (a % 10), tb = b - (b % 10);
      return { text: `${a} + ${b}`, answer: int(a + b),
        explain: step(`Desenes: ${ta} + ${tb} = ${ta + tb}. Unitats: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}.`) + step(`Total: ${ta + tb} + ${(a % 10) + (b % 10)} = ${a + b}.`) };
    }
    const a = r(30, 99), b = r(11, a - 5);
    return { text: `${a} − ${b}`, answer: int(a - b),
      explain: step(`Primer resta les desenes: ${a} − ${b - (b % 10)} = ${a - (b - (b % 10))}.`) + step(`Després les unitats: ${a - (b - (b % 10))} − ${b % 10} = ${a - b}.`) };
  }

  // ---- Món 2: multiplicar i dividir ----
  function taules(lo, hi) {
    return function () {
      const a = r(lo, hi), b = r(1, 10);
      const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a];
      return { text: `${x} × ${y}`, answer: int(a * b),
        explain: step(`${x} × ${y} vol dir sumar ${y} vegades el ${x}: ${Array(Math.min(y, 10)).fill(x).join(' + ')} = ${a * b}.`) };
    };
  }
  function factorQueFalta() {
    const a = r(2, 10), b = r(2, 10);
    if (Math.random() < 0.5) {
      return { text: `${a} × ? = ${a * b}`, answer: int(b), instruction: 'Quin nombre falta?',
        explain: step(`Busca a la taula del ${a}: ${a} × ${b} = ${a * b}. També ho pots fer dividint: ${a * b} : ${a} = ${b}.`) };
    }
    return { text: `? × ${b} = ${a * b}`, answer: int(a), instruction: 'Quin nombre falta?',
      explain: step(`${a * b} : ${b} = ${a}, perquè ${a} × ${b} = ${a * b}.`) };
  }
  function divisions() {
    const b = r(2, 10), q = r(1, 10);
    return { text: `${b * q} : ${b}`, answer: int(q),
      explain: step(`Dividir és buscar quantes vegades hi cap: ${b} × ? = ${b * q}. Com que ${b} × ${q} = ${b * q}, la resposta és ${q}.`) };
  }
  function multDosXifres() {
    if (Math.random() < 0.75) {
      const a = r(11, 99), b = r(2, 9);
      const t = a - (a % 10), u = a % 10;
      return { text: `${a} × ${b}`, answer: int(a * b),
        explain: step(`Separa el ${a} en ${t} + ${u}.`) + step(`${t} × ${b} = ${t * b} i ${u} × ${b} = ${u * b}.`) + step(`Suma: ${t * b} + ${u * b} = ${a * b}.`) };
    }
    const a = r(2, 99), z = pick([10, 100]);
    return { text: `${a} × ${z}`, answer: int(a * z),
      explain: step(`Multiplicar per ${z} és afegir ${z === 10 ? 'un zero' : 'dos zeros'}: ${a * z}.`) };
  }

  // ---- Món 3: nombres enters, jerarquia i potències ----
  function entersSumaResta() {
    const a = rNonZero(-12, 12), b = rNonZero(-12, 12);
    const op = pick(['+', '−']);
    const res = op === '+' ? a + b : a - b;
    let ex;
    if (op === '−' && b < 0) ex = step(`Restar un negatiu és com sumar: ${num(a)} − ${par(b)} = ${num(a)} + ${-b} = ${num(res)}.`);
    else if (op === '+' && b < 0) ex = step(`Sumar un negatiu és com restar: ${num(a)} + ${par(b)} = ${num(a)} − ${-b} = ${num(res)}.`);
    else ex = step(`Imagina't un termòmetre: comences a ${num(a)} i ${op === '+' ? 'puges' : 'baixes'} ${Math.abs(b)}. Arribes a ${num(res)}.`);
    return { text: `${num(a)} ${op} ${par(b)}`, answer: int(res), explain: ex };
  }
  function entersMultDiv() {
    const a = rNonZero(-10, 10), b = rNonZero(-10, 10);
    const regla = step('Regla dels signes: signes iguals → <b>+</b>, signes diferents → <b>−</b>.');
    if (Math.random() < 0.5) {
      return { text: `${num(a)} × ${par(b)}`, answer: int(a * b),
        explain: regla + step(`${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(a * b)}, amb signe ${a * b < 0 ? '−' : '+'}: ${num(a * b)}.`) };
    }
    const p = a * b;
    return { text: `${num(p)} : ${par(b)}`, answer: int(a),
      explain: regla + step(`${Math.abs(p)} : ${Math.abs(b)} = ${Math.abs(a)}, amb signe ${a < 0 ? '−' : '+'}: ${num(a)}.`) };
  }
  function jerarquia() {
    const t = r(0, 5);
    const a = r(2, 12), b = r(2, 9), c = r(2, 9), d = r(1, 9);
    const ordre = step('Ordre: primer <b>parèntesis</b>, després <b>× i :</b>, i al final <b>+ i −</b>.');
    switch (t) {
      case 0: return { text: `${a} + ${b} × ${c}`, answer: int(a + b * c), explain: ordre + step(`${b} × ${c} = ${b * c}`) + step(`${a} + ${b * c} = ${a + b * c}`) };
      case 1: return { text: `${a} × ${b} − ${c}`, answer: int(a * b - c), explain: ordre + step(`${a} × ${b} = ${a * b}`) + step(`${a * b} − ${c} = ${a * b - c}`) };
      case 2: return { text: `(${a} + ${b}) × ${c}`, answer: int((a + b) * c), explain: ordre + step(`(${a} + ${b}) = ${a + b}`) + step(`${a + b} × ${c} = ${(a + b) * c}`) };
      case 3: return { text: `${a} − ${b} × ${c}`, answer: int(a - b * c), explain: ordre + step(`${b} × ${c} = ${b * c}`) + step(`${a} − ${b * c} = ${num(a - b * c)}`) };
      case 4: { const bb = b + c; return { text: `${d} × (${bb} − ${c})`, answer: int(d * b), explain: ordre + step(`(${bb} − ${c}) = ${b}`) + step(`${d} × ${b} = ${d * b}`) }; }
      default: { const q = b * c; return { text: `${a} + ${q} : ${c} − ${d}`, answer: int(a + b - d), explain: ordre + step(`${q} : ${c} = ${b}`) + step(`${a} + ${b} − ${d} = ${num(a + b - d)}`) }; }
    }
  }
  function potencies() {
    const t = r(0, 4);
    if (t === 0) { const a = r(2, 12); return { text: `${a}<sup>2</sup>`, answer: int(a * a), explain: step(`${a}<sup>2</sup> = ${a} × ${a} = ${a * a}`) }; }
    if (t === 1) {
      const [b, e] = pick([[2, r(2, 6)], [3, r(2, 4)], [5, 3], [4, 3], [10, r(2, 5)]]);
      const v = Math.pow(b, e);
      return { text: `${b}<sup>${e}</sup>`, answer: int(v), explain: step(`${b}<sup>${e}</sup> = ${Array(e).fill(b).join(' × ')} = ${v}`) };
    }
    if (t === 2) { const a = r(2, 12); return { text: `√${a * a}`, answer: int(a), explain: step(`Busca el nombre que multiplicat per si mateix dona ${a * a}: ${a} × ${a} = ${a * a}. Així doncs √${a * a} = ${a}.`) }; }
    if (t === 3) {
      const a = r(2, 5), e = pick([2, 3]); const v = Math.pow(-a, e);
      return { text: `(−${a})<sup>${e}</sup>`, answer: int(v), explain: step(`(−${a})<sup>${e}</sup> = ${Array(e).fill('(−' + a + ')').join(' × ')} = ${num(v)}`) + step(e === 2 ? 'Exponent parell → resultat positiu.' : 'Exponent senar → el signe − es manté.') };
    }
    const a = r(2, 20);
    return Math.random() < 0.5
      ? { text: `${a}<sup>0</sup>`, answer: int(1), explain: step('Qualsevol nombre (excepte el 0) elevat a 0 dona <b>1</b>.') }
      : { text: `${a}<sup>1</sup>`, answer: int(a), explain: step(`Elevat a 1 és el mateix nombre: ${a}.`) };
  }

  // ---- Món 4: fraccions ----
  function fraccioSimplificar() {
    let n, d;
    do { d = r(2, 10); n = r(1, d - 1); } while (gcd(n, d) !== 1);
    const k = r(2, 6);
    const N = n * k, D = d * k;
    return { text: `${F(N, D)}`, instruction: 'Simplifica la fracció (escriu-la com a, per exemple, 2/3)',
      answer: frac(n, d), exact: true,
      explain: step(`Busca un nombre que divideixi dalt i baix. El més gran és ${k}.`) + step(`${N} : ${k} = ${n} &nbsp; i &nbsp; ${D} : ${k} = ${d}`) + step(`Resultat: ${F(n, d)}`) };
  }
  function fraccioMateixDen() {
    const d = r(3, 12);
    let a = r(1, d - 1), b = r(1, d - 1);
    const op = pick(['+', '−']);
    if (op === '−' && b > a) [a, b] = [b, a];
    const resN = op === '+' ? a + b : a - b;
    const res = frac(resN, d);
    return { text: `${F(a, d)} ${op} ${F(b, d)}`, answer: res,
      explain: step(`Mateix denominador: es queda el ${d} i ${op === '+' ? 'sumem' : 'restem'} els numeradors.`) + step(`${a} ${op} ${b} = ${resN} → ${F(resN, d)}`) + (res.d !== d || res.n !== resN ? step(`Simplificat: ${FR(res)}`) : '') };
  }
  function fraccioDeQuantitat() {
    let n, d;
    do { d = r(2, 10); n = r(1, d - 1); } while (gcd(n, d) !== 1);
    const q = d * r(2, 10);
    return { text: `${F(n, d)} de ${q}`, instruction: 'Calcula',
      answer: int((q / d) * n),
      explain: step(`Divideix pel denominador: ${q} : ${d} = ${q / d}.`) + step(`Multiplica pel numerador: ${q / d} × ${n} = ${(q / d) * n}.`) };
  }
  function fraccioDifDen() {
    const dens = [2, 3, 4, 5, 6, 8, 10, 12];
    let d1, d2;
    do { d1 = pick(dens); d2 = pick(dens); } while (d1 === d2);
    let a = r(1, d1 - 1), b = r(1, d2 - 1);
    let op = pick(['+', '−']);
    if (op === '−' && a / d1 < b / d2) { [a, b] = [b, a]; [d1, d2] = [d2, d1]; }
    const m = lcm(d1, d2);
    const A = a * (m / d1), B = b * (m / d2);
    const resN = op === '+' ? A + B : A - B;
    const res = frac(resN, m);
    return { text: `${F(a, d1)} ${op} ${F(b, d2)}`, answer: res,
      explain: step(`Busca un denominador comú: m.c.m.(${d1}, ${d2}) = ${m}.`) +
        step(`${F(a, d1)} = ${F(A, m)} &nbsp; i &nbsp; ${F(b, d2)} = ${F(B, m)}`) +
        step(`${F(A, m)} ${op} ${F(B, m)} = ${F(resN, m)}`) +
        (res.d !== m ? step(`Simplificat: ${FR(res)}`) : '') };
  }
  function fraccioMultDiv() {
    const a = r(1, 9), b = r(2, 9), c = r(1, 9), d = r(2, 9);
    if (Math.random() < 0.5) {
      const res = frac(a * c, b * d);
      return { text: `${F(a, b)} × ${F(c, d)}`, answer: res,
        explain: step('Multipliquem en línia: dalt per dalt i baix per baix.') + step(`${F(a + ' × ' + c, b + ' × ' + d)} = ${F(a * c, b * d)}`) + (res.d !== b * d ? step(`Simplificat: ${FR(res)}`) : '') };
    }
    const res = frac(a * d, b * c);
    return { text: `${F(a, b)} : ${F(c, d)}`, answer: res,
      explain: step('Per dividir, multipliquem en creu (o per la fracció girada).') + step(`${F(a, b)} × ${F(d, c)} = ${F(a * d, b * c)}`) + (res.d !== b * c || res.n !== a * d ? step(`Simplificat: ${FR(res)}`) : '') };
  }

  // ---- Món 5: equacions de primer grau ----
  const EQ = 'Troba el valor de <i>x</i>';
  function eqSumaResta() {
    const x = r(-5, 20), a = r(1, 15);
    const t = r(0, 2);
    if (t === 0) { const b = x + a; return { text: `${X} + ${a} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`El +${a} passa a l'altre costat restant: ${X} = ${num(b)} − ${a}`) + sol(int(x)) }; }
    if (t === 1) { const b = x - a; return { text: `${X} − ${a} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`El −${a} passa a l'altre costat sumant: ${X} = ${num(b)} + ${a}`) + sol(int(x)) }; }
    const b = a + x;
    return { text: `${a} + ${X} = ${num(b)}`, answer: int(x), instruction: EQ,
      explain: step(`El ${a} passa a l'altre costat restant: ${X} = ${num(b)} − ${a}`) + sol(int(x)) };
  }
  function eqMultDiv() {
    const x = rNonZero(-10, 10);
    if (Math.random() < 0.6) {
      let aa = rNonZero(-9, 9); if (Math.abs(aa) === 1) aa *= 3;
      return { text: `${termX(aa, true)} = ${num(aa * x)}`, answer: int(x), instruction: EQ,
        explain: step(`El ${num(aa)} està multiplicant la ${X}: passa a l'altre costat dividint.`) + step(`${X} = ${num(aa * x)} : ${par(aa)}`) + sol(int(x)) };
    }
    const a = r(2, 9);
    return { text: `${F(X, a)} = ${num(x)}`, answer: int(x * a), instruction: EQ,
      explain: step(`El ${a} està dividint la ${X}: passa a l'altre costat multiplicant.`) + step(`${X} = ${num(x)} × ${a}`) + sol(int(x * a)) };
  }
  function eqDosPassos() {
    const x = rNonZero(-10, 10);
    let a = rNonZero(-9, 9); if (Math.abs(a) === 1) a = a * r(2, 6);
    const b = rNonZero(-15, 15);
    const c = a * x + b;
    return { text: `${lin(a, b)} = ${num(c)}`, answer: int(x), instruction: EQ,
      explain: step(`1r. Passa el ${num(b)} a l'altre costat ${b > 0 ? 'restant' : 'sumant'}: ${termX(a, true)} = ${num(c)} ${b > 0 ? '−' : '+'} ${Math.abs(b)} = ${num(c - b)}`) +
        step(`2n. Passa el ${num(a)} dividint: ${X} = ${num(c - b)} : ${par(a)}`) + sol(int(x)) };
  }
  function eqXDosCostats() {
    const x = rNonZero(-8, 8);
    let a, c;
    do { a = rNonZero(-6, 9); c = rNonZero(-6, 9); } while (a === c);
    const b = r(-12, 12);
    const d = (a - c) * x + b;
    const k = a - c, m = d - b;
    return { text: `${lin(a, b)} = ${lin(c, d)}`, answer: int(x), instruction: EQ,
      explain: step(`Agrupa les ${X} a l'esquerra i els nombres a la dreta (canviant el signe del que es mou):`) +
        step(`${termX(a, true)}${termX(-c, false)} = ${num(d)}${termC(-b, false) || ''}`) +
        (k === 1 ? '' : step(`${termX(k, true)} = ${num(m)}`) + step(`${X} = ${num(m)} : ${par(k)}`)) + sol(int(x)) };
  }
  function eqParentesis() {
    const x = rNonZero(-8, 8);
    const a = r(2, 6);
    const b = rNonZero(-9, 9);
    const inner = `(${lin(1, b)})`;
    if (Math.random() < 0.5) {
      const c = a * (x + b);
      return { text: `${a}${inner} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`Treu el parèntesi multiplicant: ${lin(a, a * b)} = ${num(c)}`) +
          step(`${termX(a, true)} = ${num(c)} ${a * b > 0 ? '−' : '+'} ${Math.abs(a * b)} = ${num(c - a * b)}`) +
          step(`${X} = ${num(c - a * b)} : ${a}`) + sol(int(x)) };
    }
    let c; do { c = rNonZero(-5, 8); } while (c === a);
    const d = (a - c) * x + a * b;
    const k = a - c, m = d - a * b;
    return { text: `${a}${inner} = ${lin(c, d)}`, answer: int(x), instruction: EQ,
      explain: step(`Treu el parèntesi: ${lin(a, a * b)} = ${lin(c, d)}`) +
        step(`Agrupa: ${termX(a, true)}${termX(-c, false)} = ${num(d)}${termC(-a * b, false)}`) +
        (k === 1 ? '' : step(`${termX(k, true)} = ${num(m)}`) + step(`${X} = ${num(m)} : ${par(k)}`)) + sol(int(x)) };
  }
  function eqFraccions() {
    const t = r(0, 2);
    if (t === 0) {
      const a = r(2, 6), y = rNonZero(-6, 8), b = rNonZero(-9, 9);
      const x = a * y, c = y + b;
      return { text: `${F(X, a)}${termC(b, false)} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`Passa el ${num(b)}: ${F(X, a)} = ${num(c)} ${b > 0 ? '−' : '+'} ${Math.abs(b)} = ${num(y)}`) +
          step(`El ${a} divideix: passa multiplicant. ${X} = ${num(y)} × ${a}`) + sol(int(x)) };
    }
    if (t === 1) {
      const a = r(2, 6), c = rNonZero(-6, 8), b = rNonZero(-9, 9);
      const x = a * c - b;
      return { text: `${F(lin(1, b), a)} = ${num(c)}`, answer: int(x), instruction: EQ,
        explain: step(`El ${a} divideix tot el numerador: passa multiplicant. ${lin(1, b)} = ${num(c)} × ${a} = ${num(a * c)}`) +
          step(`${X} = ${num(a * c)} ${b > 0 ? '−' : '+'} ${Math.abs(b)}`) + sol(int(x)) };
    }
    // x/a = b/c  (multiplicació en creu)
    let a, c, b, x;
    do { a = r(2, 9); c = r(2, 9); b = rNonZero(-9, 9); } while (a === c || (a * b) % c !== 0 || gcd(b, c) !== 1);
    x = (a * b) / c;
    return { text: `${F(X, a)} = ${b < 0 ? '−' + F(-b, c) : F(b, c)}`, answer: int(x), instruction: EQ,
      explain: step(`Multiplica en creu: ${c} · ${X} = ${a} · ${par(b)} → ${c}${X} = ${num(a * b)}`) +
        step(`${X} = ${num(a * b)} : ${c}`) + sol(int(x)) };
  }
  function eqSolucioFraccio() {
    // ax + b = c amb solució fraccionària
    let a, b, c, s;
    do { a = r(2, 9); b = rNonZero(-10, 10); c = r(-10, 15); s = frac(c - b, a); } while (s.d === 1);
    return { text: `${lin(a, b)} = ${num(c)}`, answer: s, instruction: EQ + ' (pot ser una fracció, com 3/4)',
      explain: step(`${termX(a, true)} = ${num(c)} ${b > 0 ? '−' : '+'} ${Math.abs(b)} = ${num(c - b)}`) +
        step(`${X} = ${F(num(c - b), a)}`) + (s.d !== a ? step('Simplifiquem.') : '') + sol(s) };
  }
  function repteFinal() {
    return pick([eqDosPassos, eqXDosCostats, eqParentesis, eqFraccions, eqSolucioFraccio])();
  }
  function repasGeneral() {
    return pick([sumesRestes100, multDosXifres, divisions, entersSumaResta, entersMultDiv, jerarquia, potencies, fraccioDifDen, fraccioMultDiv, fraccioDeQuantitat, eqDosPassos])();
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

    { w: 'm2', name: 'Taules del 2 al 5', gen: taules(2, 5), hint: 'Multiplicar és sumar el mateix nombre diverses vegades: 4 × 3 = 4 + 4 + 4.' },
    { w: 'm2', name: 'Taules del 6 al 10', gen: taules(6, 10), hint: 'Truc: l\'ordre no importa (7 × 3 = 3 × 7). Fes servir la taula que et sàpigues millor!' },
    { w: 'm2', name: 'El nombre que falta', gen: factorQueFalta, hint: 'Recorre la taula: 6 × 1, 6 × 2, 6 × 3… fins arribar al resultat.' },
    { w: 'm2', name: 'Divisions exactes', gen: divisions, hint: 'La divisió és el contrari de multiplicar: 24 : 6 = ? ↔ 6 × ? = 24.' },
    { w: 'm2', name: 'Multiplicacions grans', gen: multDosXifres, hint: 'Separa el nombre gran: 23 × 4 = 20 × 4 + 3 × 4 = 80 + 12 = 92.' },

    { w: 'm3', name: 'Sumes i restes amb negatius', gen: entersSumaResta, hint: 'Pensa en un termòmetre. Recorda: − (−3) = + 3 i + (−3) = − 3.' },
    { w: 'm3', name: 'Multiplicar i dividir amb signes', gen: entersMultDiv, hint: 'Signes iguals → resultat positiu. Signes diferents → resultat negatiu.' },
    { w: 'm3', name: 'Jerarquia d\'operacions', gen: jerarquia, hint: 'Ordre: 1r parèntesis, 2n multiplicacions i divisions, 3r sumes i restes.' },
    { w: 'm3', name: 'Potències i arrels', gen: potencies, hint: '5² = 5 × 5. L\'arrel quadrada és el contrari: √25 = 5 perquè 5 × 5 = 25.' },

    { w: 'm4', name: 'Simplificar fraccions', gen: fraccioSimplificar, hint: 'Divideix el numerador i el denominador pel mateix nombre fins que no es pugui més.' },
    { w: 'm4', name: 'Sumar i restar (mateix denominador)', gen: fraccioMateixDen, hint: 'Si els denominadors són iguals, es deixa el denominador i se sumen o resten els numeradors. Escriu el resultat com 5/7.' },
    { w: 'm4', name: 'Fracció d\'una quantitat', gen: fraccioDeQuantitat, hint: 'Per calcular 3/4 de 20: divideix per baix (20 : 4 = 5) i multiplica per dalt (5 × 3 = 15).' },
    { w: 'm4', name: 'Sumar i restar (diferent denominador)', gen: fraccioDifDen, hint: 'Busca un denominador comú (el m.c.m.), transforma les dues fraccions i després suma o resta els numeradors.' },
    { w: 'm4', name: 'Multiplicar i dividir fraccions', gen: fraccioMultDiv, hint: 'Multiplicar: dalt × dalt i baix × baix. Dividir: multiplica en creu.' },

    { w: 'm5', name: 'x + a = b', gen: eqSumaResta, hint: 'El que suma passa a l\'altre costat restant, i el que resta passa sumant.' },
    { w: 'm5', name: 'ax = b', gen: eqMultDiv, hint: 'El que multiplica la x passa a l\'altre costat dividint, i el que divideix passa multiplicant.' },
    { w: 'm5', name: 'ax + b = c', gen: eqDosPassos, hint: 'Dos passos: 1r mou el nombre que suma o resta, 2n mou el que multiplica la x.' },
    { w: 'm5', name: 'x als dos costats', gen: eqXDosCostats, hint: 'Posa totes les x a l\'esquerra i tots els nombres a la dreta. Quan un terme canvia de costat, canvia de signe.' },
    { w: 'm5', name: 'Equacions amb parèntesis', gen: eqParentesis, hint: 'Primer treu el parèntesi multiplicant: 3(x + 2) = 3x + 6. Després resol com sempre.' },
    { w: 'm5', name: 'Equacions amb fraccions', gen: eqFraccions, hint: 'El denominador que divideix passa a l\'altre costat multiplicant. Si hi ha fraccions als dos costats, multiplica en creu.' },
    { w: 'm5', name: 'Solucions fraccionàries', gen: eqSolucioFraccio, hint: 'De vegades la x no és un nombre enter. Si et queda 3x = 2, la solució és x = 2/3.' },
    { w: 'm5', name: '🏆 Repte final d\'equacions', gen: repteFinal, hint: 'Barreja de tots els tipus d\'equacions. Ves pas a pas: parèntesis, agrupar, aïllar la x.' },
    { w: 'm5', name: '🔁 Repàs de tot', gen: repasGeneral, hint: 'Barreja de tot el que has après. Llegeix bé cada pregunta!' },
  ];

  window.EM = { WORLDS, LEVELS, frac, plain, FR, gcd };
})();
