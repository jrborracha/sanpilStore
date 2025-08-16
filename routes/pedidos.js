const express = require('express');
const router = express.Router();
const db = require('../db');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Função para gerar número sequencial do pedido
async function gerarNumeroPedido() {
    try {
        const [result] = await db.query('SELECT COUNT(*) as total FROM pedidos');
        const proximoNumero = result[0].total + 1;
        const ano = new Date().getFullYear();
        return `PED-${ano}-${proximoNumero.toString().padStart(3, '0')}`;
    } catch (error) {
        console.error('Erro ao gerar número do pedido:', error);
        throw error;
    }
}

// Função para gerar PDF do cupom fiscal
function gerarCupomPDF(pedido, itens) {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const filename = `cupom-${pedido.numero_pedido}.pdf`;
            const filepath = path.join(__dirname, '../public/cupons', filename);
            
            // Criar diretório se não existir
            const dir = path.dirname(filepath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            
            const stream = fs.createWriteStream(filepath);
            doc.pipe(stream);
            
            // Cabeçalho
            doc.fontSize(20).text('CUPOM FISCAL', { align: 'center' });
            doc.fontSize(16).text('Shopping Online', { align: 'center' });
            doc.moveDown();
            
            // Informações do pedido
            doc.fontSize(12);
            doc.text(`Pedido: ${pedido.numero_pedido}`);
            doc.text(`Data: ${new Date(pedido.data_pedido).toLocaleString('pt-BR')}`);
            doc.text(`Cliente: ${pedido.cliente_nome || 'Não informado'}`);
            doc.text(`Email: ${pedido.cliente_email || 'Não informado'}`);
            doc.moveDown();
            
            // Linha separadora
            doc.text('----------------------------------------');
            doc.moveDown();
            
            // Itens do pedido
            doc.text('ITENS DO PEDIDO:', { underline: true });
            doc.moveDown();
            
            let total = 0;
            itens.forEach(item => {
                const precoUnitario = parseFloat(item.preco_unitario);
                const subtotal = item.quantidade * precoUnitario;
                total += subtotal;
                doc.text(`${item.produto_nome}`);
                doc.text(`Qtd: ${item.quantidade} x R$ ${precoUnitario.toFixed(2)} = R$ ${subtotal.toFixed(2)}`);
                doc.moveDown(0.5);
            });
            
            // Total
            doc.text('----------------------------------------');
            doc.fontSize(14).text(`TOTAL: R$ ${total.toFixed(2)}`, { align: 'right' });
            doc.moveDown();
            
            // Rodapé
            doc.fontSize(10);
            doc.text('Obrigado pela preferência!', { align: 'center' });
            doc.text('www.shopping.com', { align: 'center' });
            
            doc.end();
            
            stream.on('finish', () => {
                resolve(filename);
            });
            
            stream.on('error', (error) => {
                reject(error);
            });
            
        } catch (error) {
            reject(error);
        }
    });
}

