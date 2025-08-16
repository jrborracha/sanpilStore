const db = require('./db');

async function testConnection() {
    try {
        console.log('Testando conexão com o banco de dados...');
        
        // Teste simples
        const [rows] = await db.query('SELECT 1 as test');
        console.log('✓ Conexão estabelecida com sucesso!');
        
        // Verificar tabelas
        const [tables] = await db.query('SHOW TABLES');
        console.log('✓ Tabelas encontradas:');
        tables.forEach(table => {
            console.log(`  - ${Object.values(table)[0]}`);
        });
        
        // Verificar dados de exemplo
        const [categorias] = await db.query('SELECT COUNT(*) as total FROM categorias');
        const [produtos] = await db.query('SELECT COUNT(*) as total FROM produtos');
        
        console.log(`✓ Categorias: ${categorias[0].total}`);
        console.log(`✓ Produtos: ${produtos[0].total}`);
        
        process.exit(0);
    } catch (error) {
        console.error('✗ Erro na conexão:', error.message);
        process.exit(1);
    }
}

testConnection(); 