// Configuração da API
const API_URL_PRODUTOS = 'http://localhost:3006/api';

// Cache para produtos e categorias
let produtosCache = [];

// Função para gerar slug automaticamente
function gerarSlug(texto) {
    if (!texto) return '';
    
    return texto
        .toLowerCase() // Converter para minúsculas
        .normalize('NFD') // Normalizar para decompor acentos
        .replace(/[\u0300-\u036f]/g, '') // Remover acentos
        .replace(/[^a-z0-9\s-]/g, '') // Remover caracteres especiais exceto espaços e hífens
        .trim() // Remover espaços no início e fim
        .replace(/\s+/g, '-') // Substituir espaços por hífens
        .replace(/-+/g, '-') // Remover hífens duplicados
        .replace(/^-|-$/g, ''); // Remover hífens no início e fim
}

// Função para configurar geração automática de slug
function configurarSlugAutomatico() {
    const nomeInput = document.getElementById('produtoNome');
    const slugInput = document.getElementById('produtoSlug');
    
    if (nomeInput && slugInput) {
        nomeInput.addEventListener('input', function() {
            const slug = gerarSlug(this.value);
            slugInput.value = slug;
            console.log('[SLUG] Slug gerado automaticamente:', slug);
        });
        
        console.log('[SLUG] Configuração de slug automático ativada');
    } else {
        console.warn('[SLUG] Campos de nome ou slug não encontrados');
    }
}

// DECLARAÇÃO PRECOCE DAS FUNÇÕES NO ESCOPO GLOBAL (para evitar problemas de timing)
console.log('[INIT] Inicializando funções globais de produtos...');

// Definir inicializarProdutos como uma função vazia inicialmente para evitar erros
window.inicializarProdutos = function() {
    console.log('[WARN] Versão temporária de inicializarProdutos chamada. A função real será definida mais tarde.');
    // A implementação real será definida mais tarde
};

// Buscar todos os produtos
async function fetchProdutos() {
    try {
        console.log('[SEARCH] Buscando produtos...');
        showLoading('produtosTable');
        
        let produtos = [];
        let tentativas = 0;
        const maxTentativas = 3;
        let ultimoErro = null;
        
        // Debug: verificar estado do sistema multi-lojas
        console.log('[DEBUG] Debug - window.multiLojas:', window.multiLojas);
        console.log('[DEBUG] Debug - window.multiLojas?.lojaAtual:', window.multiLojas?.lojaAtual);
        
        while (tentativas < maxTentativas) {
            try {
                // Verificar se o sistema multi-lojas está disponível
                if (window.multiLojas && window.multiLojas.lojaAtual) {
                    console.log('[MULTI-STORE] Usando sistema multi-lojas para buscar produtos');
                    console.log('[MULTI-STORE] Loja atual:', window.multiLojas.lojaAtual);
                    const dados = await window.multiLojas.buscarProdutos();
                    produtos = dados.produtos || dados;
                    break; // Sucesso, sair do loop
                } else {
                    console.log('[API] Usando API direta para buscar produtos');
                    const response = await fetch(`${API_URL_PRODUTOS}/produtos`);
                    if (!response.ok) {
                        throw new Error(`Erro HTTP: ${response.status}`);
                    }
                    produtos = await response.json();
                    break; // Sucesso, sair do loop
                }
            } catch (error) {
                tentativas++;
                ultimoErro = error;
                console.warn(`[WARN] Tentativa ${tentativas}/${maxTentativas} falhou:`, error.message);
                
                if (tentativas < maxTentativas) {
                    // Aguardar antes da próxima tentativa (tempo exponencial)
                    const tempoEspera = 1000 * Math.pow(2, tentativas - 1); // 1s, 2s, 4s...
                    console.log(`⏳ Aguardando ${tempoEspera}ms antes da próxima tentativa...`);
                    await new Promise(resolve => setTimeout(resolve, tempoEspera));
                }
            }
        }
        
        if (produtos && produtos.length > 0) {
            console.log('[SUCCESS] Produtos carregados:', produtos.length);
            produtosCache = produtos;
            renderizarTabelaProdutos(produtos);
        } else {
            if (ultimoErro) {
                throw ultimoErro; // Relançar o último erro se não conseguimos produtos
            } else {
                console.log('[WARN] Nenhum produto encontrado');
                renderizarTabelaProdutos([]);
            }
        }
        
    } catch (error) {
        console.error('[ERROR] Erro ao buscar produtos:', error);
        showMessage(`Erro ao carregar produtos: ${error.message}`, 'error');
        showEmptyState('produtosTable', `Erro ao carregar produtos: ${error.message}`);
    }
}

