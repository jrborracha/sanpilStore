const express = require('express');
const router = express.Router();
const db = require('../db');

// Rota de status geral da API
router.get('/status', async (req, res) => {
    try {
        // Testar conexão com o banco
        await db.query('SELECT 1');
        
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    } catch (error) {
        console.error('Erro no status da API:', error);
        res.status(500).json({
            status: 'error',
            message: 'Erro na conexão com o banco de dados'
        });
    }
});

// Rota de informações da API
router.get('/info', (req, res) => {
    res.json({
        name: 'Shopping System API',
        version: '1.0.0',
        description: 'API para sistema de e-commerce multi-lojas',
        endpoints: {
            lojas: '/api/lojas',
            produtos: '/api/produtos',
            categorias: '/api/categorias',
            usuarios: '/api/usuarios',
            pedidos: '/api/pedidos'
        }
    });
});

module.exports = router;


