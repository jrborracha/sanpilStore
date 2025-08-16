# Sistema Multi-Lojas - Guia de Implementação

Este documento descreve como implementar e usar o sistema multi-lojas no projeto de e-commerce.

## 📋 Visão Geral

O sistema multi-lojas permite que múltiplas lojas operem independentemente, cada uma com suas próprias:
- Categorias de produtos
- Produtos
- Configurações
- Dados isolados

## 🗄️ Estrutura do Banco de Dados

### Tabelas Principais

1. **loja** - Armazena informações das lojas
2. **categorias** - Categorias por loja (com `loja_id`)
3. **produtos** - Produtos por loja (com `loja_id`)

### Relacionamentos

```
loja (1) -----> (N) categorias
loja (1) -----> (N) produtos
categorias (1) -> (N) produtos (mesma loja)
```

## 🚀 Implementação

### Passo 1: Migração do Banco de Dados

```bash
# Execute o script de migração
mysql -u usuario -p nome_banco < database-multi-lojas.sql
```

Ou use a API de migração:

```bash
curl -X POST http://localhost:3000/api/admin/migrar-multi-lojas \
  -H "Content-Type: application/json" \
  -d '{"confirmar": true}'
```

### Passo 2: Configurar o Servidor

```bash
# Usar o novo servidor multi-lojas
node server-multi-lojas.js
```

Ou atualizar o `server.js` existente com as novas rotas.

### Passo 3: Incluir JavaScript no Frontend

```html
<!-- Adicionar no HTML -->
<script src="/js/multi-lojas.js"></script>
```

## 📡 APIs Disponíveis

### Lojas

```javascript
// Listar lojas públicas
GET /api/lojas-publicas

// Status do sistema
GET /api/status/multi-lojas
```

### Produtos

```javascript
// Listar produtos de uma loja
GET /api/produtos/loja/{loja_id}

// Obter produto específico
GET /api/produtos/loja/{loja_id}/{produto_id}

// Criar produto
POST /api/produtos/loja/{loja_id}

// Atualizar produto
PUT /api/produtos/loja/{loja_id}/{produto_id}

// Excluir produto
DELETE /api/produtos/loja/{loja_id}/{produto_id}

// Upload de imagem
POST /api/produtos/loja/{loja_id}/upload-image
```

### Categorias

```javascript
// Listar categorias de uma loja
GET /api/categorias/loja/{loja_id}

// Categorias com contagem de produtos
GET /api/categorias/loja/{loja_id}/com-produtos

// Obter categoria específica
GET /api/categorias/loja/{loja_id}/{categoria_id}

// Criar categoria
POST /api/categorias/loja/{loja_id}

// Atualizar categoria
PUT /api/categorias/loja/{loja_id}/{categoria_id}

// Excluir categoria
DELETE /api/categorias/loja/{loja_id}/{categoria_id}

// Estatísticas da categoria
GET /api/categorias/loja/{loja_id}/{categoria_id}/estatisticas
```

## 💻 Uso no Frontend

### Inicialização

```javascript
// O sistema é inicializado automaticamente
// Acesse através da instância global
const multiLojas = window.multiLojas;
```

### Seleção de Loja

```javascript
// Obter loja atual
const lojaAtual = multiLojas.loja;

// Selecionar loja
await multiLojas.selecionarLoja(2);

// Escutar mudanças de loja
window.addEventListener('lojaAlterada', (event) => {
    console.log('Nova loja:', event.detail.loja);
    // Recarregar dados
});
```

### Operações com Produtos

```javascript
// Buscar produtos da loja atual
const produtos = await multiLojas.buscarProdutos({
    categoria_id: 1,
    limite: 20,
    offset: 0
});

// Criar produto
const novoProduto = await multiLojas.criarProduto({
    nome: 'Produto Teste',
    descricao: 'Descrição do produto',
    preco: 29.99,
    categoria_id: 1,
    estoque: 10
});

// Atualizar produto
const produtoAtualizado = await multiLojas.atualizarProduto(1, {
    nome: 'Novo Nome',
    preco: 39.99
});

// Excluir produto
await multiLojas.excluirProduto(1);
```

### Operações com Categorias

