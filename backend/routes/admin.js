const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const { pool } = require('../database/init');
const { generateToken, authMiddleware } = require('../middleware/auth');
const { authLimiter, sanitize, sanitizeSearch, safeInt, isValidWallet } = require('../middleware/security');

const router = express.Router();

// File upload config for icons
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'public', 'icons')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s/g, '_')}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
    cb(null, allowed.includes(file.mimetype));
  },
});

// Helper: log admin action
async function logAction(adminId, action, details = '', ip = '') {
  try {
    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, details, ip_address) VALUES ($1, $2, $3, $4)',
      [adminId, action, details, ip]
    );
  } catch (e) { /* silent */ }
}

// ════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Введите логин и пароль' });
    }

    const result = await pool.query('SELECT * FROM admins WHERE username = $1', [sanitize(username)]);
    if (!result.rows.length) {
      return res.status(401).json({ error: 'Неверные данные' });
    }

    const admin = result.rows[0];
    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Неверные данные' });
    }

    await pool.query('UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [admin.id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    await logAction(admin.id, 'login', '', ip);

    res.json({
      token: generateToken(admin),
      admin: { id: admin.id, username: admin.username },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  res.json({ id: req.admin.id, username: req.admin.username });
});

router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password || new_password.length < 8) {
      return res.status(400).json({ error: 'Новый пароль минимум 8 символов' });
    }

    const result = await pool.query('SELECT * FROM admins WHERE id = $1', [req.admin.id]);
    const valid = await bcrypt.compare(current_password, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: 'Неверный текущий пароль' });

    const hash = await bcrypt.hash(new_password, 12);
    await pool.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hash, req.admin.id]);
    await logAction(req.admin.id, 'change_password');

    res.json({ message: 'Пароль изменён' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  DASHBOARD
// ════════════════════════════════════════

router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const [total, pending, completed, todayOrders, revenue] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM orders'),
      pool.query("SELECT COUNT(*) as count FROM orders WHERE status IN ('pending', 'confirming', 'exchanging', 'sending')"),
      pool.query("SELECT COUNT(*) as count FROM orders WHERE status = 'completed'"),
      pool.query("SELECT COUNT(*) as count FROM orders WHERE created_at >= CURRENT_DATE"),
      pool.query("SELECT COALESCE(SUM(from_amount * rate), 0) as total FROM orders WHERE status = 'completed'"),
    ]);

    const recentOrders = await pool.query(`
      SELECT o.id, o.from_amount, o.to_amount, o.status, o.created_at,
        fc.ticker as from_ticker, tc.ticker as to_ticker
      FROM orders o
      JOIN currencies fc ON o.from_currency_id = fc.id
      JOIN currencies tc ON o.to_currency_id = tc.id
      ORDER BY o.created_at DESC LIMIT 10
    `);

    res.json({
      stats: {
        total_orders: parseInt(total.rows[0].count),
        pending_orders: parseInt(pending.rows[0].count),
        completed_orders: parseInt(completed.rows[0].count),
        today_orders: parseInt(todayOrders.rows[0].count),
        total_volume_usd: parseFloat(revenue.rows[0].total),
      },
      recent_orders: recentOrders.rows,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  CURRENCIES CRUD
// ════════════════════════════════════════

router.get('/currencies', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM currencies ORDER BY sort_order ASC, id ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/currencies', authMiddleware, async (req, res) => {
  try {
    const { ticker, name, icon_symbol, icon_url, color, rate_usd, min_amount, max_amount, sort_order, price_mode, confirms_needed } = req.body;
    if (!ticker || !name) return res.status(400).json({ error: 'Тикер и название обязательны' });

    const cleanTicker = sanitize(String(ticker)).toUpperCase().substring(0, 10);
    if (!/^[A-Z0-9]+$/.test(cleanTicker)) return res.status(400).json({ error: 'Тикер должен содержать только буквы и цифры' });

    const safeRate = parseFloat(rate_usd);
    const safeMin  = parseFloat(min_amount);
    const safeMax  = parseFloat(max_amount);
    if (!isFinite(safeRate) || safeRate < 0) return res.status(400).json({ error: 'Некорректный курс' });
    if (!isFinite(safeMin)  || safeMin  < 0) return res.status(400).json({ error: 'Некорректный минимум' });
    if (!isFinite(safeMax)  || safeMax  <= 0 || safeMax < safeMin) return res.status(400).json({ error: 'Некорректный максимум' });
    const safeMode = price_mode === 'manual' ? 'manual' : 'auto';
    const safeConfirms = safeInt(confirms_needed, 15, 1, 500);

    const result = await pool.query(`
      INSERT INTO currencies (ticker, name, icon_symbol, icon_url, color, rate_usd, min_amount, max_amount, sort_order, price_mode, confirms_needed)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *
    `, [
      cleanTicker, sanitize(String(name)).substring(0, 100), icon_symbol || '', icon_url || '',
      color || '#6366F1', safeRate || 0, safeMin || 0.001, safeMax || 100, safeInt(sort_order, 0, 0), safeMode, safeConfirms
    ]);

    await logAction(req.admin.id, 'create_currency', `${ticker}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(400).json({ error: 'Такой тикер уже существует' });
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.put('/currencies/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { ticker, name, icon_symbol, icon_url, color, rate_usd, min_amount, max_amount, is_active, sort_order, price_mode, confirms_needed } = req.body;
    const safeMode = price_mode === 'manual' ? 'manual' : price_mode === 'auto' ? 'auto' : null;
    const safeConfirms = confirms_needed !== undefined ? safeInt(confirms_needed, 15, 1, 500) : null;

    // Validate rate_usd only when explicitly provided
    let safeRate = undefined;
    if (rate_usd !== undefined && rate_usd !== null) {
      safeRate = parseFloat(rate_usd);
      if (!isFinite(safeRate) || safeRate < 0) {
        return res.status(400).json({ error: 'Некорректный курс валюты' });
      }
    }

    const result = await pool.query(`
      UPDATE currencies SET
        ticker = COALESCE($1, ticker), name = COALESCE($2, name),
        icon_symbol = COALESCE($3, icon_symbol), icon_url = COALESCE($4, icon_url),
        color = COALESCE($5, color), rate_usd = COALESCE($6, rate_usd),
        min_amount = COALESCE($7, min_amount), max_amount = COALESCE($8, max_amount),
        is_active = COALESCE($9, is_active), sort_order = COALESCE($10, sort_order),
        price_mode = COALESCE($12, price_mode),
        confirms_needed = COALESCE($13, confirms_needed),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $11 RETURNING *
    `, [ticker, name, icon_symbol, icon_url, color, safeRate ?? null, min_amount, max_amount, is_active, sort_order, id, safeMode, safeConfirms]);

    if (!result.rows.length) return res.status(404).json({ error: 'Валюта не найдена' });
    await logAction(req.admin.id, 'update_currency', `ID: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/currencies/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM currencies WHERE id = $1', [id]);
    await logAction(req.admin.id, 'delete_currency', `ID: ${id}`);
    res.json({ message: 'Удалено' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Upload icon
router.post('/currencies/:id/icon', authMiddleware, upload.single('icon'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
    const iconUrl = `/icons/${req.file.filename}`;
    await pool.query('UPDATE currencies SET icon_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [iconUrl, req.params.id]);
    res.json({ icon_url: iconUrl });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка загрузки' });
  }
});

// ════════════════════════════════════════
//  WALLETS CRUD
// ════════════════════════════════════════

router.get('/wallets', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT w.*, c.ticker, c.name as currency_name, c.color,
        n.network_name, n.network_code
      FROM wallets w
      JOIN currencies c ON w.currency_id = c.id
      LEFT JOIN networks n ON w.network_id = n.id
      ORDER BY c.sort_order ASC, w.id ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/wallets', authMiddleware, async (req, res) => {
  try {
    const { currency_id, network_id, address, label } = req.body;
    if (!currency_id || !address) return res.status(400).json({ error: 'Валюта и адрес обязательны' });

    const safeCurrencyId = parseInt(currency_id, 10);
    if (!Number.isInteger(safeCurrencyId) || safeCurrencyId <= 0) return res.status(400).json({ error: 'Некорректный ID валюты' });

    const cleanAddress = sanitize(String(address));
    if (!isValidWallet(cleanAddress)) return res.status(400).json({ error: 'Некорректный адрес кошелька (минимум 25 символов)' });

    // Verify currency exists
    const cur = await pool.query('SELECT id FROM currencies WHERE id = $1', [safeCurrencyId]);
    if (!cur.rows.length) return res.status(400).json({ error: 'Валюта не найдена' });

    const safeNetworkId = network_id ? parseInt(network_id, 10) : null;

    const result = await pool.query(
      'INSERT INTO wallets (currency_id, network_id, address, label) VALUES ($1, $2, $3, $4) RETURNING *',
      [safeCurrencyId, safeNetworkId, cleanAddress, sanitize(String(label || '')).substring(0, 100)]
    );
    await logAction(req.admin.id, 'create_wallet', `Currency ID: ${currency_id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.put('/wallets/:id', authMiddleware, async (req, res) => {
  try {
    const { address, label, is_active, network_id } = req.body;
    const result = await pool.query(`
      UPDATE wallets SET
        address = COALESCE($1, address), label = COALESCE($2, label),
        is_active = COALESCE($3, is_active), network_id = COALESCE($4, network_id),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $5 RETURNING *
    `, [address, label, is_active, network_id, req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Кошелёк не найден' });
    await logAction(req.admin.id, 'update_wallet', `ID: ${req.params.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/wallets/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM wallets WHERE id = $1', [req.params.id]);
    await logAction(req.admin.id, 'delete_wallet', `ID: ${req.params.id}`);
    res.json({ message: 'Удалено' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  ORDERS MANAGEMENT
// ════════════════════════════════════════

router.get('/orders', authMiddleware, async (req, res) => {
  try {
    const { status, page, limit, search } = req.query;
    const safePage  = safeInt(page,  1, 1, 10000);
    const safeLimit = safeInt(limit, 50, 1, 200);
    const offset    = (safePage - 1) * safeLimit;

    const validStatuses = ['pending', 'confirming', 'exchanging', 'sending', 'completed', 'cancelled'];
    let where = 'WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (status && validStatuses.includes(status)) {
      where += ` AND o.status = $${paramIdx++}`;
      params.push(status);
    }
    if (search) {
      const cleanSearch = sanitizeSearch(search).substring(0, 100);
      if (cleanSearch) {
        where += ` AND (o.id ILIKE $${paramIdx} OR o.client_email ILIKE $${paramIdx} OR o.client_wallet ILIKE $${paramIdx})`;
        params.push(`%${cleanSearch}%`);
        paramIdx++;
      }
    }

    const [orders, count] = await Promise.all([
      pool.query(`
        SELECT o.*, fc.ticker as from_ticker, fc.color as from_color,
          tc.ticker as to_ticker, tc.color as to_color,
          fc.confirms_needed
        FROM orders o
        JOIN currencies fc ON o.from_currency_id = fc.id
        JOIN currencies tc ON o.to_currency_id = tc.id
        ${where}
        ORDER BY o.created_at DESC
        LIMIT $${paramIdx++} OFFSET $${paramIdx}
      `, [...params, safeLimit, offset]),
      pool.query(`SELECT COUNT(*) FROM orders o ${where}`, params),
    ]);

    const total = parseInt(count.rows[0].count);
    res.json({
      orders: orders.rows,
      total,
      page: safePage,
      pages: Math.ceil(total / safeLimit),
    });
  } catch (error) {
    console.error('Orders error:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.put('/orders/:id', authMiddleware, async (req, res) => {
  try {
    const { admin_notes, tx_hash_in, tx_hash_out } = req.body;

    const updates = [];
    const params = [];
    let idx = 1;

    if (admin_notes !== undefined) { updates.push(`admin_notes = $${idx++}`); params.push(sanitize(String(admin_notes)).substring(0, 1000)); }
    if (tx_hash_in  !== undefined) { updates.push(`tx_hash_in = $${idx++}`);  params.push(sanitize(String(tx_hash_in)).substring(0, 128)); }
    if (tx_hash_out !== undefined) { updates.push(`tx_hash_out = $${idx++}`); params.push(sanitize(String(tx_hash_out)).substring(0, 128)); }

    // Auto-complete based on confirmations
    if (req.body.confirmations !== undefined) {
      const c = parseInt(req.body.confirmations, 10);
      if (Number.isInteger(c) && c >= 0 && c <= 10000) {
        updates.push(`confirmations = $${idx++}`);
        params.push(c);

        // Check if this meets the required confirmations for this currency
        const needsRes = await pool.query(
          `SELECT cu.confirms_needed FROM orders o
           JOIN currencies cu ON cu.id = o.from_currency_id
           WHERE o.id = $1`, [req.params.id]
        );
        const confirmsNeeded = needsRes.rows.length ? (parseInt(needsRes.rows[0].confirms_needed) || 15) : 15;

        if (c >= confirmsNeeded) {
          updates.push(`status = 'completed'`);
          updates.push(`completed_at = CURRENT_TIMESTAMP`);
        } else {
          // If previously completed but confirmations reduced — revert to confirming
          updates.push(`status = CASE WHEN status = 'completed' THEN 'confirming' ELSE status END`);
          updates.push(`completed_at = CASE WHEN status = 'completed' THEN NULL ELSE completed_at END`);
        }
      }
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(req.params.id);

    const result = await pool.query(
      `UPDATE orders SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Заявка не найдена' });
    await logAction(req.admin.id, 'update_order', `${req.params.id} confirmations=${req.body.confirmations ?? '?'}`);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  REVIEWS CRUD
// ════════════════════════════════════════

router.get('/reviews', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM reviews ORDER BY sort_order ASC, id DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/reviews', authMiddleware, async (req, res) => {
  try {
    const { author_name, text, rating, date_label, sort_order } = req.body;
    if (!author_name || !text) return res.status(400).json({ error: 'Имя и текст обязательны' });

    const result = await pool.query(
      'INSERT INTO reviews (author_name, text, rating, date_label, sort_order) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [sanitize(author_name), sanitize(text), rating || 5, date_label || '', sort_order || 0]
    );
    await logAction(req.admin.id, 'create_review');
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.put('/reviews/:id', authMiddleware, async (req, res) => {
  try {
    const { author_name, text, rating, date_label, is_visible, sort_order } = req.body;
    const result = await pool.query(`
      UPDATE reviews SET
        author_name = COALESCE($1, author_name), text = COALESCE($2, text),
        rating = COALESCE($3, rating), date_label = COALESCE($4, date_label),
        is_visible = COALESCE($5, is_visible), sort_order = COALESCE($6, sort_order)
      WHERE id = $7 RETURNING *
    `, [author_name, text, rating, date_label, is_visible, sort_order, req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Отзыв не найден' });
    await logAction(req.admin.id, 'update_review', `ID: ${req.params.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/reviews/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
    await logAction(req.admin.id, 'delete_review', `ID: ${req.params.id}`);
    res.json({ message: 'Удалено' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  FAQ CRUD
// ════════════════════════════════════════

router.get('/faq', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM faq ORDER BY sort_order ASC, id ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/faq', authMiddleware, async (req, res) => {
  try {
    const { question, answer, sort_order } = req.body;
    if (!question || !answer) return res.status(400).json({ error: 'Вопрос и ответ обязательны' });

    const result = await pool.query(
      'INSERT INTO faq (question, answer, sort_order) VALUES ($1, $2, $3) RETURNING *',
      [sanitize(question), sanitize(answer), sort_order || 0]
    );
    await logAction(req.admin.id, 'create_faq');
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.put('/faq/:id', authMiddleware, async (req, res) => {
  try {
    const { question, answer, is_visible, sort_order } = req.body;
    const result = await pool.query(`
      UPDATE faq SET
        question = COALESCE($1, question), answer = COALESCE($2, answer),
        is_visible = COALESCE($3, is_visible), sort_order = COALESCE($4, sort_order)
      WHERE id = $5 RETURNING *
    `, [question, answer, is_visible, sort_order, req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'FAQ не найден' });
    await logAction(req.admin.id, 'update_faq', `ID: ${req.params.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/faq/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM faq WHERE id = $1', [req.params.id]);
    await logAction(req.admin.id, 'delete_faq', `ID: ${req.params.id}`);
    res.json({ message: 'Удалено' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  STATS CRUD
// ════════════════════════════════════════

router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM stats ORDER BY sort_order ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/stats', authMiddleware, async (req, res) => {
  try {
    const { label, value, icon, sort_order } = req.body;
    const result = await pool.query(
      'INSERT INTO stats (label, value, icon, sort_order) VALUES ($1, $2, $3, $4) RETURNING *',
      [label, value, icon || '', sort_order || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.put('/stats/:id', authMiddleware, async (req, res) => {
  try {
    const { label, value, icon, is_visible, sort_order } = req.body;
    const result = await pool.query(`
      UPDATE stats SET label = COALESCE($1, label), value = COALESCE($2, value),
        icon = COALESCE($3, icon), is_visible = COALESCE($4, is_visible),
        sort_order = COALESCE($5, sort_order)
      WHERE id = $6 RETURNING *
    `, [label, value, icon, is_visible, sort_order, req.params.id]);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/stats/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM stats WHERE id = $1', [req.params.id]);
    res.json({ message: 'Удалено' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  SETTINGS
// ════════════════════════════════════════

router.get('/settings', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM settings ORDER BY key');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Allowed setting keys — prevents arbitrary key injection
const ALLOWED_SETTINGS = new Set([
  'site_name', 'support_email', 'support_telegram', 'hero_title', 'hero_subtitle',
  'maintenance_mode', 'exchange_fee', 'order_timeout_minutes',
  'ticker_interval_sec', 'ticker_interval_max_sec', 'ticker_visible',
  'social_telegram', 'social_instagram', 'social_twitter', 'social_reddit', 'social_youtube',
  'aml_sections',
]);

router.put('/settings', authMiddleware, async (req, res) => {
  try {
    const { settings } = req.body; // [{ key, value }]
    if (!Array.isArray(settings) || settings.length === 0) return res.status(400).json({ error: 'Неверный формат' });
    if (settings.length > 50) return res.status(400).json({ error: 'Слишком много настроек за раз' });

    for (const s of settings) {
      if (!s.key || !ALLOWED_SETTINGS.has(s.key)) continue; // skip unknown keys silently

      let val = String(s.value ?? '').substring(0, s.key === 'aml_sections' ? 10000 : 500);

      // Type-specific validation
      if (s.key === 'exchange_fee') {
        const n = parseFloat(val);
        if (!isFinite(n) || n < 0 || n > 0.5) return res.status(400).json({ error: 'Комиссия должна быть от 0 до 0.5 (50%)' });
        val = n.toString();
      }
      if (['order_timeout_minutes', 'ticker_interval_sec', 'ticker_interval_max_sec'].includes(s.key)) {
        const n = parseInt(val, 10);
        if (!Number.isInteger(n) || n <= 0) return res.status(400).json({ error: `Поле ${s.key} должно быть положительным числом` });
        val = n.toString();
      }
      if (s.key === 'maintenance_mode') {
        val = val === 'true' ? 'true' : 'false';
      }

      await pool.query(
        'UPDATE settings SET value = $1, updated_at = CURRENT_TIMESTAMP WHERE key = $2',
        [val, s.key]
      );
    }

    await logAction(req.admin.id, 'update_settings', `${settings.length} keys`);
    res.json({ message: 'Настройки обновлены' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  POPULAR PAIRS
// ════════════════════════════════════════

router.get('/popular-pairs', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT pp.*, fc.ticker as from_ticker, tc.ticker as to_ticker
      FROM popular_pairs pp
      JOIN currencies fc ON pp.from_currency_id = fc.id
      JOIN currencies tc ON pp.to_currency_id = tc.id
      ORDER BY pp.sort_order ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/popular-pairs', authMiddleware, async (req, res) => {
  try {
    const fromId = parseInt(req.body.from_currency_id, 10);
    const toId   = parseInt(req.body.to_currency_id,   10);
    if (!Number.isInteger(fromId) || !Number.isInteger(toId) || fromId <= 0 || toId <= 0) {
      return res.status(400).json({ error: 'Некорректные ID валют' });
    }
    if (fromId === toId) {
      return res.status(400).json({ error: 'Валюты должны отличаться' });
    }
    // Verify both currencies exist and are active
    const check = await pool.query(
      'SELECT id FROM currencies WHERE id = ANY($1) AND is_active = true',
      [[fromId, toId]]
    );
    if (check.rows.length < 2) {
      return res.status(400).json({ error: 'Одна или обе валюты не найдены или неактивны' });
    }
    const result = await pool.query(
      'INSERT INTO popular_pairs (from_currency_id, to_currency_id, sort_order) VALUES ($1, $2, $3) RETURNING *',
      [fromId, toId, safeInt(req.body.sort_order, 0, 0)]
    );
    await logAction(req.admin.id, 'create_pair', `${fromId} → ${toId}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(400).json({ error: 'Такая пара уже существует' });
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/popular-pairs/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM popular_pairs WHERE id = $1', [req.params.id]);
    res.json({ message: 'Удалено' });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ════════════════════════════════════════
//  ACTIVITY LOG
// ════════════════════════════════════════

router.get('/logs', authMiddleware, async (req, res) => {
  try {
    const safeLimit = safeInt(req.query.limit, 100, 1, 500);
    const result = await pool.query(`
      SELECT al.*, a.username
      FROM admin_logs al
      JOIN admins a ON al.admin_id = a.id
      ORDER BY al.created_at DESC
      LIMIT $1
    `, [safeLimit]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});


// ════════════════════════════════════════
//  NEWS
// ════════════════════════════════════════
const NEWS_CATEGORIES = new Set(['news', 'analytics', 'update']);

router.get('/news', authMiddleware, async (req, res) => {
  try { res.json((await pool.query('SELECT * FROM news ORDER BY sort_order ASC, created_at DESC')).rows); }
  catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

router.post('/news', authMiddleware, async (req, res) => {
  try {
    const { title, summary, content, category, date_label, image_url, is_visible, sort_order } = req.body;
    if (!title?.trim() || !summary?.trim()) return res.status(400).json({ error: 'Заголовок и описание обязательны' });

    const cleanCat = NEWS_CATEGORIES.has(category) ? category : 'news';
    const r = await pool.query(
      'INSERT INTO news (title,summary,content,category,date_label,image_url,is_visible,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
      [
        sanitize(title).substring(0, 255),
        sanitize(summary).substring(0, 1000),
        sanitize(content || '').substring(0, 50000),
        cleanCat,
        sanitize(date_label || 'Сегодня').substring(0, 100),
        sanitize(image_url || '').substring(0, 500),
        is_visible !== false,
        safeInt(sort_order, 0, 0),
      ]
    );
    await logAction(req.admin.id, 'create_news', sanitize(title).substring(0, 100));
    res.status(201).json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

router.put('/news/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Некорректный ID' });

    const { title, summary, content, category, date_label, image_url, is_visible, sort_order } = req.body;
    if (!title?.trim() || !summary?.trim()) return res.status(400).json({ error: 'Заголовок и описание обязательны' });

    const cleanCat = NEWS_CATEGORIES.has(category) ? category : 'news';
    const r = await pool.query(
      'UPDATE news SET title=$1,summary=$2,content=$3,category=$4,date_label=$5,image_url=$6,is_visible=$7,sort_order=$8 WHERE id=$9 RETURNING *',
      [
        sanitize(title).substring(0, 255),
        sanitize(summary).substring(0, 1000),
        sanitize(content || '').substring(0, 50000),
        cleanCat,
        sanitize(date_label || 'Сегодня').substring(0, 100),
        sanitize(image_url || '').substring(0, 500),
        is_visible !== false,
        safeInt(sort_order, 0, 0),
        id,
      ]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'Новость не найдена' });
    await logAction(req.admin.id, 'update_news', `ID: ${id}`);
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

router.delete('/news/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Некорректный ID' });
    await pool.query('DELETE FROM news WHERE id=$1', [id]);
    await logAction(req.admin.id, 'delete_news', `ID: ${id}`);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

// ── Fetch news from RSS feeds (server-side, no CORS issues) ──
router.post('/fetch-news', authMiddleware, async (req, res) => {
  const https = require('https');
  const http  = require('http');

  const RSS_FEEDS = [
    { url: 'https://ru.cointelegraph.com/rss',  source: 'CoinTelegraph RU' },
    { url: 'https://forklog.com/feed/',          source: 'Forklog'          },
    { url: 'https://bits.media/rss/news/',       source: 'Bits.media'       },
    { url: 'https://coinspot.io/feed/',          source: 'Coinspot'         },
  ];

  function fetchUrl(url, redirects) {
    redirects = redirects === undefined ? 5 : redirects;
    return new Promise(function(resolve, reject) {
      if (redirects <= 0) return reject(new Error('Too many redirects'));
      var mod = url.startsWith('https') ? https : http;
      var req2 = mod.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; CryptoSwapBot/1.0)',
          'Accept': 'application/rss+xml, application/xml, text/xml, */*',
        },
        timeout: 8000,
      }, function(r) {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
          return resolve(fetchUrl(r.headers.location, redirects - 1));
        }
        if (r.statusCode !== 200) return reject(new Error('HTTP ' + r.statusCode));
        var body = '';
        r.setEncoding('utf8');
        r.on('data', function(c) { body += c; });
        r.on('end', function() { resolve(body); });
      });
      req2.on('error', reject);
      req2.on('timeout', function() { req2.destroy(); reject(new Error('timeout')); });
    });
  }

  function stripHtml(s) {
    return (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<[^>]+>/g, '').replace(/&amp;/g,'&').replace(/&lt;/g,'<')
      .replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'")
      .replace(/\s+/g, ' ').trim();
  }

  function extractTag(xml, tag) {
    var m = xml.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)<\\/' + tag + '>', 'i'));
    return m ? stripHtml(m[1]) : '';
  }

  function extractAttr(xml, tag, attr) {
    var m = xml.match(new RegExp('<' + tag + '[^>]*\\s' + attr + '=["\']([^"\']+)["\']', 'i'));
    return m ? m[1] : '';
  }

  function parseRss(xml) {
    var items = [];
    var itemRx = /<item[\s>]([\s\S]*?)<\/item>/gi;
    var m;
    while ((m = itemRx.exec(xml)) !== null) {
      var block = m[1];

      var title = extractTag(block, 'title') || '';
      if (!title) continue;

      var description = extractTag(block, 'description') || '';
      var content     = extractTag(block, 'content:encoded') || description;
      var pubDate     = extractTag(block, 'pubDate') || extractTag(block, 'dc:date') || '';
      var cats        = [];
      var catRx       = /<category[^>]*>([\s\S]*?)<\/category>/gi;
      var cm;
      while ((cm = catRx.exec(block)) !== null) cats.push(stripHtml(cm[1]));

      // Image: try media:thumbnail, media:content, enclosure, then first <img> in content
      var image = extractAttr(block, 'media:thumbnail', 'url')
               || extractAttr(block, 'media:content',   'url')
               || extractAttr(block, 'enclosure',       'url')
               || (block.match(/<img[^>]+src=["\']([^"\']+\.(jpg|jpeg|png|webp)[^"\']*)["\']/) || [])[1]
               || '';

      items.push({ title, description, content, pubDate, categories: cats, image });
    }
    return items;
  }

  function guessCat(title, cats) {
    var t = (title + ' ' + cats.join(' ')).toLowerCase();
    if (t.includes('bitcoin') || t.includes(' btc') || t.includes('биткоин') || t.includes('халвинг')) return 'news';
    if (t.includes('ethereum') || t.includes('эфир') || t.includes('defi') || t.includes('nft') ||
        t.includes('аналит') || t.includes('прогноз') || t.includes('курс')) return 'analytics';
    return 'update';
  }

  function fmtAgo(dateStr) {
    if (!dateStr) return 'Недавно';
    var diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (diff < 60)   return diff + ' мин. назад';
    if (diff < 1440) return Math.floor(diff / 60) + ' ч. назад';
    return Math.floor(diff / 1440) + ' дн. назад';
  }

  var results = [];
  var errors  = [];

  for (var i = 0; i < RSS_FEEDS.length; i++) {
    var feed = RSS_FEEDS[i];
    try {
      var xml   = await fetchUrl(feed.url);
      var items = parseRss(xml);
      console.log('[fetch-news] ' + feed.source + ': parsed ' + items.length + ' items');
      items = items.slice(0, 6);
      for (var j = 0; j < items.length; j++) {
        var n       = items[j];
        var desc    = (n.description || '').trim();
        var summary = desc.length > 260 ? desc.slice(0, 260) + '…' : desc || n.title || '—';
        results.push({
          title:      n.title,
          summary:    summary,
          content:    n.content || n.description || '',
          category:   guessCat(n.title, n.categories),
          date_label: fmtAgo(n.pubDate),
          image_url:  n.image,
          is_visible: true,
          sort_order: 0,
          _source:    feed.source,
        });
      }
    } catch (e) {
      errors.push(feed.source + ': ' + e.message);
    }
  }

  res.json({ items: results, errors: errors });
});

// ════════════════════════════════════════
//  GUIDES
// ════════════════════════════════════════
router.get('/guides', authMiddleware, async (req, res) => {
  try { res.json((await pool.query('SELECT * FROM guides ORDER BY sort_order ASC, created_at DESC')).rows); }
  catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

router.post('/guides', authMiddleware, async (req, res) => {
  try {
    const { title, summary, content, category, read_time_min, image_url, is_visible, sort_order } = req.body;
    if (!title?.trim() || !summary?.trim()) return res.status(400).json({ error: 'Заголовок и описание обязательны' });

    const r = await pool.query(
      'INSERT INTO guides (title,summary,content,category,read_time_min,image_url,is_visible,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
      [
        sanitize(title).substring(0, 255),
        sanitize(summary).substring(0, 1000),
        sanitize(content || '').substring(0, 50000),
        sanitize(category || 'Руководство').substring(0, 100),
        safeInt(read_time_min, 5, 1, 999),
        sanitize(image_url || '').substring(0, 500),
        is_visible !== false,
        safeInt(sort_order, 0, 0),
      ]
    );
    await logAction(req.admin.id, 'create_guide', sanitize(title).substring(0, 100));
    res.status(201).json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

router.put('/guides/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Некорректный ID' });

    const { title, summary, content, category, read_time_min, image_url, is_visible, sort_order } = req.body;
    if (!title?.trim() || !summary?.trim()) return res.status(400).json({ error: 'Заголовок и описание обязательны' });

    const r = await pool.query(
      'UPDATE guides SET title=$1,summary=$2,content=$3,category=$4,read_time_min=$5,image_url=$6,is_visible=$7,sort_order=$8 WHERE id=$9 RETURNING *',
      [
        sanitize(title).substring(0, 255),
        sanitize(summary).substring(0, 1000),
        sanitize(content || '').substring(0, 50000),
        sanitize(category || 'Руководство').substring(0, 100),
        safeInt(read_time_min, 5, 1, 999),
        sanitize(image_url || '').substring(0, 500),
        is_visible !== false,
        safeInt(sort_order, 0, 0),
        id,
      ]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'Руководство не найдено' });
    await logAction(req.admin.id, 'update_guide', `ID: ${id}`);
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

router.delete('/guides/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Некорректный ID' });
    await pool.query('DELETE FROM guides WHERE id=$1', [id]);
    await logAction(req.admin.id, 'delete_guide', `ID: ${id}`);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'Ошибка сервера' }); }
});

module.exports = router;
