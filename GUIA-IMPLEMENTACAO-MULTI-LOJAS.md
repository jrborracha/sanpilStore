# 🏪 Guia de Implementação - Sistema Multi-Lojas

## 📋 Visão Geral

Este guia fornece instruções passo a passo para implementar o sistema multi-lojas no seu projeto Shopping System. O sistema permite que múltiplas lojas tenham seus próprios produtos e categorias de forma isolada.

## 🎯 Objetivos

- ✅ Adaptar o banco de dados para suportar múltiplas lojas
- ✅ Implementar APIs específicas para cada loja
- ✅ Criar interface administrativa multi-lojas
- ✅ Manter compatibilidade com sistema atual
- ✅ Garantir isolamento de dados entre lojas

## 📁 Arquivos Criados

### 🗄️ Banco de Dados
- `database-multi-lojas.sql` - Script de migração do banco
- `migrar-para-multi-lojas.js` - Script automatizado de migração

### 🖥️ Backend
- `server-multi-lojas.js` - Servidor com rotas multi-lojas
- `routes/produtos-multi-lojas.js` - APIs de produtos por loja
- `routes/categorias-multi-lojas.js` - APIs de categorias por loja

### 🌐 Frontend
- `js/multi-lojas.js` - Biblioteca JavaScript para frontend
- `admin-multi-lojas-exemplo.html` - Interface administrativa completa

### ⚙️ Configuração
- `config-multi-lojas.json` - Arquivo de configuração
- `README-MULTI-LOJAS.md` - Documentação técnica
- `GUIA-IMPLEMENTACAO-MULTI-LOJAS.md` - Este guia

## 🚀 Passo a Passo da Implementação

### 1️⃣ Preparação

#### 1.1 Backup do Sistema Atual
```bash
# Fazer backup do banco de dados
mysqldump -u root -p shopping > backup_shopping_$(date +%Y%m%d_%H%M%S).sql

# Fazer backup dos arquivos
cp -r . ../backup_shopping_$(date +%Y%m%d_%H%M%S)
```

#### 1.2 Verificar Dependências
```bash
# Verificar se o Node.js está instalado
node --version

# Verificar se o MySQL está rodando
mysql -u root -p -e "SELECT VERSION();"

# Instalar dependências se necessário
npm install mysql2
```

### 2️⃣ Migração do Banco de Dados

#### 2.1 Migração Automática (Recomendado)
```bash
# Executar o script de migração
node migrar-para-multi-lojas.js

# Em caso de problemas, usar modo force
node migrar-para-multi-lojas.js --force
```

#### 2.2 Migração Manual (Alternativa)
```bash
# Executar o script SQL diretamente
mysql -u root -p shopping < database-multi-lojas.sql
```

### 3️⃣ Configuração do Servidor

#### 3.1 Atualizar Configurações
```javascript
// Editar config-multi-lojas.json conforme necessário
{
  "banco_dados": {
    "host": "localhost",
    "usuario": "root",
    "senha": "SUA_SENHA",
    "database": "shopping"
  }
}
```

#### 3.2 Iniciar Servidor Multi-Lojas
```bash
# Opção 1: Substituir servidor atual
cp server-multi-lojas.js server.js
node server.js

# Opção 2: Executar em paralelo
node server-multi-lojas.js
```

### 4️⃣ Configuração do Frontend

#### 4.1 Incluir Biblioteca Multi-Lojas
```html
<!-- Adicionar no <head> do seu HTML -->
<script src="/js/multi-lojas.js"></script>
```

#### 4.2 Inicializar Sistema
```javascript
// Adicionar no seu JavaScript
document.addEventListener('DOMContentLoaded', async () => {
    // Aguardar inicialização
    await new Promise(resolve => {
        const checkMultiLojas = () => {
            if (window.multiLojas && window.multiLojas.loja) {
                resolve();
            } else {
                setTimeout(checkMultiLojas, 100);
            }
        };
        checkMultiLojas();
    });
    
    // Seu código aqui
    console.log('Loja atual:', multiLojas.loja);
});
```

### 5️⃣ Adaptação do Código Existente

#### 5.1 Atualizar Chamadas de API
```javascript
// ANTES
fetch('/api/produtos')

// DEPOIS
multiLojas.buscarProdutos()

// OU manualmente
fetch(`/api/lojas/${multiLojas.loja.id}/produtos`)
```

#### 5.2 Atualizar Formulários
```javascript
// Exemplo: Criar produto
async function criarProduto(dados) {
    try {
        const produto = await multiLojas.criarProduto(dados);
        console.log('Produto criado:', produto);
    } catch (error) {
        console.error('Erro:', error);
    }
}
```

