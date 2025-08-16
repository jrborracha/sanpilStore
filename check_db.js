const db = require('./db');

async function checkDatabase() {
    try {
        // Testar conexão
        console.log('Testando conexão com o banco...');
        await db.query('SELECT 1');
        console.log('Conexão bem sucedida!');

        // Verificar produtos
        console.log('\nBuscando produtos...');
        const [produtos] = await db.query('SELECT * FROM produtos');
        console.log(`Encontrados ${produtos.length} produtos:`);
        console.log(produtos);

    } catch (error) {
        console.error('Erro:', error);
    } finally {
        process.exit();
    }
}

checkDatabase(); 