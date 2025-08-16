const db = require('./db');

async function adicionarColunasLojaId() {
    try {
        console.log('🔄 Adicionando colunas loja_id...');
        
        // Verificar se a coluna loja_id já existe na tabela categorias
        const [categoriasColumns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'categorias' 
            AND COLUMN_NAME = 'loja_id'
        `);
        
        if (categoriasColumns.length === 0) {
            console.log('📝 Adicionando coluna loja_id na tabela categorias...');
            await db.query('ALTER TABLE categorias ADD COLUMN loja_id INT NOT NULL DEFAULT 1 AFTER id');
            console.log('✅ Coluna loja_id adicionada na tabela categorias');
        } else {
            console.log('ℹ️ Coluna loja_id já existe na tabela categorias');
        }
        
        // Verificar se a coluna loja_id já existe na tabela produtos
        const [produtosColumns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'produtos' 
            AND COLUMN_NAME = 'loja_id'
        `);
        
        if (produtosColumns.length === 0) {
            console.log('📝 Adicionando coluna loja_id na tabela produtos...');
            await db.query('ALTER TABLE produtos ADD COLUMN loja_id INT NOT NULL DEFAULT 1 AFTER produto_id');
            console.log('✅ Coluna loja_id adicionada na tabela produtos');
        } else {
            console.log('ℹ️ Coluna loja_id já existe na tabela produtos');
        }
        
        // Adicionar chaves estrangeiras
        console.log('🔗 Adicionando chaves estrangeiras...');
        
        try {
            await db.query(`
                ALTER TABLE categorias 
                ADD CONSTRAINT fk_categorias_loja 
                FOREIGN KEY (loja_id) REFERENCES loja(id) 
                ON DELETE CASCADE ON UPDATE CASCADE
            `);
            console.log('✅ Chave estrangeira adicionada na tabela categorias');
        } catch (error) {
            if (error.code !== 'ER_DUP_KEYNAME') {
                console.log('⚠️ Erro ao adicionar FK em categorias:', error.message);
            } else {
                console.log('ℹ️ Chave estrangeira já existe na tabela categorias');
            }
        }
        
        try {
            await db.query(`
                ALTER TABLE produtos 
                ADD CONSTRAINT fk_produtos_loja 
                FOREIGN KEY (loja_id) REFERENCES loja(id) 
                ON DELETE CASCADE ON UPDATE CASCADE
            `);
            console.log('✅ Chave estrangeira adicionada na tabela produtos');
        } catch (error) {
            if (error.code !== 'ER_DUP_KEYNAME') {
                console.log('⚠️ Erro ao adicionar FK em produtos:', error.message);
            } else {
                console.log('ℹ️ Chave estrangeira já existe na tabela produtos');
            }
        }
        
        console.log('🎉 Migração concluída com sucesso!');
        console.log('🔄 Reinicie o servidor para aplicar as mudanças');
        
    } catch (error) {
        console.error('❌ Erro na migração:', error.message);
    } finally {
        process.exit(0);
    }
}

adicionarColunasLojaId();