const express = require('express');
const router = express.Router();
const db = require('../db');

// Listar todas as lojas
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM lojas');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar lojas' });
    }
});

// Buscar uma loja por ID
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM lojas WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Loja não encontrada' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar loja' });
    }
});

// Criar loja
router.post('/', async (req, res) => {
    try {
        console.log('Recebido POST /api/lojas:', req.body);
        const { nome, logomarca } = req.body;
        if (!nome) {
            console.log('Nome não informado');
            return res.status(400).json({ error: 'Nome é obrigatório' });
        }
        const [result] = await db.query('INSERT INTO lojas (nome, logomarca) VALUES (?, ?)', [nome, logomarca || null]);
        console.log('Loja inserida, ID:', result.insertId);
        res.status(201).json({ id: result.insertId, nome, logomarca });
    } catch (error) {
        console.error('Erro ao criar loja:', error);
        res.status(500).json({ error: 'Erro ao criar loja' });
    }
});

// Editar loja
router.put('/:id', async (req, res) => {
    try {
        const { nome, logomarca } = req.body;
        if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
        const [result] = await db.query('UPDATE lojas SET nome = ?, logomarca = ? WHERE id = ?', [nome, logomarca || null, req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Loja não encontrada' });
        res.json({ id: req.params.id, nome, logomarca });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao editar loja' });
    }
});

// Excluir loja
router.delete('/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM lojas WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Loja não encontrada' });
        res.status(204).end();
    } catch (error) {
        res.status(500).json({ error: 'Erro ao excluir loja' });
    }
});

module.exports = router; 