// Renderizar tabela de produtos (versão simplificada para admin)
function renderizarTabelaProdutos(produtos) {
    console.log('[RENDER] renderizarTabelaProdutos chamada com', produtos.length, 'produtos');
    
    const tbody = document.querySelector('#produtosTable tbody');
    if (!tbody) {
        console.error('[ERROR] Tbody não encontrado para #produtosTable');
        return;
    }
    
    // Adicionar função global para editar imagem diretamente
window.editarImagemProduto = async function(id, imagemAtual) {
    const produto = produtosCache.find(p => (p.produto_id || p.id) == id);
    if (!produto) {
        showMessage('Produto não encontrado', 'error');
        return;
    }
    
    const novoPath = prompt('Digite o novo caminho da imagem:', imagemAtual || produto.imagem || '');
    if (novoPath === null) return; // Usuário cancelou
    if (novoPath === produto.imagem) {
        showMessage('O caminho da imagem não foi alterado', 'info');
        return;
    }
    
    try {
        // Normalizar caminho antes de salvar
        const pathNormalizado = normalizarCaminhoRelativo(novoPath);
        
        // Atualizar apenas o campo de imagem no banco de dados
        const produtoId = produto.produto_id || produto.id;
        console.log(`[IMAGE] Atualizando imagem do produto ${produtoId} para: ${pathNormalizado}`);
        
        // Verificar se o sistema multi-lojas está disponível
        if (window.multiLojas && window.multiLojas.lojaAtual) {
            console.log('[MULTI-STORE] Usando sistema multi-lojas para atualizar imagem');
            await window.multiLojas.atualizarProduto(produtoId, { imagem: pathNormalizado });
        } else {
            console.log('[API] Usando API direta para atualizar imagem');
            const response = await fetch(`${API_URL_PRODUTOS}/produtos/${produtoId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ imagem: pathNormalizado })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao atualizar imagem do produto');
            }
        }
        
        // Atualizar o cache
        produto.imagem = pathNormalizado;
        
        // Recarregar a tabela
        renderizarTabelaProdutos(produtosCache);
        
        showMessage('Imagem do produto atualizada com sucesso!', 'success');
    } catch (error) {
        console.error('[ERROR] Erro ao atualizar imagem do produto:', error);
        showMessage(error.message || 'Erro ao atualizar imagem do produto', 'error');
    }
}
    
    tbody.innerHTML = '';
    
    if (produtos.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td colspan="8" style="text-align: center; padding: 20px; color: #666;">
                Nenhum produto encontrado
            </td>
        `;
        tbody.appendChild(row);
        console.log('[INFO] Nenhum produto para exibir');
        return;
    }
    
    produtos.forEach(produto => {
        const row = document.createElement('tr');
        
        // Normalizar caminho da imagem com helper
        const imagemSrc = getImageUrl(produto.imagem);
        
        // Determinar status badge
        let statusBadge = '';
        const status = produto.status || 'ativo';
        switch(status.toLowerCase()) {
            case 'ativo':
                statusBadge = `<span class="status-badge status-ativo">${status}</span>`;
                break;
            case 'inativo':
                statusBadge = `<span class="status-badge status-inativo">${status}</span>`;
                break;
            case 'promocao':
                statusBadge = `<span class="status-badge status-promocao">${status}</span>`;
                break;
            default:
                statusBadge = `<span class="status-badge status-ativo">${status}</span>`;
        }
        
        row.innerHTML = `
            <td style="text-align: center; font-weight: bold; color: var(--primary-color);">${produto.produto_id || produto.id}</td>
            <td style="text-align: center;">
                <div style="position: relative; display: inline-block;">
                    <img src="${imagemSrc}" 
                         alt="${produto.nome}" 
                         style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; border: 2px solid var(--border-color); box-shadow: var(--shadow);"
                         onerror="this.onerror=null; this.src='/images/produto-sem-imagem.svg';">
                    ${produto.desconto && produto.desconto > 0 ? `<span style="position: absolute; top: -5px; right: -5px; background: var(--danger-color); color: white; border-radius: 50%; width: 20px; height: 20px; font-size: 10px; display: flex; align-items: center; justify-content: center; font-weight: bold;">${produto.desconto}%</span>` : ''}
                </div>
            </td>
            <td>
                <div>
                    <div style="font-weight: 600; color: var(--text-color); margin-bottom: 4px;">${produto.nome}</div>
                    ${produto.descricao ? `<small style="color: var(--secondary-color); line-height: 1.4;">${produto.descricao.length > 50 ? produto.descricao.substring(0, 50) + '...' : produto.descricao}</small>` : ''}
                    ${produto.marca ? `<div style="margin-top: 4px;"><span style="background: var(--light-bg); color: var(--secondary-color); padding: 2px 6px; border-radius: 4px; font-size: 11px;">MARCA: ${produto.marca}</span></div>` : ''}
                </div>
            </td>
            <td style="color: var(--secondary-color); font-weight: 500;">${produto.categoria_nome || '-'}</td>
            <td style="font-weight: 600; color: var(--success-color);">R$ ${parseFloat(produto.preco || 0).toFixed(2)}</td>
            <td style="text-align: center;">
                <span style="background: ${produto.estoque > 10 ? 'var(--success-color)' : produto.estoque > 0 ? 'var(--warning-color)' : 'var(--danger-color)'}; color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: 500;">
                    ${produto.estoque || 0} un
                </span>
            </td>
            <td style="text-align: center;">
                ${statusBadge}
            </td>
            <td style="text-align: center;">
                <div style="display: flex; gap: 4px; justify-content: center;">
                    <button class="btn btn-sm btn-primary" onclick="editarProdutoInline(${JSON.stringify(produto).replace(/"/g, '&quot;')})" title="Editar Produto">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
    
    console.log(`[SUCCESS] ${produtos.length} produtos renderizados na tabela`);
}

// Criar novo produto
async function criarProduto(dados) {
    try {
        let novoProduto;
        
        // Verificar se o sistema multi-lojas está disponível
        if (window.multiLojas && window.multiLojas.loja) {
            console.log('[MULTI-STORE] Usando sistema multi-lojas para criar produto');
            novoProduto = await window.multiLojas.criarProduto(dados);
        } else {
            console.log('[API] Usando API direta para criar produto');
            const response = await fetch(`${API_URL_PRODUTOS}/produtos`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dados)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao criar produto');
            }
            
            novoProduto = await response.json();
        }
        
        showMessage('Produto criado com sucesso!', 'success');
        
        // Atualizar cache
        produtosCache.push(novoProduto);
        
        return novoProduto;
    } catch (error) {
        console.error('Erro ao criar produto:', error);
        showMessage(error.message || 'Erro ao criar produto', 'error');
        throw error;
    }
}

// Atualizar produto
async function atualizarProduto(id, dados) {
    try {
        let produtoAtualizado;
        
        // Verificar se o sistema multi-lojas está disponível
        if (window.multiLojas && window.multiLojas.loja) {
            console.log('[MULTI-STORE] Usando sistema multi-lojas para atualizar produto');
            produtoAtualizado = await window.multiLojas.atualizarProduto(id, dados);
        } else {
            console.log('[API] Usando API direta para atualizar produto');
            const response = await fetch(`${API_URL_PRODUTOS}/produtos/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dados)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao atualizar produto');
            }
            
            produtoAtualizado = await response.json();
        }
        
        showMessage('Produto atualizado com sucesso!', 'success');
        
        // Atualizar cache
        const index = produtosCache.findIndex(prod => (prod.produto_id || prod.id) == id);
        if (index !== -1) {
            produtosCache[index] = produtoAtualizado;
        }
        
        return produtoAtualizado;
    } catch (error) {
        console.error('Erro ao atualizar produto:', error);
        showMessage(error.message || 'Erro ao atualizar produto', 'error');
        throw error;
    }
}

// Excluir produto
async function excluirProduto(id) {
    const produto = produtosCache.find(prod => (prod.produto_id || prod.id) == id);
    const nomeProduto = produto ? produto.nome : 'este produto';
    
    if (!confirm(`Tem certeza que deseja excluir "${nomeProduto}"?`)) {
        return;
    }
    
    try {
        // Verificar se o sistema multi-lojas está disponível
        if (window.multiLojas && window.multiLojas.loja) {
            console.log('[MULTI-STORE] Usando sistema multi-lojas para excluir produto');
            await window.multiLojas.excluirProduto(id);
        } else {
            console.log('[API] Usando API direta para excluir produto');
            const response = await fetch(`${API_URL_PRODUTOS}/produtos/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao excluir produto');
            }
        }
        
        showMessage('Produto excluído com sucesso!', 'success');
        
        // Remover do cache
        produtosCache = produtosCache.filter(prod => (prod.produto_id || prod.id) != id);
        
        // Recarregar lista
        await fetchProdutos();
        
    } catch (error) {
        console.error('Erro ao excluir produto:', error);
        showMessage(error.message || 'Erro ao excluir produto', 'error');
    }
}

// Buscar um produto específico
async function buscarProduto(id) {
    try {
        // Verificar cache primeiro
        const produtoCache = produtosCache.find(prod => (prod.produto_id || prod.id) == id);
        if (produtoCache) {
            return produtoCache;
        }
        
        const response = await fetch(`${API_URL_PRODUTOS}/produtos/${id}`);
        if (!response.ok) {
            throw new Error('Produto não encontrado');
        }
        
        return await response.json();
    } catch (error) {
        console.error('Erro ao buscar produto:', error);
        throw error;
    }
}

// Editar produto
async function editarProduto(id) {
    try {
        const produto = await buscarProduto(id);
        
        // Preencher todos os campos do formulário
        document.getElementById('produtoId').value = produto.produto_id || produto.id;
        document.getElementById('produtoNome').value = produto.nome || '';
        document.getElementById('produtoSlug').value = produto.slug || '';
        document.getElementById('produtoDescricao').value = produto.descricao || '';
        document.getElementById('produtoCategoria').value = produto.categoria_id || '';
        document.getElementById('produtoMarca').value = produto.marca || '';
        document.getElementById('produtoCor').value = produto.cor || '';
        document.getElementById('produtoStatus').value = produto.status || 'ativo';
        document.getElementById('produtoImagem').value = produto.imagem || '';
        document.getElementById('produtoPreco').value = produto.preco || '';
        document.getElementById('produtoDesconto').value = produto.desconto || '';
        document.getElementById('produtoCusto').value = produto.custo || '';
        document.getElementById('produtoFrete').value = produto.frete || '';
        document.getElementById('produtoEstoque').value = produto.estoque || '';
        document.getElementById('produtoEstoqueMin').value = produto.estoque_min || '';
        document.getElementById('produtoEstoqueMax').value = produto.estoque_max || '';
        document.getElementById('produtoUnidade').value = produto.unidade || 'UN';
        document.getElementById('produtoFornecedor').value = produto.fornecedor || '';
        document.getElementById('produtoPeso').value = produto.peso || '';
        document.getElementById('produtoSku').value = produto.sku || '';
        document.getElementById('produtoEan').value = produto.ean || '';
        document.getElementById('produtoNcm').value = produto.ncm || '';
        
        // Alterar título do modal
        document.getElementById('produtoModalLabel').textContent = 'Editar Produto';
        
            // Abrir modal (com verificação de segurança)
    try {
        const modalElement = document.getElementById('produtoModal');
        if (modalElement && typeof bootstrap !== 'undefined') {
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        } else {
            console.warn('Modal ou Bootstrap não disponível para novo produto');
        }
    } catch (error) {
        console.error('Erro ao abrir modal para novo produto:', error);
    }
        
    } catch (error) {
        console.error('Erro ao carregar produto:', error);
        showMessage('Erro ao carregar produto para edição', 'error');
    }
}

// Mostrar formulário de novo produto
function showProdutoForm() {
    // Limpar formulário
    document.getElementById('produtoForm').reset();
    document.getElementById('produtoId').value = '';
    
    // Mostrar formulário
    const form = document.getElementById('produtoForm');
    if (form) {
        form.style.display = 'block';
    }
    
    // Ocultar formulário de nova categoria se estiver visível
    ocultarFormNovaCategoria();
    
    // Ocultar botão de adicionar e mostrar botão de cancelar
    const btnAdicionar = document.getElementById('btnAdicionarProduto');
    if (btnAdicionar) {
        btnAdicionar.style.display = 'none';
    }
    
    const btnCancelar = document.getElementById('btnCancelarEdicaoProduto');
    if (btnCancelar) {
        btnCancelar.style.display = 'inline-flex';
    }
    
    // Definir valores padrão
    document.getElementById('produtoStatus').value = 'ativo';
    document.getElementById('produtoUnidade').value = 'UN';
    
    // Resetar a prévia da imagem
    const previewImg = document.getElementById('previewImg');
    if (previewImg) {
        previewImg.src = '/images/produto-sem-imagem.svg';
    }
    
    // Carregar categorias - será feito pelo js/categorias.js
    // carregarCategoriasSelect();
    
    // Abrir modal (com verificação de segurança)
    try {
        const modalElement = document.getElementById('produtoModal');
        if (modalElement && typeof bootstrap !== 'undefined') {
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        } else {
            console.warn('Modal ou Bootstrap não disponível');
        }
    } catch (error) {
        console.error('Erro ao abrir modal:', error);
    }
}

// Função auxiliar para exibir mensagens
function showMessage(message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${message}`);
    
    if (type === 'error') {
        alert(`[ERROR] ${message}`);
    } else if (type === 'success') {
        alert(`[SUCCESS] ${message}`);
    } else {
        alert(`[INFO] ${message}`);
    }
}

// Função para visualizar imagem do produto
function visualizarImagemProduto() {
    const imagemPath = document.getElementById('produtoImagem').value.trim();
    if (!imagemPath) {
        showMessage('Nenhum caminho de imagem informado', 'info');
        return;
    }
    
    // Normalizar o caminho da imagem
    let url = imagemPath;
    if (!url.startsWith('http') && !url.startsWith('/')) {
        url = '/' + url;
    }
    
    // Abrir em nova aba
    window.open(url, '_blank');
}

// Função para exportar lista de produtos com caminhos de imagem
window.exportarListaImagens = function() {
    if (!produtosCache || produtosCache.length === 0) {
        showMessage('Nenhum produto disponível para exportar', 'error');
        return;
    }
    
    // Criar lista formatada
    let listaTexto = 'ID,Nome,Caminho da Imagem\n';
    produtosCache.forEach(produto => {
        const id = produto.produto_id || produto.id;
        const nome = produto.nome.replace(/,/g, ' ');
        const imagem = produto.imagem || '';
        listaTexto += `${id},"${nome}","${imagem}"\n`;
    });
    
    // Criar blob e link para download
    const blob = new Blob([listaTexto], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'lista_imagens_produtos.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showMessage(`Lista de ${produtosCache.length} produtos exportada com sucesso!`, 'success');
}

// Função para importar lista de caminhos de imagem
window.importarListaImagens = async function() {
    // Criar input de arquivo temporário
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.csv';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
    
    // Quando o arquivo for selecionado
    fileInput.onchange = async function() {
        if (!fileInput.files || !fileInput.files[0]) {
            document.body.removeChild(fileInput);
            return;
        }
        
        const file = fileInput.files[0];
        const reader = new FileReader();
        
        reader.onload = async function(e) {
            try {
                const conteudo = e.target.result;
                const linhas = conteudo.split('\n');
                
                // Verificar cabeçalho
                const cabecalho = linhas[0];
                if (!cabecalho.includes('ID') || !cabecalho.includes('Caminho da Imagem')) {
                    throw new Error('Formato de arquivo inválido. O CSV deve ter colunas ID e Caminho da Imagem');
                }
                
                // Processar linhas
                let atualizados = 0;
                let erros = 0;
                
                for (let i = 1; i < linhas.length; i++) {
                    const linha = linhas[i].trim();
                    if (!linha) continue;
                    
                    // Extrair ID e caminho da imagem (considerando possíveis vírgulas dentro de aspas)
                    const regex = /([^,]+),"([^"]*)","([^"]*)"/;
                    const match = linha.match(regex);
                    
                    if (!match) {
                        console.error('Linha inválida:', linha);
                        erros++;
                        continue;
                    }
                    
                    const id = match[1].trim();
                    const novoPath = match[3].trim();
                    
                    if (!id || !novoPath) {
                        console.error('ID ou caminho da imagem vazios:', linha);
                        erros++;
                        continue;
                    }
                    
                    try {
                        // Verificar se o sistema multi-lojas está disponível
                        if (window.multiLojas && window.multiLojas.lojaAtual) {
                            await window.multiLojas.atualizarProduto(id, { imagem: novoPath });
                        } else {
                            const response = await fetch(`${API_URL_PRODUTOS}/produtos/${id}`, {
                                method: 'PATCH',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({ imagem: novoPath })
                            });
                            
                            if (!response.ok) {
                                throw new Error(`Erro ao atualizar produto ${id}`);
                            }
                        }
                        
                        // Atualizar cache
                        const produto = produtosCache.find(p => (p.produto_id || p.id) == id);
                        if (produto) {
                            produto.imagem = novoPath;
                        }
                        
                        atualizados++;
                    } catch (error) {
                        console.error(`Erro ao atualizar produto ${id}:`, error);
                        erros++;
                    }
                }
                
                // Recarregar tabela
                renderizarTabelaProdutos(produtosCache);
                
                // Mostrar resultado
                showMessage(`Importação concluída: ${atualizados} produtos atualizados, ${erros} erros.`, 'success');
                
            } catch (error) {
                console.error('Erro ao processar arquivo:', error);
                showMessage(`Erro ao processar arquivo: ${error.message}`, 'error');
            }
            
            document.body.removeChild(fileInput);
        };
        
        reader.onerror = function() {
            showMessage('Erro ao ler o arquivo', 'error');
            document.body.removeChild(fileInput);
        };
        
        reader.readAsText(file);
    };
    
    fileInput.click();
}

// Salvar produto (nova ou edição)
async function salvarProduto() {
    console.log('[SAVE] salvarProduto chamada');
    
    try {
        // Validar formulário
        const form = document.getElementById('produtoForm');
        if (!form) {
            console.error('[ERROR] Formulário produtoForm não encontrado');
            alert('[ERROR] Erro: Formulário não encontrado');
            return;
        }
        
        console.log('[VALIDATE] Validando formulário...');
        if (!form.checkValidity()) {
            console.warn('[WARN] Formulário inválido');
            form.reportValidity();
            return;
        }
        
        console.log('[SUCCESS] Formulário válido, coletando dados...');
        
        // Coletar dados de todos os campos
        console.log('[DATA] Coletando dados dos campos...');
        
        // Verificar se os campos essenciais existem
        const nomeElement = document.getElementById('produtoNome');
        const categoriaElement = document.getElementById('produtoCategoria');
        const precoElement = document.getElementById('produtoPreco');
        
        if (!nomeElement) {
            console.error('[ERROR] Campo produtoNome não encontrado');
            alert('[ERROR] Erro: Campo nome não encontrado');
            return;
        }
        
        if (!categoriaElement) {
            console.error('[ERROR] Campo produtoCategoria não encontrado');
            alert('[ERROR] Erro: Campo categoria não encontrado');
            return;
        }
        
        if (!precoElement) {
            console.error('[ERROR] Campo produtoPreco não encontrado');
            alert('[ERROR] Erro: Campo preço não encontrado');
            return;
        }
        
        const dados = {
            nome: nomeElement.value.trim(),
            // slug será gerado automaticamente no backend
            descricao: document.getElementById('produtoDescricao')?.value.trim() || '',
            categoria_id: categoriaElement.value,
            marca: document.getElementById('produtoMarca')?.value.trim() || '',
            cor: document.getElementById('produtoCor')?.value.trim() || '',
            status: document.getElementById('produtoStatus')?.value || 'ativo',
            imagem: normalizarCaminhoRelativo(document.getElementById('produtoImagem')?.value.trim()),
            preco: parseFloat(precoElement.value) || 0,
            desconto: parseFloat(document.getElementById('produtoDesconto')?.value) || 0,
            custo: parseFloat(document.getElementById('produtoCusto')?.value) || 0,
            frete: parseFloat(document.getElementById('produtoFrete')?.value) || 0,
            estoque: parseInt(document.getElementById('produtoEstoque')?.value) || 0,
            estoqueMin: parseInt(document.getElementById('produtoEstoqueMin')?.value) || 0,
            estoqueMax: parseInt(document.getElementById('produtoEstoqueMax')?.value) || 100,
            unidade: document.getElementById('produtoUnidade')?.value || 'UN',
            fornecedor: document.getElementById('produtoFornecedor')?.value.trim() || '',
            peso: parseFloat(document.getElementById('produtoPeso')?.value) || 0,
            sku: document.getElementById('produtoSku')?.value.trim() || '',
            ean: document.getElementById('produtoEan')?.value.trim() || '',
            ncm: document.getElementById('produtoNcm')?.value.trim() || ''
        };
        
        console.log('[DATA] Dados coletados:', dados);
        
        // Validações avançadas
        console.log('[VALIDATE] Executando validações...');
        const validationErrors = validateProdutoData(dados);
        if (validationErrors.length > 0) {
            console.error('[ERROR] Erro de validação:', validationErrors[0]);
            showMessage(validationErrors[0], 'error');
            return;
        }
        console.log('[SUCCESS] Validações passaram');
        
        const idElement = document.getElementById('produtoId');
        const id = idElement ? idElement.value : null;
        console.log('[ID] ID do produto:', id || 'novo produto');
        
        // Verificar se já existe produto com mesmo nome (exceto o atual se for edição)
        console.log('[CHECK] Verificando duplicatas...');
        const produtoExistente = produtosCache.find(prod => 
            prod.nome.toLowerCase() === dados.nome.toLowerCase() && 
            (!id || (prod.produto_id || prod.id) != id)
        );
        
        if (produtoExistente) {
            console.error('[ERROR] Produto duplicado encontrado:', produtoExistente);
            showMessage('Já existe um produto com este nome', 'error');
            return;
        }
        console.log('[SUCCESS] Nenhuma duplicata encontrada');
        
        if (id) {
            // Atualizar produto existente
            console.log('[UPDATE] Atualizando produto existente...');
            if (typeof atualizarProduto === 'function') {
                await atualizarProduto(id, dados);
            } else {
                console.error('[ERROR] Função atualizarProduto não disponível');
                alert('[ERROR] Erro: Função de atualização não disponível');
                return;
            }
        } else {
            // Criar novo produto
            console.log('[CREATE] Criando novo produto...');
            if (typeof criarProduto === 'function') {
                await criarProduto(dados);
            } else {
                console.error('[ERROR] Função criarProduto não disponível');
                alert('[ERROR] Erro: Função de criação não disponível');
                return;
            }
        }
        
        console.log('[SUCCESS] Produto salvo com sucesso!');
        
        // Fechar modal (com verificação de segurança)
        try {
            const modalElement = document.getElementById('produtoModal');
            if (modalElement && typeof bootstrap !== 'undefined') {
                const modal = bootstrap.Modal.getInstance(modalElement);
                if (modal) {
                    modal.hide();
                }
            }
        } catch (error) {
            console.error('Erro ao fechar modal:', error);
        }
        
        // Recarregar lista de produtos
        await fetchProdutos();
        
        // Ocultar formulário após salvar com sucesso
        const formContainer = document.getElementById('produtoFormContainer');
        if (formContainer) {
            formContainer.style.display = 'none';
            console.log('[SUCCESS] Formulário ocultado após salvar produto');
        }
        
    } catch (error) {
        console.error('Erro ao salvar produto:', error);
        showMessage('Erro ao salvar produto', 'error');
    }
}

// Validar dados do produto
function validateProdutoData(dados) {
    const errors = [];
    
    if (!dados.nome) {
        errors.push('Nome do produto é obrigatório');
    } else if (dados.nome.length > 255) {
        errors.push('Nome do produto deve ter no máximo 255 caracteres');
    }
    
    if (!dados.categoria_id) {
        errors.push('Categoria é obrigatória');
    }
    
    if (!dados.preco || dados.preco <= 0) {
        errors.push('Preço deve ser maior que zero');
    }
    
    if (dados.preco > 999999.99) {
        errors.push('Preço não pode exceder R$ 999.999,99');
    }
    
    if (dados.desconto < 0 || dados.desconto > 100) {
        errors.push('Desconto deve estar entre 0% e 100%');
    }
    
    if (dados.estoque < 0) {
        errors.push('Estoque não pode ser negativo');
    }
    
    if (dados.estoque_min < 0) {
        errors.push('Estoque mínimo não pode ser negativo');
    }
    
    if (dados.estoque_max > 0 && dados.estoque_max < dados.estoque_min) {
        errors.push('Estoque máximo deve ser maior que o estoque mínimo');
    }
    
    if (dados.peso < 0) {
        errors.push('Peso não pode ser negativo');
    }
    
    return errors;
}

// Função removida - usar a do js/categorias.js para evitar conflitos

// Gerar slug automaticamente
function gerarSlug(nome) {
    return nome
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^\w\s-]/g, '') // Remove caracteres especiais
        .replace(/\s+/g, '-') // Substitui espaços por hífen
        .replace(/--+/g, '-') // Remove hífens duplicados
        .trim();
}

// Funções para nova categoria no modal de produto
function mostrarFormNovaCategoria() {
    const form = document.getElementById('novaCategoriaForm');
    if (form) {
        form.style.display = 'block';
    }
}

function ocultarFormNovaCategoria() {
    const form = document.getElementById('novaCategoriaForm');
    if (form) {
        form.style.display = 'none';
        // Limpar campos
        document.getElementById('novaCategoriaNome').value = '';
        document.getElementById('novaCategoriaDescricao').value = '';
    }
}

async function salvarNovaCategoria() {
    try {
        const nome = document.getElementById('novaCategoriaNome').value.trim();
        const descricao = document.getElementById('novaCategoriaDescricao').value.trim();
        
        if (!nome) {
            showMessage('Nome da categoria é obrigatório', 'error');
            return;
        }
        
        if (nome.length > 100) {
            showMessage('Nome da categoria deve ter no máximo 100 caracteres', 'error');
            return;
        }
        
        // Verificar se já existe categoria com mesmo nome
        const categoriaExistente = categoriasCache.find(cat => 
            cat.nome.toLowerCase() === nome.toLowerCase()
        );
        
        if (categoriaExistente) {
            showMessage('Já existe uma categoria com este nome', 'error');
            return;
        }
        
        const response = await fetch(`${API_URL_PRODUTOS}/categorias`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: nome, descricao })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Erro ao criar categoria');
        }
        
        const novaCategoria = await response.json();
        
        // Adicionar ao cache
        categoriasCache.push(novaCategoria);
        
        // Adicionar nova categoria ao select
        const select = document.getElementById('produtoCategoria');
        const option = document.createElement('option');
        option.value = novaCategoria.id;
        option.textContent = novaCategoria.nome;
        option.selected = true;
        select.appendChild(option);
        
        // Ocultar formulário
        ocultarFormNovaCategoria();
        
        showMessage('Categoria criada com sucesso!', 'success');
        
    } catch (error) {
        console.error('Erro ao criar categoria:', error);
        showMessage(error.message || 'Erro ao criar categoria', 'error');
    }
}