```javascript
// Buscar categorias
const categorias = await multiLojas.buscarCategorias();

// Categorias com contagem
const categoriasComProdutos = await multiLojas.buscarCategoriasComProdutos();

// Criar categoria
const novaCategoria = await multiLojas.criarCategoria({
    nome: 'Nova Categoria'
});

// Atualizar categoria
const categoriaAtualizada = await multiLojas.atualizarCategoria(1, {
    nome: 'Nome Atualizado'
});

// Excluir categoria
await multiLojas.excluirCategoria(1);
```

### Upload de Imagens

```javascript
// Upload de arquivo
const arquivo = document.getElementById('input-file').files[0];
const resultado = await multiLojas.uploadImagem(arquivo);
console.log('URL da imagem:', resultado.imageUrl);
```

## 🔧 Adaptação do Código Existente

### Admin.html

```javascript
// Substituir chamadas diretas por chamadas multi-lojas

// ANTES:
// fetch('/api/produtos')

// DEPOIS:
// multiLojas.buscarProdutos()

// Exemplo de adaptação:
async function carregarProdutos() {
    try {
        const dados = await multiLojas.buscarProdutos();
        exibirProdutos(dados.produtos);
    } catch (error) {
        console.error('Erro ao carregar produtos:', error);
    }
}

// Recarregar dados quando loja mudar
window.addEventListener('lojaAlterada', carregarProdutos);
```

### Formulários

```javascript
// Adaptar formulários para usar as novas APIs
async function salvarProduto(dadosProduto) {
    try {
        if (editandoProdutoId) {
            await multiLojas.atualizarProduto(editandoProdutoId, dadosProduto);
        } else {
            await multiLojas.criarProduto(dadosProduto);
        }
        
        await carregarProdutos();
        fecharFormulario();
    } catch (error) {
        alert('Erro: ' + error.message);
    }
}
```

## 🛡️ Validações e Segurança

### Validações Automáticas

1. **Isolamento por Loja**: Produtos e categorias são automaticamente filtrados por loja
2. **Validação de Relacionamentos**: Produtos só podem ser associados a categorias da mesma loja
3. **Unicidade por Loja**: Nomes e slugs são únicos apenas dentro da mesma loja

### Triggers do Banco

```sql
-- Validação automática de relacionamentos
CREATE TRIGGER tr_validar_categoria_produto_loja
BEFORE INSERT ON produtos
FOR EACH ROW
BEGIN
    -- Validar se categoria pertence à mesma loja
END
```

## 📊 Monitoramento

### Status do Sistema

```javascript
// Verificar status
const status = await fetch('/api/status/multi-lojas').then(r => r.json());
console.log('Sistema ativo:', status.ativo);
console.log('Estatísticas:', status.estatisticas);
```

### Logs

```javascript
// Logs automáticos no console
// ✅ Sistema Multi-Lojas ativo
// 🔄 Loja alterada para: Nome da Loja
// 📊 Carregando produtos da loja: ID
```

## 🔄 Migração de Dados Existentes

### Backup Automático

O script de migração cria backups automáticos:
- `categorias_backup`
- `produtos_backup`

### Dados Existentes

Todos os dados existentes são automaticamente associados à "Loja Principal" (ID: 1).

## 🚨 Troubleshooting

### Problemas Comuns

1. **Erro "loja_id é obrigatório"**
   - Certifique-se de que uma loja está selecionada
   - Verifique se o JavaScript multi-lojas está carregado

2. **Produtos não aparecem**
   - Verifique se a loja está ativa
   - Confirme se os produtos têm `loja_id` correto

3. **Erro de relacionamento categoria/produto**
   - Categoria e produto devem pertencer à mesma loja
   - Verifique os triggers do banco de dados

### Debug

```javascript
// Verificar loja atual
console.log('Loja atual:', multiLojas.loja);

// Verificar todas as lojas
console.log('Todas as lojas:', multiLojas.todasLojas);

// Verificar status do sistema
fetch('/api/status/multi-lojas')
    .then(r => r.json())
    .then(console.log);
```

## 📈 Próximos Passos

1. **Implementar autenticação por loja**
2. **Adicionar configurações específicas por loja**
3. **Implementar temas personalizados por loja**
4. **Adicionar relatórios por loja**
5. **Implementar sistema de permissões**

## 🤝 Compatibilidade

O sistema mantém compatibilidade com o código existente através de:
- Rotas legadas (`/api/produtos-legacy`, `/api/categorias-legacy`)
- Fallback automático para modo single-loja
- Migração transparente de dados existentes

---

**Nota**: Este sistema foi projetado para ser retrocompatível. O código existente continuará funcionando mesmo após a implementação do sistema multi-lojas.