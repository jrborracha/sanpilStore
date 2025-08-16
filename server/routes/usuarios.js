const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_aqui';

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
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        cb(null, 'avatar-' + uniqueSuffix + extension);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: function (req, file, cb) {
        // Verificar se é uma imagem
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Apenas arquivos de imagem são permitidos!'), false);
        }
    }
});

// Middleware para verificar token JWT
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Token de acesso requerido' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Token inválido' });
        }
        req.user = user;
        next();
    });
};

// Rota de cadastro
router.post('/cadastro', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;
        
        if (!nome || !email || !senha) {
            return res.status(400).json({ message: 'Nome, email e senha são obrigatórios' });
        }

        // Verificar se o email já existe
        const [existingUser] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        
        if (existingUser.length > 0) {
            return res.status(400).json({ message: 'Email já cadastrado' });
        }

        // Hash da senha (para produção, usar bcrypt adequadamente)
        // const hashedPassword = await bcrypt.hash(senha, 10);

        // Inserir novo usuário
        const [result] = await db.query(
            'INSERT INTO usuarios (nome, email, senha, foto_perfil) VALUES (?, ?, ?, ?)',
            [nome, email, senha, 'user-avatar.png'] // Por enquanto senha sem hash para simplificar
        );

        res.status(201).json({
            message: 'Usuário cadastrado com sucesso',
            userId: result.insertId
        });
    } catch (error) {
        console.error('Erro no cadastro:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota de login
router.post('/login', async (req, res) => {
    try {
        const { email, senha } = req.body;
        
        if (!email || !senha) {
            return res.status(400).json({ message: 'Email e senha são obrigatórios' });
        }

        // Buscar usuário no banco
        const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        
        if (rows.length === 0) {
            return res.status(401).json({ message: 'Credenciais inválidas' });
        }

        const usuario = rows[0];
        
        // Verificar senha (por enquanto comparação simples, em produção usar bcrypt)
        if (senha !== usuario.senha) {
            return res.status(401).json({ message: 'Credenciais inválidas' });
        }

        // Gerar token JWT
        const token = jwt.sign(
            { id: usuario.id, email: usuario.email, nome: usuario.nome },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login realizado com sucesso',
            token,
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                foto_perfil: usuario.foto_perfil
            }
        });
    } catch (error) {
        console.error('Erro no login:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota para verificar se o usuário está logado
router.get('/perfil', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, nome, email, foto_perfil, telefone, data_nascimento, endereco, created_at FROM usuarios WHERE id = ?', [req.user.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error('Erro ao buscar perfil:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota de logout (invalidar token do lado do cliente)
router.post('/logout', (req, res) => {
    res.json({ message: 'Logout realizado com sucesso' });
});

// Rota para atualizar perfil do usuário
router.put('/perfil', authenticateToken, async (req, res) => {
    try {
        const { nome, email, telefone, data_nascimento, endereco } = req.body;
        const userId = req.user.id;
        
        if (!nome || !email) {
            return res.status(400).json({ message: 'Nome e email são obrigatórios' });
        }

        // Verificar se o email já existe para outro usuário
        const [existingUser] = await db.query('SELECT id FROM usuarios WHERE email = ? AND id != ?', [email, userId]);
        
        if (existingUser.length > 0) {
            return res.status(400).json({ message: 'Este email já está sendo usado por outro usuário' });
        }

        // Atualizar dados do usuário
        await db.query(
            'UPDATE usuarios SET nome = ?, email = ?, telefone = ?, data_nascimento = ?, endereco = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [nome, email, telefone || null, data_nascimento || null, endereco || null, userId]
        );

        res.json({ message: 'Perfil atualizado com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar perfil:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota para alterar senha
router.put('/alterar-senha', authenticateToken, async (req, res) => {
    try {
        const { senhaAtual, novaSenha } = req.body;
        const userId = req.user.id;
        
        if (!senhaAtual || !novaSenha) {
            return res.status(400).json({ message: 'Senha atual e nova senha são obrigatórias' });
        }

        if (novaSenha.length < 6) {
            return res.status(400).json({ message: 'A nova senha deve ter pelo menos 6 caracteres' });
        }

        // Buscar usuário atual
        const [rows] = await db.query('SELECT senha FROM usuarios WHERE id = ?', [userId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        const usuario = rows[0];
        
        // Verificar senha atual (comparação simples, em produção usar bcrypt)
        if (senhaAtual !== usuario.senha) {
            return res.status(400).json({ message: 'Senha atual incorreta' });
        }

        // Atualizar senha (em produção, fazer hash da nova senha)
        await db.query(
            'UPDATE usuarios SET senha = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [novaSenha, userId]
        );

        res.json({ message: 'Senha alterada com sucesso' });
    } catch (error) {
        console.error('Erro ao alterar senha:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota para upload de avatar
router.post('/upload-avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
    try {
        const userId = req.user.id;
        
        if (!req.file) {
            return res.status(400).json({ message: 'Nenhum arquivo foi enviado' });
        }

        const nomeArquivo = req.file.filename;
        console.log('Upload de avatar realizado:', nomeArquivo, 'para usuário:', userId);

        // Buscar foto atual do usuário para deletar depois
        const [userRows] = await db.query('SELECT foto_perfil FROM usuarios WHERE id = ?', [userId]);
        const fotoAtual = userRows[0]?.foto_perfil;

        // Atualizar foto no banco de dados
        await db.query(
            'UPDATE usuarios SET foto_perfil = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [nomeArquivo, userId]
        );

        // Deletar arquivo antigo se não for o padrão
        if (fotoAtual && fotoAtual !== 'user-avatar.png') {
            const caminhoAntigo = path.join(__dirname, '../public/images', fotoAtual);
            if (fs.existsSync(caminhoAntigo)) {
                fs.unlinkSync(caminhoAntigo);
                console.log('Arquivo antigo deletado:', fotoAtual);
            }
        }

        res.json({
            message: 'Avatar atualizado com sucesso',
            nomeArquivo: nomeArquivo,
            urlImagem: `/img/${nomeArquivo}`
        });
    } catch (error) {
        console.error('Erro ao fazer upload do avatar:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

module.exports = router;