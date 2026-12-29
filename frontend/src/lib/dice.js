// Parser e rolagem de dados. Funções puras, sem DOM.
//
// Aceita fórmulas com vários termos: "1d20+5", "2d6+1d4+3", "d8-1", "4d6".

const TERM = /([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/gi;

export const MAX_DICE = 50;
export const MAX_SIDES = 1000;

export function parseFormula(input) {
  const formula = String(input || '').toLowerCase().replace(/\s+/g, '');
  if (!formula) return null;

  const terms = [];
  let consumed = '';
  for (const m of formula.matchAll(TERM)) {
    consumed += m[0];
    if (m[3]) {
      const count = m[2] === '' ? 1 : Number(m[2]);
      const sides = Number(m[3]);
      if (count < 1 || count > MAX_DICE || sides < 2 || sides > MAX_SIDES) return null;
      terms.push({ kind: 'dice', sign: m[1] === '-' ? -1 : 1, count, sides });
    } else {
      terms.push({ kind: 'flat', sign: m[4] === '-' ? -1 : 1, value: Number(m[5]) });
    }
  }
  // Tudo precisa ter sido reconhecido e o primeiro termo não pode começar solto com "+".
  if (consumed !== formula || !terms.some((t) => t.kind === 'dice')) return null;
  return { formula, terms };
}

export function rollDie(sides) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] % sides) + 1;
}

/**
 * Rola uma fórmula. Retorna null se a fórmula for inválida.
 * { formula, total, parts: [{label, rolls, sign, value}], natural, sides }
 *  natural/sides só existem quando a fórmula é um único d20 (para crítico/falha).
 */
export function roll(input) {
  const parsed = parseFormula(input);
  if (!parsed) return null;

  let total = 0;
  const parts = parsed.terms.map((t) => {
    if (t.kind === 'flat') {
      total += t.sign * t.value;
      return { label: String(t.value), sign: t.sign, rolls: null, value: t.value };
    }
    const rolls = Array.from({ length: t.count }, () => rollDie(t.sides));
    const value = rolls.reduce((a, b) => a + b, 0);
    total += t.sign * value;
    return { label: `${t.count}d${t.sides}`, sign: t.sign, rolls, value, sides: t.sides };
  });

  const diceParts = parts.filter((p) => p.rolls);
  const single = diceParts.length === 1 && diceParts[0].rolls.length === 1 ? diceParts[0] : null;

  return {
    formula: parsed.formula,
    total,
    parts,
    sides: diceParts[0].sides,
    natural: single ? single.rolls[0] : null,
  };
}

/** Resultado de crítico/falha só vale para um d20 natural. */
export function outcome(result) {
  if (!result || result.sides !== 20 || result.natural == null) return null;
  if (result.natural === 20) return 'crit';
  if (result.natural === 1) return 'fumble';
  return null;
}

export function signed(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}

export const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100];
