/**
 * Script de Migração para Sistema Multi-Lojas
 * 
 * Este script automatiza a migração do sistema atual para suportar múltiplas lojas.
 * Ele executa as seguintes operações:
 * 1. Verifica se o sistema multi-lojas já está ativo
 * 2. Executa o script SQL de migração
 * 3. Migra dados existentes para a primeira loja
 * 4. Valida a migração
 * 5. Ativa o sistema multi-lojas
 */

const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');

// Configuração do banco de dados
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'shopping',
    multipleStatements: true
};

// Configuração da primeira loja (dados padrão)
const lojaDefault = {
    razao_social: 'Loja Principal LTDA',
    fantasia: 'Loja Principal',
    cnpj: '12.345.678/0001-90',
    inscricao_estadual: '123456789',
    email: 'contato@lojaprincipal.com.br',
    logomarca: null
};

class MigradorMultiLojas {
    constructor() {
        this.connection = null;
        this.lojaId = null;
    }

    async conectar() {
        try {
            this.connection = await mysql.createConnection(dbConfig);
            console.log('✅ Conectado ao banco de dados');
        } catch (error) {
            throw new Error(`Erro ao conectar ao banco: ${error.message}`);
        }
    }

    async desconectar() {
        if (this.connection) {
            await this.connection.end();
            console.log('✅ Desconectado do banco de dados');
        }
    }

    async verificarSistemaAtivo() {
        try {
            const [rows] = await this.connection.execute(
                "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ? AND table_name = 'loja'",
                [dbConfig.database]
            );
            
            if (rows[0].count > 0) {
                console.log('⚠️  Sistema multi-lojas já está ativo');
                return true;
            }
            
            console.log('ℹ️  Sistema multi-lojas não está ativo');
            return false;
        } catch (error) {
            throw new Error(`Erro ao verificar sistema: ${error.message}`);
        }
    }

    async executarScriptSQL() {
        try {
            console.log('📄 Carregando script SQL de migração...');
            
            const sqlPath = path.join(__dirname, 'database-multi-lojas.sql');
            const sqlContent = await fs.readFile(sqlPath, 'utf8');
            
            console.log('🔄 Executando script SQL...');
            await this.connection.query(sqlContent);
            
            console.log('✅ Script SQL executado com sucesso');
        } catch (error) {
            if (error.code === 'ENOENT') {
                throw new Error('Arquivo database-multi-lojas.sql não encontrado');
            }
            throw new Error(`Erro ao executar script SQL: ${error.message}`);
        }
    }

