/**
 * Exemplo de uso da classe Loja
 * Este arquivo demonstra como utilizar a classe Loja em diferentes cenários
 */

// Importa a classe Loja (se estiver usando módulos)
// const Loja = require('./loja.js');

/**
 * Exemplo 1: Criando uma nova loja
 */
function exemploNovaLoja() {
    console.log('=== Exemplo 1: Criando uma nova loja ===');
    
    const loja = new Loja(
        'SANPIL COMERCIO DE PRODUTOS LTDA',
        'Sanpil Store',
        '12.345.678/0001-90',
        '123456789',
        '/images/logo/logoSanpil.gif',
        'contato@sanpil.com.br'
    );
    
    console.log('Loja criada:', loja.toString());
    console.log('Dados JSON:', JSON.stringify(loja.toJSON(), null, 2));
}

/**
 * Exemplo 2: Validação de dados
 */
function exemploValidacao() {
    console.log('\n=== Exemplo 2: Validação de dados ===');
    
    // Loja com dados válidos
    const lojaValida = new Loja(
        'Empresa Exemplo LTDA',
        'Loja Exemplo',
        '11.222.333/0001-81',
        '987654321',
        '/images/logo.png',
        'contato@exemplo.com.br'
    );
    
    const validacaoValida = lojaValida.validar();
    console.log('Loja válida:', validacaoValida);
    
    // Loja com dados inválidos
    const lojaInvalida = new Loja(
        'AB', // Muito curto
        'X',  // Muito curto
        '123', // CNPJ inválido
        '',
        '',
        'email-invalido' // Email inválido
    );
    
    const validacaoInvalida = lojaInvalida.validar();
    console.log('Loja inválida:', validacaoInvalida);
}

/**
 * Exemplo 3: Formatação e validação de CNPJ
 */
function exemploCNPJ() {
    console.log('\n=== Exemplo 3: Formatação e validação de CNPJ ===');
    
    const cnpjSemFormatacao = '11222333000181';
    const cnpjFormatado = Loja.formatarCNPJ(cnpjSemFormatacao);
    console.log('CNPJ formatado:', cnpjFormatado);
    
    const cnpjValido = '11.222.333/0001-81';
    const cnpjInvalido = '11.222.333/0001-99';
    
    console.log('CNPJ válido:', Loja.validarCNPJ(cnpjValido));
    console.log('CNPJ inválido:', Loja.validarCNPJ(cnpjInvalido));
}

/**
 * Exemplo 4: Atualização de dados
 */
function exemploAtualizacao() {
    console.log('\n=== Exemplo 4: Atualização de dados ===');
    
    const loja = new Loja(
        'Empresa Original LTDA',
        'Loja Original',
        '11.222.333/0001-81',
        '123456789',
        '/images/logo-original.png',
        'original@empresa.com.br'
    );
    
    console.log('Dados originais:', loja.toString());
    console.log('Data de atualização original:', loja.dataAtualizacao);
    
    // Simula uma pausa para mostrar a diferença de tempo
    setTimeout(() => {
        loja.atualizar({
            fantasia: 'Nova Loja',
            email: 'novo@empresa.com.br',
            logomarca: '/images/logo-novo.png'
        });
        
        console.log('Dados atualizados:', loja.toString());
        console.log('Nova data de atualização:', loja.dataAtualizacao);
    }, 1000);
}

/**
 * Exemplo 5: Criando loja a partir de dados JSON
 */
function exemploFromJSON() {
    console.log('\n=== Exemplo 5: Criando loja a partir de JSON ===');
    
    const dadosJSON = {
        id: 1,
        razaoSocial: 'EMPRESA TESTE LTDA',
        fantasia: 'Teste Store',
        cnpj: '98.765.432/0001-10',
        inscricaoEstadual: '987654321',
        logomarca: '/images/teste-logo.png',
        email: 'teste@empresa.com.br',
        dataCriacao: '2024-01-15T10:30:00.000Z',
        dataAtualizacao: '2024-01-20T15:45:00.000Z',
        ativo: true
    };
    
    const loja = Loja.fromJSON(dadosJSON);
    console.log('Loja criada a partir de JSON:', loja.toString());
    console.log('ID da loja:', loja.id);
    console.log('Status ativo:', loja.ativo);
}

/**
 * Exemplo 6: Validação de email
 */
function exemploValidacaoEmail() {
    console.log('\n=== Exemplo 6: Validação de email ===');
    
    const emailsParaTeste = [
        'contato@empresa.com.br',
        'usuario@gmail.com',
        'email-invalido',
        'sem@dominio',
        '@semlocal.com',
        'valido@sub.dominio.com.br'
    ];
    
    emailsParaTeste.forEach(email => {
        const valido = Loja.validarEmail(email);
        console.log(`${email}: ${valido ? 'VÁLIDO' : 'INVÁLIDO'}`);
    });
}

