const express = require('express');
const router = express.Router();
const db = require('../db');

// Listar todas as lojas
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM loja WHERE ativo = TRUE');
        res.json(rows);
    } catch (error) {
        console.error('Erro ao buscar lojas:', error);
        res.status(500).json({ error: 'Erro ao buscar lojas' });
    }
});

// Buscar uma loja por ID
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM loja WHERE id = ? AND ativo = TRUE', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Loja não encontrada' });
        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao buscar loja:', error);
        res.status(500).json({ error: 'Erro ao buscar loja' });
    }
});

// Criar loja
router.post('/', async (req, res) => {
    try {
        console.log('Recebido POST /api/lojas:', req.body);
        const { razao_social, fantasia, cnpj, inscricao_estadual, logomarca, email } = req.body;
        
        // Validações obrigatórias
        if (!razao_social) {
            return res.status(400).json({ error: 'Razão social é obrigatória' });
        }
        if (!fantasia) {
            return res.status(400).json({ error: 'Nome fantasia é obrigatório' });
        }
        if (!cnpj) {
            return res.status(400).json({ error: 'CNPJ é obrigatório' });
        }
        if (!email) {
            return res.status(400).json({ error: 'Email é obrigatório' });
        }
        
        const [result] = await db.query(
            'INSERT INTO loja (razao_social, fantasia, cnpj, inscricao_estadual, logomarca, email) VALUES (?, ?, ?, ?, ?, ?)',
            [razao_social, fantasia, cnpj, inscricao_estadual || null, logomarca || null, email]
        );
        
        console.log('Loja inserida, ID:', result.insertId);
        res.status(201).json({ 
            id: result.insertId, 
            razao_social, 
            fantasia, 
            cnpj, 
            inscricao_estadual, 
            logomarca, 
            email 
        });
    } catch (error) {
        console.error('Erro ao criar loja:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'CNPJ já cadastrado' });
        } else {
            res.status(500).json({ error: 'Erro ao criar loja: ' + error.message });
        }
    }
});

// Editar loja
router.put('/:id', async (req, res) => {
    try {
        const { razao_social, fantasia, cnpj, inscricao_estadual, logomarca, email } = req.body;
        
        // Validações obrigatórias
        if (!razao_social) {
            return res.status(400).json({ error: 'Razão social é obrigatória' });
        }
        if (!fantasia) {
            return res.status(400).json({ error: 'Nome fantasia é obrigatório' });
        }
        if (!cnpj) {
            return res.status(400).json({ error: 'CNPJ é obrigatório' });
        }
        if (!email) {
            return res.status(400).json({ error: 'Email é obrigatório' });
        }
        
        const [result] = await db.query(
            'UPDATE loja SET razao_social = ?, fantasia = ?, cnpj = ?, inscricao_estadual = ?, logomarca = ?, email = ? WHERE id = ? AND ativo = TRUE',
            [razao_social, fantasia, cnpj, inscricao_estadual || null, logomarca || null, email, req.params.id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Loja não encontrada' });
        }
        
        res.json({ 
            id: req.params.id, 
            razao_social, 
            fantasia, 
            cnpj, 
            inscricao_estadual, 
            logomarca, 
            email 
        });
    } catch (error) {
        console.error('Erro ao editar loja:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'CNPJ já cadastrado' });
        } else {
            res.status(500).json({ error: 'Erro ao editar loja: ' + error.message });
        }
    }
});

// Excluir loja (soft delete)
router.delete('/:id', async (req, res) => {
    try {
        // Verificar se a loja tem produtos ou categorias associadas
        const [produtos] = await db.query('SELECT COUNT(*) as total FROM produtos WHERE loja_id = ?', [req.params.id]);
        const [categorias] = await db.query('SELECT COUNT(*) as total FROM categorias WHERE loja_id = ?', [req.params.id]);
        
        if (produtos[0].total > 0 || categorias[0].total > 0) {
            return res.status(400).json({ 
                error: 'Não é possível excluir loja com produtos ou categorias associadas' 
            });
        }
        
        // Soft delete - marcar como inativo
        const [result] = await db.query('UPDATE loja SET ativo = FALSE WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Loja não encontrada' });
        }
        
        res.status(204).end();
    } catch (error) {
        console.error('Erro ao excluir loja:', error);
        res.status(500).json({ error: 'Erro ao excluir loja: ' + error.message });
    }
});

module.exports = router;