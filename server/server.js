const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const categoriaRoutes = require('./routes/categorias');
const produtoRoutes = require('./routes/produtos');
const usuarioRoutes = require('./routes/usuarios');
const path = require('path');

const app = express();
const port = 3006;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos - ordem importante
app.use('/img', express.static(path.join(__dirname, '..', 'public/images')));
app.use('/images', express.static(path.join(__dirname, '..', 'public/images')));
app.use(express.static(path.join(__dirname, '..')));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Middleware para debug de imagens
app.use('/img', (req, res, next) => {
    console.log(`Tentativa de acesso à imagem: ${req.url}`);
    console.log(`Caminho completo: ${path.join(__dirname, '..', 'public/images', req.url)}`);
    next();
});

// Middleware para logging de erros
app.use((err, req, res, next) => {
    console.error('Erro no servidor:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
});

// Rotas da API
app.use('/api/categorias', categoriaRoutes);
app.use('/api/produtos', produtoRoutes);
app.use('/api/usuarios', usuarioRoutes);

// Rota principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Rota para a página de perfil
app.get('/perfil.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'perfil.html'));
});

// Rota para página de teste
app.get('/test-profile.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'test-profile.html'));
});

// Rota para debug do perfil
app.get('/test-perfil-debug.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'test-perfil-debug.html'));
});

// Rota para teste simplificado do perfil
app.get('/perfil-test.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'perfil-test.html'));
});

// Rota específica para avatar do usuário
app.get('/img/user-avatar.png', (req, res) => {
    const imagePath = path.join(__dirname, 'public/images/user-avatar.png');
    console.log('Tentando servir avatar de:', imagePath);
    
    // Verificar se o arquivo existe
    const fs = require('fs');
    if (fs.existsSync(imagePath)) {
        console.log('Arquivo encontrado, enviando...');
        res.sendFile(imagePath);
    } else {
        console.log('Arquivo não encontrado!');
        res.status(404).send('Imagem não encontrada');
    }
});

// Rota para teste de imagem
app.get('/test-image.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'test-image.html'));
});

// Rota para teste de upload de avatar
app.get('/test-avatar-upload.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'test-avatar-upload.html'));
});

// Teste de conexão com o banco
db.query('SELECT 1')
    .then(() => {
        console.log('Conexão com o banco de dados estabelecida com sucesso');
    })
    .catch(err => {
        console.error('Erro ao conectar com o banco de dados:', err);
    });

// Iniciar o servidor
app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});
