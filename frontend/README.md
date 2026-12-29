# Full House: frontend

Mesa de RPG em Vue 3 + Vite.

## Rodar

```sh
cd frontend
npm install
cp .env.example .env    # VITE_API_URL aponta para o backend (padrão http://localhost:3000)
npm run dev             # http://localhost:5173
npm run build           # gera dist/
```

## Estrutura

```
src/
  views/          LoginView (entrar, criar conta, visitante) · TableView (a mesa)
  components/
    table/        MapStage, TokenDialog, TokenList, DiceTray, RollLog, RollSpotlight, CombatTracker
    sheet/        CharacterSheets (lista + editor), SheetT20, SheetOP, SheetSaga, PortraitPicker
    docs/         DocsLibrary
    ui/           BaseDialog, DieShape
  stores/         session, rolls, combat, map, docs, characters (módulos reativos, sem Pinia)
  lib/            dice, storage, conditions, systems/ (regras de T20, Ordem Paranormal e Saga)
  services/       api (REST do backend), socket (socket.io)
```

## Permissões

- **Mestre** (`role: 'mestre'`): carrega mapa, cria e move tokens, controla o combate, cria documentos e decide quais os jogadores veem.
- **Jogador**: vê o mapa e o combate, rola dados, edita as próprias fichas e lê os documentos compartilhados.
- **Visitante**: entra sem conta; tudo fica salvo só no navegador.

## Dados

- Fichas de quem tem conta vão para `/personagens` no backend. Se o servidor estiver fora, a ficha fica no navegador.
- Mapa, tokens, combate, rolagens e documentos ficam no `localStorage`. As chaves do frontend antigo (`rpgTracker`, `rpgDocs`, `rpgPastas`, `fichaT20`) continuam sendo lidas, então quem já usava não perde nada.
- Token recusado pelo backend (401/403) encerra a sessão e volta ao login com aviso.
- Fichas guardadas no navegador ganham um botão para enviá-las à conta (`POST /personagens`).
- Imagens (avatar do cadastro e retrato da ficha) são reduzidas para 256 px antes de sair do navegador, para caber no limite padrão de 100 KB do `express.json()`.

## Tempo real

A mesa é sincronizada por Socket.IO (`backend/socket/mesa.socket.js`), autenticado com o mesmo JWT da API.

- **Saída:** os stores emitem as próprias mudanças por `services/remote.js` (tokens, imagem e grade do mapa, combate, documentos, pastas, rolagens).
- **Entrada:** `services/sync.js` recebe os eventos e aplica nos stores sem reenviar (sem eco).
- **Permissões no servidor:** só o mestre altera mapa, combate e documentos. O jogador rola dados e move o token do próprio personagem (`token.donoId`). Documentos "só o mestre" nunca são enviados a jogadores.
- **Estado em memória:** o servidor guarda a mesa enquanto estiver ligado. Ao reiniciar, o primeiro mestre que conectar envia a cópia salva no navegador dele (`mesa:carregar`).
- **Fichas:** continuam sendo salvas pela API. O socket só avisa (`ficha:salva`) quem estiver com a mesma ficha aberta, que recarrega se não tiver edição pendente.

| Evento | Quem envia | O que faz |
|---|---|---|
| `mesa:estado` | servidor | estado completo ao conectar (docs filtrados para jogadores) |
| `mesa:presenca` | servidor | lista de quem está conectado |
| `mesa:carregar` | mestre | carrega a mesa quando o servidor está vazio |
| `mapa:imagem`, `mapa:grade` | mestre | imagem e grade do mapa |
| `token:salvar` / `token:remover` | mestre (jogador: só mover o próprio) | tokens |
| `combate:estado` | mestre | ordem de iniciativa inteira |
| `doc:salvar` / `doc:remover`, `pastas:estado` | mestre | documentos e pastas |
| `rolagem`, `rolagens:limpar` | todos / mestre | registro de rolagens (autor vem do token) |
| `ficha:salva` | todos | aviso de ficha salva na API |
