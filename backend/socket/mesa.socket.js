const jwt = require('jsonwebtoken');

// Mesa única em tempo real. O estado fica em memória: se o servidor reiniciar,
// o primeiro mestre que conectar envia de volta a cópia que tem no navegador.
//
// Permissões:
//  - mestre: altera tudo (mapa, tokens, combate, documentos, pastas, limpar rolagens)
//  - jogador: rola dados e move os tokens dos próprios personagens (token.donoId)
//  - documentos com visibility 'mestre' nunca são enviados a jogadores

const SALA = 'mesa';
const LIMITE_ROLAGENS = 150;

const estado = {
    iniciado: false,
    mapa: { image: null, width: 0, height: 0, grid: { type: 'square', size: 60, opacity: 0.2 }, tokens: [] },
    combate: { combatentes: [], rodada: 1, turno: -1, customConds: [] },
    docs: [],
    pastas: null,
    rolagens: [],
};

const presentes = new Map(); // socket.id -> { id, nome, role, avatar }

const ehMestre = (socket) => socket.usuario?.role === 'mestre';
const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const docsVisiveis = (socket) => (ehMestre(socket) ? estado.docs : estado.docs.filter((d) => d.visibility === 'todos'));

function snapshot(socket) {
    return {
        iniciado: estado.iniciado,
        mapa: estado.mapa,
        combate: estado.combate,
        docs: docsVisiveis(socket),
        pastas: estado.pastas,
        rolagens: estado.rolagens,
    };
}

function listaPresentes() {
    // Uma entrada por usuário, mesmo com várias abas abertas.
    const unicos = new Map();
    for (const u of presentes.values()) unicos.set(u.id, u);
    return [...unicos.values()];
}

