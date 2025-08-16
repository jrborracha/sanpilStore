/**
 * Sistema Multi-Lojas - Frontend
 * Adaptações para suportar múltiplas lojas no frontend
 */

class MultiLojas {
    constructor() {
        this.lojaAtual = null;
        this.lojas = [];
        this.baseURL = '/api';
        this.init();
    }

    async init() {
        try {
            console.log('🔄 Inicializando sistema multi-lojas...');
            await this.carregarLojas();
            console.log('🔄 Lojas carregadas:', this.lojas);
            console.log('🔄 Loja atual após carregamento:', this.lojaAtual);
            await this.verificarSistemaMultiLojas();
            this.configurarEventos();
            console.log('✅ Sistema multi-lojas inicializado');
        } catch (error) {
            console.error('Erro ao inicializar sistema multi-lojas:', error);
        }
    }

    // Verificar se o sistema multi-lojas está ativo
    async verificarSistemaMultiLojas() {
        try {
            const response = await fetch(`${this.baseURL}/status/multi-lojas`);
            const status = await response.json();
            
            if (status.ativo) {
                console.log('✅ Sistema Multi-Lojas ativo');
                this.exibirSeletorLoja();
            } else {
                console.log('⚠️ Sistema Multi-Lojas inativo - usando modo legado');
                this.usarModoLegado();
            }
            
            return status;
        } catch (error) {
            console.error('Erro ao verificar sistema multi-lojas:', error);
            this.usarModoLegado();
            return { ativo: false };
        }
    }

    // Carregar lista de lojas disponíveis
    async carregarLojas() {
        try {
            const response = await fetch(`${this.baseURL}/lojas-publicas`);
            this.lojas = await response.json();
            
            // Definir loja padrão se não houver uma selecionada
            if (!this.lojaAtual && this.lojas.length > 0) {
                this.lojaAtual = this.lojas[0];
                localStorage.setItem('loja_atual', JSON.stringify(this.lojaAtual));
            }
            
            return this.lojas;
        } catch (error) {
            console.error('Erro ao carregar lojas:', error);
            return [];
        }
    }

    // Exibir seletor de loja na interface
    exibirSeletorLoja() {
        const seletorExistente = document.getElementById('seletor-loja');
        if (seletorExistente) {
            seletorExistente.remove();
        }

        // Garantir que this.lojas seja um array
        if (!Array.isArray(this.lojas)) {
            console.warn('this.lojas não é um array, inicializando como array vazio');
            this.lojas = [];
        }

        const seletor = document.createElement('div');
        seletor.id = 'seletor-loja';
        seletor.className = 'seletor-loja';
        seletor.innerHTML = `
            <div class="seletor-loja-container">
                <label for="select-loja">Loja:</label>
                <select id="select-loja" class="form-control">
                    ${this.lojas.map(loja => `
                        <option value="${loja.id}" ${this.lojaAtual && this.lojaAtual.id === loja.id ? 'selected' : ''}>
                            ${loja.fantasia}
                        </option>
                    `).join('')}
                </select>
                <div class="loja-info">
                    <span class="loja-stats"></span>
                </div>
            </div>
        `;

        // Adicionar CSS inline se não existir
        if (!document.getElementById('multi-lojas-css')) {
            const style = document.createElement('style');
            style.id = 'multi-lojas-css';
            style.textContent = `
                .seletor-loja {
                    background: #f8f9fa;
                    padding: 15px;
                    border-radius: 8px;
                    margin-bottom: 20px;
                    border: 1px solid #dee2e6;
                }
                .seletor-loja-container {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    flex-wrap: wrap;
                }
                .seletor-loja label {
                    font-weight: bold;
                    margin: 0;
                }
                .seletor-loja select {
                    min-width: 200px;
                }
                .loja-info {
                    color: #6c757d;
                    font-size: 0.9em;
                }
                .loja-stats {
                    background: #e9ecef;
                    padding: 4px 8px;
                    border-radius: 4px;
                }
            `;
            document.head.appendChild(style);
        }

        // Inserir no início do conteúdo principal
        const container = document.querySelector('.container') || document.querySelector('main') || document.body;
        container.insertBefore(seletor, container.firstChild);

        // Configurar evento de mudança
        const selectLoja = document.getElementById('select-loja');
        selectLoja.addEventListener('change', (e) => {
            this.selecionarLoja(parseInt(e.target.value));
        });

        this.atualizarInfoLoja();
    }

