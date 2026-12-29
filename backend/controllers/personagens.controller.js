const supabase = require('../supabase');

// O mestre tem acesso a todas as fichas; jogadores só às próprias.
const ehMestre = (req) => req.usuario.role === 'mestre';

function restringirAoDono(query, req) {
    return ehMestre(req) ? query : query.eq('usuario_id', req.usuario.id);
}

// Junta { id, nome, usuario } do dono em cada ficha (consulta separada, sem depender de FK).
async function anexarDonos(personagens) {
    const ids = [...new Set(personagens.map((p) => p.usuario_id).filter(Boolean))];
    if (!ids.length) return personagens;
    const { data: donos } = await supabase.from('usuarios').select('id, nome, usuario').in('id', ids);
    const porId = Object.fromEntries((donos || []).map((u) => [u.id, u]));
    return personagens.map((p) => ({ ...p, dono: porId[p.usuario_id] || null }));
}

// POST /personagens
async function criar(req, res) {
    try {
        const { nome, sistema, dados } = req.body;
        const usuario_id = req.usuario.id; // vem do token, nunca do body

        if (!nome || !sistema) {
            return res.status(400).json({
                message: 'Nome e sistema são obrigatórios!'
            });
        }

        const { data, error } = await supabase
            .from('personagens')
            .insert({
                usuario_id,
                nome,
                sistema,
                dados: dados || {}
            })
            .select()
            .single();

        if (error) {
            return res.status(500).json({
                message: 'Erro ao criar personagem!',
                error
            });
        }

        return res.status(201).json({
            message: 'Personagem criado!',
            personagem: data
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Erro inesperado ao criar personagem!',
            error: error.message
        });
    }
}

// GET /personagens  (mestre: todas as fichas, com o dono de cada uma)
async function listar(req, res) {
    try {
        const query = supabase
            .from('personagens')
            .select('id, nome, sistema, usuario_id, created_at, updated_at')
            .order('created_at', { ascending: false });

        const { data, error } = await restringirAoDono(query, req);

        if (error) {
            return res.status(500).json({
                message: 'Erro ao listar personagens!',
                error
            });
        }

        return res.status(200).json({ personagens: await anexarDonos(data) });

    } catch (error) {
        return res.status(500).json({
            message: 'Erro inesperado ao listar personagens!',
            error: error.message
        });
    }
}

// GET /personagens/:id
async function buscarPorId(req, res) {
    try {
        const { id } = req.params;

        const query = supabase
            .from('personagens')
            .select()
            .eq('id', id);

        // segurança: jogador só vê a própria ficha
        const { data, error } = await restringirAoDono(query, req).single();

        if (error || !data) {
            return res.status(404).json({
                message: 'Personagem não encontrado!'
            });
        }

        const [personagem] = await anexarDonos([data]);
        return res.status(200).json({ personagem });

    } catch (error) {
        return res.status(500).json({
            message: 'Erro inesperado ao buscar personagem!',
            error: error.message
        });
    }
}

// PUT /personagens/:id
async function editar(req, res) {
    try {
        const { id } = req.params;
        const { nome, sistema, dados } = req.body;

        if (!nome && !sistema && !dados) {
            return res.status(400).json({
                message: 'Envie ao menos um campo para atualizar!'
            });
        }

        // Monta só os campos que foram enviados
        const atualizacoes = {};
        if (nome) atualizacoes.nome = nome;
        if (sistema) atualizacoes.sistema = sistema;
        if (dados) atualizacoes.dados = dados;
        atualizacoes.updated_at = new Date().toISOString();

        const query = supabase
            .from('personagens')
            .update(atualizacoes)
            .eq('id', id);

        // segurança: jogador só edita a própria ficha; o mestre edita qualquer uma
        const { data, error } = await restringirAoDono(query, req).select().single();

        if (error || !data) {
            return res.status(404).json({
                message: 'Personagem não encontrado ou sem permissão!'
            });
        }

        return res.status(200).json({
            message: 'Personagem atualizado!',
            personagem: data
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Erro inesperado ao editar personagem!',
            error: error.message
        });
    }
}

// DELETE /personagens/:id
async function deletar(req, res) {
    try {
        const { id } = req.params;

        const query = supabase
            .from('personagens')
            .delete()
            .eq('id', id);

        // segurança: jogador só apaga a própria ficha; o mestre apaga qualquer uma
        const { data, error } = await restringirAoDono(query, req).select().single();

        if (error || !data) {
            return res.status(404).json({
                message: 'Personagem não encontrado ou sem permissão!'
            });
        }

        return res.status(200).json({
            message: 'Personagem deletado!'
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Erro inesperado ao deletar personagem!',
            error: error.message
        });
    }
}

module.exports = { criar, listar, buscarPorId, editar, deletar };