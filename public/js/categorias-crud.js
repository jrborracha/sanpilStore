/**
 * CRUD de Categorias - Sistema de Gerenciamento
 * Responsável por todas as operações relacionadas às categorias
 */

class CategoriasCRUD {
    constructor(apiUrl = 'http://localhost:3006') {
        this.apiUrl = apiUrl;
        this.categoriaIdEmEdicao = null;
        this.cache = []; // Inicializa o cache
        
        // Aguarda o DOM estar completamente carregado
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.elementos = this.inicializarElementos();
                this.inicializarEventos();
                console.log('CategoriasCRUD construído com elementos (após DOMContentLoaded):', this.elementos);
            });
        } else {
            this.elementos = this.inicializarElementos();
            this.inicializarEventos();
            console.log('CategoriasCRUD construído com elementos (DOM já carregado):', this.elementos);
        }
    }

    /**
     * Inicializa as referências dos elementos DOM
     */
    inicializarElementos() {
        return {
            form: document.getElementById('categoriaForm'),
            tabela: document.querySelector('#categoriasTable tbody'),
            selectProdutos: document.querySelector('#produtoCategoria'),
            btnAdicionar: document.getElementById('btnAdicionarCategoria'),
            btnCancelar: document.getElementById('btnCancelarEdicao'),
            btnSalvar: document.getElementById('btnSalvarCategoria'),
            inputNome: document.getElementById('categoriaNome'),
            inputSlug: document.getElementById('categoriaSlug')
        };
    }

    /**
     * Inicializa os eventos dos elementos
     */
    inicializarEventos() {
        if (this.elementos.form) {
            this.elementos.form.addEventListener('submit', (e) => this.salvarCategoria(e));
        }
        
        if (this.elementos.btnAdicionar) {
            this.elementos.btnAdicionar.addEventListener('click', () => this.mostrarFormulario());
        }
        
        if (this.elementos.btnCancelar) {
            this.elementos.btnCancelar.addEventListener('click', () => this.cancelarEdicao());
        }

        // Gera automaticamente o slug quando o nome for digitado
        if (this.elementos.inputNome) {
            this.elementos.inputNome.addEventListener('input', (e) => {
                this.elementos.inputSlug.value = this.gerarSlug(e.target.value);
            });
        }

        // Delegação de eventos para botões da tabela
        if (this.elementos.tabela) {
            this.elementos.tabela.addEventListener('click', (e) => {
                const button = e.target.closest('button');
                if (!button) return;

                const id = button.getAttribute('data-id');
                const nome = button.getAttribute('data-nome');

                if (button.classList.contains('btn-edit')) {
                    console.log('Iniciando edição para categoria:', id, nome);
                    this.iniciarEdicao(id, nome);
                } else if (button.classList.contains('btn-danger')) {
                    console.log('Iniciando exclusão para categoria:', id, nome);
                    this.confirmarExclusao(id, nome);
                }
            });
        }
    }

    /**
     * Gera um slug a partir do nome
     */
    gerarSlug(nome) {
        return nome
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Remove acentos
            .replace(/[^a-z0-9\s-]/g, '') // Remove caracteres especiais
            .trim()
            .replace(/\s+/g, '-') // Substitui espaços por hífens
            .replace(/-+/g, '-'); // Remove hífens duplicados
    }

    /**
     * Busca uma categoria no cache
     */
    buscarNoCache(id) {
        return this.cache.find(categoria => categoria.id == id);
    }

    /**
     * Carrega todas as categorias da API
     */
    async carregarCategorias() {
        try {
            this.mostrarCarregamento(true);
            
            let categorias;
            
            // Verificar se o sistema multi-lojas está disponível
            if (window.multiLojas && window.multiLojas.loja) {
                console.log('🏪 Usando sistema multi-lojas para buscar categorias');
                const dados = await window.multiLojas.buscarCategorias();
                categorias = dados.categorias || dados;
            } else {
                console.log('🔄 Usando API direta para buscar categorias');
                const response = await fetch(`${this.apiUrl}/api/categorias`);
                if (!response.ok) {
                    throw new Error(`Erro ${response.status}: ${response.statusText}`);
                }
                categorias = await response.json();
            }
            
            this.cache = categorias; // Atualiza o cache
            this.renderizarTabela(categorias);
            this.atualizarSelectProdutos(categorias);
            
            console.log('Categorias carregadas:', categorias);
        } catch (error) {
            console.error('Erro ao carregar categorias:', error);
            this.mostrarMensagem('Erro ao carregar categorias: ' + error.message, 'erro');
        } finally {
            this.mostrarCarregamento(false);
        }
    }

    /**
     * Renderiza a tabela de categorias
     */
    renderizarTabela(categorias) {
        if (!this.elementos.tabela) return;

        if (categorias.length === 0) {
            this.elementos.tabela.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; padding: 20px; color: #666;">
                        Nenhuma categoria encontrada
                    </td>
                </tr>
            `;
            return;
        }

        this.elementos.tabela.innerHTML = categorias.map(categoria => `
            <tr data-id="${categoria.id}" class="fade-in">
                <td><strong>#${categoria.id}</strong></td>
                <td>${this.escaparHtml(categoria.nome)}</td>
                <td><code>${categoria.slug || '-'}</code></td>
                <td>
                    <div class="acoes-col">
                        <button class="btn-categorias btn-edit" data-id="${categoria.id}" data-nome="${this.escaparHtml(categoria.nome)}" title="Editar categoria">
                            ✏️ Editar
                        </button>
                        <button class="btn-categorias btn-danger" data-id="${categoria.id}" data-nome="${this.escaparHtml(categoria.nome)}" title="Excluir categoria">
                            🗑️ Excluir
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Atualiza o select de categorias no formulário de produtos
     */
    atualizarSelectProdutos(categorias) {
        if (!this.elementos.selectProdutos) return;

        this.elementos.selectProdutos.innerHTML = [
            '<option value="">Selecione uma categoria</option>',
            ...categorias.map(cat => `<option value="${cat.id}">${this.escaparHtml(cat.nome)}</option>`)
        ].join('');
    }

    /**
     * Mostra o formulário para adicionar nova categoria
     */
    mostrarFormulario() {
        console.log('Mostrando formulário de categoria');
        this.limparFormulario();
        
        if (!this.elementos.form) {
            console.error('Elemento form não encontrado!');
            return;
        }
        
        this.elementos.form.style.display = 'block';
        
        if (this.elementos.btnAdicionar) {
            this.elementos.btnAdicionar.style.display = 'none';
        }
        
        if (this.elementos.btnCancelar) {
            this.elementos.btnCancelar.style.display = 'block';
        }
        
        if (this.elementos.inputNome) {
            this.elementos.inputNome.focus();
        }
        
        console.log('Estado do formulário após mostrar:', {
            form: this.elementos.form.style.display,
            btnAdicionar: this.elementos.btnAdicionar?.style.display,
            btnCancelar: this.elementos.btnCancelar?.style.display
        });
    }

    /**
     * Inicia a edição de uma categoria
     */
    async iniciarEdicao(id) {
        try {
            const categoria = await this.buscarNoCache(id) || await (await fetch(`${this.apiUrl}/api/categorias/${id}`)).json();
            
            if (!categoria) {
                throw new Error('Categoria não encontrada!');
            }
            
            this.categoriaIdEmEdicao = id;
            this.elementos.inputNome.value = categoria.nome;
            this.elementos.inputSlug.value = categoria.slug || '';
            
            this.elementos.btnSalvar.textContent = 'Atualizar Categoria';
            this.elementos.btnCancelar.style.display = 'block';
            this.elementos.form.style.display = 'block';
            this.elementos.btnAdicionar.style.display = 'none';
            this.elementos.inputNome.focus();
            
        } catch (error) {
            console.error('Erro ao iniciar edição:', error);
            this.mostrarMensagem('Erro ao carregar dados da categoria', 'erro');
        }
    }

    /**
     * Cancela a edição/criação
     */
    cancelarEdicao() {
        this.categoriaIdEmEdicao = null;
        this.limparFormulario();
        this.elementos.btnSalvar.textContent = 'Cadastrar Categoria';
        this.elementos.btnCancelar.style.display = 'none';
        this.elementos.form.style.display = 'none';
        this.elementos.btnAdicionar.style.display = 'block';
    }

    /**
     * Processa o formulário de categoria (submit)
     */
    async salvarCategoria(event) {
        event.preventDefault();
        
        const nome = this.elementos.inputNome.value.trim();
        const slug = this.elementos.inputSlug.value.trim();
        
        console.log('Salvando categoria:', { nome, slug, id: this.categoriaIdEmEdicao });
        
        // Validar formulário
        if (!this.validarFormulario(nome)) {
            return;
        }
        
        // Preparar dados
        const dados = {
            nome: nome,
            slug: slug || this.gerarSlug(nome)
        };
        
        // Mostrar carregamento
        this.mostrarCarregamento(true);
        
        try {
            // Chamar método unificado de salvamento
            await this.salvarUnificado(dados, this.categoriaIdEmEdicao);
            
            // Limpar formulário e ocultar após sucesso
            this.cancelarEdicao();
            
        } catch (error) {
            console.error('Erro no salvarCategoria:', error);
        } finally {
            this.mostrarCarregamento(false);
        }
    }

    /**
     * Salva a categoria (criar ou atualizar)
     */
    async salvarUnificado(dados, id = null) {
        console.log('Método salvarUnificado chamado', { dados, id });
        
        if (!dados.nome) {
            console.error('Nome da categoria é obrigatório!');
            return;
        }
        
        try {
            let resultado;
            const isEdicao = id !== null;
            
            // Verificar se o sistema multi-lojas está disponível
            if (window.multiLojas && window.multiLojas.loja) {
                console.log('🏪 Usando sistema multi-lojas para salvar categoria');
                if (isEdicao) {
                    resultado = await window.multiLojas.atualizarCategoria(id, dados);
                } else {
                    resultado = await window.multiLojas.criarCategoria(dados);
                }
            } else {
                console.log('🔄 Usando API direta para salvar categoria');
                const url = id 
                    ? `${this.apiUrl}/api/categorias/${id}`
                    : `${this.apiUrl}/api/categorias`;
                
                const method = id ? 'PUT' : 'POST';
                
                console.log(`Enviando requisição ${method} para ${url}`);
                
                const response = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(dados)
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`);
                }
                
                resultado = await response.json();
            }
            
            // Atualizar cache
            if (isEdicao) {
                const index = this.cache.findIndex(cat => cat.id == id);
                if (index !== -1) {
                    this.cache[index] = { ...this.cache[index], ...dados };
                }
            } else {
                this.cache.push(resultado);
            }
            
            const mensagem = id 
                ? 'Categoria atualizada com sucesso!' 
                : 'Categoria cadastrada com sucesso!';
            
            this.mostrarMensagem(mensagem, 'sucesso');
            this.carregarCategorias();
            
        } catch (error) {
            console.error('Erro ao salvar categoria:', error);
            this.mostrarMensagem(`Erro ao salvar categoria: ${error.message}`, 'erro');
        }
    }

    /**
     * Confirma a exclusão de uma categoria
     */
    async confirmarExclusao(id, nome) {
        try {
            // Verificar se existem produtos vinculados à categoria
            const response = await fetch(`${this.apiUrl}/api/produtos?categoria_id=${id}`);
            
            if (response.ok) {
                const produtos = await response.json();
                
                if (produtos.length > 0) {
                    this.mostrarMensagem(
                        `Não é possível excluir a categoria "${nome}" pois existem ${produtos.length} produto(s) vinculado(s) a ela. Remova ou altere a categoria dos produtos primeiro.`,
                        'erro'
                    );
                    return;
                }
            }
            
            // Se não há produtos vinculados, confirmar exclusão
            if (confirm(`Tem certeza que deseja excluir a categoria "${nome}"?\n\nEsta ação não pode ser desfeita.`)) {
                this.deletarCategoria(id);
            }
            
        } catch (error) {
            console.error('Erro ao verificar produtos da categoria:', error);
            // Em caso de erro na verificação, ainda permite a exclusão com confirmação
            if (confirm(`Tem certeza que deseja excluir a categoria "${nome}"?\n\nEsta ação não pode ser desfeita.`)) {
                this.deletarCategoria(id);
            }
        }
    }

    /**
     * Exclui uma categoria
     */
    async deletarCategoria(id) {
        try {
            this.mostrarCarregamento(true);
            
            // Verificar se o sistema multi-lojas está disponível
            if (window.multiLojas && window.multiLojas.loja) {
                console.log('🏪 Usando sistema multi-lojas para deletar categoria');
                await window.multiLojas.deletarCategoria(id);
            } else {
                console.log('🔄 Usando API direta para deletar categoria');
                const response = await fetch(`${this.apiUrl}/api/categorias/${id}`, {
                    method: 'DELETE'
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`);
                }
            }
            
            // Remover do cache
            this.cache = this.cache.filter(cat => cat.id != id);

            this.mostrarMensagem('Categoria excluída com sucesso!', 'sucesso');
            await this.carregarCategorias();
            
        } catch (error) {
            console.error('Erro ao excluir categoria:', error);
            this.mostrarMensagem(`Erro ao excluir categoria: ${error.message}`, 'erro');
        } finally {
            this.mostrarCarregamento(false);
        }
    }

    /**
     * Valida o formulário
     */
    validarFormulario(nome) {
        if (!nome) {
            this.mostrarMensagem('Nome da categoria é obrigatório', 'erro');
            this.elementos.inputNome.focus();
            return false;
        }
        
        if (nome.length < 2) {
            this.mostrarMensagem('Nome da categoria deve ter pelo menos 2 caracteres', 'erro');
            this.elementos.inputNome.focus();
            return false;
        }
        
        return true;
    }

    /**
     * Limpa o formulário
     */
    limparFormulario() {
        this.elementos.inputNome.value = '';
        this.elementos.inputSlug.value = '';
    }

    /**
     * Mostra indicador de carregamento
     */
    mostrarCarregamento(mostrar) {
        if (mostrar) {
            // Desabilita botão e mostra loading
            this.elementos.btnSalvar.disabled = true;
            this.elementos.btnSalvar.innerHTML = `
                <span style="display: inline-flex; align-items: center; gap: 8px;">
                    <span style="width: 16px; height: 16px; border: 2px solid #fff; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></span>
                    Salvando...
                </span>
            `;
            
            // Adiciona classe de loading na tabela
            if (this.elementos.tabela) {
                this.elementos.tabela.closest('table').classList.add('loading');
            }
            
            // Adiciona estilos de animação se não existirem
            if (!document.querySelector('#loading-styles')) {
                const styles = document.createElement('style');
                styles.id = 'loading-styles';
                styles.textContent = `
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `;
                document.head.appendChild(styles);
            }
        } else {
            // Restaura botão
            this.elementos.btnSalvar.disabled = false;
            const textoOriginal = this.categoriaIdEmEdicao ? '💾 Atualizar Categoria' : '💾 Cadastrar Categoria';
            this.elementos.btnSalvar.innerHTML = textoOriginal;
            
            // Remove classe de loading
            if (this.elementos.tabela) {
                this.elementos.tabela.closest('table').classList.remove('loading');
            }
        }
    }

    /**
     * Mostra mensagens para o usuário
     */
    mostrarMensagem(mensagem, tipo = 'info') {
        // Cria elemento de notificação
        const notificacao = document.createElement('div');
        notificacao.className = `notificacao notificacao-${tipo}`;
        
        const icones = {
            'sucesso': '✅',
            'erro': '❌',
            'info': 'ℹ️'
        };
        
        notificacao.innerHTML = `
            <div class="notificacao-conteudo">
                <span class="notificacao-icone">${icones[tipo] || icones.info}</span>
                <span class="notificacao-texto">${mensagem}</span>
                <button class="notificacao-fechar" onclick="this.parentElement.parentElement.remove()">&times;</button>
            </div>
        `;
        
        // Adicionar estilos inline se não existirem
        if (!document.querySelector('#notificacao-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notificacao-styles';
            styles.textContent = `
                .notificacao {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 10000;
                    min-width: 300px;
                    max-width: 500px;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    animation: slideInRight 0.3s ease-out;
                }
                .notificacao-sucesso { background: #d4edda; border-left: 4px solid #28a745; }
                .notificacao-erro { background: #f8d7da; border-left: 4px solid #dc3545; }
                .notificacao-info { background: #d1ecf1; border-left: 4px solid #17a2b8; }
                .notificacao-conteudo {
                    display: flex;
                    align-items: center;
                    padding: 12px 16px;
                    gap: 12px;
                }
                .notificacao-icone { font-size: 18px; }
                .notificacao-texto { flex: 1; color: #2c3e50; font-weight: 500; }
                .notificacao-fechar {
                    background: none;
                    border: none;
                    font-size: 20px;
                    cursor: pointer;
                    color: #6c757d;
                    padding: 0;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }
        
        // Adicionar ao DOM
        document.body.appendChild(notificacao);
        
        // Remover automaticamente após 5 segundos
        setTimeout(() => {
            if (notificacao.parentElement) {
                notificacao.style.animation = 'slideInRight 0.3s ease-out reverse';
                setTimeout(() => notificacao.remove(), 300);
            }
        }, 5000);
    }

    /**
     * Escapa HTML para prevenir XSS
     */
    escaparHtml(texto) {
        const div = document.createElement('div');
        div.textContent = texto;
        return div.innerHTML;
    }

    /**
     * Inicializa o CRUD quando a página carregar
     */
    inicializar() {
        if (!this.elementos) {
            console.error('Elementos não inicializados. Aguardando carregamento do DOM...');
            document.addEventListener('DOMContentLoaded', () => {
                if (!this.elementos) {
                    this.elementos = this.inicializarElementos();
                    this.inicializarEventos();
                }
                this.carregarCategorias();
            });
        } else {
            this.carregarCategorias();
        }
    }
}

// Instância global para uso no HTML
let categoriasCrud;

// Inicializa quando o DOM estiver pronto
function inicializarCategoriasCrud() {
    if (!categoriasCrud) {
        categoriasCrud = new CategoriasCRUD();
        categoriasCrud.inicializar();
        console.log('CategoriasCRUD inicializado');
    } else {
        console.log('CategoriasCRUD já estava inicializado');
    }
}

// Inicializa apenas uma vez quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', inicializarCategoriasCrud);

// Compatibilidade com funções antigas (para não quebrar o HTML existente)
function carregarCategorias() {
    return categoriasCrud?.carregarCategorias();
}

function iniciarEdicao(id, nome) {
    return categoriasCrud?.iniciarEdicao(id, nome);
}

function mostrarFormularioCategoria() {
    return categoriasCrud?.mostrarFormulario();
}

function cancelarEdicao() {
    return categoriasCrud?.cancelarEdicao();
}

function salvarCategoria(event) {
    return categoriasCrud?.salvarCategoria(event);
}

function deletarCategoria(id, nome = null) {
    if (!categoriasCrud) {
        console.error('Sistema de categorias não inicializado');
        return;
    }
    
    // Se o nome não foi fornecido, buscar no cache ou usar um nome genérico
    if (!nome) {
        const categoria = categoriasCrud.buscarNoCache(id);
        nome = categoria ? categoria.nome : 'esta categoria';
    }
    
    return categoriasCrud.confirmarExclusao(id, nome);
}