function RegisterMesaEvent(io) {
    const socketsDaSala = () => [...io.of('/').sockets.values()].filter((s) => s.rooms.has(SALA));

    function enviarEstadoParaTodos() {
        for (const s of socketsDaSala()) s.emit('mesa:estado', snapshot(s));
    }

    function emitirPresenca() {
        io.to(SALA).emit('mesa:presenca', listaPresentes());
    }

    // Documento: mestres recebem sempre; jogadores só se estiver compartilhado.
    function emitirDoc(origem, doc) {
        for (const s of socketsDaSala()) {
            if (s.id === origem.id) continue;
            if (ehMestre(s) || doc.visibility === 'todos') s.emit('doc:salvo', doc);
            else s.emit('doc:removido', doc.id);
        }
    }

    // Só entra quem tem token válido (o mesmo JWT da API).
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        try {
            socket.usuario = jwt.verify(token, process.env.JWT_SECRET);
            next();
        } catch {
            next(new Error('nao_autorizado'));
        }
    });

    io.on('connection', (socket) => {
        const { id, nome, role } = socket.usuario;
        console.log(`Usuário conectado: ${nome} (${role}) ${socket.id}`);

        socket.join(SALA);
        presentes.set(socket.id, { id, nome, role, avatar: socket.handshake.auth?.avatar || null });
        socket.emit('mesa:estado', snapshot(socket));
        emitirPresenca();

        // Só para mestres: as ações abaixo ignoram jogadores em silêncio.
        const doMestre = (handler) => (...args) => { if (ehMestre(socket)) handler(...args); };

        // Primeiro mestre depois de o servidor subir: carrega a mesa que ele tem salva.
        socket.on('mesa:carregar', doMestre((dados) => {
            if (estado.iniciado || !ehObjeto(dados)) return;
            if (ehObjeto(dados.mapa)) estado.mapa = { ...estado.mapa, ...dados.mapa, tokens: Array.isArray(dados.mapa.tokens) ? dados.mapa.tokens : [] };
            if (ehObjeto(dados.combate)) estado.combate = { ...estado.combate, ...dados.combate };
            if (Array.isArray(dados.docs)) estado.docs = dados.docs;
            if (Array.isArray(dados.pastas)) estado.pastas = dados.pastas;
            estado.iniciado = true;
            enviarEstadoParaTodos();
        }));

        // ── Mapa ──────────────────────────────────────────
        socket.on('mapa:imagem', doMestre((dados) => {
            if (!ehObjeto(dados)) return;
            const { image = null, width = 0, height = 0 } = dados;
            estado.mapa = { ...estado.mapa, image, width, height };
            estado.iniciado = true;
            socket.to(SALA).emit('mapa:imagem', { image, width, height });
        }));

        socket.on('mapa:grade', doMestre((grid) => {
            if (!ehObjeto(grid)) return;
            estado.mapa.grid = grid;
            socket.to(SALA).emit('mapa:grade', grid);
        }));

        socket.on('token:salvar', (token) => {
            if (!ehObjeto(token) || !token.id) return;
            const tokens = estado.mapa.tokens;
            const i = tokens.findIndex((t) => t.id === token.id);
            let salvo;
            if (ehMestre(socket)) {
                salvo = i >= 0 ? { ...tokens[i], ...token } : token;
            } else {
                // Jogador: só move token existente do próprio personagem.
                if (i < 0 || tokens[i].donoId !== id) return;
                salvo = { ...tokens[i], x: Number(token.x) || 0, y: Number(token.y) || 0 };
            }
            if (i >= 0) tokens[i] = salvo; else tokens.push(salvo);
            socket.to(SALA).emit('token:salvo', salvo);
        });

        socket.on('token:remover', doMestre((tokenId) => {
            estado.mapa.tokens = estado.mapa.tokens.filter((t) => t.id !== tokenId);
            socket.to(SALA).emit('token:removido', tokenId);
        }));

        // ── Combate ───────────────────────────────────────
        socket.on('combate:estado', doMestre((combate) => {
            if (!ehObjeto(combate)) return;
            estado.combate = combate;
            socket.to(SALA).emit('combate:estado', combate);
        }));

        // ── Documentos ────────────────────────────────────
        socket.on('doc:salvar', doMestre((doc) => {
            if (!ehObjeto(doc) || !doc.id) return;
            const i = estado.docs.findIndex((d) => d.id === doc.id);
            if (i >= 0) estado.docs[i] = doc; else estado.docs.unshift(doc);
            emitirDoc(socket, doc);
        }));

        socket.on('doc:remover', doMestre((docId) => {
            estado.docs = estado.docs.filter((d) => d.id !== docId);
            socket.to(SALA).emit('doc:removido', docId);
        }));

        socket.on('pastas:estado', doMestre((pastas) => {
            if (!Array.isArray(pastas)) return;
            estado.pastas = pastas;
            socket.to(SALA).emit('pastas:estado', pastas);
        }));

        // ── Rolagens ──────────────────────────────────────
        socket.on('rolagem', (entrada) => {
            if (!ehObjeto(entrada) || !entrada.id) return;
            const rolagem = { ...entrada, author: nome }; // autor vem do token, não do cliente
            estado.rolagens.push(rolagem);
            if (estado.rolagens.length > LIMITE_ROLAGENS) estado.rolagens.splice(0, estado.rolagens.length - LIMITE_ROLAGENS);
            socket.to(SALA).emit('rolagem', rolagem);
        });

        socket.on('rolagens:limpar', doMestre(() => {
            estado.rolagens = [];
            socket.to(SALA).emit('rolagens:limpas');
        }));

        // ── Fichas ────────────────────────────────────────
        // A ficha é salva pela API; aqui só avisamos quem estiver com ela aberta.
        socket.on('ficha:salva', (dados) => {
            if (!ehObjeto(dados) || !dados.id) return;
            socket.to(SALA).emit('ficha:salva', { id: dados.id, por: nome });
        });

        socket.on('disconnect', () => {
            console.log(`Usuário desconectado: ${nome} ${socket.id}`);
            presentes.delete(socket.id);
            emitirPresenca();
        });
    });
}

module.exports = RegisterMesaEvent;