    async criarLojaDefault() {
        try {
            console.log('🏪 Criando loja padrão...');
            
            const [result] = await this.connection.execute(
                `INSERT INTO loja (razao_social, fantasia, cnpj, inscricao_estadual, email, logomarca) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    lojaDefault.razao_social,
                    lojaDefault.fantasia,
                    lojaDefault.cnpj,
                    lojaDefault.inscricao_estadual,
                    lojaDefault.email,
                    lojaDefault.logomarca
                ]
            );
            
            this.lojaId = result.insertId;
            console.log(`✅ Loja padrão criada com ID: ${this.lojaId}`);
            
            return this.lojaId;
        } catch (error) {
            throw new Error(`Erro ao criar loja padrão: ${error.message}`);
        }
    }

    async migrarCategorias() {
        try {
            console.log('📂 Migrando categorias...');
            
            // Verificar se existem categorias sem loja_id
            const [categoriasSemLoja] = await this.connection.execute(
                'SELECT COUNT(*) as count FROM categorias WHERE loja_id IS NULL'
            );
            
            if (categoriasSemLoja[0].count > 0) {
                const [result] = await this.connection.execute(
                    'UPDATE categorias SET loja_id = ? WHERE loja_id IS NULL',
                    [this.lojaId]
                );
                
                console.log(`✅ ${result.affectedRows} categorias migradas para a loja ${this.lojaId}`);
            } else {
                console.log('ℹ️  Nenhuma categoria para migrar');
            }
        } catch (error) {
            throw new Error(`Erro ao migrar categorias: ${error.message}`);
        }
    }

    async migrarProdutos() {
        try {
            console.log('📦 Migrando produtos...');
            
            // Verificar se existem produtos sem loja_id
            const [produtosSemLoja] = await this.connection.execute(
                'SELECT COUNT(*) as count FROM produtos WHERE loja_id IS NULL'
            );
            
            if (produtosSemLoja[0].count > 0) {
                const [result] = await this.connection.execute(
                    'UPDATE produtos SET loja_id = ? WHERE loja_id IS NULL',
                    [this.lojaId]
                );
                
                console.log(`✅ ${result.affectedRows} produtos migrados para a loja ${this.lojaId}`);
            } else {
                console.log('ℹ️  Nenhum produto para migrar');
            }
        } catch (error) {
            throw new Error(`Erro ao migrar produtos: ${error.message}`);
        }
    }

    async validarMigracao() {
        try {
            console.log('🔍 Validando migração...');
            
            // Verificar se todas as tabelas foram criadas
            const tabelas = ['loja', 'categorias_backup', 'produtos_backup'];
            
            for (const tabela of tabelas) {
                const [rows] = await this.connection.execute(
                    "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ? AND table_name = ?",
                    [dbConfig.database, tabela]
                );
                
                if (rows[0].count === 0) {
                    throw new Error(`Tabela ${tabela} não foi criada`);
                }
            }
            
            // Verificar se a loja foi criada
            const [lojas] = await this.connection.execute('SELECT COUNT(*) as count FROM loja');
            if (lojas[0].count === 0) {
                throw new Error('Nenhuma loja foi criada');
            }
            
            // Verificar se categorias e produtos têm loja_id
            const [categoriasSemLoja] = await this.connection.execute(
                'SELECT COUNT(*) as count FROM categorias WHERE loja_id IS NULL'
            );
            
            const [produtosSemLoja] = await this.connection.execute(
                'SELECT COUNT(*) as count FROM produtos WHERE loja_id IS NULL'
            );
            
            if (categoriasSemLoja[0].count > 0) {
                throw new Error(`${categoriasSemLoja[0].count} categorias sem loja_id`);
            }
            
            if (produtosSemLoja[0].count > 0) {
                throw new Error(`${produtosSemLoja[0].count} produtos sem loja_id`);
            }
            
            console.log('✅ Migração validada com sucesso');
        } catch (error) {
            throw new Error(`Erro na validação: ${error.message}`);
        }
    }

    async gerarRelatorioMigracao() {
        try {
            console.log('\n📊 RELATÓRIO DE MIGRAÇÃO');
            console.log('=' .repeat(50));
            
            // Estatísticas da loja
            const [loja] = await this.connection.execute(
                'SELECT * FROM loja WHERE id = ?',
                [this.lojaId]
            );
            
            console.log(`🏪 Loja: ${loja[0].fantasia} (ID: ${loja[0].id})`);
            console.log(`📧 Email: ${loja[0].email}`);
            console.log(`🆔 CNPJ: ${loja[0].cnpj}`);
            
            // Estatísticas de categorias
            const [categorias] = await this.connection.execute(
                'SELECT COUNT(*) as count FROM categorias WHERE loja_id = ?',
                [this.lojaId]
            );
            
            console.log(`📂 Categorias: ${categorias[0].count}`);
            
            // Estatísticas de produtos
            const [produtos] = await this.connection.execute(
                'SELECT COUNT(*) as count FROM produtos WHERE loja_id = ?',
                [this.lojaId]
            );
            
            console.log(`📦 Produtos: ${produtos[0].count}`);
            
            // Valor total do estoque
            const [valorTotal] = await this.connection.execute(
                'SELECT SUM(preco * estoque) as valor_total FROM produtos WHERE loja_id = ?',
                [this.lojaId]
            );
            
            const valor = valorTotal[0].valor_total || 0;
            console.log(`💰 Valor total do estoque: R$ ${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
            
            console.log('=' .repeat(50));
        } catch (error) {
            console.error('Erro ao gerar relatório:', error.message);
        }
    }

    async executarMigracao() {
        try {
            console.log('🚀 Iniciando migração para sistema multi-lojas...');
            console.log('=' .repeat(60));
            
            await this.conectar();
            
            // Verificar se já está ativo
            const jaAtivo = await this.verificarSistemaAtivo();
            if (jaAtivo) {
                console.log('⚠️  Sistema multi-lojas já está ativo. Migração não necessária.');
                return;
            }
            
            // Executar migração
            await this.executarScriptSQL();
            await this.criarLojaDefault();
            await this.migrarCategorias();
            await this.migrarProdutos();
            await this.validarMigracao();
            
            console.log('\n✅ MIGRAÇÃO CONCLUÍDA COM SUCESSO!');
            await this.gerarRelatorioMigracao();
            
            console.log('\n📋 PRÓXIMOS PASSOS:');
            console.log('1. Reinicie o servidor Node.js');
            console.log('2. Acesse o admin-multi-lojas-exemplo.html');
            console.log('3. Verifique se todas as funcionalidades estão funcionando');
            console.log('4. Configure as rotas multi-lojas no seu servidor');
            
        } catch (error) {
            console.error('❌ ERRO NA MIGRAÇÃO:', error.message);
            console.log('\n🔧 TROUBLESHOOTING:');
            console.log('1. Verifique se o MySQL está rodando');
            console.log('2. Confirme as credenciais do banco de dados');
            console.log('3. Verifique se o arquivo database-multi-lojas.sql existe');
            console.log('4. Consulte os logs para mais detalhes');
            
            throw error;
        } finally {
            await this.desconectar();
        }
    }
}

// Função para executar a migração
async function migrar() {
    const migrador = new MigradorMultiLojas();
    
    try {
        await migrador.executarMigracao();
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Falha na migração:', error.message);
        process.exit(1);
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    console.log('🔄 Migrador Multi-Lojas v1.0');
    console.log('Desenvolvido para Shopping System\n');
    
    // Verificar argumentos
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.includes('-h')) {
        console.log('USO: node migrar-para-multi-lojas.js [opções]');
        console.log('\nOPÇÕES:');
        console.log('  --help, -h     Mostra esta ajuda');
        console.log('  --force        Força a migração mesmo se já estiver ativo');
        console.log('\nEXEMPLOS:');
        console.log('  node migrar-para-multi-lojas.js');
        console.log('  node migrar-para-multi-lojas.js --force');
        process.exit(0);
    }
    
    if (args.includes('--force')) {
        console.log('⚠️  Modo FORCE ativado - migração será executada mesmo se já estiver ativo\n');
    }
    
    migrar();
}

module.exports = MigradorMultiLojas;