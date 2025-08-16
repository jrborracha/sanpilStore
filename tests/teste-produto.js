const fetch = require('node-fetch');

// URL base da API
const API_URL = 'http://localhost:3006';

// Função para testar a criação de um produto com os novos campos
async function criarProdutoTeste() {
    try {
        // Produto de teste com todos os novos campos
        const novoProduto = {
            nome: "Smartphone Test Pro X1",
            descricao: "Smartphone de última geração com câmera de 108MP",
            preco: 2499.99,
            categoria_id: 1,  // Categoria precisa existir no banco
            estoque: 50,
            imagem: "smartphone-x1.jpg",
            // Novos campos
            unidade: "UN",
            status: "ativo",
            cor: "Preto",
            desconto: 10.00,
            estoqueMin: 10,
            estoqueMax: 100,
            marca: "TechPro",
            ncm: "85171231",
            ean: "7891234567890",
            sku: "SMRTPH-X1-PRO-BLK",
            custo: 1799.99,
            fornecedor: "Tech Imports Ltda",
            peso: 0.189,
            frete: 15.50
        };

        // Fazer a requisição POST para criar o produto
        const response = await fetch(`${API_URL}/api/produtos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(novoProduto)
        });

        // Verificar se a requisição foi bem-sucedida
        if (response.ok) {
            const produtoCriado = await response.json();
            console.log('Produto criado com sucesso:');
            console.log(JSON.stringify(produtoCriado, null, 2));
            return produtoCriado;
        } else {
            const erro = await response.json();
            console.error('Erro ao criar produto:', erro);
        }
    } catch (error) {
        console.error('Erro na requisição:', error);
    }
}

// Função para buscar um produto específico
async function buscarProduto(id) {
    try {
        const response = await fetch(`${API_URL}/api/produtos/${id}`);
        
        if (response.ok) {
            const produto = await response.json();
            console.log('Detalhes do produto:');
            console.log(JSON.stringify(produto, null, 2));
            return produto;
        } else {
            const erro = await response.json();
            console.error('Erro ao buscar produto:', erro);
        }
    } catch (error) {
        console.error('Erro na requisição:', error);
    }
}

// Executar o teste
async function executarTeste() {
    console.log('Iniciando teste da API de produtos...');
    
    // Criar um produto de teste
    const produtoCriado = await criarProdutoTeste();
    
    // Se o produto foi criado com sucesso, buscar seus detalhes
    if (produtoCriado && produtoCriado.produto_id) {
        await buscarProduto(produtoCriado.produto_id);
    }
    
    console.log('Teste concluído!');
}

// Executar o teste
executarTeste(); 