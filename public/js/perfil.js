// Configuração da API
const API_URL = 'http://localhost:3006/api';

document.addEventListener('DOMContentLoaded', () => {
    // Elementos do DOM
    const authLinks = document.getElementById('auth-links');
    const userProfile = document.getElementById('user-profile');
    const logoutBtn = document.getElementById('logout-btn');
    const userNameEl = document.getElementById('user-name');
    const userAvatarImg = document.getElementById('user-avatar-img');
    
    // Elementos do perfil
    const profileNameEl = document.getElementById('profile-name');
    const profileEmailEl = document.getElementById('profile-email');
    const profileCreatedAtEl = document.getElementById('profile-created-at');
    const profileAvatarImg = document.getElementById('profile-avatar-img');
    
    // Formulários
    const profileForm = document.getElementById('profile-form');
    const passwordForm = document.getElementById('password-form');
    
    // Campos do formulário
    const profileFormNome = document.getElementById('profile-form-nome');
    const profileFormEmail = document.getElementById('profile-form-email');
    const profileFormTelefone = document.getElementById('profile-form-telefone');
    const profileFormNascimento = document.getElementById('profile-form-nascimento');
    const profileFormEndereco = document.getElementById('profile-form-endereco');
    
    // Tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Avatar
    const changeAvatarBtn = document.getElementById('change-avatar-btn');
    const avatarInput = document.getElementById('avatar-input');
    
    // Verificar autenticação
    function checkAuthStatus() {
        console.log('checkAuthStatus chamada');
        const token = localStorage.getItem('authToken');
        console.log('Token encontrado:', token ? 'Sim' : 'Não');
        
        if (!token) {
            console.log('Redirecionando para página principal - sem token');
            // Se não estiver logado, redirecionar para a página principal
            window.location.href = '/';
            return;
        }

        console.log('Verificando token com o servidor...');
        // Verificar se o token é válido e carregar dados do usuário
        fetch(`${API_URL}/usuarios/perfil`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => {
            console.log('Resposta do servidor:', response.status);
            if (response.ok) {
                return response.json();
            } else {
                throw new Error('Token inválido');
            }
        })
        .then(usuario => {
            console.log('Dados do usuário recebidos:', usuario);
            loadUserProfile(usuario);
        })
        .catch(error => {
            console.error('Erro ao verificar token:', error);
            localStorage.removeItem('authToken');
            alert('Sessão expirada. Você será redirecionado para a página principal.');
            window.location.href = '/';
        });
    }

    // Carregar dados do perfil
    function loadUserProfile(usuario) {
        console.log('loadUserProfile chamada com:', usuario);
        
        // Atualizar cabeçalho
        if (userProfile && authLinks && userNameEl) {
            userProfile.style.display = 'flex';
            authLinks.style.display = 'none';
            userNameEl.textContent = usuario.nome;
        }
        
        // Atualizar imagem
        if (usuario.foto_perfil && userAvatarImg && profileAvatarImg) {
            console.log('Carregando imagem:', `/img/${usuario.foto_perfil}`);
            
            // Testar se a URL da imagem está acessível
            const imgSrc = `/img/${usuario.foto_perfil}`;
            const testImg = new Image();
            
            testImg.onload = function() {
                console.log('✅ Imagem carregada com sucesso!');
                userAvatarImg.src = imgSrc;
                profileAvatarImg.src = imgSrc;
            };
            
            testImg.onerror = function() {
                console.error('❌ Erro ao carregar imagem:', imgSrc);
                console.log('Tentando URL alternativa...');
                
                // Tentar URL alternativa
                const altSrc = `/images/${usuario.foto_perfil}`;
                const testImg2 = new Image();
                
                testImg2.onload = function() {
                    console.log('✅ Imagem alternativa carregada!');
                    userAvatarImg.src = altSrc;
                    profileAvatarImg.src = altSrc;
                };
                
                testImg2.onerror = function() {
                    console.error('❌ Erro nas URLs alternativas também');
                    // Usar imagem padrão
                    userAvatarImg.src = '/img/user-avatar.png';
                    profileAvatarImg.src = '/img/user-avatar.png';
                };
                
                testImg2.src = altSrc;
            };
            
            testImg.src = imgSrc;
        } else {
            console.log('Usando imagem padrão');
            if (userAvatarImg) userAvatarImg.src = '/img/user-avatar.png';
            if (profileAvatarImg) profileAvatarImg.src = '/img/user-avatar.png';
        }

        // Atualizar informações do perfil
        if (profileNameEl) profileNameEl.textContent = usuario.nome;
        if (profileEmailEl) profileEmailEl.textContent = usuario.email;
        
        // Formatear data de criação
        if (usuario.created_at && profileCreatedAtEl) {
            const date = new Date(usuario.created_at);
            profileCreatedAtEl.textContent = date.toLocaleDateString('pt-BR');
        }

        // Preencher formulário
        if (profileFormNome) profileFormNome.value = usuario.nome || '';
        if (profileFormEmail) profileFormEmail.value = usuario.email || '';
        if (profileFormTelefone) profileFormTelefone.value = usuario.telefone || '';
        if (profileFormEndereco) profileFormEndereco.value = usuario.endereco || '';
        
        if (usuario.data_nascimento && profileFormNascimento) {
            // Converter data para formato YYYY-MM-DD
            const date = new Date(usuario.data_nascimento);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            profileFormNascimento.value = `${year}-${month}-${day}`;
        }
        
        console.log('Dados carregados no perfil');
    }

    // Funcionalidade das abas
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            
            // Remover classe active de todas as abas
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Adicionar classe active à aba clicada
            btn.classList.add('active');
            document.getElementById(`${tabId}-tab`).classList.add('active');
        });
    });

    // Submit do formulário de perfil
    profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        console.log('Submit do formulário capturado!');
        
        const token = localStorage.getItem('authToken');
        if (!token) {
            console.log('Token não encontrado');
            alert('Você precisa estar logado para atualizar o perfil');
            return;
        }

        const formData = new FormData(profileForm);
        const profileData = {
            nome: formData.get('nome'),
            email: formData.get('email'),
            telefone: formData.get('telefone'),
            data_nascimento: formData.get('data_nascimento'),
            endereco: formData.get('endereco')
        };

        console.log('Dados do formulário:', profileData);
        console.log('Token:', token);

        try {
            console.log('Enviando requisição para atualizar perfil...');
            
            const response = await fetch(`${API_URL}/usuarios/perfil`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(profileData)
            });

            console.log('Resposta recebida:', response.status);
            const result = await response.json();
            console.log('Dados da resposta:', result);

            if (response.ok) {
                alert('Dados atualizados com sucesso!');
                // Recarregar dados do perfil
                checkAuthStatus();
            } else {
                alert(result.message || 'Erro ao atualizar dados');
            }
        } catch (error) {
            console.error('Erro ao atualizar perfil:', error);
            alert('Erro de conexão. Tente novamente.');
        }
    });

    // Submit do formulário de senha
    passwordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const token = localStorage.getItem('authToken');
        if (!token) return;

        const formData = new FormData(passwordForm);
        const senhaAtual = formData.get('senhaAtual');
        const novaSenha = formData.get('novaSenha');
        const confirmarSenha = formData.get('confirmarSenha');

        // Validar senhas
        if (novaSenha !== confirmarSenha) {
            alert('As senhas não coincidem!');
            return;
        }

        if (novaSenha.length < 6) {
            alert('A nova senha deve ter pelo menos 6 caracteres!');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/usuarios/alterar-senha`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    senhaAtual,
                    novaSenha
                })
            });

            const result = await response.json();

            if (response.ok) {
                alert('Senha alterada com sucesso!');
                passwordForm.reset();
            } else {
                alert(result.message || 'Erro ao alterar senha');
            }
        } catch (error) {
            console.error('Erro ao alterar senha:', error);
            alert('Erro de conexão. Tente novamente.');
        }
    });

    // Botão cancelar
    document.getElementById('cancel-edit').addEventListener('click', () => {
        checkAuthStatus(); // Recarregar dados originais
    });

    // Funcionalidade de avatar
    changeAvatarBtn.addEventListener('click', () => {
        avatarInput.click();
    });

    avatarInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            // Verificar tipo de arquivo
            if (!file.type.startsWith('image/')) {
                alert('Por favor, selecione apenas arquivos de imagem!');
                return;
            }

            // Verificar tamanho (5MB max)
            if (file.size > 5 * 1024 * 1024) {
                alert('A imagem deve ter no máximo 5MB!');
                return;
            }

            // Mostrar preview
            const reader = new FileReader();
            reader.onload = (e) => {
                if (profileAvatarImg) profileAvatarImg.src = e.target.result;
                if (userAvatarImg) userAvatarImg.src = e.target.result;
            };
            reader.readAsDataURL(file);

            // Fazer upload
            try {
                console.log('Iniciando upload do avatar...');
                
                const formData = new FormData();
                formData.append('avatar', file);

                const token = localStorage.getItem('authToken');
                const response = await fetch(`${API_URL}/usuarios/upload-avatar`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });

                const result = await response.json();
                console.log('Resultado do upload:', result);

                if (response.ok) {
                    alert('Foto do perfil atualizada com sucesso!');
                    console.log('Upload realizado com sucesso:', result.urlImagem);
                    
                    // Atualizar as imagens com a URL definitiva
                    if (profileAvatarImg) profileAvatarImg.src = result.urlImagem;
                    if (userAvatarImg) userAvatarImg.src = result.urlImagem;
                } else {
                    alert(result.message || 'Erro ao fazer upload da imagem');
                    console.error('Erro no upload:', result);
                    // Reverter para imagem anterior
                    checkAuthStatus();
                }
            } catch (error) {
                console.error('Erro ao fazer upload:', error);
                alert('Erro de conexão. Tente novamente.');
                // Reverter para imagem anterior
                checkAuthStatus();
            }
        }
    });

    // Logout
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = '/';
    });

    // Inicializar
    checkAuthStatus();
}); 