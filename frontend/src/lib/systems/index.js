// Registro dos sistemas de ficha suportados.
import * as t20 from './t20';
import * as op from './op';
import * as saga from './saga';

export const SISTEMAS = {
  t20: { id: 't20', nome: 'Tormenta20', regras: t20 },
  op: { id: 'op', nome: 'Ordem Paranormal', regras: op },
  saga: { id: 'saga', nome: 'Star Wars Saga Edition', regras: saga },
};

// A API guarda o nome do sistema como texto livre; aceita variações antigas.
export function idDoSistema(sistema) {
  const s = String(sistema || '').toLowerCase();
  if (s.includes('ordem') || s === 'op') return 'op';
  if (s.includes('saga') || s.includes('star')) return 'saga';
  return 't20';
}

/** Preenche campos que faltem (fichas antigas/importadas) mantendo o que existe. */
export function normalizar(sistemaId, dados) {
  const regras = SISTEMAS[sistemaId].regras;
  if (sistemaId === 't20' && dados && !dados.atributos && (dados.nomeChar !== undefined || dados['for-val'] !== undefined)) {
    return regras.migrarAntiga(dados);
  }
  return mesclar(regras.vazia(), dados || {});
}

function mesclar(base, extra) {
  if (Array.isArray(base)) return Array.isArray(extra) ? extra : base;
  if (base && typeof base === 'object') {
    const out = { ...base };
    if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
      for (const k of Object.keys(extra)) out[k] = k in base ? mesclar(base[k], extra[k]) : extra[k];
    }
    return out;
  }
  return extra === undefined ? base : extra;
}

/**
 * O que a mesa precisa de uma ficha para virar token ou combatente:
 * nome, retrato, PV e iniciativa ({ dados, bonus } — Ordem Paranormal rola
 * vários d20 e fica com o maior; os outros sistemas rolam 1d20 + bônus).
 */
export function resumoFicha(sistemaId, dados) {
  const f = normalizar(sistemaId, dados);
  const { regras } = SISTEMAS[sistemaId];
  const def = regras.PERICIAS.find((p) => p.id === 'iniciativa');
  let ini;
  let des;
  if (sistemaId === 'op') {
    ini = { dados: Number(f.atributos.agi) || 0, bonus: regras.bonusPericia(f, def) };
    des = Number(f.atributos.agi) || 0;
  } else if (sistemaId === 'saga') {
    ini = { dados: 1, bonus: regras.totalPericia(f, def) };
    des = regras.mod(f.atributos.des);
  } else {
    ini = { dados: 1, bonus: regras.totalPericia(f, def) };
    des = Number(f.atributos.des) || 0;
  }
  const max = Number(f.pv?.max) || 0;
  const atual = Number(f.pv?.atual);
  return {
    nome: f.nome || 'Personagem',
    avatar: f.avatar || null,
    pvMax: max,
    pvAtual: Number.isFinite(atual) && max ? atual : max,
    ini,
    des,
  };
}
