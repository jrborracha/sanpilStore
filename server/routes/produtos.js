const express = require('express');
const router = express.Router();
const db = require('../config/db');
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
        // Manter nome original da imagem (sem timestamp)
        const originalName = file.originalname;
        
        // Verificar se arquivo já existe e criar versão numerada se necessário
        const uploadPath = path.join(__dirname, '../public/images');
        const fullPath = path.join(uploadPath, originalName);
        
        if (fs.existsSync(fullPath)) {
            const ext = path.extname(originalName);
            const name = path.basename(originalName, ext);
            let counter = 1;
            let newName = `${name}_${counter}${ext}`;
            
            while (fs.existsSync(path.join(uploadPath, newName))) {
                counter++;
                newName = `${name}_${counter}${ext}`;
            }
            
            cb(null, newName);
        } else {
            cb(null, originalName);
        }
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

// Rota para upload de imagem
router.post('/upload-image', (req, res) => {
    console.log('🔄 Recebida requisição de upload...');
    
    // Usar middleware upload com tratamento de erro personalizado
    upload.single('image')(req, res, (err) => {
        // Tratar erros do multer
        if (err) {
            console.error('❌ Erro do multer:', err.message);
            
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ 
                    error: 'Arquivo muito grande! Máximo permitido: 10MB' 
                });
            }
            
            if (err.message === 'Apenas arquivos de imagem são permitidos!') {
                return res.status(400).json({ 
                    error: 'Apenas arquivos de imagem são permitidos!' 
                });
            }
            
            return res.status(400).json({ 
                error: err.message || 'Erro ao processar arquivo' 
            });
        }
        
        try {
            if (!req.file) {
                console.log('❌ Nenhum arquivo recebido');
                return res.status(400).json({ error: 'Nenhum arquivo enviado' });
            }

            // Retornar caminho da imagem
            const imagePath = `images/${req.file.filename}`;
            
            console.log('✅ Upload realizado:', {
                filename: req.file.filename,
                path: imagePath,
                size: req.file.size
            });
            
            res.json({
                success: true,
                message: 'Imagem enviada com sucesso!',
                filename: req.file.filename,
                path: imagePath,
                originalName: req.file.originalname,
                size: req.file.size
            });

        } catch (error) {
            console.error('❌ Erro no processamento:', error);
            res.status(500).json({ error: 'Erro ao fazer upload da imagem' });
        }
    });
});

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

// Rota para listar imagens disponíveis
router.get('/images', async (req, res) => {
    try {
        const imagesPath = path.join(__dirname, '../public/images');
        const images = [];
        
        // Função recursiva para listar arquivos
        function listImagesRecursive(dirPath, relativePath = '') {
            const items = fs.readdirSync(dirPath);
            
            items.forEach(item => {
                const itemPath = path.join(dirPath, item);
                const itemRelativePath = relativePath ? path.join(relativePath, item) : item;
                const stats = fs.statSync(itemPath);
                
                if (stats.isDirectory()) {
                    // Adicionar pasta
                    images.push({
                        type: 'folder',
                        name: item,
                        path: itemRelativePath.replace(/\\/g, '/'),
                        parent: relativePath || null
                    });
                    
                    // Listar recursivamente
                    listImagesRecursive(itemPath, itemRelativePath);
                } else if (stats.isFile() && /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(item)) {
                    // Adicionar arquivo de imagem
                    images.push({
                        type: 'file',
                        name: item,
                        path: itemRelativePath.replace(/\\/g, '/'),
                        parent: relativePath || null,
                        size: stats.size,
                        url: `images/${itemRelativePath.replace(/\\/g, '/')}`
                    });
                }
            });
        }
        
        listImagesRecursive(imagesPath);
        
        res.json(images);
    } catch (error) {
        console.error('Erro ao listar imagens:', error);
        res.status(500).json({ error: 'Erro ao listar imagens' });
    }
});

// Listar produtos
router.get('/', async (req, res) => {
    try {
        console.log('Iniciando busca de produtos...');
        const { categoria_id } = req.query;
        
        let sql = `
            SELECT p.*, c.nome as categoria_nome 
            FROM produtos p 
            LEFT JOIN categorias c ON p.categoria_id = c.id
        `;
        
        let params = [];
        
        if (categoria_id) {
            sql += ` WHERE p.categoria_id = ?`;
            params.push(categoria_id);
        }
        
        sql += ` ORDER BY p.produto_id DESC`;
        
        console.log('Executando query:', sql);
        console.log('Parâmetros:', params);
        
        const [rows] = await db.query(sql, params);
        console.log('Produtos encontrados:', rows.length);
        
        res.json(rows);
    } catch (error) {
        console.error('Erro detalhado ao listar produtos:', error);
        res.status(500).json({ 
            error: 'Erro interno do servidor',
            details: error.message 
        });
    }
});

