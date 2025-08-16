const express = require('express');
const router = express.Router();
const db = require('../db');

// Função para gerar slug
function gerarSlug(nome) {
    return nome
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^\w\s-]/g, '') // Remove caracteres especiais
        .replace(/\s+/g, '-') // Substitui espaços por hífen
        .replace(/--+/g, '-') // Remove hífens duplicados
        .trim(); // Remove espaços no início e fim
}

// Middleware para validar loja_id
function validarLojaId(req, res, next) {
    const lojaId = req.params.loja_id || req.body.loja_id || req.query.loja_id;
    
    if (!lojaId) {
        return res.status(400).json({ error: 'loja_id é obrigatório' });
    }
    
    // Adicionar loja_id ao request para uso nas rotas
    req.loja_id = parseInt(lojaId);
    next();
}

// Middleware para verificar se a loja existe e está ativa
async function verificarLoja(req, res, next) {
    try {
        const [rows] = await db.query('SELECT id, fantasia, ativo FROM loja WHERE id = ?', [req.loja_id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Loja não encontrada' });
        }
        
        if (!rows[0].ativo) {
            return res.status(403).json({ error: 'Loja inativa' });
        }
        
        req.loja = rows[0];
        next();
    } catch (error) {
        console.error('Erro ao verificar loja:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
}

// Rota padrão para listar categorias da primeira loja ativa (compatibilidade)
router.get('/', async (req, res) => {
    try {
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        
        // Buscar categorias da loja
        const [categorias] = await db.query(`
            SELECT 
                id,
                nome,
                descricao,
                slug,
                status,
                loja_id
            FROM categorias 
            WHERE loja_id = ?
            ORDER BY nome ASC
        `, [lojaId]);
        
        res.json(categorias);
    } catch (error) {
        console.error('Erro ao listar categorias:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});



// Listar categorias de uma loja específica com contagem de produtos
router.get('/loja/:loja_id/com-produtos', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, COUNT(p.produto_id) as produto_count, l.fantasia as loja_nome
            FROM categorias c
            LEFT JOIN produtos p ON c.id = p.categoria_id AND p.loja_id = c.loja_id
            INNER JOIN loja l ON c.loja_id = l.id
            WHERE c.loja_id = ?
            GROUP BY c.id
            ORDER BY c.nome
        `, [req.loja_id]);
        
        res.json({
            categorias: rows,
            loja: req.loja
        });
    } catch (error) {
        console.error('Erro ao listar categorias com contagem:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar categorias de uma loja específica
router.get('/loja/:loja_id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, l.fantasia as loja_nome
            FROM categorias c
            INNER JOIN loja l ON c.loja_id = l.id
            WHERE c.loja_id = ?
            ORDER BY c.id DESC
        `, [req.loja_id]);
        
        res.json({
            categorias: rows,
            loja: req.loja
        });
    } catch (error) {
        console.error('Erro ao listar categorias:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Obter uma categoria específica de uma loja
router.get('/loja/:loja_id/:id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, l.fantasia as loja_nome
            FROM categorias c
            INNER JOIN loja l ON c.loja_id = l.id
            WHERE c.id = ? AND c.loja_id = ?
        `, [req.params.id, req.loja_id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada nesta loja' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao obter categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Criar nova categoria em uma loja específica
router.post('/loja/:loja_id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const { nome } = req.body;
        
        // Validação
        if (!nome || nome.trim().length === 0) {
            return res.status(400).json({ error: 'Nome da categoria é obrigatório' });
        }
        
        const nomeFormatado = nome.trim();
        const slug = gerarSlug(nomeFormatado);
        
        // Verificar se já existe uma categoria com este nome nesta loja
        const [existing] = await db.query(
            'SELECT id FROM categorias WHERE nome = ? AND loja_id = ?', 
            [nomeFormatado, req.loja_id]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este nome nesta loja' });
        }
        
        // Verificar se já existe uma categoria com este slug nesta loja
        const [existingSlug] = await db.query(
            'SELECT id FROM categorias WHERE slug = ? AND loja_id = ?', 
            [slug, req.loja_id]
        );
        
        if (existingSlug.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este identificador nesta loja' });
        }
        
        const [result] = await db.query(
            'INSERT INTO categorias (nome, slug, loja_id) VALUES (?, ?, ?)',
            [nomeFormatado, slug, req.loja_id]
        );
        
        // Buscar a categoria criada
        const [newCategory] = await db.query(`
            SELECT c.*, l.fantasia as loja_nome
            FROM categorias c
            INNER JOIN loja l ON c.loja_id = l.id
            WHERE c.id = ?
        `, [result.insertId]);
        
        res.status(201).json(newCategory[0]);
    } catch (error) {
        console.error('Erro ao criar categoria:', error);
        
        // Tratar erro de constraint de nome único
        if (error.code === 'ER_DUP_ENTRY') {
            if (error.message.includes('uk_categoria_nome_loja')) {
                return res.status(400).json({ error: 'Já existe uma categoria com este nome nesta loja' });
            }
            if (error.message.includes('uk_categoria_slug_loja')) {
                return res.status(400).json({ error: 'Já existe uma categoria com este identificador nesta loja' });
            }
        }
        
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar categoria de uma loja específica
router.put('/loja/:loja_id/:id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const { nome } = req.body;
        
        // Verificar se a categoria existe nesta loja
        const [existingCategory] = await db.query(
            'SELECT id, nome FROM categorias WHERE id = ? AND loja_id = ?', 
            [req.params.id, req.loja_id]
        );
        
        if (existingCategory.length === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada nesta loja' });
        }
        
        // Validação
        if (!nome || nome.trim().length === 0) {
            return res.status(400).json({ error: 'Nome da categoria é obrigatório' });
        }
        
        const nomeFormatado = nome.trim();
        const slug = gerarSlug(nomeFormatado);
        
        // Verificar se já existe outra categoria com este nome nesta loja
        const [existing] = await db.query(
            'SELECT id FROM categorias WHERE nome = ? AND loja_id = ? AND id != ?', 
            [nomeFormatado, req.loja_id, req.params.id]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este nome nesta loja' });
        }
        
        // Verificar se já existe outra categoria com este slug nesta loja
        const [existingSlug] = await db.query(
            'SELECT id FROM categorias WHERE slug = ? AND loja_id = ? AND id != ?', 
            [slug, req.loja_id, req.params.id]
        );
        
        if (existingSlug.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este identificador nesta loja' });
        }
        
        await db.query(
            'UPDATE categorias SET nome = ?, slug = ? WHERE id = ? AND loja_id = ?',
            [nomeFormatado, slug, req.params.id, req.loja_id]
        );
        
        // Buscar a categoria atualizada
        const [updatedCategory] = await db.query(`
            SELECT c.*, l.fantasia as loja_nome
            FROM categorias c
            INNER JOIN loja l ON c.loja_id = l.id
            WHERE c.id = ? AND c.loja_id = ?
        `, [req.params.id, req.loja_id]);
        
        res.json(updatedCategory[0]);
    } catch (error) {
        console.error('Erro ao atualizar categoria:', error);
        
        // Tratar erro de constraint de nome único
        if (error.code === 'ER_DUP_ENTRY') {
            if (error.message.includes('uk_categoria_nome_loja')) {
                return res.status(400).json({ error: 'Já existe uma categoria com este nome nesta loja' });
            }
            if (error.message.includes('uk_categoria_slug_loja')) {
                return res.status(400).json({ error: 'Já existe uma categoria com este identificador nesta loja' });
            }
        }
        
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Excluir categoria de uma loja específica
router.delete('/loja/:loja_id/:id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        // Verificar se existem produtos nesta categoria
        const [produtos] = await db.query(
            'SELECT COUNT(*) as count FROM produtos WHERE categoria_id = ? AND loja_id = ?', 
            [req.params.id, req.loja_id]
        );
        
        if (produtos[0].count > 0) {
            return res.status(400).json({ 
                error: `Não é possível excluir a categoria. Existem ${produtos[0].count} produto(s) associado(s) a ela.` 
            });
        }
        
        const [result] = await db.query(
            'DELETE FROM categorias WHERE id = ? AND loja_id = ?', 
            [req.params.id, req.loja_id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada nesta loja' });
        }
        
        res.json({ message: 'Categoria excluída com sucesso' });
    } catch (error) {
        console.error('Erro ao excluir categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Rota para obter estatísticas de uma categoria específica
router.get('/loja/:loja_id/:id/estatisticas', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const [categoria] = await db.query(`
            SELECT c.*, l.fantasia as loja_nome
            FROM categorias c
            INNER JOIN loja l ON c.loja_id = l.id
            WHERE c.id = ? AND c.loja_id = ?
        `, [req.params.id, req.loja_id]);
        
        if (categoria.length === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada nesta loja' });
        }
        
        const [estatisticas] = await db.query(`
            SELECT 
                COUNT(*) as total_produtos,
                SUM(estoque) as total_estoque,
                AVG(preco) as preco_medio,
                MIN(preco) as menor_preco,
                MAX(preco) as maior_preco
            FROM produtos 
            WHERE categoria_id = ? AND loja_id = ?
        `, [req.params.id, req.loja_id]);
        
        res.json({
            categoria: categoria[0],
            estatisticas: estatisticas[0]
        });
    } catch (error) {
        console.error('Erro ao obter estatísticas da categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Rota de compatibilidade para listar categorias com contagem de produtos da primeira loja ativa
router.get('/com-produtos', async (req, res) => {
    try {
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        
        // Buscar categorias com contagem de produtos
        const [rows] = await db.query(`
            SELECT c.*, COUNT(p.produto_id) as produto_count
            FROM categorias c
            LEFT JOIN produtos p ON c.id = p.categoria_id AND p.loja_id = c.loja_id
            WHERE c.loja_id = ?
            GROUP BY c.id
            ORDER BY c.nome
        `, [lojaId]);
        
        res.json(rows);
    } catch (error) {
        console.error('Erro ao listar categorias com contagem:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Rota de compatibilidade para criar categoria na primeira loja ativa
router.post('/', async (req, res) => {
    try {
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        const { name, nome } = req.body;
        const nomeCategoria = name || nome;
        
        // Validação
        if (!nomeCategoria || nomeCategoria.trim().length === 0) {
            return res.status(400).json({ error: 'Nome da categoria é obrigatório' });
        }
        
        const nomeFormatado = nomeCategoria.trim();
        const slug = gerarSlug(nomeFormatado);
        
        // Verificar se já existe uma categoria com este nome nesta loja
        const [existing] = await db.query(
            'SELECT id FROM categorias WHERE nome = ? AND loja_id = ?', 
            [nomeFormatado, lojaId]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este nome' });
        }
        
        const [result] = await db.query(
            'INSERT INTO categorias (nome, slug, loja_id) VALUES (?, ?, ?)',
            [nomeFormatado, slug, lojaId]
        );
        
        // Buscar a categoria criada
        const [newCategory] = await db.query(`
            SELECT 
                id,
                nome,
                descricao,
                slug,
                status,
                loja_id
            FROM categorias 
            WHERE id = ?
        `, [result.insertId]);
        
        res.status(201).json(newCategory[0]);
    } catch (error) {
        console.error('Erro ao criar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Rota de compatibilidade para atualizar categoria na primeira loja ativa
router.put('/:id', async (req, res) => {
    try {
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        const { name, nome } = req.body;
        const nomeCategoria = name || nome;
        
        // Verificar se a categoria existe nesta loja
        const [existingCategory] = await db.query(
            'SELECT id, nome FROM categorias WHERE id = ? AND loja_id = ?', 
            [req.params.id, lojaId]
        );
        
        if (existingCategory.length === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }
        
        // Validação
        if (!nomeCategoria || nomeCategoria.trim().length === 0) {
            return res.status(400).json({ error: 'Nome da categoria é obrigatório' });
        }
        
        const nomeFormatado = nomeCategoria.trim();
        const slug = gerarSlug(nomeFormatado);
        
        // Verificar se já existe outra categoria com este nome nesta loja
        const [existing] = await db.query(
            'SELECT id FROM categorias WHERE nome = ? AND loja_id = ? AND id != ?', 
            [nomeFormatado, lojaId, req.params.id]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este nome' });
        }
        
        await db.query(
            'UPDATE categorias SET nome = ?, slug = ? WHERE id = ? AND loja_id = ?',
            [nomeFormatado, slug, req.params.id, lojaId]
        );
        
        // Buscar a categoria atualizada
        const [updatedCategory] = await db.query(`
            SELECT 
                id,
                nome,
                descricao,
                slug,
                status,
                loja_id
            FROM categorias 
            WHERE id = ? AND loja_id = ?
        `, [req.params.id, lojaId]);
        
        res.json(updatedCategory[0]);
    } catch (error) {
        console.error('Erro ao atualizar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Rota de compatibilidade para buscar categoria específica na primeira loja ativa
router.get('/:id', async (req, res) => {
    try {
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        
        const [rows] = await db.query(`
            SELECT 
                id,
                nome,
                descricao,
                slug,
                status,
                loja_id
            FROM categorias 
            WHERE id = ? AND loja_id = ?
        `, [req.params.id, lojaId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao obter categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Rota de compatibilidade para excluir categoria na primeira loja ativa
router.delete('/:id', async (req, res) => {
    try {
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        
        // Verificar se existem produtos nesta categoria
        const [produtos] = await db.query(
            'SELECT COUNT(*) as count FROM produtos WHERE categoria_id = ? AND loja_id = ?', 
            [req.params.id, lojaId]
        );
        
        if (produtos[0].count > 0) {
            return res.status(400).json({ 
                error: `Não é possível excluir a categoria. Existem ${produtos[0].count} produto(s) associado(s) a ela.` 
            });
        }
        
        const [result] = await db.query(
            'DELETE FROM categorias WHERE id = ? AND loja_id = ?', 
            [req.params.id, lojaId]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }
        
        res.json({ message: 'Categoria excluída com sucesso' });
    } catch (error) {
        console.error('Erro ao excluir categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;