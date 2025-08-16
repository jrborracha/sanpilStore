USE shopdb;

-- Adicionar novos campos à tabela produtos
ALTER TABLE produtos
    ADD COLUMN unidade VARCHAR(20) DEFAULT 'UN' COMMENT 'Unidade de medida (UN, KG, L, etc)',
    ADD COLUMN status ENUM('ativo', 'inativo', 'promocao') DEFAULT 'ativo',
    ADD COLUMN cor VARCHAR(50) DEFAULT NULL,
    ADD COLUMN desconto DECIMAL(5,2) DEFAULT 0 COMMENT 'Percentual de desconto',
    ADD COLUMN estoqueMin INT DEFAULT 5 COMMENT 'Quantidade mínima em estoque',
    ADD COLUMN estoqueMax INT DEFAULT 100 COMMENT 'Quantidade máxima em estoque',
    ADD COLUMN marca VARCHAR(100) DEFAULT NULL,
    ADD COLUMN ncm VARCHAR(20) DEFAULT NULL COMMENT 'Nomenclatura Comum do Mercosul',
    ADD COLUMN ean VARCHAR(20) DEFAULT NULL COMMENT 'European Article Number (código de barras)',
    ADD COLUMN sku VARCHAR(50) DEFAULT NULL COMMENT 'Stock Keeping Unit',
    ADD COLUMN custo DECIMAL(10,2) DEFAULT 0 COMMENT 'Custo de aquisição',
    ADD COLUMN fornecedor VARCHAR(100) DEFAULT NULL,
    ADD COLUMN peso DECIMAL(10,3) DEFAULT 0 COMMENT 'Peso em kg',
    ADD COLUMN frete DECIMAL(10,2) DEFAULT 0 COMMENT 'Valor do frete';

-- Criar índices para melhorar a performance de consultas
ALTER TABLE produtos
    ADD INDEX idx_produtos_status (status),
    ADD INDEX idx_produtos_marca (marca),
    ADD INDEX idx_produtos_sku (sku),
    ADD INDEX idx_produtos_ean (ean);

-- Mostrar a estrutura atualizada da tabela
DESCRIBE produtos; 