// Funções utilitárias
function getImageUrl(imagePath) {
    if (!imagePath || !String(imagePath).trim()) return '/images/produto-sem-imagem.svg';
    const p = String(imagePath).trim();

    // URLs externas e data URIs
    if (/^(https?:)?\/\//i.test(p)) return p;
    if (p.startsWith('data:')) return p;

    // Já começa com /images/
    if (p.startsWith('/images/')) return p;

    // Se começa com / (mas não /images/), manter como está
    if (p.startsWith('/')) return p;

    // Se já vem com images/ no início, apenas garantir barra inicial
    if (p.startsWith('images/')) return `/${p}`;

    // Qualquer outro caso é relativo à pasta images
    return `/images/${p}`;
}

// Função para normalizar caminho relativo para salvar no banco (a partir de images/)
function normalizarCaminhoRelativo(imagePath) {
    if (!imagePath || !String(imagePath).trim()) return 'produto-sem-imagem.svg';
    let p = String(imagePath).trim();

    // URLs externas ou data URI - manter como está
    if (/^(https?:)?\/\//i.test(p) || p.startsWith('data:')) return p;

    // Remover prefixos para guardar relativo a images/
    if (p.startsWith('/images/')) {
        p = p.substring(8); // remove "/images/"
    } else if (p.startsWith('images/')) {
        p = p.substring(7); // remove "images/"
    } else if (p.startsWith('/')) {
        p = p.substring(1); // remove "/"
    }

    if (p.startsWith('img/')) {
        p = p.substring(4);
    }

    if (!p) return 'produto-sem-imagem.svg';
    return p;
}

function formatPrice(price) {
    const num = parseFloat(price) || 0;
    return num.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function truncateText(text, maxLength) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function getEstoqueBadgeClass(estoque, estoqueMin = 5) {
    const est = parseInt(estoque) || 0;
    const min = parseInt(estoqueMin) || 5;
    
    if (est === 0) return 'bg-danger';
    if (est <= min) return 'bg-warning text-dark';
    return 'bg-success';
}

function getStatusText(status) {
    const statusMap = {
        'ativo': 'Ativo',
        'inativo': 'Inativo',
        'promocao': 'Promoção'
    };
    return statusMap[status] || 'Ativo';
}

function showLoading(tableId) {
    const tbody = document.querySelector(`#${tableId} tbody`);
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="100%" class="text-center py-4">
                    <div class="loading">
                        <div class="spinner"></div>
                        <div class="ms-2">Carregando produtos...</div>
                    </div>
                </td>
            </tr>
        `;
    }
}

function showEmptyState(tableId, message = 'Nenhum produto encontrado') {
    const tbody = document.querySelector(`#${tableId} tbody`);
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="100%">
                    <div class="empty-state">
                        <i class="fas fa-boxes"></i>
                        <h5>${message}</h5>
                        <p class="text-muted">Não há produtos para exibir no momento.</p>
                        ${tableId === 'produtosTable' ? 
                            '<button class="btn btn-primary mt-3" onclick="showProdutoForm()"><i class="fas fa-plus me-2"></i>Criar Primeiro Produto</button>' : 
                            ''
                        }
                    </div>
                </td>
            </tr>
        `;
    }
}

// Função setupSlugGeneration removida - slug agora é gerado automaticamente no backend

// Funções para o formulário inline de produtos
function editarProdutoInline(produto) {
    console.log('[EDIT] Editando produto inline:', produto);
    
    try {
        // Abrir o modal de edição
        const modal = document.getElementById('produtoModal');
        const modalBody = document.getElementById('produtoModalBody');
        const form = document.getElementById('produtoForm');
        
        if (modal && modalBody && form) {
            // Exibir o modal
            modal.style.display = 'flex';
            
            // Mover o formulário para o modal temporariamente
            modalBody.innerHTML = '';
            const formOriginal = form.cloneNode(true);
            modalBody.appendChild(form);
            
            // Mostrar o formulário
            form.style.display = 'block';
            
            // Voltar para primeira aba
            const firstTab = form.querySelector('.tab');
            const firstTabContent = document.getElementById('basicInfo');
            
            if (firstTab && firstTabContent) {
                document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
                
                firstTab.classList.add('active');
                firstTabContent.classList.add('active');
            }
        }
        
        // Preencher formulário principal
        document.getElementById('produtoId').value = produto.produto_id || produto.id;
        document.getElementById('produtoNome').value = produto.nome || '';
        document.getElementById('produtoDescricao').value = produto.descricao || '';
        document.getElementById('produtoCategoria').value = produto.categoria_id || '';
        document.getElementById('produtoPreco').value = produto.preco || '';
        document.getElementById('produtoEstoque').value = produto.estoque || 0;
        document.getElementById('produtoStatus').value = produto.status || 'ativo';
        
        // Tratar o campo de imagem - garantir que seja exibido corretamente
        const imagemPath = produto.imagem || '';
        document.getElementById('produtoImagem').value = imagemPath;
        console.log('[IMAGE] Caminho da imagem:', imagemPath);
        
        // Atualizar a prévia da imagem com caminho normalizado
        const previewImg = document.getElementById('previewImg');
        if (previewImg) {
            const url = getImageUrl(imagemPath);
            previewImg.onerror = function() {
                previewImg.onerror = null;
                previewImg.src = '/images/produto-sem-imagem.svg';
            };
            previewImg.src = url;
        }
        
        // Preencher campos ocultos
        document.getElementById('produtoSlug').value = produto.slug || '';
        document.getElementById('produtoMarca').value = produto.marca || '';
        document.getElementById('produtoCor').value = produto.cor || '';
        document.getElementById('produtoDesconto').value = produto.desconto || 0;
        document.getElementById('produtoCusto').value = produto.custo || 0;
        document.getElementById('produtoFrete').value = produto.frete || 0;
        document.getElementById('produtoEstoqueMin').value = produto.estoqueMin || produto.estoque_min || 0;
        document.getElementById('produtoEstoqueMax').value = produto.estoqueMax || produto.estoque_max || 100;
        document.getElementById('produtoUnidade').value = produto.unidade || 'UN';
        document.getElementById('produtoFornecedor').value = produto.fornecedor || '';
        document.getElementById('produtoPeso').value = produto.peso || 0;
        document.getElementById('produtoSku').value = produto.sku || '';
        document.getElementById('produtoEan').value = produto.ean || '';
        document.getElementById('produtoNcm').value = produto.ncm || '';
        
        // Indicar que estamos em modo de edição
        window.isEditingProduto = true;
        
        // Mostrar mensagem de sucesso
        showMessage('Produto carregado para edição', 'success');
        
        // Atualizar interface - verificar se os elementos existem antes de atualizá-los
        const btnSalvar = document.getElementById('btnSalvarProduto');
        if (btnSalvar) {
            btnSalvar.innerHTML = '<i class="fas fa-save"></i> Atualizar Produto';
        }
        
        // Mostrar botão cancelar edição
        const btnCancelar = document.getElementById('btnCancelarEdicao');
        if (btnCancelar) {
            btnCancelar.style.display = 'inline-flex';
        }
        
        // Ocultar botão adicionar produto
        const btnAdicionar = document.getElementById('btnAdicionarProduto');
        if (btnAdicionar) {
            btnAdicionar.style.display = 'none';
        }
        
        // Focar no nome
        document.getElementById('produtoNome').focus();
        
    } catch (error) {
        console.error('[ERROR] Erro ao editar produto inline:', error);
        showMessage('Erro ao carregar produto para edição', 'error');
    }
}

// Exposição global imediata da função editarProdutoInline para evitar TypeError
if (typeof window !== 'undefined') {
    window.editarProdutoInline = editarProdutoInline;
    console.log('[SUCCESS] editarProdutoInline exposta globalmente imediatamente após definição');
}

async function excluirProdutoInline(id, nome) {
    console.log('[DELETE] Excluindo produto inline:', id, nome);
    
    if (!confirm(`Tem certeza que deseja excluir o produto "${nome}"?`)) {
        return;
    }
    
    try {
        // Verificar se o sistema multi-lojas está disponível
        if (window.multiLojas && window.multiLojas.loja) {
            console.log('[MULTI-STORE] Usando sistema multi-lojas para excluir produto');
            await window.multiLojas.excluirProduto(id);
        } else {
            console.log('[API] Usando API direta para excluir produto');
            const response = await fetch(`${API_URL_PRODUTOS}/produtos/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao excluir produto');
            }
        }
        
        showMessage('Produto excluído com sucesso!', 'success');
        
        // Remover do cache
        produtosCache = produtosCache.filter(prod => (prod.produto_id || prod.id) != id);
        
        // Limpar formulário se estava editando este produto
        const produtoIdAtual = document.getElementById('produtoId').value;
        if (produtoIdAtual == id) {
            limparFormularioProduto();
        }
        
        // Recarregar lista
        if (typeof window.fetchProdutos === 'function') {
            await window.fetchProdutos();
        }
        
    } catch (error) {
        console.error('[ERROR] Erro ao excluir produto:', error);
        showMessage(error.message || 'Erro ao excluir produto', 'error');
    }
}

