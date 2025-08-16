const db = require('./db');

async function fixProdutosOrfaos() {
    try {
        console.log('🔍 Verificando produtos sem loja_id...');
        
        // Verificar produtos sem loja_id ou com loja_id NULL
        const [produtosSemLoja] = await db.query(`
            SELECT produto_id, nome, preco 
            FROM produtos 
            WHERE loja_id IS NULL OR loja_id = 0
        `);
        
        console.log(`📊 Encontrados ${produtosSemLoja.length} produtos sem loja_id`);
        
        if (produtosSemLoja.length > 0) {
            // Obter a primeira loja ativa
            const [lojas] = await db.query(`
                SELECT id, fantasia 
                FROM loja 
                WHERE ativo = TRUE 
                ORDER BY id 
                LIMIT 1
            `);
            
            if (lojas.length === 0) {
                console.log('❌ Nenhuma loja ativa encontrada!');
                return;
            }
            
            const lojaId = lojas[0].id;
            const lojaFantasia = lojas[0].fantasia;
            
            console.log(`🏪 Vinculando produtos à loja: ${lojaFantasia} (ID: ${lojaId})`);
            
            // Atualizar todos os produtos sem loja_id
            const [result] = await db.query(`
                UPDATE produtos 
                SET loja_id = ? 
                WHERE loja_id IS NULL OR loja_id = 0
            `, [lojaId]);
            
            console.log(`✅ ${result.affectedRows} produtos vinculados à loja ${lojaFantasia}`);
            
            // Listar produtos atualizados
            console.log('\n📋 Produtos atualizados:');
            for (const produto of produtosSemLoja) {
                console.log(`   - ${produto.nome} (ID: ${produto.produto_id}) - R$ ${produto.preco}`);
            }
        } else {
            console.log('✅ Todos os produtos já estão vinculados a uma loja!');
        }
        
        // Verificar o resultado final
        const [totalProdutos] = await db.query(`
            SELECT COUNT(*) as total 
            FROM produtos
        `);
        
        const [produtosComLoja] = await db.query(`
            SELECT COUNT(*) as total 
            FROM produtos 
            WHERE loja_id IS NOT NULL AND loja_id > 0
        `);
        
        console.log(`\n📈 Resumo:`);
        console.log(`   Total de produtos: ${totalProdutos[0].total}`);
        console.log(`   Produtos com loja: ${produtosComLoja[0].total}`);
        console.log(`   Produtos órfãos: ${totalProdutos[0].total - produtosComLoja[0].total}`);
        
    } catch (error) {
        console.error('❌ Erro ao corrigir produtos órfãos:', error);
    } finally {
        await db.end();
    }
}

// Executar a função
fixProdutosOrfaos();