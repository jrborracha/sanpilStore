// Configuração da API
const API_URL = 'http://localhost:3006/api';

document.addEventListener('DOMContentLoaded', () => {
    const cartCount = document.querySelector('.cart-count');
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    let appliedDiscount = 0;
    const validCoupons = {
        'DESCONTO10': 10,
        'DESCONTO20': 20,
        'PROMO50': 50
    };

    // Carregar produtos ao iniciar a página
    carregarProdutos();
    
    // Atualizar contador do carrinho ao carregar a página
    updateCart();

    // Ao carregar a página, mostrar produtos da categoria ativa
    const activeCategory = document.querySelector('.category-link.active');
    if (activeCategory) {
        const categoriaId = activeCategory.getAttribute('data-categoria-id');
        carregarProdutos(categoriaId);
    } else {
        carregarProdutos(); // fallback: mostra todos
    }



    // Função para atualizar o contador do carrinho
    function updateCart() {
        // Atualizar contador no cabeçalho
        if (cartCount) {
            const totalItems = cart.reduce((sum, item) => sum + item.quantidade, 0);
            cartCount.textContent = totalItems;
        }
    }

    // Event listeners para adicionar ao carrinho são configurados na função initProductControls
    // para garantir que funcionem com produtos carregados dinamicamente

    // Função para calcular a porcentagem de desconto
    function calculateDiscount(originalPrice, currentPrice) {
        const discount = ((originalPrice - currentPrice) / originalPrice) * 100;
        return Math.round(discount); // Arredonda para número inteiro
    }

    // Função para atualizar os preços e desconto de todos os produtos
    function updateProductPrices() {
        document.querySelectorAll('.product').forEach(product => {
            const originalPriceEl = product.querySelector('.price-original');
            const currentPriceEl = product.querySelector('.price-current p');
            const discountEl = product.querySelector('.price-discount');

            if (originalPriceEl && currentPriceEl && discountEl) {
                // Extrair os valores numéricos dos preços
                const originalPrice = parseFloat(originalPriceEl.textContent
                    .replace('R$ ', '')
                    .replace('.', '')
                    .replace(',', '.')
                );
                const currentPrice = parseFloat(currentPriceEl.textContent
                    .replace('R$ ', '')
                    .replace('.', '')
                    .replace(',', '.')
                );

                // Calcular e atualizar o desconto
                const discountPercentage = calculateDiscount(originalPrice, currentPrice);
                discountEl.textContent = `${discountPercentage}% OFF`;
            }
        });
    }

    // Função para calcular e atualizar o valor das parcelas
    function updateInstallments(product) {
        const currentPriceEl = product.querySelector('.price-current p');
        const installmentsInput = product.querySelector('.installments-input');
        const installmentsValueEl = product.querySelector('.installments-value');

        if (currentPriceEl && installmentsInput && installmentsValueEl) {
            const currentPrice = parseFloat(currentPriceEl.textContent
                .replace('R$ ', '')
                .replace('.', '')
                .replace(',', '.')
            );
            
            const numberOfInstallments = parseInt(installmentsInput.value);
            const installmentValue = currentPrice / numberOfInstallments;
            
            installmentsValueEl.textContent = `R$ ${installmentValue.toFixed(2).replace('.', ',')}`;
        }
    }

    // Adicionar listener para os inputs de parcelas
    document.querySelectorAll('.installments-input').forEach(input => {
        input.addEventListener('change', () => {
            const product = input.closest('.product');
            updateInstallments(product);
        });
    });

    // Atualizar parcelas iniciais
    document.querySelectorAll('.product').forEach(product => {
        updateInstallments(product);
    });

    // Adicionar listener para o botão de aplicar cupom (apenas se existir)
    const applyButton = document.querySelector('.apply-coupon');
    const couponInput = document.querySelector('.coupon-input');

    if (applyButton && couponInput) {
        applyButton.addEventListener('click', () => {
            const couponCode = couponInput.value.trim().toUpperCase();
            const discountValue = validCoupons[couponCode];

            if (discountValue) {
                appliedDiscount = discountValue;
                
                // Ocultar a div que contém o input e o botão
                const couponInputRow = document.querySelector('.coupon-input-row');
                if (couponInputRow) couponInputRow.style.display = 'none';
                
                // Desabilitar input e botão (opcional, já que estarão ocultos)
                couponInput.disabled = true;
                applyButton.disabled = true;
            } else {
                alert('Cupom inválido!');
            }
        });
    }

    // Adicionar funcionalidade para mostrar/esconder input do cupom (apenas se existir)
    const couponLink = document.querySelector('.coupon-link');
    const couponInputRow = document.querySelector('.coupon-input-row');

    if (couponLink && couponInputRow && couponInput) {
        couponLink.addEventListener('click', (e) => {
            e.preventDefault();
            couponLink.style.display = 'none';
            couponInputRow.style.display = 'flex';
            couponInput.focus(); // Foca no input quando aparecer
        });
    }

    // Chamar a função quando a página carregar
    updateProductPrices();

    // Adicionar funcionalidade de busca
    const searchInput = document.querySelector('.search-input');
    const searchButton = document.querySelector('.search-button');
    const products = document.querySelectorAll('.product');

    function searchProducts(searchTerm) {
        searchTerm = searchTerm.toLowerCase().trim();
        const boxes = document.querySelectorAll('.box');
        boxes.forEach(box => {
            const productName = (box.dataset.name || '').toLowerCase();
            // Adicione outros campos se quiser buscar por mais informações
            if (searchTerm === '' || productName.includes(searchTerm)) {
                box.style.display = '';
                box.style.opacity = '1';
                box.style.transform = 'scale(1)';
            } else {
                box.style.opacity = '0';
                box.style.transform = 'scale(0.8)';
                setTimeout(() => {
                    box.style.display = 'none';
                }, 300);
            }
        });
    }

    // Evento para busca em tempo real enquanto digita
    searchInput.addEventListener('input', (e) => {
        searchProducts(e.target.value);
    });

    // Evento para busca ao clicar no botão
    searchButton.addEventListener('click', () => {
        searchProducts(searchInput.value);
    });

    // Evento para busca ao pressionar Enter
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchProducts(searchInput.value);
        }
    });

    // Função para carregar os produtos do banco de dados
    async function carregarProdutos(categoriaId = null) {
        try {
            const container = document.getElementById('produtos-container');
            const loadingMessage = container.querySelector('.loading-message');
            let url = API_URL + '/produtos';
            if (categoriaId) {
                url += `?categoria_id=${categoriaId}`;
            }
            console.log('Carregando produtos para categoria:', categoriaId);
            console.log('URL da requisição:', url);
            const response = await fetch(url);
            const produtos = await response.json();
            console.log('Produtos recebidos:', produtos);
            container.innerHTML = '';
            if (produtos.length === 0) {
                container.innerHTML = '<p class="empty-products">Não há produtos disponíveis para esta categoria.</p>';
                return;
            }
            produtos.forEach(produto => {
                const productCard = document.createElement('div');
                productCard.className = 'product-card';
                productCard.dataset.name = produto.nome;
                productCard.dataset.price = produto.preco;
                productCard.dataset.id = produto.produto_id;
                
                productCard.innerHTML = `
                    <div class="product-image">
                        <a href="/produto/${produto.produto_id}" class="product-image-link">
                            <img src="${produto.imagem ? (produto.imagem.startsWith('/') ? produto.imagem : '/images/' + produto.imagem) : '/images/produto-sem-imagem.svg'}" alt="${produto.nome}" onerror="this.src='/images/produto-sem-imagem.svg'">
                        </a>
                    </div>
                    <div class="product-info">
                        <h3 class="product-title">
                            <a href="/produto/${produto.produto_id}">${produto.nome}</a>
                        </h3>
                        <p class="product-description">${produto.descricao || ''}</p>
                        <div class="product-stock">Estoque: ${produto.estoque !== undefined ? produto.estoque : 'N/A'}</div>
                        <div class="product-price">
                            <span class="price-current">R$ ${parseFloat(produto.preco).toFixed(2).replace('.', ',')}</span>
                        </div>
                        <div class="product-controls">
                            <div class="quantity-control">
                                <button class="quantity-btn minus" aria-label="Diminuir quantidade">-</button>
                                <input type="number" class="quantity-input" value="1" min="1" max="99" aria-label="Quantidade">
                                <button class="quantity-btn plus" aria-label="Aumentar quantidade">+</button>
                            </div>
                            <button class="add-to-cart" data-id="${produto.produto_id}">Adicionar</button>
                        </div>
                    </div>
                `;
                container.appendChild(productCard);
            });
            initProductControls();
            console.log('Produtos carregados com sucesso!');
        } catch (error) {
            console.error('Erro ao carregar produtos:', error);
            const container = document.getElementById('produtos-container');
            container.innerHTML = '<p class="error-message">Erro ao carregar produtos. Por favor, tente novamente mais tarde.</p>';
        }
    }
    
    // Função para obter o ID do produto de diferentes fontes
    function getProductId(element) {
        // Tenta obter o ID do atributo data-id do elemento
        const selfId = element.dataset.id;
        if (selfId) return selfId;
        
        // Tenta obter do elemento pai (box)
        const boxElement = element.closest('.box');
        if (boxElement && boxElement.dataset.id) return boxElement.dataset.id;
        
        // Tenta obter de botões dentro do elemento
        const addToCartButton = element.querySelector('.add-to-cart') || element.closest('.box')?.querySelector('.add-to-cart');
        if (addToCartButton && addToCartButton.dataset.id) return addToCartButton.dataset.id;
        
        // Tenta obter do botão de visualização
        const viewDetailsButton = element.querySelector('.view-details-btn') || element.closest('.box')?.querySelector('.view-details-btn');
        if (viewDetailsButton && viewDetailsButton.dataset.id) return viewDetailsButton.dataset.id;
        
        // Se não encontrar, retorna null
        return null;
    }

    // Função para inicializar controles dos produtos após carregamento
    function initProductControls() {
        // Inicializar controles de quantidade
        document.querySelectorAll('.quantity-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = btn.parentElement.querySelector('.quantity-input');
                const currentValue = parseInt(input.value);
                
                if (btn.classList.contains('minus') && currentValue > 1) {
                    input.value = currentValue - 1;
                } else if (btn.classList.contains('plus')) {
                    input.value = currentValue + 1;
                }
            });
        });
        
        // Inicializar botões de visualizar detalhes do produto
        document.querySelectorAll('.view-details-btn').forEach(button => {
            button.addEventListener('click', () => {
                const product = button.closest('.box');
                const productId = getProductId(product);
                
                if (productId) {
                    // Redirecionar para a página de detalhes do produto
                    window.location.href = `/produto/${productId}`;
                } else {
                    console.error('ID do produto não encontrado');
                    // Fallback: usar o nome do produto para URL amigável se não tiver ID
                    const productName = product.dataset.name;
                    if (productName) {
                        const slugName = productName.toLowerCase().replace(/[^\w\s]/gi, '').replace(/\s+/g, '-');
                        window.location.href = `/produto/${slugName}`;
                    }
                }
            });
        });
        
        // Verificar produtos existentes (antigos) e adicionar event listeners
        document.querySelectorAll('.box').forEach(box => {
            // Se não tiver ID e tiver elementos antigos, tenta encontrar um ID
            if (!box.dataset.id) {
                const oldId = getProductId(box);
                if (oldId) {
                    box.dataset.id = oldId;
                }
                
                // Adiciona event listeners para elementos antigos
                const oldViewButton = box.querySelector('.view-details-btn, .fa-eye');
                if (oldViewButton && !oldViewButton._hasClickListener) {
                    oldViewButton._hasClickListener = true;
                    oldViewButton.addEventListener('click', () => {
                        const productId = getProductId(box);
                        if (productId) {
                            window.location.href = `/produto/${productId}`;
                        }
                    });
                }
            }
        });
        
        // Inicializar botões de adicionar ao carrinho
        document.querySelectorAll('.add-to-cart').forEach(button => {
            // Remover event listeners anteriores para evitar duplicação
            if (button._cartListenerAdded) return;
            button._cartListenerAdded = true;
            
            button.addEventListener('click', () => {
                const product = button.closest('.box');
                const id = product.dataset.id || button.dataset.id;
                const name = product.dataset.name;
                const price = parseFloat(product.dataset.price);
                const quantityInput = product.querySelector('.quantity-input');
                const quantity = quantityInput ? parseInt(quantityInput.value) : 1;
                const imageElement = product.querySelector('img');
                const imagem = imageElement ? imageElement.src : '/images/produto-sem-imagem.svg';

                if (!name || !price || !id) {
                    console.error('Dados do produto inválidos:', { id, name, price });
                    return;
                }

                const existingItem = cart.find(item => item.nome === name);
                if (existingItem) {
                    existingItem.quantidade += quantity;
                } else {
                    cart.push({ id: id, nome: name, preco: price, quantidade: quantity, imagem: imagem });
                }

                // Salvar no localStorage
                localStorage.setItem('cart', JSON.stringify(cart));
                updateCart();
                
                // Feedback visual de adição ao carrinho
                const feedback = document.createElement('div');
                feedback.className = 'add-to-cart-feedback';
                feedback.innerHTML = `<i class="fas fa-check"></i> Adicionado!`;
                feedback.style.cssText = `
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    background: #28a745;
                    color: white;
                    padding: 5px 10px;
                    border-radius: 5px;
                    font-size: 12px;
                    opacity: 0;
                    transition: opacity 0.3s;
                    z-index: 1000;
                `;
                product.style.position = 'relative';
                product.appendChild(feedback);
                
                setTimeout(() => {
                    feedback.style.opacity = '1';
                }, 10);
                
                setTimeout(() => {
                    feedback.style.opacity = '0';
                    setTimeout(() => feedback.remove(), 300);
                }, 2000);
                
                console.log('Produto adicionado ao carrinho:', { name, price, quantity });
            });
        });
    }
    
    // Quando o DOM estiver carregado, inicializa os produtos antigos também
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(makeOldProductsClickable, 500); // Executar após meio segundo
        
        // Evento para processar produtos antigos que possam ter sido carregados dinamicamente
        const observer = new MutationObserver(() => {
            makeOldProductsClickable();
        });
        
        // Observar mudanças no contêiner de produtos
        const productsContainer = document.getElementById('produtos-container');
        if (productsContainer) {
            observer.observe(productsContainer, { childList: true, subtree: true });
        }
    });
    
    // Carregar produtos quando a página for carregada
    carregarProdutos();

    // Função para tornar clicáveis imagens e títulos de produtos antigos
    function makeOldProductsClickable() {
        // Encontrar todos os produtos que não têm links de imagem
        document.querySelectorAll('.box').forEach(box => {
            const productId = getProductId(box);
            if (!productId) return; // Pular se não tiver ID
            
            // Verificar se a imagem já é clicável
            const image = box.querySelector('.image');
            if (image && !image.querySelector('a')) {
                const img = image.querySelector('img');
                if (img) {
                    // Envolver a imagem em um link
                    const imgSrc = img.getAttribute('src');
                    const imgAlt = img.getAttribute('alt');
                    
                    const linkWrapper = document.createElement('a');
                    linkWrapper.href = `/produto/${productId}`;
                    linkWrapper.className = 'product-image-link';
                    
                    // Substituir a imagem
                    image.innerHTML = '';
                    linkWrapper.innerHTML = `<img src="${imgSrc}" alt="${imgAlt}">`;
                    image.appendChild(linkWrapper);
                }
            }
            
            // Verificar se o título já é clicável
            const title = box.querySelector('.content h3');
            if (title && !title.querySelector('a')) {
                const titleText = title.textContent;
                title.innerHTML = `<a href="/produto/${productId}" class="product-title-link">${titleText}</a>`;
            }
        });
    }

    // Adicionar evento nos links do menu de categorias
    const categoryLinks = document.querySelectorAll('.category-link');
    categoryLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            // Remover classe active de todos os links
            categoryLinks.forEach(l => l.classList.remove('active'));
            // Adicionar classe active ao link clicado
            link.classList.add('active');
            // Carregar produtos da categoria selecionada
            const categoriaId = link.getAttribute('data-categoria-id');
            carregarProdutos(categoriaId);
        });
    });

    // Função para verificar se uma categoria tem produtos
    async function categoriaTemProdutos(categoriaId) {
        try {
            const response = await fetch(`${API_URL}/produtos?categoria_id=${categoriaId}`);
            const produtos = await response.json();
            return produtos.length > 0;
        } catch (error) {
            console.error('Erro ao verificar produtos da categoria:', error);
            return false;
        }
    }

    // Função para carregar e renderizar categorias do banco de dados
    async function carregarCategoriasMenu() {
        try {
            const response = await fetch(API_URL + '/categorias');
            const categorias = await response.json();
            const categoriesList = document.getElementById('categories-list');
            const submenuOverlay = document.getElementById('submenu-overlay');
            if (!categoriesList) return;

            console.log('Categorias recebidas do banco:', categorias);

            categoriesList.innerHTML = '';
            submenuOverlay.innerHTML = ''; // Limpa submenus externos
            
            // Adiciona "Todos" como primeira opção
            const liTodos = document.createElement('li');
            liTodos.innerHTML = `<a href="#" class="category-link active" data-categoria-id="" aria-current="page">Todos</a>`;
            categoriesList.appendChild(liTodos);

            // Filtra apenas categorias principais (sem parent_id)
            const categoriasPrincipais = categorias.filter(cat => !cat.parent_id);
            
            // Processar categorias principais verificando se têm produtos
            for (const categoria of categoriasPrincipais) {
                // Busca subcategorias desta categoria no banco
                const subcategorias = categorias.filter(sub => sub.parent_id === categoria.id);
                
                // Verificar se a categoria principal ou suas subcategorias têm produtos
                let categoriaTemProdutosDisponivel = await categoriaTemProdutos(categoria.id);
                
                // Se a categoria principal não tem produtos, verificar subcategorias
                if (!categoriaTemProdutosDisponivel && subcategorias.length > 0) {
                    for (const sub of subcategorias) {
                        if (await categoriaTemProdutos(sub.id)) {
                            categoriaTemProdutosDisponivel = true;
                            break;
                        }
                    }
                }
                
                // Só adicionar a categoria se ela tiver produtos
                if (!categoriaTemProdutosDisponivel) {
                    continue;
                }
                
                const li = document.createElement('li');
                
                if (subcategorias.length > 0) {
                    // Filtrar subcategorias que têm produtos
                    const subcategoriasComProdutos = [];
                    for (const sub of subcategorias) {
                        if (await categoriaTemProdutos(sub.id)) {
                            subcategoriasComProdutos.push(sub);
                        }
                    }
                    
                    // Se não há subcategorias com produtos, pular esta categoria
                    if (subcategoriasComProdutos.length === 0 && !await categoriaTemProdutos(categoria.id)) {
                        continue;
                    }
                    
                    // Categoria com subcategorias - criar link com indicador
                    li.className = 'category-with-submenu';
                    li.innerHTML = `<a href="#" class="category-link" data-categoria-id="${categoria.id}" data-submenu-id="submenu-${categoria.id}">${categoria.nome}</a>`;
                    
                    // Criar submenu externo apenas com subcategorias que têm produtos
                    if (subcategoriasComProdutos.length > 0) {
                        const submenuExternal = document.createElement('div');
                        submenuExternal.id = `submenu-${categoria.id}`;
                        submenuExternal.className = 'submenu-external';
                        submenuExternal.innerHTML = `
                            <ul>
                                ${subcategoriasComProdutos.map(sub => `
                                    <li>
                                        <a href="#" class="category-link" data-categoria-id="${sub.id}">
                                            ${sub.nome}
                                        </a>
                                    </li>
                                `).join('')}
                            </ul>
                        `;
                        submenuOverlay.appendChild(submenuExternal);
                    
                        // Adicionar event listeners para os links do submenu
                        submenuExternal.querySelectorAll('.category-link').forEach(submenuLink => {
                            submenuLink.addEventListener('click', (e) => {
                                e.preventDefault();
                                
                                // Remove active de todos os links
                                document.querySelectorAll('.category-link').forEach(l => l.classList.remove('active'));
                                submenuLink.classList.add('active');
                                
                                // Esconde o submenu após seleção
                                submenuExternal.classList.remove('show');
                                
                                // Carrega produtos da subcategoria
                                const categoriaId = submenuLink.getAttribute('data-categoria-id');
                                console.log('Filtrando produtos por subcategoria:', categoriaId);
                                carregarProdutos(categoriaId);
                            });
                        });
                    }
                } else {
                    // Categoria sem subcategorias - link simples
                    li.innerHTML = `<a href="#" class="category-link" data-categoria-id="${categoria.id}">${categoria.nome}</a>`;
                }
                
                categoriesList.appendChild(li);
            }

            // Adiciona eventos de clique para todas as categorias
            document.querySelectorAll('.category-link').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    
                    // Remove active de todos os links (incluindo os do submenu)
                    document.querySelectorAll('.category-link').forEach(l => l.classList.remove('active'));
                    link.classList.add('active');
                    
                    // Esconde todos os submenus quando uma categoria é selecionada
                    document.querySelectorAll('.submenu-external').forEach(submenu => {
                        submenu.classList.remove('show');
                    });
                    
                    // Carrega produtos da categoria
                    const categoriaId = link.getAttribute('data-categoria-id');
                    carregarProdutos(categoriaId || null);
                });
            });

            // Adiciona eventos de hover para submenus externos
            document.querySelectorAll('.category-with-submenu').forEach(categoryItem => {
                const link = categoryItem.querySelector('a');
                const submenuId = link.getAttribute('data-submenu-id');
                const submenu = submenuOverlay.querySelector(`#${submenuId}`);
                
                if (submenu) {
                    categoryItem.addEventListener('mouseenter', () => {
                        // Esconde todos os outros submenus
                        submenuOverlay.querySelectorAll('.submenu-external').forEach(s => s.classList.remove('show'));
                        
                        // Mostra o submenu overlay e o submenu específico
                        submenuOverlay.classList.add('show');
                        submenu.classList.add('show');
                    });
                    
                    categoryItem.addEventListener('mouseleave', () => {
                        setTimeout(() => {
                            if (!submenu.matches(':hover') && !categoryItem.matches(':hover')) {
                                submenu.classList.remove('show');
                                // Esconde o overlay se nenhum submenu estiver ativo
                                if (!submenuOverlay.querySelector('.submenu-external.show')) {
                                    submenuOverlay.classList.remove('show');
                                }
                            }
                        }, 100);
                    });
                    
                    // Manter submenu visível quando mouse está sobre ele
                    submenu.addEventListener('mouseenter', () => {
                        submenu.classList.add('show');
                        submenuOverlay.classList.add('show');
                    });
                    
                    submenu.addEventListener('mouseleave', () => {
                        submenu.classList.remove('show');
                        // Esconde o overlay se nenhum submenu estiver ativo
                        if (!submenuOverlay.querySelector('.submenu-external.show')) {
                            submenuOverlay.classList.remove('show');
                        }
                    });
                }
            });

        } catch (error) {
            console.error('Erro ao carregar categorias:', error);
        }
    }

    // Chamar ao carregar a página
    carregarCategoriasMenu();

    // ===== SISTEMA DE AUTENTICAÇÃO =====
    
    // Elementos do DOM
    const authLinks = document.getElementById('auth-links');
    const userProfile = document.getElementById('user-profile');
    const loginModal = document.getElementById('login-modal');
    const registerModal = document.getElementById('register-modal');
    const entrarBtn = document.getElementById('entrar-btn');
    const cadastrarBtn = document.getElementById('cadastrar-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const closeLoginModal = document.getElementById('close-login-modal');
    const closeRegisterModal = document.getElementById('close-register-modal');
    const switchToRegister = document.getElementById('switch-to-register');
    const switchToLogin = document.getElementById('switch-to-login');
    const userNameEl = document.getElementById('user-name');
    const userAvatarImg = document.getElementById('user-avatar-img');

    // Verificar se o usuário está logado ao carregar a página
    function checkAuthStatus() {
        const token = localStorage.getItem('authToken');
        if (token) {
            // Verificar se o token é válido
            fetch(`${API_URL}/usuarios/perfil`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(response => {
                if (response.ok) {
                    return response.json();
                } else {
                    throw new Error('Token inválido');
                }
            })
            .then(usuario => {
                showUserProfile(usuario);
            })
            .catch(error => {
                console.error('Erro ao verificar token:', error);
                localStorage.removeItem('authToken');
                showAuthLinks();
            });
        } else {
            showAuthLinks();
        }
    }

    // Mostrar links de autenticação
    function showAuthLinks() {
        if (authLinks) authLinks.style.display = 'flex';
        if (userProfile) userProfile.style.display = 'none';
    }

    // Mostrar perfil do usuário
    function showUserProfile(usuario) {
        if (authLinks) authLinks.style.display = 'none';
        if (userProfile) userProfile.style.display = 'flex';
        if (userNameEl) userNameEl.textContent = usuario.nome;
        if (usuario.foto_perfil && userAvatarImg) {
            userAvatarImg.src = `img/${usuario.foto_perfil}`;
        }
        
        // Adicionar event listeners para ir ao perfil
        const userAvatarEl = document.querySelector('.user-avatar');
        const userNameClickable = document.getElementById('user-name');
        
        // Função para ir ao perfil
        const goToProfile = () => {
            window.location.href = '/perfil.html';
        };
        
        // Remover listeners antigos se existirem
        if (userAvatarEl) {
            userAvatarEl.removeEventListener('click', goToProfile);
            userAvatarEl.addEventListener('click', goToProfile);
            userAvatarEl.style.cursor = 'pointer';
        }
        
        if (userNameClickable) {
            userNameClickable.removeEventListener('click', goToProfile);
            userNameClickable.addEventListener('click', goToProfile);
            userNameClickable.style.cursor = 'pointer';
        }
    }

    // Abrir modal de login
    if (entrarBtn) {
        entrarBtn.addEventListener('click', () => {
            loginModal.style.display = 'flex';
        });
    }

    // Abrir modal de cadastro
    if (cadastrarBtn) {
        cadastrarBtn.addEventListener('click', () => {
            registerModal.style.display = 'flex';
        });
    }

    // Fechar modais
    if (closeLoginModal) {
        closeLoginModal.addEventListener('click', () => {
            loginModal.style.display = 'none';
        });
    }

    if (closeRegisterModal) {
        closeRegisterModal.addEventListener('click', () => {
            registerModal.style.display = 'none';
        });
    }

    // Fechar modal clicando no overlay
    if (loginModal) {
        loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) {
                loginModal.style.display = 'none';
            }
        });
    }

    if (registerModal) {
        registerModal.addEventListener('click', (e) => {
            if (e.target === registerModal) {
                registerModal.style.display = 'none';
            }
        });
    }

    // Alternar entre modais
    if (switchToRegister) {
        switchToRegister.addEventListener('click', (e) => {
            e.preventDefault();
            loginModal.style.display = 'none';
            registerModal.style.display = 'flex';
        });
    }

    if (switchToLogin) {
        switchToLogin.addEventListener('click', (e) => {
            e.preventDefault();
            registerModal.style.display = 'none';
            loginModal.style.display = 'flex';
        });
    }

    // Submit do formulário de login
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(loginForm);
        const loginData = {
            email: formData.get('email'),
            senha: formData.get('senha')
        };

        try {
            const response = await fetch(`${API_URL}/usuarios/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (response.ok) {
                // Login bem-sucedido
                localStorage.setItem('authToken', result.token);
                showUserProfile(result.usuario);
                loginModal.style.display = 'none';
                loginForm.reset();
                
                // Mostrar mensagem de sucesso (opcional)
                console.log('Login realizado com sucesso!');
            } else {
                // Erro no login
                alert(result.message || 'Erro ao fazer login');
            }
        } catch (error) {
            console.error('Erro no login:', error);
            alert('Erro de conexão. Tente novamente.');
        }
        });
    }

    // Submit do formulário de cadastro
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(registerForm);
        const registerData = {
            nome: formData.get('nome'),
            email: formData.get('email'),
            senha: formData.get('senha')
        };

        try {
            const response = await fetch(`${API_URL}/usuarios/cadastro`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(registerData)
            });

            const result = await response.json();

            if (response.ok) {
                // Cadastro bem-sucedido
                alert('Cadastro realizado com sucesso! Faça login para continuar.');
                registerModal.style.display = 'none';
                loginModal.style.display = 'flex';
                registerForm.reset();
            } else {
                // Erro no cadastro
                alert(result.message || 'Erro ao fazer cadastro');
            }
        } catch (error) {
            console.error('Erro no cadastro:', error);
            alert('Erro de conexão. Tente novamente.');
        }
        });
    }

    // Logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('authToken');
            showAuthLinks();
            console.log('Logout realizado com sucesso!');
        });
    }

    // Verificar status de autenticação ao carregar a página
    checkAuthStatus();

    // Event listener para o botão do carrinho - redirecionar para página dedicada
    const cartButton = document.querySelector('.cart-icon-button');
    if (cartButton) {
        cartButton.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'cart.html';
        });
    }
});
