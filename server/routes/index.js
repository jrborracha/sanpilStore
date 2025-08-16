// c:\SITES\shopping\routes\index.js
const readline = require('readline-sync');
const db = require('../db'); // ajuste o caminho conforme onde está seu arquivo db.js

async function verificarEstruturaTabela() {
  const conn = await db.getConnection();
  try {
    // Verifica se a tabela produtos existe
    const [tables] = await conn.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'produtos'
    `);

    if (tables.length === 0) {
      // Se a tabela não existe, cria ela
      await conn.query(`
        CREATE TABLE produtos (
          produto_id INT AUTO_INCREMENT PRIMARY KEY,
          nome VARCHAR(255) NOT NULL,
          preco DECIMAL(10,2) NOT NULL,
          slug VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
      console.log('✅ Tabela produtos criada com sucesso!');
      return;
    }

    // Verifica e adiciona colunas se necessário
    const [columns] = await conn.query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'produtos'
    `);

    const colunasExistentes = columns.map(col => col.COLUMN_NAME);
    const alteracoes = [];

    if (!colunasExistentes.includes('produto_id')) {
      alteracoes.push('ADD COLUMN produto_id INT AUTO_INCREMENT PRIMARY KEY FIRST');
    }
    if (!colunasExistentes.includes('nome')) {
      alteracoes.push('ADD COLUMN nome VARCHAR(255) NOT NULL');
    }
    if (!colunasExistentes.includes('preco')) {
      alteracoes.push('ADD COLUMN preco DECIMAL(10,2) NOT NULL');
    }
    if (!colunasExistentes.includes('slug')) {
      alteracoes.push('ADD COLUMN slug VARCHAR(255) NOT NULL');
    }
    if (!colunasExistentes.includes('created_at')) {
      alteracoes.push('ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
    }
    if (!colunasExistentes.includes('updated_at')) {
      alteracoes.push('ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
    }

    if (alteracoes.length > 0) {
      const alterQuery = `ALTER TABLE produtos ${alteracoes.join(', ')}`;
      await conn.query(alterQuery);
      console.log('✅ Estrutura da tabela atualizada com sucesso!');
    }

    // Verifica e corrige tipos de dados
    for (const col of columns) {
      if (col.COLUMN_NAME === 'preco' && col.DATA_TYPE !== 'decimal') {
        await conn.query('ALTER TABLE produtos MODIFY COLUMN preco DECIMAL(10,2) NOT NULL');
        console.log('✅ Tipo da coluna preco corrigido para DECIMAL(10,2)');
      }
      if (col.COLUMN_NAME === 'produto_id' && col.DATA_TYPE !== 'int') {
        await conn.query('ALTER TABLE produtos MODIFY COLUMN produto_id INT AUTO_INCREMENT PRIMARY KEY');
        console.log('✅ Tipo da coluna produto_id corrigido para INT AUTO_INCREMENT');
      }
    }

  } catch (error) {
    console.error('❌ Erro ao verificar estrutura da tabela:', error.message);
  } finally {
    conn.release();
  }
}

function criarSlug(nome) {
  return nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function listarProdutos() {
  const conn = await db.getConnection();
  try {
    const [rows] = await conn.query('SELECT produto_id as id, nome, preco FROM produtos ORDER BY produto_id');
    if (rows.length === 0) {
      console.log('📭 Nenhum produto cadastrado.');
      return;
    }
    console.log('🛍️ Produtos cadastrados:');
    rows.forEach((produto) => {
      const preco = Number(produto.preco);
      console.log(`ID: ${produto.id}, Nome: ${produto.nome}, Preço: R$ ${preco.toFixed(2).replace('.', ',')}`);
    });
  } catch (error) {
    console.error('❌ Erro ao listar produtos:', error.message);
  } finally {
    conn.release();
  }
}

async function inserirProduto() {
  try {
    const nome = readline.question('Digite o nome do produto: ').trim();
    if (!nome) {
      console.log('❌ Nome do produto não pode estar vazio!');
      return;
    }

    const precoStr = readline.question('Digite o preço do produto: ');
    const preco = parseFloat(precoStr);
    if (isNaN(preco) || preco <= 0) {
      console.log('❌ Preço inválido! Digite um número maior que zero.');
      return;
    }

    const slug = criarSlug(nome);
    
    const conn = await db.getConnection();
    try {
      const sql = 'INSERT INTO produtos (nome, preco, slug) VALUES (?, ?, ?)';
      await conn.query(sql, [nome, preco, slug]);
      console.log('✅ Produto inserido com sucesso!');
      console.log(`🔗 Slug gerado: ${slug}`);
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('❌ Erro ao inserir produto:', error.message);
  }
}

async function excluirProduto() {
  try {
    const idStr = readline.question('Digite o ID do produto que deseja excluir: ');
    const id = parseInt(idStr);
    
    if (isNaN(id) || id <= 0) {
      console.log('❌ ID inválido! Digite um número maior que zero.');
      return;
    }

    const conn = await db.getConnection();
    try {
      const sql = 'DELETE FROM produtos WHERE produto_id = ?';
      const [result] = await conn.query(sql, [id]);

      if (result.affectedRows > 0) {
        console.log('🗑️ Produto excluído com sucesso!');
      } else {
        console.log('❌ Nenhum produto encontrado com esse ID.');
      }
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('❌ Erro ao excluir produto:', error.message);
  }
}

async function main() {
  try {
    // Verifica e atualiza a estrutura da tabela antes de começar
    await verificarEstruturaTabela();

    let opcao;
    do {
      console.log(`
📦 MENU:
1 - Listar produtos
2 - Inserir novo produto
3 - Excluir produto
0 - Sair
      `);
      opcao = readline.questionInt('Escolha uma opção: ');

      switch (opcao) {
        case 1:
          await listarProdutos();
          break;
        case 2:
          await inserirProduto();
          break;
        case 3:
          await excluirProduto();
          break;
        case 0:
          console.log('👋 Encerrando...');
          break;
        default:
          console.log('❌ Opção inválida!');
      }
    } while (opcao !== 0);
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  } finally {
    await db.closePool();
  }
}

main();


