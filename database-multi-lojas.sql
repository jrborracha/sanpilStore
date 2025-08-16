-- =====================================================
-- Script de migração para sistema multi-lojas
-- Adapta as tabelas existentes para suportar múltiplas lojas
-- =====================================================

USE shopdb;

-- =====================================================
-- 1. CRIAÇÃO DA TABELA LOJA (se não existir)
-- =====================================================

CREATE TABLE IF NOT EXISTS loja (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID único da loja',
    razao_social VARCHAR(255) NOT NULL COMMENT 'Razão social da empresa',
    fantasia VARCHAR(255) NOT NULL COMMENT 'Nome fantasia da empresa',
    cnpj VARCHAR(18) NOT NULL UNIQUE COMMENT 'CNPJ da empresa (formato: 00.000.000/0000-00)',
    inscricao_estadual VARCHAR(20) DEFAULT NULL COMMENT 'Inscrição estadual da empresa',
    logomarca VARCHAR(500) DEFAULT NULL COMMENT 'URL ou caminho da logomarca',
    email VARCHAR(255) NOT NULL COMMENT 'Email de contato da loja',
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de criação do registro',
    data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data da última atualização',
    ativo BOOLEAN DEFAULT TRUE COMMENT 'Status ativo/inativo da loja',
    
    -- Índices para melhor performance
    INDEX idx_cnpj (cnpj),
    INDEX idx_fantasia (fantasia),
    INDEX idx_email (email),
    INDEX idx_ativo (ativo),
    
    -- Constraints de validação
    CONSTRAINT chk_razao_social_length CHECK (CHAR_LENGTH(razao_social) >= 3),
    CONSTRAINT chk_fantasia_length CHECK (CHAR_LENGTH(fantasia) >= 2),
    CONSTRAINT chk_cnpj_format CHECK (cnpj REGEXP '^[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\/[0-9]{4}-[0-9]{2}$'),
    CONSTRAINT chk_email_format CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tabela de lojas do sistema';

-- =====================================================
-- 2. BACKUP DAS TABELAS EXISTENTES
-- =====================================================

-- Backup da tabela categorias
CREATE TABLE IF NOT EXISTS categorias_backup AS SELECT * FROM categorias;

-- Backup da tabela produtos
CREATE TABLE IF NOT EXISTS produtos_backup AS SELECT * FROM produtos;

-- =====================================================
-- 3. MODIFICAÇÃO DA TABELA CATEGORIAS
-- =====================================================

-- Adicionar coluna loja_id na tabela categorias
ALTER TABLE categorias 
ADD COLUMN IF NOT EXISTS loja_id INT NOT NULL DEFAULT 1 COMMENT 'ID da loja proprietária da categoria',
ADD INDEX idx_loja_id (loja_id),
ADD CONSTRAINT fk_categorias_loja 
    FOREIGN KEY (loja_id) REFERENCES loja(id) 
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Remover constraint de nome único global e adicionar único por loja
ALTER TABLE categorias DROP INDEX IF EXISTS nome;
ALTER TABLE categorias DROP INDEX IF EXISTS slug;
ALTER TABLE categorias 
ADD CONSTRAINT uk_categoria_nome_loja UNIQUE (nome, loja_id),
ADD CONSTRAINT uk_categoria_slug_loja UNIQUE (slug, loja_id);

-- =====================================================
-- 4. MODIFICAÇÃO DA TABELA PRODUTOS
-- =====================================================

-- Adicionar coluna loja_id na tabela produtos
ALTER TABLE produtos 
ADD COLUMN IF NOT EXISTS loja_id INT NOT NULL DEFAULT 1 COMMENT 'ID da loja proprietária do produto',
ADD INDEX idx_produtos_loja_id (loja_id),
ADD CONSTRAINT fk_produtos_loja 
    FOREIGN KEY (loja_id) REFERENCES loja(id) 
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Modificar a foreign key de categoria para incluir validação de loja
ALTER TABLE produtos DROP FOREIGN KEY IF EXISTS produtos_ibfk_1;
ALTER TABLE produtos 
ADD CONSTRAINT fk_produtos_categoria 
    FOREIGN KEY (categoria_id) REFERENCES categorias(id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Remover constraint de slug único global e adicionar único por loja
ALTER TABLE produtos DROP INDEX IF EXISTS slug;
ALTER TABLE produtos 
ADD CONSTRAINT uk_produto_slug_loja UNIQUE (slug, loja_id);

-- =====================================================
-- 5. INSERÇÃO DE LOJA PADRÃO (se não existir)
-- =====================================================

INSERT IGNORE INTO loja (
    id,
    razao_social,
    fantasia,
    cnpj,
    inscricao_estadual,
    logomarca,
    email
) VALUES (
    1,
    'LOJA PRINCIPAL LTDA',
    'Loja Principal',
    '12.345.678/0001-90',
    '123456789',
    '/images/logo/logo-principal.png',
    'contato@lojaprincipal.com.br'
);

-- =====================================================
-- 6. ATUALIZAÇÃO DOS DADOS EXISTENTES
-- =====================================================

-- Atualizar categorias existentes para pertencerem à loja padrão
UPDATE categorias SET loja_id = 1 WHERE loja_id IS NULL OR loja_id = 0;

-- Atualizar produtos existentes para pertencerem à loja padrão
UPDATE produtos SET loja_id = 1 WHERE loja_id IS NULL OR loja_id = 0;

-- =====================================================
-- 7. VIEWS ÚTEIS PARA CONSULTAS
-- =====================================================

-- View para listar produtos com informações da loja e categoria
CREATE OR REPLACE VIEW vw_produtos_completo AS
SELECT 
    p.produto_id,
    p.nome AS produto_nome,
    p.slug AS produto_slug,
    p.descricao,
    p.preco,
    p.estoque,
    p.imagem,
    p.created_at AS produto_created_at,
    c.id AS categoria_id,
    c.nome AS categoria_nome,
    c.slug AS categoria_slug,
    l.id AS loja_id,
    l.fantasia AS loja_nome,
    l.razao_social AS loja_razao_social,
    l.cnpj AS loja_cnpj,
    l.email AS loja_email,
    l.logomarca AS loja_logomarca
FROM produtos p
LEFT JOIN categorias c ON p.categoria_id = c.id
INNER JOIN loja l ON p.loja_id = l.id
WHERE l.ativo = TRUE;

-- View para listar categorias com informações da loja
CREATE OR REPLACE VIEW vw_categorias_completo AS
SELECT 
    c.id AS categoria_id,
    c.nome AS categoria_nome,
    c.slug AS categoria_slug,
    c.created_at AS categoria_created_at,
    l.id AS loja_id,
    l.fantasia AS loja_nome,
    l.razao_social AS loja_razao_social,
    l.cnpj AS loja_cnpj,
    l.email AS loja_email,
    l.logomarca AS loja_logomarca,
    COUNT(p.produto_id) AS total_produtos
FROM categorias c
INNER JOIN loja l ON c.loja_id = l.id
LEFT JOIN produtos p ON c.id = p.categoria_id
WHERE l.ativo = TRUE
GROUP BY c.id, l.id;

-- =====================================================
-- 8. PROCEDURES PARA OPERAÇÕES MULTI-LOJA
-- =====================================================

-- Procedure para buscar produtos por loja
DELIMITER //
CREATE OR REPLACE PROCEDURE BuscarProdutosPorLoja(
    IN p_loja_id INT,
    IN p_categoria_id INT DEFAULT NULL,
    IN p_limite INT DEFAULT 50,
    IN p_offset INT DEFAULT 0
)
BEGIN
    SELECT * FROM vw_produtos_completo
    WHERE loja_id = p_loja_id
    AND (p_categoria_id IS NULL OR categoria_id = p_categoria_id)
    ORDER BY produto_created_at DESC
    LIMIT p_limite OFFSET p_offset;
END //
DELIMITER ;

-- Procedure para buscar categorias por loja
DELIMITER //
CREATE OR REPLACE PROCEDURE BuscarCategoriasPorLoja(
    IN p_loja_id INT
)
BEGIN
    SELECT * FROM vw_categorias_completo
    WHERE loja_id = p_loja_id
    ORDER BY categoria_nome;
END //
DELIMITER ;

-- =====================================================
-- 9. TRIGGERS PARA VALIDAÇÃO
-- =====================================================

-- Trigger para validar que categoria e produto pertencem à mesma loja
DELIMITER //
CREATE OR REPLACE TRIGGER tr_validar_categoria_produto_loja
BEFORE INSERT ON produtos
FOR EACH ROW
BEGIN
    DECLARE categoria_loja_id INT;
    
    IF NEW.categoria_id IS NOT NULL THEN
        SELECT loja_id INTO categoria_loja_id 
        FROM categorias 
        WHERE id = NEW.categoria_id;
        
        IF categoria_loja_id != NEW.loja_id THEN
            SIGNAL SQLSTATE '45000' 
            SET MESSAGE_TEXT = 'Produto e categoria devem pertencer à mesma loja';
        END IF;
    END IF;
END //
DELIMITER ;

-- Trigger para validar na atualização
DELIMITER //
CREATE OR REPLACE TRIGGER tr_validar_categoria_produto_loja_update
BEFORE UPDATE ON produtos
FOR EACH ROW
BEGIN
    DECLARE categoria_loja_id INT;
    
    IF NEW.categoria_id IS NOT NULL THEN
        SELECT loja_id INTO categoria_loja_id 
        FROM categorias 
        WHERE id = NEW.categoria_id;
        
        IF categoria_loja_id != NEW.loja_id THEN
            SIGNAL SQLSTATE '45000' 
            SET MESSAGE_TEXT = 'Produto e categoria devem pertencer à mesma loja';
        END IF;
    END IF;
END //
DELIMITER ;

-- =====================================================
-- 10. COMENTÁRIOS FINAIS
-- =====================================================

/*
Este script transforma o sistema em multi-lojas com as seguintes características:

1. Cada loja tem suas próprias categorias e produtos
2. Não há conflito de nomes/slugs entre lojas diferentes
3. Relacionamentos são validados por triggers
4. Views facilitam consultas complexas
5. Procedures otimizam operações comuns
6. Backup das tabelas originais é mantido

Para usar o sistema:
- Sempre especificar loja_id ao criar categorias/produtos
- Usar as views para consultas que precisam de dados completos
- Usar as procedures para operações otimizadas
*/