function limparFormularioProduto() {
    console.log('[CLEAN] Limpando formulário de produto');
    
    // Limpar formulário
    const form = document.getElementById('produtoForm');
    if (form) {
        form.reset();
        form.style.display = 'none';
    }
    
    document.getElementById('produtoId').value = '';
    
    // Resetar a prévia da imagem
    const previewImg = document.getElementById('previewImg');
    if (previewImg) {
        previewImg.src = '/images/produto-sem-imagem.svg';
    }
    
    // Valores padrão
    document.getElementById('produtoEstoque').value = '0';
    document.getElementById('produtoStatus').value = 'ativo';
    document.getElementById('produtoDesconto').value = '0';
    document.getElementById('produtoCusto').value = '0';
    document.getElementById('produtoFrete').value = '0';
    document.getElementById('produtoEstoqueMin').value = '5';
    document.getElementById('produtoEstoqueMax').value = '100';
    document.getElementById('produtoUnidade').value = 'UN';
    document.getElementById('produtoPeso').value = '0';
    
    // Limpar campos ocultos
    document.getElementById('produtoSlug').value = '';
    document.getElementById('produtoMarca').value = '';
    document.getElementById('produtoCor').value = '';
    document.getElementById('produtoFornecedor').value = '';
    document.getElementById('produtoSku').value = '';
    document.getElementById('produtoEan').value = '';
    document.getElementById('produtoNcm').value = '';
    
    // Atualizar interface
    const btnAdicionar = document.getElementById('btnAdicionarProduto');
    if (btnAdicionar) {
        btnAdicionar.style.display = 'inline-flex';
    }
    
    const btnCancelar = document.getElementById('btnCancelarEdicaoProduto');
    if (btnCancelar) {
        btnCancelar.style.display = 'none';
    }
    
    // Resetar variáveis de estado
    window.isEditingProduto = false;
}

