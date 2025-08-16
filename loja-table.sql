-- =====================================================
-- Script de criação da tabela LOJA
-- Baseado na classe Loja em JavaScript
-- =====================================================

-- Remove a tabela se ela existir (cuidado em produção!)
DROP TABLE IF EXISTS loja;

-- Criação da tabela LOJA
CREATE TABLE loja (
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
-- Inserção de dados de exemplo
-- =====================================================

INSERT INTO loja (
    razao_social,
    fantasia,
    cnpj,
    inscricao_estadual,
    logomarca,
    email
) VALUES (
    'SANPIL COMERCIO DE PRODUTOS LTDA',
    'Sanpil Store',
    '12.345.678/0001-90',
    '123456789',
    '/images/logo/logoSanpil.gif',
    'contato@sanpil.com.br'
);

-- =====================================================
-- Procedures e Functions úteis
-- =====================================================

-- Procedure para buscar loja por CNPJ
DELIMITER //
CREATE PROCEDURE BuscarLojaPorCNPJ(
    IN p_cnpj VARCHAR(18)
)
BEGIN
    SELECT 
        id,
        razao_social,
        fantasia,
        cnpj,
        inscricao_estadual,
        logomarca,
        email,
        data_criacao,
        data_atualizacao,
        ativo
    FROM loja 
    WHERE cnpj = p_cnpj AND ativo = TRUE;
END //
DELIMITER ;

-- Procedure para atualizar dados da loja
DELIMITER //
CREATE PROCEDURE AtualizarLoja(
    IN p_id INT,
    IN p_razao_social VARCHAR(255),
    IN p_fantasia VARCHAR(255),
    IN p_cnpj VARCHAR(18),
    IN p_inscricao_estadual VARCHAR(20),
    IN p_logomarca VARCHAR(500),
    IN p_email VARCHAR(255)
)
BEGIN
    UPDATE loja SET
        razao_social = COALESCE(p_razao_social, razao_social),
        fantasia = COALESCE(p_fantasia, fantasia),
        cnpj = COALESCE(p_cnpj, cnpj),
        inscricao_estadual = COALESCE(p_inscricao_estadual, inscricao_estadual),
        logomarca = COALESCE(p_logomarca, logomarca),
        email = COALESCE(p_email, email),
        data_atualizacao = CURRENT_TIMESTAMP
    WHERE id = p_id AND ativo = TRUE;
END //
DELIMITER ;

-- Function para validar CNPJ (básica)
DELIMITER //
CREATE FUNCTION ValidarFormatoCNPJ(p_cnpj VARCHAR(18))
RETURNS BOOLEAN
READS SQL DATA
DETERMINISTIC
BEGIN
    RETURN p_cnpj REGEXP '^[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\/[0-9]{4}-[0-9]{2}$';
END //
DELIMITER ;

-- =====================================================
-- Views úteis
-- =====================================================

-- View com informações resumidas das lojas ativas
CREATE VIEW vw_lojas_ativas AS
SELECT 
    id,
    fantasia,
    razao_social,
    cnpj,
    email,
    logomarca,
    data_criacao
FROM loja 
WHERE ativo = TRUE
ORDER BY fantasia;

-- View com estatísticas das lojas
CREATE VIEW vw_estatisticas_lojas AS
SELECT 
    COUNT(*) as total_lojas,
    COUNT(CASE WHEN ativo = TRUE THEN 1 END) as lojas_ativas,
    COUNT(CASE WHEN ativo = FALSE THEN 1 END) as lojas_inativas,
    COUNT(CASE WHEN logomarca IS NOT NULL THEN 1 END) as lojas_com_logo
FROM loja;

-- =====================================================
-- Triggers para auditoria
-- =====================================================

-- Trigger para log de alterações
CREATE TABLE loja_audit (
    id INT AUTO_INCREMENT PRIMARY KEY,
    loja_id INT NOT NULL,
    acao ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    dados_antigos JSON,
    dados_novos JSON,
    usuario VARCHAR(100),
    data_alteracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DELIMITER //
CREATE TRIGGER tr_loja_audit_update
AFTER UPDATE ON loja
FOR EACH ROW
BEGIN
    INSERT INTO loja_audit (
        loja_id,
        acao,
        dados_antigos,
        dados_novos,
        usuario
    ) VALUES (
        NEW.id,
        'UPDATE',
        JSON_OBJECT(
            'razao_social', OLD.razao_social,
            'fantasia', OLD.fantasia,
            'cnpj', OLD.cnpj,
            'inscricao_estadual', OLD.inscricao_estadual,
            'logomarca', OLD.logomarca,
            'email', OLD.email,
            'ativo', OLD.ativo
        ),
        JSON_OBJECT(
            'razao_social', NEW.razao_social,
            'fantasia', NEW.fantasia,
            'cnpj', NEW.cnpj,
            'inscricao_estadual', NEW.inscricao_estadual,
            'logomarca', NEW.logomarca,
            'email', NEW.email,
            'ativo', NEW.ativo
        ),
        USER()
    );
END //
DELIMITER ;

-- =====================================================
-- Comentários finais
-- =====================================================

/*
Esta tabela foi criada baseada na classe Loja em JavaScript com os seguintes recursos:

1. Campos principais:
   - razao_social: Razão social da empresa
   - fantasia: Nome fantasia
   - cnpj: CNPJ formatado e único
   - inscricao_estadual: Inscrição estadual (opcional)
   - logomarca: URL da logomarca (opcional)
   - email: Email de contato

2. Campos de controle:
   - id: Chave primária auto-incremento
   - data_criacao: Timestamp de criação
   - data_atualizacao: Timestamp de atualização automática
   - ativo: Flag para soft delete

3. Recursos adicionais:
   - Índices para performance
   - Constraints de validação
   - Procedures para operações comuns
   - Views para consultas frequentes
   - Triggers para auditoria
   - Tabela de auditoria para rastreamento de mudanças

4. Validações:
   - CNPJ deve estar no formato correto
   - Email deve ter formato válido
   - Razão social mínimo 3 caracteres
   - Fantasia mínimo 2 caracteres

Para usar este script:
1. Execute em um banco MySQL 5.7+ ou MariaDB 10.2+
2. Certifique-se de ter privilégios para criar tabelas, procedures e triggers
3. Ajuste o charset se necessário para seu ambiente
*/