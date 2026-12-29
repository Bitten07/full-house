// Saída de eventos da mesa usada pelos stores.
// Fica separado de sync.js (que importa os stores) para não criar import circular.
import { emit } from './socket';

/** Envia um evento pontual (token criado, documento removido, rolagem…). */
export function enviar(evento, dados) {
  emit(evento, dados);
}

// ── Envio agrupado ──────────────────────────────────────
// Arrastar um token dispara dezenas de mudanças por segundo: envia a primeira
// na hora e depois no máximo uma a cada `ms`, sempre com o valor mais recente.
const grupos = new Map();

export function enviarAgrupado(chave, evento, lerDados, ms = 60) {
  const g = grupos.get(chave);
  if (g) { g.pendente = true; return; }
  const dados = lerDados();
  if (dados) emit(evento, dados);
  const novo = { pendente: false };
  const tick = () => {
    if (!novo.pendente) { grupos.delete(chave); return; }
    novo.pendente = false;
    const atual = lerDados();
    if (atual) emit(evento, atual);
    novo.timer = setTimeout(tick, ms);
  };
  novo.timer = setTimeout(tick, ms);
  grupos.set(chave, novo);
}

// ── Estados inteiros (combate, grade, pastas) ───────────
// O store observa o próprio estado e chama enviarEstado a cada mudança.
// Quando a mudança veio do servidor, marcarRemoto registra o valor antes,
// e o envio seguinte é ignorado por ser igual: assim não há eco.
const ultimos = new Map();

export function marcarRemoto(evento, dados) {
  ultimos.set(evento, JSON.stringify(dados));
}

export function enviarEstado(evento, dados) {
  const json = JSON.stringify(dados);
  if (ultimos.get(evento) === json) return;
  ultimos.set(evento, json);
  emit(evento, dados);
}