function cancelarEdicaoProduto() {
    console.log('[CANCEL] Cancelando edição de produto');
    limparFormularioProduto();
}

async function salvarProdutoInline() {
    console.log('[SAVE] salvarProdutoInline chamada');
    
    try {
        // Coletar dados do formulário
        const nome = document.getElementById('produtoNome').value.trim();
        const categoria_id = document.getElementById('produtoCategoria').value;
        const preco = parseFloat(document.getElementById('produtoPreco').value);
        const descricao = document.getElementById('produtoDescricao').value.trim();
        const estoque = parseInt(document.getElementById('produtoEstoque').value) || 0;
        const status = document.getElementById('produtoStatus').value;
        const imagem = document.getElementById('produtoImagem').value.trim() || 'images/produto-sem-imagem.jpg';
        const id = document.getElementById('produtoId').value;
        
        // Validações básicas
        if (!nome) {
            alert('[ERROR] Nome do produto é obrigatório');
            document.getElementById('produtoNome').focus();
            return;
        }
        
        if (!categoria_id) {
            alert('[ERROR] Categoria é obrigatória');
            document.getElementById('produtoCategoria').focus();
            return;
        }
        
        if (!preco || preco <= 0) {
            alert('[ERROR] Preço deve ser maior que zero');
            document.getElementById('produtoPreco').focus();
            return;
        }
        
        const produto = {
            nome,
            categoria_id,
            preco,
            descricao,
            estoque,
            status,
            imagem: normalizarCaminhoRelativo(document.getElementById('produtoImagem').value.trim()),
            // Campos padrão
            marca: document.getElementById('produtoMarca').value || '',
            cor: document.getElementById('produtoCor').value || '',
            desconto: parseFloat(document.getElementById('produtoDesconto').value) || 0,
            custo: parseFloat(document.getElementById('produtoCusto').value) || 0,
            frete: parseFloat(document.getElementById('produtoFrete').value) || 0,
            estoqueMin: parseInt(document.getElementById('produtoEstoqueMin').value) || 5,
            estoqueMax: parseInt(document.getElementById('produtoEstoqueMax').value) || 100,
            unidade: document.getElementById('produtoUnidade').value || 'UN',
            fornecedor: document.getElementById('produtoFornecedor').value || '',
            peso: parseFloat(document.getElementById('produtoPeso').value) || 0,
            sku: document.getElementById('produtoSku').value || '',
            ean: document.getElementById('produtoEan').value || '',
            ncm: document.getElementById('produtoNcm').value || ''
        };
        
        console.log('[DATA] Dados do produto:', produto);
        
        if (id) {
            // Atualizar produto existente
            console.log('[UPDATE] Atualizando produto ID:', id);
            if (typeof window.atualizarProduto === 'function') {
                await window.atualizarProduto(id, produto);
            } else {
                console.error('[ERROR] Função atualizarProduto não disponível no escopo global');
                alert('[ERROR] Erro: Função de atualização não disponível');
                return;
            }
        } else {
            // Criar novo produto
            console.log('[CREATE] Criando novo produto');
            if (typeof window.criarProduto === 'function') {
                await window.criarProduto(produto);
            } else {
                console.error('[ERROR] Função criarProduto não disponível no escopo global');
                alert('[ERROR] Erro: Função de criação não disponível');
                return;
            }
        }
        
        // Limpar formulário e recarregar lista
        limparFormularioProduto();
        if (typeof window.fetchProdutos === 'function') {
            await window.fetchProdutos();
        }
        
        // Ocultar formulário após salvar com sucesso
        const formContainer = document.getElementById('produtoFormContainer');
        if (formContainer) {
            formContainer.style.display = 'none';
            console.log('[SUCCESS] Formulário ocultado após salvar produto');
        }
        
    } catch (error) {
        console.error('[ERROR] Erro ao salvar produto:', error);
        showMessage(error.message || 'Erro ao salvar produto', 'error');
    }
}