/**
 * Exemplo 7: Simulação de operações CRUD
 */
class LojaManager {
    constructor() {
        this.lojas = [];
        this.proximoId = 1;
    }
    
    // Create
    criarLoja(dadosLoja) {
        const loja = new Loja(
            dadosLoja.razaoSocial,
            dadosLoja.fantasia,
            dadosLoja.cnpj,
            dadosLoja.inscricaoEstadual,
            dadosLoja.logomarca,
            dadosLoja.email
        );
        
        const validacao = loja.validar();
        if (!validacao.valido) {
            throw new Error('Dados inválidos: ' + validacao.erros.join(', '));
        }
        
        loja.id = this.proximoId++;
        this.lojas.push(loja);
        return loja;
    }
    
    // Read
    buscarLojaPorId(id) {
        return this.lojas.find(loja => loja.id === id && loja.ativo);
    }
    
    buscarLojaPorCNPJ(cnpj) {
        return this.lojas.find(loja => loja.cnpj === cnpj && loja.ativo);
    }
    
    listarLojasAtivas() {
        return this.lojas.filter(loja => loja.ativo);
    }
    
    // Update
    atualizarLoja(id, novosDados) {
        const loja = this.buscarLojaPorId(id);
        if (!loja) {
            throw new Error('Loja não encontrada');
        }
        
        loja.atualizar(novosDados);
        
        const validacao = loja.validar();
        if (!validacao.valido) {
            throw new Error('Dados inválidos: ' + validacao.erros.join(', '));
        }
        
        return loja;
    }
    
    // Delete (soft delete)
    excluirLoja(id) {
        const loja = this.buscarLojaPorId(id);
        if (!loja) {
            throw new Error('Loja não encontrada');
        }
        
        loja.ativo = false;
        loja.dataAtualizacao = new Date();
        return true;
    }
}

function exemploCRUD() {
    console.log('\n=== Exemplo 7: Operações CRUD ===');
    
    const manager = new LojaManager();
    
    try {
        // Criar lojas
        const loja1 = manager.criarLoja({
            razaoSocial: 'PRIMEIRA EMPRESA LTDA',
            fantasia: 'Primeira Loja',
            cnpj: '11.111.111/0001-11',
            inscricaoEstadual: '111111111',
            logomarca: '/images/loja1.png',
            email: 'contato@primeira.com.br'
        });
        
        const loja2 = manager.criarLoja({
            razaoSocial: 'SEGUNDA EMPRESA LTDA',
            fantasia: 'Segunda Loja',
            cnpj: '22.222.222/0001-22',
            inscricaoEstadual: '222222222',
            logomarca: '/images/loja2.png',
            email: 'contato@segunda.com.br'
        });
        
        console.log('Lojas criadas:', manager.listarLojasAtivas().length);
        
        // Buscar loja
        const lojaEncontrada = manager.buscarLojaPorCNPJ('11.111.111/0001-11');
        console.log('Loja encontrada:', lojaEncontrada.fantasia);
        
        // Atualizar loja
        manager.atualizarLoja(loja1.id, {
            fantasia: 'Primeira Loja Atualizada',
            email: 'novo@primeira.com.br'
        });
        console.log('Loja atualizada:', loja1.fantasia);
        
        // Excluir loja
        manager.excluirLoja(loja2.id);
        console.log('Lojas ativas após exclusão:', manager.listarLojasAtivas().length);
        
    } catch (error) {
        console.error('Erro nas operações CRUD:', error.message);
    }
}

/**
 * Executa todos os exemplos
 */
function executarExemplos() {
    console.log('🏪 EXEMPLOS DE USO DA CLASSE LOJA 🏪\n');
    
    exemploNovaLoja();
    exemploValidacao();
    exemploCNPJ();
    exemploValidacaoEmail();
    exemploFromJSON();
    exemploCRUD();
    
    // Exemplo de atualização com delay
    exemploAtualizacao();
    
    console.log('\n✅ Todos os exemplos foram executados!');
}

// Executa os exemplos se o arquivo for executado diretamente
if (typeof window !== 'undefined') {
    // No browser
    window.executarExemplosLoja = executarExemplos;
    console.log('Para executar os exemplos, chame: executarExemplosLoja()');
} else if (typeof module !== 'undefined' && require.main === module) {
    // No Node.js
    executarExemplos();
}

// Exporta as funções para uso externo
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        executarExemplos,
        LojaManager,
        exemploNovaLoja,
        exemploValidacao,
        exemploCNPJ,
        exemploValidacaoEmail,
        exemploFromJSON,
        exemploCRUD
    };
}