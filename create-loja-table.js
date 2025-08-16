const db = require('./db');

async function createLojaTable() {
    try {
        console.log('Criando tabela loja...');
        
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS loja (
                id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID único da loja',
                razao_social VARCHAR(255) NOT NULL COMMENT 'Razão social da empresa',
                fantasia VARCHAR(255) NOT NULL COMMENT 'Nome fantasia da empresa',
                cnpj VARCHAR(18) NOT NULL UNIQUE COMMENT 'CNPJ da empresa',
                inscricao_estadual VARCHAR(20) DEFAULT NULL COMMENT 'Inscrição estadual da empresa',
                logomarca VARCHAR(500) DEFAULT NULL COMMENT 'URL ou caminho da logomarca',
                email VARCHAR(255) NOT NULL COMMENT 'Email de contato da loja',
                ativo BOOLEAN DEFAULT TRUE COMMENT 'Status ativo/inativo da loja',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de criação do registro',
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data da última atualização',
                
                INDEX idx_cnpj (cnpj),
                INDEX idx_fantasia (fantasia),
                INDEX idx_email (email),
                INDEX idx_ativo (ativo),
                
                CONSTRAINT chk_razao_social_length CHECK (CHAR_LENGTH(razao_social) >= 3),
                CONSTRAINT chk_fantasia_length CHECK (CHAR_LENGTH(fantasia) >= 2),
                CONSTRAINT chk_cnpj_format CHECK (cnpj REGEXP '^[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}/[0-9]{4}-[0-9]{2}$'),
                CONSTRAINT chk_email_format CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$')
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tabela de lojas do sistema multi-lojas';
        `;
        
        await db.query(createTableSQL);
        console.log('✅ Tabela loja criada com sucesso!');
        
        // Inserir loja padrão se não existir
        const insertDefaultSQL = `
            INSERT IGNORE INTO loja (
                id, razao_social, fantasia, cnpj, inscricao_estadual, logomarca, email
            ) VALUES (
                1,
                'LOJA PRINCIPAL LTDA',
                'Loja Principal',
                '12.345.678/0001-90',
                '123456789',
                '/images/logo/logo-principal.png',
                'contato@lojaprincipal.com.br'
            );
        `;
        
        await db.query(insertDefaultSQL);
        console.log('✅ Loja padrão inserida com sucesso!');
        
        // Verificar se a tabela foi criada
        const [rows] = await db.query('SELECT COUNT(*) as count FROM loja');
        console.log(`📊 Total de lojas: ${rows[0].count}`);
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Erro ao criar tabela loja:', error);
        process.exit(1);
    }
}

createLojaTable();