// Função de inicialização dos produtos
// Definição da função inicializarProdutos diretamente no objeto window
window.inicializarProdutos = function() {
    console.log('[INIT] Inicializando sistema de produtos...');
    
    // Verificar funções críticas
    console.log('[CHECK] Verificando funções críticas:', {
        fetchProdutos: typeof fetchProdutos,
        salvarProdutoInline: typeof salvarProdutoInline,
        editarProdutoInline: typeof editarProdutoInline,
        excluirProdutoInline: typeof excluirProdutoInline,
        criarProduto: typeof criarProduto,
        atualizarProduto: typeof atualizarProduto
    });
    
    // Garantir que todas as funções críticas estejam expostas no escopo global
    if (typeof fetchProdutos === 'function' && typeof window.fetchProdutos !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função fetchProdutos no escopo global');
        window.fetchProdutos = fetchProdutos;
    }
    
    if (typeof salvarProdutoInline === 'function' && typeof window.salvarProdutoInline !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função salvarProdutoInline no escopo global');
        window.salvarProdutoInline = salvarProdutoInline;
    }
    
    if (typeof editarProdutoInline === 'function' && typeof window.editarProdutoInline !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função editarProdutoInline no escopo global');
        window.editarProdutoInline = editarProdutoInline;
    }
    
    if (typeof excluirProdutoInline === 'function' && typeof window.excluirProdutoInline !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função excluirProdutoInline no escopo global');
        window.excluirProdutoInline = excluirProdutoInline;
    }
    
    if (typeof criarProduto === 'function' && typeof window.criarProduto !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função criarProduto no escopo global');
        window.criarProduto = criarProduto;
    }
    
    if (typeof atualizarProduto === 'function' && typeof window.atualizarProduto !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função atualizarProduto no escopo global');
        window.atualizarProduto = atualizarProduto;
    }
    
    // Marcar como carregado
    window.produtosScriptCarregado = true;
    
    // Configurar geração automática de slug
    if (typeof configurarSlugAutomatico === 'function') {
        console.log('[INIT] Configurando geração automática de slug...');
        configurarSlugAutomatico();
    } else {
        console.warn('[WARNING] configurarSlugAutomatico não disponível');
    }
    
    // Tentar carregar produtos automaticamente
    if (typeof window.fetchProdutos === 'function') {
        console.log('[SUCCESS] Carregando produtos automaticamente...');
        setTimeout(() => {
            window.fetchProdutos();
            if (typeof carregarCategoriasSelect === 'function') {
                carregarCategoriasSelect();
            }
        }, 500);
    } else {
        console.warn('[WARNING] fetchProdutos não disponível para carregamento automático');
    }
    
    // Verificar se a tabela existe
    const tabela = document.querySelector('#produtosTable tbody');
    if (!tabela) {
        console.warn('[WARNING] Tabela de produtos não encontrada');
    }
};