// Obter um produto
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.*, c.nome as categoria_nome 
            FROM produtos p 
            LEFT JOIN categorias c ON p.categoria_id = c.id 
            WHERE p.produto_id = ?
        `, [req.params.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao obter produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Criar produto
router.post('/', async (req, res) => {
    try {
        const { 
            nome, descricao, preco, categoria_id, imagem, estoque,
            unidade, status, cor, desconto, estoqueMin, estoqueMax,
            marca, ncm, ean, sku, custo, fornecedor, peso, frete
        } = req.body;
        
        // Validações
        if (!nome || !preco || !categoria_id) {
            return res.status(400).json({ 
                error: 'Nome, preço e categoria são obrigatórios' 
            });
        }

        // Gerar slug
        const slug = gerarSlug(nome);
        
        // Verificar se já existe produto com mesmo slug
        const [existente] = await db.query(
            'SELECT produto_id FROM produtos WHERE slug = ?', 
            [slug]
        );

        if (existente.length > 0) {
            return res.status(400).json({ 
                error: 'Já existe um produto com este nome' 
            });
        }

        const [result] = await db.query(
            `INSERT INTO produtos (
                nome, slug, descricao, preco, categoria_id, imagem, estoque,
                unidade, status, cor, desconto, estoqueMin, estoqueMax,
                marca, ncm, ean, sku, custo, fornecedor, peso, frete
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                nome, slug, descricao, preco, categoria_id, imagem || '', estoque || 0,
                unidade || 'UN', status || 'ativo', cor || null, desconto || 0, estoqueMin || 5, estoqueMax || 100,
                marca || null, ncm || null, ean || null, sku || null, custo || 0, fornecedor || null, peso || 0, frete || 0
            ]
        );
        
        // Buscar o produto recém criado com o nome da categoria
        const [produto] = await db.query(`
            SELECT p.*, c.nome as categoria_nome 
            FROM produtos p 
            LEFT JOIN categorias c ON p.categoria_id = c.id 
            WHERE p.produto_id = ?
        `, [result.insertId]);

        res.status(201).json(produto[0]);
    } catch (error) {
        console.error('Erro ao criar produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar produto
router.put('/:id', async (req, res) => {
    try {
        const { 
            nome, descricao, preco, categoria_id, imagem, estoque,
            unidade, status, cor, desconto, estoqueMin, estoqueMax,
            marca, ncm, ean, sku, custo, fornecedor, peso, frete
        } = req.body;
        const { id } = req.params;
        
        // Validações
        if (!nome || !preco || !categoria_id) {
            return res.status(400).json({ 
                error: 'Nome, preço e categoria são obrigatórios' 
            });
        }

        // Gerar slug
        const slug = gerarSlug(nome);
        
        // Verificar se já existe outro produto com mesmo slug
        const [existente] = await db.query(
            'SELECT produto_id FROM produtos WHERE slug = ? AND produto_id != ?', 
            [slug, id]
        );

        if (existente.length > 0) {
            return res.status(400).json({ 
                error: 'Já existe outro produto com este nome' 
            });
        }

        const [result] = await db.query(
            `UPDATE produtos SET 
                nome = ?, slug = ?, descricao = ?, preco = ?, categoria_id = ?, imagem = ?, estoque = ?,
                unidade = ?, status = ?, cor = ?, desconto = ?, estoqueMin = ?, estoqueMax = ?,
                marca = ?, ncm = ?, ean = ?, sku = ?, custo = ?, fornecedor = ?, peso = ?, frete = ?
            WHERE produto_id = ?`,
            [
                nome, slug, descricao, preco, categoria_id, imagem || '', estoque || 0,
                unidade || 'UN', status || 'ativo', cor || null, desconto || 0, estoqueMin || 5, estoqueMax || 100,
                marca || null, ncm || null, ean || null, sku || null, custo || 0, fornecedor || null, peso || 0, frete || 0,
                id
            ]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }
        
        // Buscar o produto atualizado com o nome da categoria
        const [produto] = await db.query(`
            SELECT p.*, c.nome as categoria_nome 
            FROM produtos p 
            LEFT JOIN categorias c ON p.categoria_id = c.id 
            WHERE p.produto_id = ?
        `, [id]);

        res.json(produto[0]);
    } catch (error) {
        console.error('Erro ao atualizar produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Deletar produto
router.delete('/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM produtos WHERE produto_id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }
        
        res.status(204).end();
    } catch (error) {
        console.error('Erro ao deletar produto:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;