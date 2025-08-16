-- Script para corrigir as imagens dos produtos
-- Atualizar produtos para usar imagens que realmente existem

UPDATE produtos SET imagem = 'sandalias/baby.jpg' WHERE nome = 'Smartphone XYZ';
UPDATE produtos SET imagem = 'sandalias/batman.jpg' WHERE nome = 'Notebook Pro';
UPDATE produtos SET imagem = 'sandalias/barbie.jpg' WHERE nome = 'Camiseta Casual';
UPDATE produtos SET imagem = 'sandalias/Rosa.jpg' WHERE nome = 'Relógio Elegante';
UPDATE produtos SET imagem = 'sandalias/sonic.jpg' WHERE nome = 'Tênis Esportivo';
UPDATE produtos SET imagem = 'sandalias/man.jpg' WHERE nome = 'Fone de Ouvido';

-- Verificar as atualizações
SELECT produto_id, nome, imagem FROM produtos; 