console.log('[SUCCESS] Função inicializarProdutos definida globalmente');
window.fetchProdutos = fetchProdutos;
window.renderizarTabelaProdutos = renderizarTabelaProdutos;
window.criarProduto = criarProduto;
window.atualizarProduto = atualizarProduto;
window.excluirProduto = excluirProduto;
window.editarProduto = editarProduto;
window.salvarProduto = salvarProduto;
window.validateProdutoData = validateProdutoData;
window.showProdutoForm = showProdutoForm;
window.buscarProduto = buscarProduto;
window.showMessage = showMessage;
window.editarProdutoInline = editarProdutoInline;
window.excluirProdutoInline = excluirProdutoInline;
window.salvarProdutoInline = salvarProdutoInline;
window.limparFormularioProduto = limparFormularioProduto;
window.cancelarEdicaoProduto = cancelarEdicaoProduto;
window.configurarSlugAutomatico = configurarSlugAutomatico;

// Verificar se as funções críticas foram expostas corretamente
console.log('[CHECK] Verificando exposição de funções críticas:', {
    fetchProdutos: typeof window.fetchProdutos,
    inicializarProdutos: typeof window.inicializarProdutos
});

// Garantir que fetchProdutos esteja sempre disponível
if (typeof window.fetchProdutos !== 'function' && typeof fetchProdutos === 'function') {
    console.log('[WARNING] Corrigindo exposição da função fetchProdutos no escopo global');
    window.fetchProdutos = fetchProdutos;
}

