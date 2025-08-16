const express = require('express');
const router = express.Router();
const db = require('../db');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Configuração do multer para upload de imagens
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, '../public/images');
        // Criar diretório se não existir
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // Gerar nome único para o arquivo
        const timestamp = Date.now();
        const ext = path.extname(file.originalname);
        const name = file.originalname.replace(ext, '').replace(/[^a-zA-Z0-9]/g, '-');
        cb(null, `${name}-${timestamp}${ext}`);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB max
    },
    fileFilter: function (req, file, cb) {
        // Verificar se é imagem
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Apenas arquivos de imagem são permitidos!'), false);
        }
    }
});

// Rota padrão para listar produtos da primeira loja ativa (compatibilidade)
router.get('/', async (req, res) => {
    try {
        console.log('Query params recebidos:', req.query);
        const { categoria_id } = req.query;
        
        // Buscar primeira loja ativa
        const [lojas] = await db.query('SELECT id FROM loja WHERE ativo = TRUE ORDER BY id LIMIT 1');
        
        if (lojas.length === 0) {
            return res.status(404).json({ error: 'Nenhuma loja ativa encontrada' });
        }
        
        const lojaId = lojas[0].id;
        
        // Construir query com filtro opcional por categoria
        let sql = `
            SELECT 
                p.produto_id,
                p.nome,
                p.descricao,
                p.preco,
                p.categoria_id,
                p.imagem,
                p.slug,
                p.status,
                p.estoque,
                p.loja_id,
                c.nome as categoria_nome
            FROM produtos p
            LEFT JOIN categorias c ON p.categoria_id = c.id
            WHERE p.loja_id = ?
        `;
        
        let params = [lojaId];
        
        if (categoria_id) {
            console.log('Filtrando por categoria_id:', categoria_id, 'tipo:', typeof categoria_id);
            sql += ` AND p.categoria_id = ?`;
            params.push(parseInt(categoria_id));
        }
        
        sql += ` ORDER BY p.produto_id DESC`;
        
        console.log('Executando query:', sql);
        console.log('Parâmetros:', params);
        
        const [produtos] = await db.query(sql, params);
        console.log('Produtos encontrados:', produtos.length);
        
        res.json(produtos);
    } catch (error) {
        console.error('Erro ao listar produtos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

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

// Rota para upload de imagem (específica por loja)
router.post('/loja/:loja_id/upload-image', validarLojaId, verificarLoja, (req, res) => {
    console.log(`🔄 Recebida requisição de upload para loja ${req.loja_id}...`);
    
    upload.single('image')(req, res, (err) => {
        if (err) {
            console.error('❌ Erro do multer:', err.message);
            return res.status(400).json({ 
                success: false, 
                error: err.message 
            });
        }
        
        if (!req.file) {
            console.error('❌ Nenhum arquivo enviado');
            return res.status(400).json({ 
                success: false, 
                error: 'Nenhum arquivo foi enviado' 
            });
        }
        
        const imageUrl = `/images/${req.file.filename}`;
        console.log('✅ Upload realizado com sucesso:', imageUrl);
        
        res.json({
            success: true,
            imageUrl: imageUrl,
            filename: req.file.filename,
            loja_id: req.loja_id
        });
    });
});

// Listar imagens disponíveis (específica por loja)
router.get('/loja/:loja_id/images', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const imagesDir = path.join(__dirname, '../public/images');
        
        if (!fs.existsSync(imagesDir)) {
            return res.json([]);
        }
        
        const files = fs.readdirSync(imagesDir);
        const imageFiles = files.filter(file => {
            const ext = path.extname(file).toLowerCase();
            return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext);
        });
        
        const images = imageFiles.map(file => ({
            filename: file,
            url: `/images/${file}`,
            size: fs.statSync(path.join(imagesDir, file)).size
        }));
        
        res.json(images);
    } catch (error) {
        console.error('Erro ao listar imagens:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar produtos de uma loja específica
router.get('/loja/:loja_id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const { categoria_id, limite = 50, offset = 0 } = req.query;
        
        let query = `
            SELECT p.*, c.nome as categoria_nome, l.fantasia as loja_nome
            FROM produtos p
            LEFT JOIN categorias c ON p.categoria_id = c.id
            INNER JOIN loja l ON p.loja_id = l.id
            WHERE p.loja_id = ?
        `;
        
        const params = [req.loja_id];
        
        if (categoria_id) {
            query += ' AND p.categoria_id = ?';
            params.push(categoria_id);
        }
        
        query += ' ORDER BY p.produto_id DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limite), parseInt(offset));
        
        const [rows] = await db.query(query, params);
        
        // Contar total de produtos
        let countQuery = 'SELECT COUNT(*) as total FROM produtos WHERE loja_id = ?';
        const countParams = [req.loja_id];
        
        if (categoria_id) {
            countQuery += ' AND categoria_id = ?';
            countParams.push(categoria_id);
        }
        
        const [countResult] = await db.query(countQuery, countParams);
        
        res.json({
            produtos: rows,
            total: countResult[0].total,
            loja: req.loja
        });
    } catch (error) {
        console.error('Erro ao listar produtos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Obter um produto específico de uma loja
router.get('/loja/:loja_id/:id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.*, c.nome as categoria_nome, l.fantasia as loja_nome
            FROM produtos p
            LEFT JOIN categorias c ON p.categoria_id = c.id
            INNER JOIN loja l ON p.loja_id = l.id
            WHERE p.produto_id = ? AND p.loja_id = ?
        `, [req.params.id, req.loja_id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado nesta loja' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao obter produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Criar novo produto em uma loja específica
router.post('/loja/:loja_id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const { nome, descricao, preco, categoria_id, estoque = 0, imagem = 'produto-sem-imagem.svg' } = req.body;
        
        // Validações
        if (!nome || !preco) {
            return res.status(400).json({ error: 'Nome e preço são obrigatórios' });
        }
        
        // Verificar se a categoria pertence à mesma loja
        if (categoria_id) {
            const [categoriaRows] = await db.query(
                'SELECT id FROM categorias WHERE id = ? AND loja_id = ?', 
                [categoria_id, req.loja_id]
            );
            
            if (categoriaRows.length === 0) {
                return res.status(400).json({ error: 'Categoria não encontrada nesta loja' });
            }
        }
        
        const slug = gerarSlug(nome);
        
        // Verificar se o slug já existe nesta loja
        const [existingSlug] = await db.query(
            'SELECT produto_id FROM produtos WHERE slug = ? AND loja_id = ?', 
            [slug, req.loja_id]
        );
        
        if (existingSlug.length > 0) {
            return res.status(400).json({ error: 'Já existe um produto com este nome nesta loja' });
        }
        
        const [result] = await db.query(`
            INSERT INTO produtos (nome, slug, descricao, preco, categoria_id, estoque, imagem, loja_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [nome, slug, descricao, preco, categoria_id, estoque, imagem, req.loja_id]);
        
        // Buscar o produto criado
        const [newProduct] = await db.query(`
            SELECT p.*, c.nome as categoria_nome, l.fantasia as loja_nome
            FROM produtos p
            LEFT JOIN categorias c ON p.categoria_id = c.id
            INNER JOIN loja l ON p.loja_id = l.id
            WHERE p.produto_id = ?
        `, [result.insertId]);
        
        res.status(201).json(newProduct[0]);
    } catch (error) {
        console.error('Erro ao criar produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar produto de uma loja específica
router.put('/loja/:loja_id/:id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const { nome, descricao, preco, categoria_id, estoque, imagem } = req.body;
        
        // Verificar se o produto existe nesta loja
        const [existingProduct] = await db.query(
            'SELECT produto_id FROM produtos WHERE produto_id = ? AND loja_id = ?', 
            [req.params.id, req.loja_id]
        );
        
        if (existingProduct.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado nesta loja' });
        }
        
        // Verificar se a categoria pertence à mesma loja
        if (categoria_id) {
            const [categoriaRows] = await db.query(
                'SELECT id FROM categorias WHERE id = ? AND loja_id = ?', 
                [categoria_id, req.loja_id]
            );
            
            if (categoriaRows.length === 0) {
                return res.status(400).json({ error: 'Categoria não encontrada nesta loja' });
            }
        }
        
        const updates = [];
        const values = [];
        
        if (nome !== undefined) {
            const slug = gerarSlug(nome);
            
            // Verificar se o slug já existe (exceto para o produto atual)
            const [existingSlug] = await db.query(
                'SELECT produto_id FROM produtos WHERE slug = ? AND loja_id = ? AND produto_id != ?', 
                [slug, req.loja_id, req.params.id]
            );
            
            if (existingSlug.length > 0) {
                return res.status(400).json({ error: 'Já existe um produto com este nome nesta loja' });
            }
            
            updates.push('nome = ?', 'slug = ?');
            values.push(nome, slug);
        }
        
        if (descricao !== undefined) {
            updates.push('descricao = ?');
            values.push(descricao);
        }
        
        if (preco !== undefined) {
            updates.push('preco = ?');
            values.push(preco);
        }
        
        if (categoria_id !== undefined) {
            updates.push('categoria_id = ?');
            values.push(categoria_id);
        }
        
        if (estoque !== undefined) {
            updates.push('estoque = ?');
            values.push(estoque);
        }
        
        if (imagem !== undefined) {
            updates.push('imagem = ?');
            values.push(imagem);
        }
        
        if (updates.length === 0) {
            return res.status(400).json({ error: 'Nenhum campo para atualizar' });
        }
        
        values.push(req.params.id, req.loja_id);
        
        await db.query(`
            UPDATE produtos 
            SET ${updates.join(', ')}
            WHERE produto_id = ? AND loja_id = ?
        `, values);
        
        // Buscar o produto atualizado
        const [updatedProduct] = await db.query(`
            SELECT p.*, c.nome as categoria_nome, l.fantasia as loja_nome
            FROM produtos p
            LEFT JOIN categorias c ON p.categoria_id = c.id
            INNER JOIN loja l ON p.loja_id = l.id
            WHERE p.produto_id = ? AND p.loja_id = ?
        `, [req.params.id, req.loja_id]);
        
        res.json(updatedProduct[0]);
    } catch (error) {
        console.error('Erro ao atualizar produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Excluir produto de uma loja específica
router.delete('/loja/:loja_id/:id', validarLojaId, verificarLoja, async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM produtos WHERE produto_id = ? AND loja_id = ?', 
            [req.params.id, req.loja_id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Produto não encontrado nesta loja' });
        }
        
        res.json({ message: 'Produto excluído com sucesso' });
    } catch (error) {
        console.error('Erro ao excluir produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;