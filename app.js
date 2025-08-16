const express = require('express');
const app = express();
const productsRouter = require('./routes/products');
const adminRouter = require('./routes/admin');

app.use(express.static('public')); // Para servir arquivos estáticos
app.use(express.json());
app.use('/', productsRouter);
app.use('/', adminRouter);

const PORT = process.env.PORT || 3306;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
}); 