    // Selecionar uma loja específica
    async selecionarLoja(lojaId) {
        const loja = this.lojas.find(l => l.id === lojaId);
        if (!loja) {
            console.error('Loja não encontrada:', lojaId);
            return;
        }

        this.lojaAtual = loja;
        localStorage.setItem('loja_atual', JSON.stringify(loja));
        
        this.atualizarInfoLoja();
        
        // Disparar evento personalizado
        window.dispatchEvent(new CustomEvent('lojaAlterada', {
            detail: { loja: this.lojaAtual }
        }));

        // Recarregar dados se necessário
        if (typeof window.recarregarDados === 'function') {
            await window.recarregarDados();
        }
    }

    // Atualizar informações da loja na interface
    atualizarInfoLoja() {
        const statsElement = document.querySelector('.loja-stats');
        if (statsElement && this.lojaAtual && this.lojaAtual.estatisticas) {
            const stats = this.lojaAtual.estatisticas;
            statsElement.textContent = `${stats.total_categorias} categorias, ${stats.total_produtos} produtos`;
        }
    }

    // Configurar eventos globais
    configurarEventos() {
        // Restaurar loja salva no localStorage
        const lojaSalva = localStorage.getItem('loja_atual');
        if (lojaSalva) {
            try {
                this.lojaAtual = JSON.parse(lojaSalva);
            } catch (error) {
                console.error('Erro ao restaurar loja salva:', error);
                localStorage.removeItem('loja_atual');
            }
        }

        // Evento para quando a loja é alterada
        window.addEventListener('lojaAlterada', (event) => {
            console.log('Loja alterada para:', event.detail.loja.fantasia);
        });
    }

    // Usar modo legado (sem multi-lojas)
    usarModoLegado() {
        console.log('Usando modo legado - sistema single-loja');
        this.baseURL = '/api';
        
        // Ocultar seletor se existir
        const seletor = document.getElementById('seletor-loja');
        if (seletor) {
            seletor.style.display = 'none';
        }
    }

    // Métodos para APIs multi-lojas

    // Buscar produtos da loja atual
    async buscarProdutos(filtros = {}) {
        console.log('🔍 buscarProdutos chamada no multi-lojas.js');
        console.log('🔍 Debug - this:', this);
        console.log('🔍 Debug - this.lojaAtual:', this.lojaAtual);
        console.log('🔍 Debug - filtros:', filtros);
        
        let tentativas = 0;
        const maxTentativas = 3;
        let ultimoErro = null;
        
        while (tentativas < maxTentativas) {
            try {
                if (!this.lojaAtual) {
                    console.warn('⚠️ Nenhuma loja selecionada em buscarProdutos');
                    // Em vez de lançar erro, tentar usar a primeira loja disponível
                    if (this.lojas && this.lojas.length > 0) {
                        console.log('⚠️ Usando primeira loja disponível:', this.lojas[0]);
                        this.lojaAtual = this.lojas[0];
                    } else {
                        // Tentar buscar lojas novamente
                        console.log('🔄 Tentando buscar lojas novamente...');
                        await this.carregarLojas();
                        
                        if (this.lojas && this.lojas.length > 0) {
                            console.log('✅ Lojas carregadas com sucesso:', this.lojas.length);
                            this.lojaAtual = this.lojas[0];
                            console.log('✅ Usando primeira loja:', this.lojaAtual.fantasia);
                        } else {
                            console.error('❌ Nenhuma loja disponível após nova tentativa');
                            throw new Error('Nenhuma loja selecionada ou disponível');
                        }
                    }
                }

                const params = new URLSearchParams(filtros);
                const url = `${this.baseURL}/produtos/loja/${this.lojaAtual.id}?${params}`;
                console.log('🔍 URL para buscar produtos:', url);
                
                console.log('⏳ Iniciando fetch para produtos...');
                const response = await fetch(url);
                console.log('✅ Resposta recebida:', response.status, response.statusText);
                
                if (!response.ok) {
                    console.error('❌ Erro na resposta:', response.status, response.statusText);
                    throw new Error(`Erro ao buscar produtos: ${response.statusText}`);
                }
                
                const data = await response.json();
                console.log('✅ Produtos recebidos:', data);
                console.log('✅ Quantidade de produtos:', Array.isArray(data) ? data.length : (data.produtos ? data.produtos.length : 'Desconhecido'));
                return data;
                
            } catch (error) {
                tentativas++;
                ultimoErro = error;
                console.warn(`⚠️ Tentativa ${tentativas}/${maxTentativas} falhou:`, error.message);
                
                if (tentativas < maxTentativas) {
                    // Aguardar antes da próxima tentativa (tempo exponencial)
                    const tempoEspera = 1000 * Math.pow(2, tentativas - 1); // 1s, 2s, 4s...
                    console.log(`⏳ Aguardando ${tempoEspera}ms antes da próxima tentativa...`);
                    await new Promise(resolve => setTimeout(resolve, tempoEspera));
                }
            }
        }
        
        console.error('❌ Todas as tentativas falharam em buscarProdutos:', ultimoErro);
         // Retornar array vazio em vez de lançar erro para evitar quebrar a UI
         return { produtos: [] };
     }

