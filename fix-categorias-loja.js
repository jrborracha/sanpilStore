const db = require('./db');

async function fixCategoriasLoja() {
    try {
        console.log('🔍 Verificando categorias sem loja_id...');
        
        // Verificar categorias sem loja_id
        const [categoriasSemLoja] = await db.query(`
            SELECT id, nome, slug 
            FROM categorias 
            WHERE loja_id IS NULL
        `);
        
        console.log(`📊 Encontradas ${categoriasSemLoja.length} categorias sem loja_id`);
        
        if (categoriasSemLoja.length > 0) {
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
            
            console.log(`🏪 Vinculando categorias à loja: ${lojaFantasia} (ID: ${lojaId})`);
            
            // Atualizar todas as categorias sem loja_id
            const [result] = await db.query(`
                UPDATE categorias 
                SET loja_id = ? 
                WHERE loja_id IS NULL
            `, [lojaId]);
            
            console.log(`✅ ${result.affectedRows} categorias vinculadas à loja ${lojaFantasia}`);
            
            // Listar categorias atualizadas
            console.log('\n📋 Categorias atualizadas:');
            for (const categoria of categoriasSemLoja) {
                console.log(`   - ${categoria.nome} (ID: ${categoria.id})`);
            }
        }
        
        // Verificar produtos sem loja_id
        console.log('\n🔍 Verificando produtos sem loja_id...');
        
        const [produtosSemLoja] = await db.query(`
            SELECT produto_id, nome 
            FROM produtos 
            WHERE loja_id IS NULL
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
            
            const lojaId = lojas[0].id;
            const lojaFantasia = lojas[0].fantasia;
            
            console.log(`🏪 Vinculando produtos à loja: ${lojaFantasia} (ID: ${lojaId})`);
            
            // Atualizar todos os produtos sem loja_id
            const [result] = await db.query(`
                UPDATE produtos 
                SET loja_id = ? 
                WHERE loja_id IS NULL
            `, [lojaId]);
            
            console.log(`✅ ${result.affectedRows} produtos vinculados à loja ${lojaFantasia}`);
        }
        
        // Verificar status final
        console.log('\n📈 Status final:');
        
        const [statusCategorias] = await db.query(`
            SELECT 
                COUNT(*) as total,
                COUNT(loja_id) as com_loja,
                COUNT(*) - COUNT(loja_id) as sem_loja
            FROM categorias
        `);
        
        const [statusProdutos] = await db.query(`
            SELECT 
                COUNT(*) as total,
                COUNT(loja_id) as com_loja,
                COUNT(*) - COUNT(loja_id) as sem_loja
            FROM produtos
        `);
        
        console.log(`   Categorias: ${statusCategorias[0].total} total, ${statusCategorias[0].com_loja} com loja, ${statusCategorias[0].sem_loja} sem loja`);
        console.log(`   Produtos: ${statusProdutos[0].total} total, ${statusProdutos[0].com_loja} com loja, ${statusProdutos[0].sem_loja} sem loja`);
        
        console.log('\n🎉 Correção concluída!');
        
    } catch (error) {
        console.error('❌ Erro ao corrigir categorias:', error);
    } finally {
        process.exit(0);
    }
}

fixCategoriasLoja();