// Função para carregar produtos no admin
window.carregarProdutosAdmin = async function() {
    console.log('[LOAD] carregarProdutosAdmin chamada');
    console.log('[DEBUG] Debug - typeof window.fetchProdutos:', typeof window.fetchProdutos);
    
    // Implementação com múltiplas tentativas
    const maxTentativas = 5;
    const tempoEspera = 1000; // 1 segundo entre tentativas
    
    // Garantir que fetchProdutos esteja disponível no escopo global
    if (typeof window.fetchProdutos !== 'function' && typeof fetchProdutos === 'function') {
        console.log('[WARNING] Corrigindo exposição da função fetchProdutos no escopo global');
        window.fetchProdutos = fetchProdutos;
    }
    
    for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
        // Verificar novamente se a função está disponível
        if (typeof window.fetchProdutos === 'function') {
            console.log(`[SUCCESS] fetchProdutos disponível na tentativa ${tentativa}, chamando...`);
            try {
                return await window.fetchProdutos();
            } catch (error) {
                console.error(`[ERROR] Erro ao chamar window.fetchProdutos na tentativa ${tentativa}:`, error);
                // Continuar para a próxima tentativa
            }
        } else if (typeof fetchProdutos === 'function') {
            console.log(`[SUCCESS] fetchProdutos local disponível na tentativa ${tentativa}, chamando diretamente...`);
            try {
                // Tentar usar a função do escopo local e também expô-la globalmente
                window.fetchProdutos = fetchProdutos;
                return await fetchProdutos();
            } catch (error) {
                console.error(`[ERROR] Erro ao chamar fetchProdutos local na tentativa ${tentativa}:`, error);
                // Continuar para a próxima tentativa
            }
        } else {
            console.warn(`[WARNING] fetchProdutos não disponível na tentativa ${tentativa} de ${maxTentativas}`);
        }
        
        if (tentativa < maxTentativas) {
            console.log(`⏳ Aguardando ${tempoEspera}ms antes da próxima tentativa...`);
            await new Promise(resolve => setTimeout(resolve, tempoEspera));
        }
    }
    
    // Se chegou aqui, todas as tentativas falharam
    console.error('[ERROR] fetchProdutos não disponível após todas as tentativas');
    
    // Implementação de fallback - buscar produtos diretamente da API
    try {
        console.log('[FALLBACK] Tentando implementação de fallback - buscar produtos diretamente da API');
        showLoading('produtosTable');
        
        // Verificar se o sistema multi-lojas está disponível
        if (window.multiLojas && window.multiLojas.lojaAtual) {
            console.log('[MULTI-STORE] Usando sistema multi-lojas para buscar produtos (fallback)');
            const dados = await window.multiLojas.buscarProdutos();
            const produtos = dados.produtos || dados;
            console.log('[SUCCESS] Produtos carregados via fallback:', produtos.length);
            produtosCache = produtos;
            renderizarTabelaProdutos(produtos);
            return produtos;
        } else {
            console.log('[API] Usando API direta para buscar produtos (fallback)');
            const response = await fetch(`${API_URL_PRODUTOS}/produtos`);
            if (!response.ok) {
                throw new Error(`Erro HTTP: ${response.status}`);
            }
            const produtos = await response.json();
            console.log('[SUCCESS] Produtos carregados via fallback:', produtos.length);
            produtosCache = produtos;
            renderizarTabelaProdutos(produtos);
            return produtos;
        }
    } catch (error) {
        console.error('[ERROR] Erro na implementação de fallback:', error);
        showMessage(`Erro ao carregar produtos: ${error.message}`, 'error');
        showEmptyState('produtosTable', `Erro ao carregar produtos: ${error.message}`);
        return [];
    }
};

console.log('[SUCCESS] Todas as funções de produtos expostas globalmente');

// As funções também serão re-expostas após o DOMContentLoaded para garantir

// Confirmar que todas as funções críticas estão disponíveis
console.log('[SUCCESS] Funções expostas imediatamente');
console.log('[CHECK] Verificação final das funções críticas:', {
    salvarProdutoInline: typeof window.salvarProdutoInline,
    editarProdutoInline: typeof window.editarProdutoInline,
    excluirProdutoInline: typeof window.excluirProdutoInline,
    fetchProdutos: typeof window.fetchProdutos
});

// Marcar que o script foi totalmente carregado
window.produtosScriptCarregado = true;
console.log('[COMPLETE] Script produtos.js totalmente carregado!');



// Garantir que a função inicializarProdutos esteja disponível globalmente
if (typeof inicializarProdutos === 'function' && typeof window.inicializarProdutos !== 'function') {
    window.inicializarProdutos = inicializarProdutos;
    console.log('[SUCCESS] Função inicializarProdutos exposta globalmente');
}

// Inicializar quando o documento estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    console.log('[SUCCESS] produtos.js DOM carregado');
    console.log('[CHECK] Verificação de funções após DOM:');
    console.log('  window.fetchProdutos:', typeof window.fetchProdutos);
    console.log('  window.carregarProdutosAdmin:', typeof window.carregarProdutosAdmin);
    console.log('  window.inicializarProdutos:', typeof window.inicializarProdutos);
    
    // Garantir que fetchProdutos esteja disponível no escopo global
    if (typeof fetchProdutos === 'function' && typeof window.fetchProdutos !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função fetchProdutos no escopo global (após DOM)');
        window.fetchProdutos = fetchProdutos;
    }
    
    // Garantir que inicializarProdutos esteja disponível no escopo global
    if (typeof inicializarProdutos === 'function' && typeof window.inicializarProdutos !== 'function') {
        console.log('[WARNING] Corrigindo exposição da função inicializarProdutos no escopo global (após DOM)');
        window.inicializarProdutos = inicializarProdutos;
    }
    
    // Chamar inicializarProdutos explicitamente
    if (typeof window.inicializarProdutos === 'function') {
        console.log('[INIT] Chamando window.inicializarProdutos explicitamente após DOM carregado');
        window.inicializarProdutos();
    } else if (typeof inicializarProdutos === 'function') {
        console.log('[INIT] Chamando inicializarProdutos explicitamente após DOM carregado');
        inicializarProdutos();
    } else {
        console.error('[ERROR] Função inicializarProdutos não disponível após DOM carregado');
    }
    
    console.log('[SUCCESS] Sistema de produtos pronto para uso');
});