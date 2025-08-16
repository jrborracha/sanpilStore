const express = require('express');
const router = express.Router();
const db = require('../db');

// Rotas para Categorias
router.get('/api/categorias', async (req, res) => {
    try {
        const categorias = await db.query('SELECT * FROM categorias');
        res.json(categorias);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar categorias' });
    }
});

router.post('/api/categorias', async (req, res) => {
    try {
        const { nome, descricao } = req.body;
        const result = await db.query(
            'INSERT INTO categorias (nome, descricao) VALUES (?, ?)',
            [nome, descricao]
        );
        // Buscar a categoria recém-criada para retornar todos os campos
        const [categoria] = await db.query('SELECT * FROM categorias WHERE id = ?', [result.insertId]);
        res.json(categoria[0]);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao criar categoria' });
    }
});

router.put('/api/categorias/:id', async (req, res) => {
    try {
        const { nome, descricao } = req.body;
        await db.query(
            'UPDATE categorias SET nome = ?, descricao = ? WHERE id = ?',
            [nome, descricao, req.params.id]
        );
        res.json({ message: 'Categoria atualizada com sucesso' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao atualizar categoria' });
    }
});

router.delete('/api/categorias/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);
        res.json({ message: 'Categoria excluída com sucesso' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao excluir categoria' });
    }
});

// Rotas para Produtos
router.get('/api/produtos', async (req, res) => {
    try {
        const produtos = await db.query(`
            SELECT p.*, c.nome as categoria_nome 
            FROM produtos p 
            LEFT JOIN categorias c ON p.categoria_id = c.id
        `);
        res.json(produtos);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar produtos' });
    }
});

router.post('/api/produtos', async (req, res) => {
    try {
        console.log('⚠️ ROTA ADMIN.JS SENDO USADA - Esta rota está obsoleta!');
        res.status(404).json({ error: 'Esta rota não deve ser usada. Use /api/produtos diretamente.' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao criar produto' });
    }
});

router.put('/api/produtos/:id', async (req, res) => {
    try {
        const { nome, descricao, preco, categoria_id, quantidade_estoque, imagem } = req.body;
        await db.query(
            'UPDATE produtos SET nome = ?, descricao = ?, preco = ?, categoria_id = ?, quantidade_estoque = ?, imagem = ? WHERE id = ?',
            [nome, descricao, preco, categoria_id, quantidade_estoque, imagem, req.params.id]
        );
        res.json({ message: 'Produto atualizado com sucesso' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao atualizar produto' });
    }
});

router.delete('/api/produtos/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM produtos WHERE id = ?', [req.params.id]);
        res.json({ message: 'Produto excluído com sucesso' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao excluir produto' });
    }
});

module.exports = router; 