    // Buscar categorias da loja atual
    async buscarCategorias() {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/categorias/loja/${this.lojaAtual.id}`);
        
        if (!response.ok) {
            throw new Error(`Erro ao buscar categorias: ${response.statusText}`);
        }
        
        return await response.json();
    }

    // Buscar categorias com contagem de produtos
    async buscarCategoriasComProdutos() {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/categorias/loja/${this.lojaAtual.id}/com-produtos`);
        
        if (!response.ok) {
            throw new Error(`Erro ao buscar categorias: ${response.statusText}`);
        }
        
        return await response.json();
    }

    // Criar produto na loja atual
    async criarProduto(dadosProduto) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/produtos/loja/${this.lojaAtual.id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dadosProduto)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao criar produto');
        }
        
        return await response.json();
    }

    // Atualizar produto na loja atual
    async atualizarProduto(produtoId, dadosProduto) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/produtos/loja/${this.lojaAtual.id}/${produtoId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dadosProduto)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao atualizar produto');
        }
        
        return await response.json();
    }

    // Excluir produto da loja atual
    async excluirProduto(produtoId) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/produtos/loja/${this.lojaAtual.id}/${produtoId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao excluir produto');
        }
        
        return await response.json();
    }

    // Criar categoria na loja atual
    async criarCategoria(dadosCategoria) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/categorias/loja/${this.lojaAtual.id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dadosCategoria)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao criar categoria');
        }
        
        return await response.json();
    }

    // Atualizar categoria na loja atual
    async atualizarCategoria(categoriaId, dadosCategoria) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/categorias/loja/${this.lojaAtual.id}/${categoriaId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dadosCategoria)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao atualizar categoria');
        }
        
        return await response.json();
    }

    // Excluir categoria da loja atual
    async excluirCategoria(categoriaId) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const response = await fetch(`${this.baseURL}/categorias/loja/${this.lojaAtual.id}/${categoriaId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao excluir categoria');
        }
        
        return await response.json();
    }

    // Upload de imagem para a loja atual
    async uploadImagem(arquivo) {
        if (!this.lojaAtual) {
            throw new Error('Nenhuma loja selecionada');
        }

        const formData = new FormData();
        formData.append('image', arquivo);

        const response = await fetch(`${this.baseURL}/produtos/loja/${this.lojaAtual.id}/upload-image`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao fazer upload da imagem');
        }
        
        return await response.json();
    }

    // Getters
    get loja() {
        return this.lojaAtual;
    }

    get todasLojas() {
        return this.lojas;
    }
}

// Instância global
window.multiLojas = new MultiLojas();

// Compatibilidade com código existente
window.addEventListener('DOMContentLoaded', () => {
    // Aguardar inicialização
    setTimeout(() => {
        if (window.multiLojas && window.multiLojas.lojaAtual) {
            console.log('Sistema Multi-Lojas inicializado com loja:', window.multiLojas.lojaAtual.fantasia);
        }
    }, 1000);
});