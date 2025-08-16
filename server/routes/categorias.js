const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Função para gerar slug (idêntica à função usada nos produtos)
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

// Listar categorias com contagem de produtos
router.get('/com-produtos', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, COUNT(p.produto_id) as produto_count 
            FROM categorias c
            LEFT JOIN produtos p ON c.id = p.categoria_id
            GROUP BY c.id
            ORDER BY c.nome
        `);
        res.json(rows);
    } catch (error) {
        console.error('Erro ao listar categorias com contagem:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar categorias
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM categorias ORDER BY id DESC');
        res.json(rows);
    } catch (error) {
        console.error('Erro ao listar categorias:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Obter uma categoria específica
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM categorias WHERE id = ?', [req.params.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao obter categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Criar categoria
router.post('/', async (req, res) => {
    try {
        console.log('🔄 Recebida requisição POST para criar categoria:', req.body);
        
        const { nome, name, slug: slugFornecido } = req.body;
        
        // Aceitar tanto 'nome' quanto 'name' para compatibilidade
        const nomeCategoria = nome || name;
        
        if (!nomeCategoria) {
            console.log('❌ Nome da categoria não fornecido');
            return res.status(400).json({ error: 'Nome da categoria é obrigatório' });
        }

        // Usar o slug fornecido ou gerar um novo
        const slug = slugFornecido || gerarSlug(nomeCategoria);
        
        console.log('📝 Criando categoria:', { nome: nomeCategoria, slug });
        
        // Verificar se já existe categoria com mesmo slug
        const [existente] = await db.query(
            'SELECT id FROM categorias WHERE slug = ?', 
            [slug]
        );

        if (existente.length > 0) {
            console.log('❌ Categoria já existe com slug:', slug);
            return res.status(400).json({ 
                error: 'Já existe uma categoria com este nome' 
            });
        }
        
        const [result] = await db.query(
            'INSERT INTO categorias (nome, slug) VALUES (?, ?)',
            [nomeCategoria, slug]
        );
        
        console.log('✅ Categoria criada com ID:', result.insertId);
        
        // Buscar a categoria recém-criada para retornar dados completos
        const [categoria] = await db.query(
            'SELECT * FROM categorias WHERE id = ?',
            [result.insertId]
        );
        
        console.log('📤 Retornando categoria:', categoria[0]);
        res.status(201).json(categoria[0]);
    } catch (error) {
        console.error('❌ Erro ao criar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar categoria
router.put('/:id', async (req, res) => {
    try {
        console.log('🔄 Recebida requisição PUT para categoria:', req.params.id, req.body);
        
        const { nome, name, slug: slugFornecido } = req.body;
        const { id } = req.params;
        
        // Aceitar tanto 'nome' quanto 'name' para compatibilidade
        const nomeCategoria = nome || name;
        
        if (!nomeCategoria) {
            console.log('❌ Nome da categoria não fornecido para atualização');
            return res.status(400).json({ error: 'Nome da categoria é obrigatório' });
        }

        // Usar o slug fornecido ou gerar um novo
        const slug = slugFornecido || gerarSlug(nomeCategoria);
        
        console.log('📝 Atualizando categoria:', { id, nome: nomeCategoria, slug });
        
        // Verificar se já existe outra categoria com o mesmo slug
        const [existente] = await db.query(
            'SELECT id FROM categorias WHERE slug = ? AND id != ?', 
            [slug, id]
        );

        if (existente.length > 0) {
            console.log('❌ Outra categoria já existe com slug:', slug);
            return res.status(400).json({ 
                error: 'Já existe outra categoria com este nome' 
            });
        }
        
        const [result] = await db.query(
            'UPDATE categorias SET nome = ?, slug = ? WHERE id = ?',
            [nomeCategoria, slug, id]
        );
        
        if (result.affectedRows === 0) {
            console.log('❌ Categoria não encontrada para atualização:', id);
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }
        
        console.log('✅ Categoria atualizada com sucesso');
        
        // Buscar a categoria atualizada para retornar dados completos
        const [categoria] = await db.query(
            'SELECT * FROM categorias WHERE id = ?',
            [id]
        );
        
        console.log('📤 Retornando categoria atualizada:', categoria[0]);
        res.json(categoria[0]);
    } catch (error) {
        console.error('❌ Erro ao atualizar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Deletar categoria
router.delete('/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }
        
        res.status(204).end();
    } catch (error) {
        console.error('Erro ao deletar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;