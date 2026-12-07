import express from 'express';
import { query, get, all } from '../database/database.js';

const router = express.Router();

// Tabela oficial inicial - Lucas e Yuri
const SERVICOS_PADRAO = [
  { nome: 'Acabamento (Pezinho)', preco: 25.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Barba Simples', preco: 40.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Barboterapia', preco: 50.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Coloração', preco: 35.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Combo Corte + Barba + Sobrancelha', preco: 90.00, duracao: 60, categoria: 'padrao' },
  { nome: 'Combo Corte + Barboterapia', preco: 90.00, duracao: 60, categoria: 'padrao' },
  { nome: 'Corte + Barba simples', preco: 80.00, duracao: 60, categoria: 'padrao' },
  { nome: 'Corte + Sobrancelha', preco: 60.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Corte infantil', preco: 50.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Corte infantil no carrinho', preco: 50.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Corte Masculino', preco: 45.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Finalização penteado', preco: 25.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Hidratação', preco: 40.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Limpeza de pele', preco: 40.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Luzes', preco: 100.00, duracao: 60, categoria: 'padrao' },
  { nome: 'Pigmentação', preco: 30.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Raspar na maquina', preco: 35.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Relaxamento', preco: 45.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Selagem', preco: 65.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Sobrancelha', preco: 15.00, duracao: 30, categoria: 'padrao' },
  { nome: 'Tratamento V.O', preco: 90.00, duracao: 30, categoria: 'padrao' }
];

// Tabela oficial inicial - Ruan (Barbeiro Iniciante)
const SERVICOS_INICIANTE = [
  { nome: 'Corte', preco: 25.00, duracao: 30, categoria: 'iniciante' },
  { nome: 'Barba', preco: 15.00, duracao: 30, categoria: 'iniciante' },
  { nome: 'Corte + Barba', preco: 50.00, duracao: 60, categoria: 'iniciante' }
];

const garantirTabelaServicos = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS servicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      preco REAL NOT NULL,
      duracao INTEGER DEFAULT 30,
      categoria TEXT DEFAULT 'padrao',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Migração de segurança caso a tabela já exista sem a coluna categoria
  try {
    await query("ALTER TABLE servicos ADD COLUMN categoria TEXT DEFAULT 'padrao'");
  } catch (e) {}

  // Popula serviços padrão se não existirem
  const countPadrao = await get("SELECT COUNT(*) as total FROM servicos WHERE categoria = 'padrao' OR categoria IS NULL");
  if (countPadrao && countPadrao.total === 0) {
    for (const s of SERVICOS_PADRAO) {
      await query(
        'INSERT INTO servicos (nome, preco, duracao, categoria) VALUES (?, ?, ?, ?)',
        [s.nome, s.preco, s.duracao, 'padrao']
      );
    }
  }

  // Popula serviços do Ruan (iniciante) se não existirem
  const countIniciante = await get("SELECT COUNT(*) as total FROM servicos WHERE categoria = 'iniciante'");
  if (countIniciante && countIniciante.total === 0) {
    for (const s of SERVICOS_INICIANTE) {
      await query(
        'INSERT INTO servicos (nome, preco, duracao, categoria) VALUES (?, ?, ?, ?)',
        [s.nome, s.preco, s.duracao, 'iniciante']
      );
    }
  }
};

// GET - Listar serviços (aceita ?categoria=padrao ou ?categoria=iniciante, ou retorna todos)
router.get('/', async (req, res) => {
  try {
    await garantirTabelaServicos();
    const { categoria } = req.query;

    let servicos;
    if (categoria) {
      servicos = await all(
        'SELECT * FROM servicos WHERE categoria = ? ORDER BY nome ASC',
        [categoria]
      );
    } else {
      servicos = await all('SELECT * FROM servicos ORDER BY nome ASC');
    }

    res.json(servicos);
  } catch (error) {
    console.error('Erro ao buscar serviços:', error);
    res.status(500).json({ error: 'Erro ao buscar serviços' });
  }
});

// POST - Criar novo serviço
router.post('/', async (req, res) => {
  try {
    await garantirTabelaServicos();
    const { nome, preco, duracao, categoria } = req.body;

    if (!nome || preco === undefined || preco === null) {
      return res.status(400).json({ error: 'Nome e preço são obrigatórios.' });
    }

    const precoNum = parseFloat(String(preco).replace(',', '.'));
    const duracaoNum = parseInt(duracao) || 30;
    const cat = categoria === 'iniciante' ? 'iniciante' : 'padrao';

    const result = await query(
      'INSERT INTO servicos (nome, preco, duracao, categoria) VALUES (?, ?, ?, ?)',
      [nome.trim(), precoNum, duracaoNum, cat]
    );

    const novoServico = await get('SELECT * FROM servicos WHERE id = ?', [result.lastID]);
    res.status(201).json(novoServico);
  } catch (error) {
    console.error('Erro ao criar serviço:', error);
    res.status(500).json({ error: 'Erro ao criar serviço' });
  }
});

// PUT - Atualizar serviço existente
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, preco, duracao, categoria } = req.body;

    if (!nome || preco === undefined || preco === null) {
      return res.status(400).json({ error: 'Nome e preço são obrigatórios.' });
    }

    const precoNum = parseFloat(String(preco).replace(',', '.'));
    const duracaoNum = parseInt(duracao) || 30;
    const cat = categoria === 'iniciante' ? 'iniciante' : 'padrao';

    await query(
      'UPDATE servicos SET nome = ?, preco = ?, duracao = ?, categoria = ? WHERE id = ?',
      [nome.trim(), precoNum, duracaoNum, cat, id]
    );

    const atualizado = await get('SELECT * FROM servicos WHERE id = ?', [id]);
    res.json(atualizado);
  } catch (error) {
    console.error('Erro ao atualizar serviço:', error);
    res.status(500).json({ error: 'Erro ao atualizar serviço' });
  }
});

// DELETE - Excluir serviço
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await query('DELETE FROM servicos WHERE id = ?', [id]);
    res.json({ message: 'Serviço excluído com sucesso' });
  } catch (error) {
    console.error('Erro ao excluir serviço:', error);
    res.status(500).json({ error: 'Erro ao excluir serviço' });
  }
});

export default router;
