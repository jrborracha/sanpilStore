const express = require('express');
const path = require('path');
const cors = require('cors');
const db = require('./db');

// Importar rotas
const indexRoutes = require('./routes/index');
const usuariosRoutes = require('./routes/usuarios');
const adminRoutes = require('./routes/admin');
const pedidosRoutes = require('./routes/pedidos');
const lojasRoutes = require('./routes/lojas');

// Importar novas rotas multi-lojas
const produtosMultiLojasRoutes = require('./routes/produtos-multi-lojas');
const categoriasMultiLojasRoutes = require('./routes/categorias-multi-lojas');

// Importar rotas originais (para compatibilidade)
const produtosRoutes = require('./routes/produtos');
const categoriasRoutes = require('./routes/categorias');

const app = express();
const PORT = process.env.PORT || 3006;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servir arquivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Rota específica para imagens
app.use('/images', express.static(path.join(__dirname, 'public/images')));
app.get('/image/:imageName', (req, res) => {
    const imagePath = path.join(__dirname, 'public/images', req.params.imageName);
    res.sendFile(imagePath);
});

// Middleware de log para debug
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Middleware para adicionar headers de segurança
app.use((req, res, next) => {
    res.header('X-Content-Type-Options', 'nosniff');
    res.header('X-Frame-Options', 'DENY');
    res.header('X-XSS-Protection', '1; mode=block');
    next();
});

// Rotas da API
app.use('/api', indexRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/lojas', lojasRoutes);

// Novas rotas multi-lojas (prioritárias)
app.use('/api/produtos', produtosMultiLojasRoutes);
app.use('/api/categorias', categoriasMultiLojasRoutes);

// Rotas originais (para compatibilidade com sistema antigo)
app.use('/api/produtos-legacy', produtosRoutes);
app.use('/api/categorias-legacy', categoriasRoutes);

// Rota para verificar status do sistema multi-lojas
app.get('/api/status/multi-lojas', async (req, res) => {
    try {
        // Verificar se as tabelas multi-lojas existem
        const [lojas] = await db.query('SELECT COUNT(*) as total FROM loja WHERE ativo = TRUE');
        const [categorias] = await db.query('SELECT COUNT(*) as total FROM categorias WHERE loja_id IN (SELECT id FROM loja WHERE ativo = TRUE)');
        const [produtos] = await db.query('SELECT COUNT(*) as total FROM produtos WHERE loja_id IN (SELECT id FROM loja WHERE ativo = TRUE)');
        
        // Verificar se as colunas loja_id existem
        const [categoriasColumns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'categorias' 
            AND COLUMN_NAME = 'loja_id'
        `);
        
        const [produtosColumns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'produtos' 
            AND COLUMN_NAME = 'loja_id'
        `);
        
        const multiLojasAtivo = categoriasColumns.length > 0 && produtosColumns.length > 0;
        
        res.json({
            sistema: 'Multi-Lojas',
            ativo: multiLojasAtivo,
            estatisticas: {
                lojas_ativas: lojas[0].total,
                total_categorias: categorias[0].total,
                total_produtos: produtos[0].total
            },
            estrutura: {
                tabela_loja: true,
                coluna_loja_id_categorias: categoriasColumns.length > 0,
                coluna_loja_id_produtos: produtosColumns.length > 0
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Erro ao verificar status multi-lojas:', error);
        res.status(500).json({ 
            error: 'Erro ao verificar status do sistema',
            sistema: 'Multi-Lojas',
            ativo: false
        });
    }
});

// Rota para migração automática (usar com cuidado)
app.post('/api/admin/migrar-multi-lojas', async (req, res) => {
    try {
        const { confirmar } = req.body;
        
        if (!confirmar) {
            return res.status(400).json({ 
                error: 'Confirmação necessária para executar migração',
                instrucoes: 'Envie { "confirmar": true } no body da requisição'
            });
        }
        
        // Executar script de migração
        const fs = require('fs');
        const migrationScript = fs.readFileSync(
            path.join(__dirname, 'database-multi-lojas.sql'), 
            'utf8'
        );
        
        // Dividir o script em comandos individuais
        const commands = migrationScript
            .split(';')
            .map(cmd => cmd.trim())
            .filter(cmd => cmd.length > 0 && !cmd.startsWith('--') && !cmd.startsWith('/*'));
        
        const results = [];
        
        for (const command of commands) {
            try {
                if (command.toLowerCase().includes('delimiter')) {
                    // Pular comandos DELIMITER
                    continue;
                }
                
                const [result] = await db.query(command);
                results.push({ 
                    comando: command.substring(0, 50) + '...', 
                    sucesso: true 
                });
            } catch (error) {
                console.warn('Comando ignorado:', command.substring(0, 50), error.message);
                results.push({ 
                    comando: command.substring(0, 50) + '...', 
                    sucesso: false, 
                    erro: error.message 
                });
            }
        }
        
        res.json({
            message: 'Migração executada',
            total_comandos: commands.length,
            sucessos: results.filter(r => r.sucesso).length,
            falhas: results.filter(r => !r.sucesso).length,
            detalhes: results
        });
    } catch (error) {
        console.error('Erro na migração:', error);
        res.status(500).json({ error: 'Erro durante a migração' });
    }
});

// Rota para listar todas as lojas
app.get('/api/lojas-publicas', async (req, res) => {
    try {
        const [lojas] = await db.query(`
            SELECT 
                id,
                fantasia,
                logomarca,
                email,
                created_at as data_criacao
            FROM loja 
            WHERE ativo = TRUE 
            ORDER BY fantasia
        `);
        
        // Adicionar estatísticas para cada loja
        for (let loja of lojas) {
            const [stats] = await db.query(`
                SELECT 
                    COUNT(DISTINCT c.id) as total_categorias,
                    COUNT(DISTINCT p.produto_id) as total_produtos
                FROM loja l
                LEFT JOIN categorias c ON l.id = c.loja_id
                LEFT JOIN produtos p ON l.id = p.loja_id
                WHERE l.id = ?
            `, [loja.id]);
            
            loja.estatisticas = stats[0];
        }
        
        res.json(lojas);
    } catch (error) {
        console.error('Erro ao listar lojas públicas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Middleware de tratamento de erros
app.use((error, req, res, next) => {
    console.error('Erro não tratado:', error);
    
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Arquivo muito grande' });
    }
    
    res.status(500).json({ 
        error: 'Erro interno do servidor',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Algo deu errado'
    });
});

// Rota 404
app.use('*', (req, res) => {
    if (req.url.startsWith('/api/')) {
        res.status(404).json({ error: 'Endpoint não encontrado' });
    } else {
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
});

// Inicializar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor Multi-Lojas rodando na porta ${PORT}`);
    console.log(`📱 Acesse: http://localhost:${PORT}`);
    console.log(`🔧 Admin: http://localhost:${PORT}/admin.html`);
    console.log(`📊 Status: http://localhost:${PORT}/api/status/multi-lojas`);
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
    console.error('Erro não capturado:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Promise rejeitada não tratada:', reason);
    process.exit(1);
});

module.exports = app;