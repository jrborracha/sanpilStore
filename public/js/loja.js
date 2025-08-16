/**
 * Classe Loja - Representa uma loja no sistema
 * @author Sistema de E-commerce
 * @version 1.0
 */
class Loja {
    /**
     * Construtor da classe Loja
     * @param {string} razaoSocial - Razão social da empresa
     * @param {string} fantasia - Nome fantasia da empresa
     * @param {string} cnpj - CNPJ da empresa (formato: 00.000.000/0000-00)
     * @param {string} inscricaoEstadual - Inscrição estadual da empresa
     * @param {string} logomarca - URL ou caminho da logomarca
     * @param {string} email - Email de contato da loja
     */
    constructor(razaoSocial = '', fantasia = '', cnpj = '', inscricaoEstadual = '', logomarca = '', email = '') {
        this.razaoSocial = razaoSocial;
        this.fantasia = fantasia;
        this.cnpj = cnpj;
        this.inscricaoEstadual = inscricaoEstadual;
        this.logomarca = logomarca;
        this.email = email;
        this.id = null; // ID será definido pelo banco de dados
        this.dataCriacao = new Date();
        this.dataAtualizacao = new Date();
        this.ativo = true;
    }

    /**
     * Valida o CNPJ
     * @param {string} cnpj - CNPJ a ser validado
     * @returns {boolean} - True se válido, false caso contrário
     */
    static validarCNPJ(cnpj) {
        // Remove caracteres não numéricos
        cnpj = cnpj.replace(/[^\d]/g, '');
        
        // Verifica se tem 14 dígitos
        if (cnpj.length !== 14) return false;
        
        // Verifica se todos os dígitos são iguais
        if (/^(\d)\1{13}$/.test(cnpj)) return false;
        
        // Validação dos dígitos verificadores
        let tamanho = cnpj.length - 2;
        let numeros = cnpj.substring(0, tamanho);
        let digitos = cnpj.substring(tamanho);
        let soma = 0;
        let pos = tamanho - 7;
        
        for (let i = tamanho; i >= 1; i--) {
            soma += numeros.charAt(tamanho - i) * pos--;
            if (pos < 2) pos = 9;
        }
        
        let resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
        if (resultado != digitos.charAt(0)) return false;
        
        tamanho = tamanho + 1;
        numeros = cnpj.substring(0, tamanho);
        soma = 0;
        pos = tamanho - 7;
        
        for (let i = tamanho; i >= 1; i--) {
            soma += numeros.charAt(tamanho - i) * pos--;
            if (pos < 2) pos = 9;
        }
        
        resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
        return resultado == digitos.charAt(1);
    }

    /**
     * Valida o email
     * @param {string} email - Email a ser validado
     * @returns {boolean} - True se válido, false caso contrário
     */
    static validarEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    /**
     * Formata o CNPJ
     * @param {string} cnpj - CNPJ sem formatação
     * @returns {string} - CNPJ formatado
     */
    static formatarCNPJ(cnpj) {
        cnpj = cnpj.replace(/[^\d]/g, '');
        return cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    }

    /**
     * Valida todos os campos obrigatórios
     * @returns {object} - Objeto com resultado da validação
     */
    validar() {
        const erros = [];
        
        if (!this.razaoSocial || this.razaoSocial.trim().length < 3) {
            erros.push('Razão Social deve ter pelo menos 3 caracteres');
        }
        
        if (!this.fantasia || this.fantasia.trim().length < 2) {
            erros.push('Nome Fantasia deve ter pelo menos 2 caracteres');
        }
        
        if (!this.cnpj || !Loja.validarCNPJ(this.cnpj)) {
            erros.push('CNPJ inválido');
        }
        
        if (!this.email || !Loja.validarEmail(this.email)) {
            erros.push('Email inválido');
        }
        
        return {
            valido: erros.length === 0,
            erros: erros
        };
    }

    /**
     * Valida todos os campos obrigatórios da loja
     * @returns {boolean} - True se todos os campos são válidos, false caso contrário
     */
    validarTodosCampos() {
        const resultado = this.validar();
        if (!resultado.valido) {
            console.log('Erros de validação da loja:', resultado.erros);
            console.log('Dados da loja:', {
                razaoSocial: this.razaoSocial,
                fantasia: this.fantasia,
                cnpj: this.cnpj,
                email: this.email
            });
        }
        return resultado.valido;
    }

    /**
     * Converte a instância para objeto JSON
     * @returns {object} - Objeto com os dados da loja
     */
    toJSON() {
        return {
            id: this.id,
            razaoSocial: this.razaoSocial,
            fantasia: this.fantasia,
            cnpj: this.cnpj,
            inscricaoEstadual: this.inscricaoEstadual,
            logomarca: this.logomarca,
            email: this.email,
            dataCriacao: this.dataCriacao,
            dataAtualizacao: this.dataAtualizacao,
            ativo: this.ativo
        };
    }

    /**
     * Cria uma instância da classe a partir de um objeto
     * @param {object} dados - Objeto com os dados da loja
     * @returns {Loja} - Nova instância da classe Loja
     */
    static fromJSON(dados) {
        const loja = new Loja(
            dados.razaoSocial,
            dados.fantasia,
            dados.cnpj,
            dados.inscricaoEstadual,
            dados.logomarca,
            dados.email
        );
        
        if (dados.id) loja.id = dados.id;
        if (dados.dataCriacao) loja.dataCriacao = new Date(dados.dataCriacao);
        if (dados.dataAtualizacao) loja.dataAtualizacao = new Date(dados.dataAtualizacao);
        if (dados.ativo !== undefined) loja.ativo = dados.ativo;
        
        return loja;
    }

    /**
     * Atualiza os dados da loja
     * @param {object} novosDados - Objeto com os novos dados
     */
    atualizar(novosDados) {
        if (novosDados.razaoSocial !== undefined) this.razaoSocial = novosDados.razaoSocial;
        if (novosDados.fantasia !== undefined) this.fantasia = novosDados.fantasia;
        if (novosDados.cnpj !== undefined) this.cnpj = novosDados.cnpj;
        if (novosDados.inscricaoEstadual !== undefined) this.inscricaoEstadual = novosDados.inscricaoEstadual;
        if (novosDados.logomarca !== undefined) this.logomarca = novosDados.logomarca;
        if (novosDados.email !== undefined) this.email = novosDados.email;
        if (novosDados.ativo !== undefined) this.ativo = novosDados.ativo;
        
        this.dataAtualizacao = new Date();
    }

    /**
     * Retorna uma representação em string da loja
     * @returns {string} - String representando a loja
     */
    toString() {
        return `Loja: ${this.fantasia} (${this.razaoSocial}) - CNPJ: ${this.cnpj}`;
    }
}

// Exporta a classe para uso em outros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Loja;
}

// Disponibiliza globalmente no browser
if (typeof window !== 'undefined') {
    window.Loja = Loja;
}