// Criar novo pedido
router.post('/criar', async (req, res) => {
    try {
        const { itens, cliente } = req.body;
        
        if (!itens || itens.length === 0) {
            return res.status(400).json({ error: 'Nenhum item no pedido' });
        }
        
        // Gerar número do pedido
        const numeroPedido = await gerarNumeroPedido();
        
        // Calcular total
        let total = 0;
        itens.forEach(item => {
            total += item.quantidade * item.preco;
        });
        
        // Formatar endereço como string
        const enderecoCompleto = cliente?.endereco ? 
            `${cliente.endereco.rua}, ${cliente.endereco.bairro}, ${cliente.endereco.cidade} - ${cliente.endereco.estado}, CEP: ${cliente.endereco.cep}` : 
            '';
        
        // Inserir pedido
        const [resultPedido] = await db.query(
            'INSERT INTO pedidos (numero_pedido, total, cliente_nome, cliente_email, cliente_telefone, endereco_entrega) VALUES (?, ?, ?, ?, ?, ?)',
            [numeroPedido, total, cliente?.nome, cliente?.email, cliente?.telefone, enderecoCompleto]
        );
        
        const pedidoId = resultPedido.insertId;
        
        // Inserir itens do pedido
        for (const item of itens) {
            await db.query(
                'INSERT INTO pedido_itens (pedido_id, produto_id, produto_nome, quantidade, preco_unitario, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
                [pedidoId, item.produto_id, item.nome, item.quantidade, item.preco, item.quantidade * item.preco]
            );
        }
        
        // Buscar dados completos do pedido
        const [pedidoCompleto] = await db.query('SELECT * FROM pedidos WHERE id = ?', [pedidoId]);
        const [itensPedido] = await db.query('SELECT * FROM pedido_itens WHERE pedido_id = ?', [pedidoId]);
        
        console.log('Pedido completo:', pedidoCompleto[0]);
        console.log('Itens do pedido:', itensPedido);
        
        // Gerar PDF do cupom
        const nomeArquivoPDF = await gerarCupomPDF(pedidoCompleto[0], itensPedido);
        
        res.json({
            success: true,
            pedido: {
                id: pedidoId,
                numero: numeroPedido,
                total: total,
                cupom_pdf: nomeArquivoPDF
            }
        });
        
    } catch (error) {
        console.error('Erro ao criar pedido:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar todos os pedidos (rota raiz para estatísticas)
router.get('/', async (req, res) => {
    try {
        const [pedidos] = await db.query(`
            SELECT p.*, 
                   COUNT(pi.id) as total_itens
            FROM pedidos p
            LEFT JOIN pedido_itens pi ON p.id = pi.pedido_id
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `);
        
        res.json(pedidos);
    } catch (error) {
        console.error('Erro ao listar pedidos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar todos os pedidos (para admin)
router.get('/listar', async (req, res) => {
    try {
        const [pedidos] = await db.query(`
            SELECT p.*, 
                   COUNT(pi.id) as total_itens
            FROM pedidos p
            LEFT JOIN pedido_itens pi ON p.id = pi.pedido_id
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `);
        
        res.json({ success: true, pedidos });
    } catch (error) {
        console.error('Erro ao listar pedidos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Buscar detalhes de um pedido específico
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const [pedido] = await db.query('SELECT * FROM pedidos WHERE id = ?', [id]);
        if (pedido.length === 0) {
            return res.status(404).json({ error: 'Pedido não encontrado' });
        }
        
        const [itens] = await db.query('SELECT * FROM pedido_itens WHERE pedido_id = ?', [id]);
        
        res.json({
            success: true,
            pedido: pedido[0],
            itens
        });
    } catch (error) {
        console.error('Erro ao buscar pedido:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar status do pedido
router.put('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const statusValidos = ['pendente', 'processando', 'enviado', 'entregue', 'cancelado'];
        if (!statusValidos.includes(status)) {
            return res.status(400).json({ error: 'Status inválido' });
        }
        
        await db.query('UPDATE pedidos SET status = ? WHERE id = ?', [status, id]);
        
        res.json({ success: true, message: 'Status atualizado com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Excluir pedido
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar se o pedido existe
        const [pedido] = await db.query('SELECT * FROM pedidos WHERE id = ?', [id]);
        if (pedido.length === 0) {
            return res.status(404).json({ error: 'Pedido não encontrado' });
        }
        
        // Excluir itens do pedido (cascade já faz isso, mas vamos ser explícitos)
        await db.query('DELETE FROM pedido_itens WHERE pedido_id = ?', [id]);
        
        // Excluir o pedido
        await db.query('DELETE FROM pedidos WHERE id = ?', [id]);
        
        // Tentar excluir o arquivo PDF do cupom se existir
        try {
            const nomeArquivo = `cupom-${pedido[0].numero_pedido}.pdf`;
            const caminhoArquivo = path.join(__dirname, '..', 'public', 'cupons', nomeArquivo);
            if (fs.existsSync(caminhoArquivo)) {
                fs.unlinkSync(caminhoArquivo);
            }
        } catch (fileError) {
            console.log('Arquivo PDF não encontrado ou erro ao excluir:', fileError.message);
        }
        
        res.json({ success: true, message: 'Pedido excluído com sucesso' });
    } catch (error) {
        console.error('Erro ao excluir pedido:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;