### 6️⃣ Testes e Validação

#### 6.1 Testar Interface Administrativa
```bash
# Abrir no navegador
http://localhost:3000/admin-multi-lojas-exemplo.html
```

#### 6.2 Verificar APIs
```bash
# Testar status do sistema
curl http://localhost:3000/api/status/multi-lojas

# Listar lojas
curl http://localhost:3000/api/lojas

# Produtos de uma loja específica
curl http://localhost:3000/api/lojas/1/produtos
```

#### 6.3 Validar Dados
```sql
-- Verificar se todas as categorias têm loja_id
SELECT COUNT(*) FROM categorias WHERE loja_id IS NULL;

-- Verificar se todos os produtos têm loja_id
SELECT COUNT(*) FROM produtos WHERE loja_id IS NULL;

-- Listar lojas criadas
SELECT * FROM loja;
```

## 🔧 Troubleshooting

### ❌ Problemas Comuns

#### Erro: "Tabela 'loja' não existe"
```bash
# Solução: Executar migração
node migrar-para-multi-lojas.js
```

#### Erro: "multiLojas is not defined"
```html
<!-- Solução: Incluir script -->
<script src="/js/multi-lojas.js"></script>
```

#### Erro: "Cannot read property 'id' of null"
```javascript
// Solução: Aguardar inicialização
if (multiLojas && multiLojas.loja) {
    // Seu código aqui
}
```

#### Erro de CORS
```javascript
// Solução: Configurar CORS no servidor
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### 🔍 Debug e Logs

#### Ativar Modo Debug
```javascript
// No config-multi-lojas.json
{
  "sistema": {
    "modo_debug": true
  },
  "desenvolvimento": {
    "debug": {
      "mostrar_queries": true,
      "mostrar_requests": true
    }
  }
}
```

#### Verificar Logs
```bash
# Logs do servidor
tail -f logs/multi-lojas.log

# Logs do navegador
# Abrir DevTools > Console
```

## 📊 Monitoramento

### Health Check
```bash
# Verificar saúde do sistema
curl http://localhost:3000/health
```

### Métricas
```bash
# Estatísticas do sistema
curl http://localhost:3000/api/estatisticas
```

## 🔄 Rollback (Se Necessário)

### Reverter Banco de Dados
```sql
-- Restaurar tabelas originais
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS produtos;
RENAME TABLE categorias_backup TO categorias;
RENAME TABLE produtos_backup TO produtos;
DROP TABLE IF EXISTS loja;
```

### Reverter Código
```bash
# Restaurar backup
cp ../backup_shopping_YYYYMMDD_HHMMSS/* .
```

## 🎉 Próximos Passos

### Funcionalidades Avançadas
1. **Autenticação por Loja**: Implementar login específico por loja
2. **Temas Personalizados**: Permitir cada loja ter seu próprio tema
3. **Relatórios**: Criar relatórios específicos por loja
4. **Integração**: Conectar com sistemas externos
5. **Mobile**: Criar app mobile para cada loja

### Otimizações
1. **Cache**: Implementar cache Redis
2. **CDN**: Configurar CDN para imagens
3. **Índices**: Otimizar índices do banco
4. **Compressão**: Ativar compressão gzip
5. **Monitoramento**: Implementar APM

## 📞 Suporte

### Documentação
- `README-MULTI-LOJAS.md` - Documentação técnica completa
- `config-multi-lojas.json` - Todas as configurações disponíveis

### Exemplos
- `admin-multi-lojas-exemplo.html` - Interface administrativa completa
- `js/multi-lojas.js` - Biblioteca com todos os métodos

### Logs e Debug
- Console do navegador para erros frontend
- Logs do servidor para erros backend
- Modo debug para análise detalhada

---

## ✅ Checklist de Implementação

- [ ] Backup do sistema atual realizado
- [ ] Dependências verificadas e instaladas
- [ ] Script de migração executado com sucesso
- [ ] Servidor multi-lojas configurado e rodando
- [ ] Biblioteca JavaScript incluída no frontend
- [ ] Código existente adaptado para usar APIs multi-lojas
- [ ] Interface administrativa testada
- [ ] APIs testadas e funcionando
- [ ] Dados validados no banco
- [ ] Testes de funcionalidade realizados
- [ ] Documentação revisada
- [ ] Sistema em produção

---

**🎯 Parabéns! Seu sistema agora suporta múltiplas lojas com isolamento completo de dados!**

*Para dúvidas ou problemas, consulte a documentação técnica ou os logs do sistema.*