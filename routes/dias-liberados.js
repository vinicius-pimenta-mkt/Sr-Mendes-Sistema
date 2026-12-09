import express from 'express';
import { query, all } from '../database/database.js';
import { verifyToken } from './auth.js';

const router = express.Router();

const garantirTabelaDiasLiberados = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS dias_liberados (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      data TEXT NOT NULL,
      barbeiro TEXT NOT NULL, -- 'lucas', 'yuri', 'ruan' ou 'todos'
      hora_inicio TEXT NOT NULL,
      hora_fim TEXT NOT NULL,
      intervalo INTEGER DEFAULT 30,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

// GET - Lista liberações (aceita ?data=YYYY-MM-DD)
router.get('/', async (req, res) => {
  try {
    await garantirTabelaDiasLiberados();
    const { data } = req.query;
    if (data) {
      const rows = await all('SELECT * FROM dias_liberados WHERE data = ? ORDER BY hora_inicio ASC', [data]);
      return res.json(rows);
    }
    const rows = await all('SELECT * FROM dias_liberados ORDER BY data DESC, hora_inicio ASC');
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar dias liberados:', error);
    res.status(500).json({ error: 'Erro ao buscar dias liberados' });
  }
});

// POST - Cria uma liberação especial (Domingo/Segunda)
router.post('/', verifyToken, async (req, res) => {
  try {
    await garantirTabelaDiasLiberados();
    const { data, barbeiro = 'todos', hora_inicio, hora_fim, intervalo = 30 } = req.body;

    if (!data || !hora_inicio || !hora_fim) {
      return res.status(400).json({ error: 'Data, hora inicial e hora final são obrigatórias.' });
    }

    const result = await query(
      'INSERT INTO dias_liberados (data, barbeiro, hora_inicio, hora_fim, intervalo) VALUES (?, ?, ?, ?, ?)',
      [data, barbeiro, hora_inicio, hora_fim, parseInt(intervalo) || 30]
    );

    res.status(201).json({ id: result.lastID, message: 'Horários liberados com sucesso!' });
  } catch (error) {
    console.error('Erro ao liberar dia:', error);
    res.status(500).json({ error: 'Erro ao liberar dia' });
  }
});

// DELETE - Remove uma liberação
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    await garantirTabelaDiasLiberados();
    await query('DELETE FROM dias_liberados WHERE id = ?', [req.params.id]);
    res.json({ message: 'Liberação removida com sucesso' });
  } catch (error) {
    console.error('Erro ao remover liberação:', error);
    res.status(500).json({ error: 'Erro ao remover liberação' });
  }
});

export default router;
