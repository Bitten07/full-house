// Sincronização da mesa em tempo real.
// Os stores enviam as próprias mudanças (services/remote.js); aqui ficam os
// eventos que chegam do servidor e são aplicados nos stores sem reenviar.
import { reactive } from 'vue';
import { connect, emit } from './socket';
import { useMap } from '@/stores/map';
import { useCombat } from '@/stores/combat';
import { useDocs } from '@/stores/docs';
import { useRolls } from '@/stores/rolls';
import { useCharacters } from '@/stores/characters';
import { useSession } from '@/stores/session';

/** Quem está na mesa agora: [{ id, nome, role, avatar }]. */
export const mesa = reactive({ presentes: [] });

export function iniciarSync() {
  const session = useSession();
  const user = session.state.user;
  const socket = connect({ avatar: user?.avatar || null });
  if (socket.__mesaSync) return; // handlers já registrados nesta conexão
  socket.__mesaSync = true;

  const map = useMap();
  const combat = useCombat();
  const docs = useDocs();
  const rolls = useRolls();
  const chars = useCharacters();

  socket.on('mesa:estado', (estado) => {
    rolls.remoto.historico(estado.rolagens);
    if (!estado.iniciado) {
      // Servidor recém-iniciado: o mestre carrega a mesa que tem salva aqui.
      // Jogadores mantêm o que já tinham até o mestre chegar.
      if (session.isMaster.value) {
        emit('mesa:carregar', { mapa: map.remoto.exportar(), combate: combat.remoto.exportar(), ...docs.remoto.exportar() });
      }
      return;
    }
    map.remoto.mapa(estado.mapa);
    combat.remoto.estado(estado.combate);
    docs.remoto.tudo(estado.docs, estado.pastas);
  });

  socket.on('mesa:presenca', (lista) => { mesa.presentes = lista; });

  socket.on('mapa:imagem', (dados) => map.remoto.imagem(dados));
  socket.on('mapa:grade', (grid) => map.remoto.grade(grid));
  socket.on('token:salvo', (token) => map.remoto.token(token));
  socket.on('token:removido', (id) => map.remoto.removido(id));

  socket.on('combate:estado', (c) => combat.remoto.estado(c));

  socket.on('doc:salvo', (doc) => docs.remoto.doc(doc));
  socket.on('doc:removido', (id) => docs.remoto.removido(id));
  socket.on('pastas:estado', (pastas) => docs.remoto.pastas(pastas));

  socket.on('rolagem', (entry) => rolls.remoto.rolagem(entry));
  socket.on('rolagens:limpas', () => rolls.remoto.limpas());

  socket.on('ficha:salva', ({ id }) => chars.recarregar(id));

  socket.on('disconnect', () => { mesa.presentes = []; });
}
