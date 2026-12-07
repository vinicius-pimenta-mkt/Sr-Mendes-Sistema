import express from 'express';
import { query, get, all } from '../database/database.js';

const router = express.Router();

const DEFAULTS = {
  barberOneName: 'Lucas',
  barberTwoName: 'Yuri',
  barberThreeName: 'Ruan',
  ruanAtivo: 'true'
};

const garantirTabelaConfig = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    )
  `);

  for (const [chave, valor] of Object.entries(DEFAULTS)) {
    const existe = await get('SELECT * FROM configuracoes WHERE chave = ?', [chave]);
    if (!existe) {
      await query('INSERT INTO configuracoes (chave, valor) VALUES (?, ?)', [chave, valor]);
    }
  }
};

// GET - Retorna todas as configurações (usado pelo AgendamentoPublico e Agenda)
router.get('/', async (req, res) => {
  try {
    await garantirTabelaConfig();
    const rows = await all('SELECT * FROM configuracoes');
    const configObj = { ...DEFAULTS };
    rows.forEach(r => { configObj[r.chave] = r.valor; });
    res.json(configObj);
  } catch (error) {
    console.error('Erro ao buscar configurações:', error);
    res.status(500).json({ error: 'Erro ao buscar configurações' });
  }
});

// PUT - Atualiza uma configuração (ex: renomear barbeiro ou ativar/desativar Ruan)
router.put('/:chave', async (req, res) => {
  try {
    await garantirTabelaConfig();
    const { chave } = req.params;
    const { valor } = req.body;

    if (valor === undefined || valor === null) {
      return res.status(400).json({ error: 'Valor é obrigatório.' });
    }

    await query(
      'INSERT INTO configuracoes (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor',
      [chave, String(valor)]
    );

    res.json({ chave, valor: String(valor) });
  } catch (error) {
    console.error('Erro ao salvar configuração:', error);
    res.status(500).json({ error: 'Erro ao salvar configuração' });
  }
});

export default router;
