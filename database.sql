DROP DATABASE IF EXISTS shopdb;
CREATE DATABASE IF NOT EXISTS shopdb;
USE shopdb;

CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS produtos (
    produto_id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    slug VARCHAR(150) NOT NULL UNIQUE,
    descricao TEXT,
    preco DECIMAL(10,2) NOT NULL,
    categoria_id INT,
    estoque INT DEFAULT 0,
    imagem VARCHAR(255) DEFAULT 'product-1.png',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- Adicionar colunas se ainda não existirem
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS produto_id VARCHAR(50) UNIQUE;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS slug VARCHAR(200) UNIQUE; 