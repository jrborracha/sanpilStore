const mysql = require('mysql2/promise');

const connection = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '123456',
    database: 'shopdb',
    port: 3306
});

async function testProductRegistration() {
    try {
        console.log('🔍 Testando sistema de cadastro de produtos...\n');

        // 1. Verificar categorias disponíveis
        console.log('1. Verificando categorias disponíveis:');
        const [categorias] = await connection.query('SELECT * FROM categorias');
        console.log(`   ✓ Encontradas ${categorias.length} categorias:`);
        categorias.forEach(cat => {
            console.log(`   - ID: ${cat.id}, Nome: ${cat.nome}, Slug: ${cat.slug}`);
        });

        // 2. Verificar estrutura da tabela produtos
        console.log('\n2. Verificando estrutura da tabela produtos:');
        const [campos] = await connection.query(`
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'produtos' 
            ORDER BY ORDINAL_POSITION
        `);
        console.log('   ✓ Campos disponíveis:');
        campos.forEach(campo => {
            console.log(`   - ${campo.COLUMN_NAME}: ${campo.DATA_TYPE} (${campo.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'})`);
        });

        // 3. Testar inserção de produto
        if (categorias.length > 0) {
            console.log('\n3. Testando inserção de produto de teste:');
            const categoria_id = categorias[0].id;
            const novoProduto = {
                nome: 'Produto Teste ' + Date.now(),
                descricao: 'Produto criado pelo teste automático',
                preco: 99.99,
                categoria_id: categoria_id,
                imagem: 'images/produto-sem-imagem.jpg',
                estoque: 10,
                unidade: 'UN',
                status: 'ativo'
            };

            const [result] = await connection.query(`
                INSERT INTO produtos (nome, slug, descricao, preco, categoria_id, imagem, estoque, unidade, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                novoProduto.nome,
                novoProduto.nome.toLowerCase().replace(/\s+/g, '-'),
                novoProduto.descricao,
                novoProduto.preco,
                novoProduto.categoria_id,
                novoProduto.imagem,
                novoProduto.estoque,
                novoProduto.unidade,
                novoProduto.status
            ]);

            console.log(`   ✓ Produto criado com ID: ${result.insertId}`);

            // 4. Verificar se o produto foi inserido corretamente
            const [produtoInserido] = await connection.query(
                'SELECT * FROM produtos WHERE produto_id = ?',
                [result.insertId]
            );

            if (produtoInserido.length > 0) {
                console.log('   ✓ Produto inserido com sucesso!');
                console.log('   Dados do produto:', produtoInserido[0]);
            } else {
                console.log('   ❌ Erro: Produto não encontrado após inserção');
            }
        } else {
            console.log('\n❌ Erro: Nenhuma categoria encontrada! É necessário ter categorias para cadastrar produtos.');
        }

        // 5. Testar endpoint da API (se o servidor estiver rodando)
        console.log('\n4. Testando endpoint da API:');
        try {
            const fetch = require('node-fetch');
            const response = await fetch('http://localhost:3006/api/produtos');
            if (response.ok) {
                const produtos = await response.json();
                console.log(`   ✓ API funcionando! ${produtos.length} produtos encontrados`);
            } else {
                console.log(`   ❌ API retornou erro: ${response.status} ${response.statusText}`);
            }
        } catch (error) {
            console.log(`   ⚠️  Servidor pode não estar rodando: ${error.message}`);
        }

        console.log('\n✅ Teste concluído!');

    } catch (error) {
        console.error('❌ Erro durante o teste:', error);
    } finally {
        await connection.end();
    }
}

testProductRegistration(); 