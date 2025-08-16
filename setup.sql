-- Criar o banco de dados se não existir
CREATE DATABASE IF NOT EXISTS shopdb;
USE shopdb;

-- Criar tabela de categorias se não existir
CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    descricao TEXT,
    status ENUM('ativo', 'inativo') DEFAULT 'ativo'
);

-- Criar tabela de produtos se não existir
CREATE TABLE IF NOT EXISTS produtos (
    produto_id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    descricao TEXT,
    preco DECIMAL(10,2) NOT NULL,
    categoria_id INT,
    imagem VARCHAR(255),
    estoque INT DEFAULT 0,
    unidade VARCHAR(10) DEFAULT 'UN',
    status ENUM('ativo', 'inativo') DEFAULT 'ativo',
    cor VARCHAR(50),
    desconto DECIMAL(5,2) DEFAULT 0,
    estoqueMin INT DEFAULT 5,
    estoqueMax INT DEFAULT 100,
    marca VARCHAR(100),
    ncm VARCHAR(20),
    ean VARCHAR(20),
    sku VARCHAR(50),
    custo DECIMAL(10,2) DEFAULT 0,
    fornecedor VARCHAR(100),
    peso DECIMAL(10,3) DEFAULT 0,
    frete DECIMAL(10,2) DEFAULT 0,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- Inserir algumas categorias de exemplo
INSERT INTO categorias (nome, slug, descricao) VALUES
('Eletrônicos', 'eletronicos', 'Produtos eletrônicos em geral'),
('Roupas', 'roupas', 'Vestuário masculino e feminino'),
('Acessórios', 'acessorios', 'Acessórios diversos');

-- Inserir alguns produtos de exemplo
INSERT INTO produtos (nome, slug, descricao, preco, categoria_id, imagem, estoque) VALUES
('Smartphone XYZ', 'smartphone-xyz', 'Smartphone de última geração', 1999.99, 1, 'smartphone.jpg', 50),
('Notebook Pro', 'notebook-pro', 'Notebook para profissionais', 4999.99, 1, 'notebook.jpg', 30),
('Camiseta Casual', 'camiseta-casual', 'Camiseta de algodão confortável', 59.99, 2, 'camiseta.jpg', 100),
('Relógio Elegante', 'relogio-elegante', 'Relógio analógico elegante', 299.99, 3, 'relogio.jpg', 25),
('Tênis Esportivo', 'tenis-esportivo', 'Tênis para corrida e academia', 199.99, 2, 'tenis.jpg', 45),
('Fone de Ouvido', 'fone-de-ouvido', 'Fone de ouvido sem fio', 299.99, 1, 'fone.jpg', 60); 