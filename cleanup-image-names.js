const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// Configuração do banco de dados
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '123456',
    database: 'shopdb',
    port: 3306
};

async function cleanupImageNames() {
    console.log('🧹 Iniciando limpeza dos nomes de imagens...');
    
    const imagesDir = path.join(__dirname, 'public', 'images');
    
    if (!fs.existsSync(imagesDir)) {
        console.log('❌ Pasta de imagens não encontrada:', imagesDir);
        return;
    }
    
    let connection;
    
    try {
        // Conectar ao banco de dados
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Conectado ao banco de dados');
        
        // Ler todos os arquivos da pasta images
        const files = fs.readdirSync(imagesDir, { withFileTypes: true });
        
        const renamedFiles = [];
        
        for (const file of files) {
            if (file.isFile()) {
                const fileName = file.name;
                const filePath = path.join(imagesDir, fileName);
                
                // Verificar se o arquivo tem padrão de timestamp: nome-números.extensão
                const timestampPattern = /^(.+)-(\d{13,})\.(\w+)$/;
                const match = fileName.match(timestampPattern);
                
                if (match) {
                    const [, originalName, timestamp, extension] = match;
                    const newFileName = `${originalName}.${extension}`;
                    const newFilePath = path.join(imagesDir, newFileName);
                    
                    // Verificar se já existe um arquivo com o nome original
                    if (fs.existsSync(newFilePath)) {
                        console.log(`⚠️  Arquivo ${newFileName} já existe, pulando ${fileName}`);
                        continue;
                    }
                    
                    try {
                        // Renomear o arquivo
                        fs.renameSync(filePath, newFilePath);
                        console.log(`✅ Renomeado: ${fileName} → ${newFileName}`);
                        
                        renamedFiles.push({
                            oldName: `images/${fileName}`,
                            newName: `images/${newFileName}`
                        });
                        
                    } catch (error) {
                        console.error(`❌ Erro ao renomear ${fileName}:`, error.message);
                    }
                }
            }
        }
        
        // Atualizar referências no banco de dados
        if (renamedFiles.length > 0) {
            console.log('\n🔄 Atualizando referências no banco de dados...');
            
            for (const file of renamedFiles) {
                try {
                    // Atualizar tabela produtos
                    const [result] = await connection.execute(
                        'UPDATE produtos SET imagem = ? WHERE imagem = ?',
                        [file.newName, file.oldName]
                    );
                    
                    if (result.affectedRows > 0) {
                        console.log(`✅ Atualizado no banco: ${file.oldName} → ${file.newName} (${result.affectedRows} registros)`);
                    }
                    
                } catch (error) {
                    console.error(`❌ Erro ao atualizar banco para ${file.oldName}:`, error.message);
                }
            }
        }
        
        console.log(`\n🎉 Limpeza concluída! ${renamedFiles.length} arquivos renomeados.`);
        
    } catch (error) {
        console.error('❌ Erro durante a limpeza:', error.message);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// Função para listar arquivos com timestamp (modo de visualização)
async function listTimestampFiles() {
    console.log('👀 Listando arquivos com timestamp...');
    
    const imagesDir = path.join(__dirname, 'public', 'images');
    
    if (!fs.existsSync(imagesDir)) {
        console.log('❌ Pasta de imagens não encontrada:', imagesDir);
        return;
    }
    
    const files = fs.readdirSync(imagesDir, { withFileTypes: true });
    const timestampFiles = [];
    
    for (const file of files) {
        if (file.isFile()) {
            const fileName = file.name;
            const timestampPattern = /^(.+)-(\d{13,})\.(\w+)$/;
            
            if (timestampPattern.test(fileName)) {
                const match = fileName.match(timestampPattern);
                const [, originalName, timestamp, extension] = match;
                timestampFiles.push({
                    current: fileName,
                    proposed: `${originalName}.${extension}`,
                    timestamp: timestamp
                });
            }
        }
    }
    
    if (timestampFiles.length === 0) {
        console.log('✅ Nenhum arquivo com timestamp encontrado!');
    } else {
        console.log(`\n📋 Encontrados ${timestampFiles.length} arquivos com timestamp:\n`);
        timestampFiles.forEach((file, index) => {
            console.log(`${index + 1}. ${file.current} → ${file.proposed}`);
        });
    }
}

// Verificar argumentos da linha de comando
const args = process.argv.slice(2);

if (args.includes('--list') || args.includes('-l')) {
    listTimestampFiles();
} else if (args.includes('--help') || args.includes('-h')) {
    console.log(`
🧹 Script de Limpeza de Nomes de Imagens

Uso:
  node cleanup-image-names.js          # Executar limpeza
  node cleanup-image-names.js --list   # Listar arquivos com timestamp
  node cleanup-image-names.js --help   # Mostrar esta ajuda

O script irá:
1. Encontrar arquivos com padrão nome-timestamp.extensão
2. Renomear para nome.extensão
3. Atualizar referências no banco de dados
`);
} else {
    cleanupImageNames();
}