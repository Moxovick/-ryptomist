const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../database/init');
const { orderLimiter, sanitize, isValidEmail, isValidWallet } = require('../middleware/security');

const router = express.Router();

// ─── GET /api/currencies — Active currencies list ───
router.get('/currencies', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.ticker, c.name, c.icon_symbol, c.icon_url, c.color,
             c.rate_usd, c.min_amount, c.max_amount, c.sort_order
      FROM currencies c
      WHERE c.is_active = true
      ORDER BY c.sort_order ASC, c.id ASC
    `);

    // Attach networks to each currency in one extra query per currency
    const currencies = [];
    for (const cur of result.rows) {
      const nets = await pool.query(
        'SELECT id, network_name, network_code, is_default FROM networks WHERE currency_id = $1 ORDER BY is_default DESC',
        [cur.id]
      );
      currencies.push({
        ...cur,
        rate_usd: parseFloat(cur.rate_usd),
        min_amount: parseFloat(cur.min_amount),
        max_amount: parseFloat(cur.max_amount),
        networks: nets.rows,
      });
    }

    res.json(currencies);
  } catch (error) {
    console.error('Error fetching currencies:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/rates — All rates ───
router.get('/rates', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT ticker, rate_usd FROM currencies WHERE is_active = true ORDER BY sort_order'
    );
    const rates = {};
    result.rows.forEach(r => { rates[r.ticker] = parseFloat(r.rate_usd); });
    res.json(rates);
  } catch (error) {
    console.error('Error fetching rates:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/settings/public — Public site settings ───
router.get('/settings/public', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT key, value FROM settings WHERE key IN ('site_name', 'support_email', 'support_telegram', 'hero_title', 'hero_subtitle', 'maintenance_mode', 'exchange_fee', 'order_timeout_minutes', 'ticker_interval_sec', 'ticker_interval_max_sec', 'ticker_visible', 'social_telegram', 'social_instagram', 'social_twitter', 'social_reddit', 'social_youtube', 'aml_sections')"
    );
    const settings = {};
    result.rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/reviews — Visible reviews ───
router.get('/reviews', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, author_name, text, rating, date_label FROM reviews WHERE is_visible = true ORDER BY sort_order ASC, id DESC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/faq — Visible FAQ ───
router.get('/faq', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, question, answer FROM faq WHERE is_visible = true ORDER BY sort_order ASC, id ASC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/stats — Visible stats ───
router.get('/stats', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT label, value, icon FROM stats WHERE is_visible = true ORDER BY sort_order ASC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/popular-pairs — Popular exchange pairs ───
router.get('/popular-pairs', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT pp.id,
        fc.ticker as from_ticker, fc.name as from_name, fc.icon_symbol as from_icon, fc.color as from_color, fc.rate_usd as from_rate,
        tc.ticker as to_ticker, tc.name as to_name, tc.icon_symbol as to_icon, tc.color as to_color, tc.rate_usd as to_rate
      FROM popular_pairs pp
      JOIN currencies fc ON pp.from_currency_id = fc.id
      JOIN currencies tc ON pp.to_currency_id = tc.id
      WHERE pp.is_visible = true AND fc.is_active = true AND tc.is_active = true
      ORDER BY pp.sort_order ASC
    `);
    res.json(result.rows.map(r => ({
      ...r,
      from_rate: parseFloat(r.from_rate),
      to_rate: parseFloat(r.to_rate),
    })));
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── POST /api/orders — Create order ───
router.post('/orders', orderLimiter, async (req, res) => {
  try {
    const { from_currency, to_currency, from_amount, client_wallet, client_email } = req.body;

    // ── Required fields ──
    if (!from_currency || !to_currency || !from_amount || !client_wallet || !client_email) {
      return res.status(400).json({ error: 'Все поля обязательны' });
    }

    if (from_currency === to_currency) {
      return res.status(400).json({ error: 'Валюты должны отличаться' });
    }

    // ── Sanitize & validate ──
    const cleanWallet = sanitize(client_wallet);
    const cleanEmail  = sanitize(client_email).toLowerCase();

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: 'Некорректный email' });
    }

    if (!isValidWallet(cleanWallet)) {
      return res.status(400).json({ error: 'Некорректный адрес кошелька (минимум 25 символов)' });
    }

    const amount = parseFloat(from_amount);
    if (!isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Некорректная сумма' });
    }

    // ── Ticker sanity check ──
    const cleanFrom = sanitize(String(from_currency)).toUpperCase();
    const cleanTo   = sanitize(String(to_currency)).toUpperCase();
    if (!/^[A-Z0-9]{1,10}$/.test(cleanFrom) || !/^[A-Z0-9]{1,10}$/.test(cleanTo)) {
      return res.status(400).json({ error: 'Неверный код валюты' });
    }

    // ── Get currencies ──
    const [fromRes, toRes] = await Promise.all([
      pool.query('SELECT * FROM currencies WHERE ticker = $1 AND is_active = true', [cleanFrom]),
      pool.query('SELECT * FROM currencies WHERE ticker = $1 AND is_active = true', [cleanTo]),
    ]);

    if (!fromRes.rows.length || !toRes.rows.length) {
      return res.status(400).json({ error: 'Валюта не найдена или неактивна' });
    }

    const fc = fromRes.rows[0];
    const tc = toRes.rows[0];

    // ── Check amount limits (global USD equivalent: $10 – $1,000,000) ──
    const fromRate = parseFloat(fc.rate_usd);
    if (!isFinite(fromRate) || fromRate <= 0) {
      return res.status(500).json({ error: 'Ошибка курса валют, попробуйте позже' });
    }
    const amountUsd = amount * fromRate;
    const MIN_USD = 10;
    const MAX_USD = 1_000_000;
    if (amountUsd < MIN_USD) {
      const minCoin = (MIN_USD / fromRate);
      const minDisplay = minCoin < 1 ? minCoin.toFixed(6) : minCoin.toFixed(4);
      return res.status(400).json({
        error: `Минимальная сумма обмена — $${MIN_USD} (≈ ${minDisplay} ${fc.ticker})`,
      });
    }
    if (amountUsd > MAX_USD) {
      const maxCoin = (MAX_USD / fromRate);
      const maxDisplay = maxCoin < 1 ? maxCoin.toFixed(6) : maxCoin.toFixed(2);
      return res.status(400).json({
        error: `Максимальная сумма обмена — $${MAX_USD.toLocaleString('ru')} (≈ ${maxDisplay} ${fc.ticker})`,
      });
    }

    // ── Get fee from settings ──
    const feeResult = await pool.query("SELECT value FROM settings WHERE key = 'exchange_fee'");
    const rawFee = feeResult.rows.length ? parseFloat(feeResult.rows[0].value) : 0.02;
    // Clamp fee to sensible range [0, 0.5]
    const fee = isFinite(rawFee) ? Math.min(Math.max(rawFee, 0), 0.5) : 0.02;

    // ── Calculate output amount with proper precision ──
    const toRate = parseFloat(tc.rate_usd);
    if (!isFinite(toRate) || toRate === 0) {
      return res.status(500).json({ error: 'Ошибка курса валют, попробуйте позже' });
    }
    const rate     = fromRate / toRate;
    const toAmount = Math.round(amount * rate * (1 - fee) * 1e8) / 1e8; // 8 decimal precision

    if (toAmount <= 0) {
      return res.status(400).json({ error: 'Сумма слишком мала для обмена' });
    }

    // ── Get deposit wallet ──
    const walletRes = await pool.query(
      'SELECT address FROM wallets WHERE currency_id = $1 AND is_active = true LIMIT 1',
      [fc.id]
    );
    if (!walletRes.rows.length) {
      return res.status(503).json({ error: 'Кошелёк для приёма платежей временно недоступен' });
    }

    // ── Get timeout (validate it's a positive integer) ──
    const timeoutResult = await pool.query("SELECT value FROM settings WHERE key = 'order_timeout_minutes'");
    const rawTimeout = timeoutResult.rows.length ? parseInt(timeoutResult.rows[0].value, 10) : 30;
    const timeoutMinutes = (Number.isInteger(rawTimeout) && rawTimeout > 0 && rawTimeout <= 1440)
      ? rawTimeout : 30;

    // ── Generate order ID and record IP ──
    const orderId = 'CS-' + uuidv4().substring(0, 8).toUpperCase();
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

    // ── Insert order ──
    await pool.query(`
      INSERT INTO orders (id, from_currency_id, to_currency_id, from_amount, to_amount, rate,
        client_wallet, client_email, deposit_address, status, ip_address, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10, NOW() + ($11 * INTERVAL '1 minute'))
    `, [orderId, fc.id, tc.id, amount, toAmount, rate,
        cleanWallet, cleanEmail, walletRes.rows[0].address, ip, timeoutMinutes]);

    res.status(201).json({
      id: orderId,
      from: { ticker: fc.ticker, amount },
      to:   { ticker: tc.ticker, amount: toAmount },
      rate: parseFloat(rate.toFixed(8)),
      deposit_address: walletRes.rows[0].address,
      client_wallet: cleanWallet,
      client_email: cleanEmail,
      status: 'pending',
      expires_in_minutes: timeoutMinutes,
      created_at: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Ошибка при создании заявки' });
  }
});

// ─── GET /api/orders/:id — Get order status ───
router.get('/orders/:id', async (req, res) => {
  try {
    const id = sanitize(req.params.id);
    // Order IDs are CS-XXXXXXXX format — reject obviously invalid values
    if (!id || !/^CS-[A-Z0-9]{8}$/.test(id)) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    const result = await pool.query(`
      SELECT o.id, o.from_amount, o.to_amount, o.rate, o.client_wallet,
        o.client_email, o.deposit_address, o.status, o.tx_hash_in, o.tx_hash_out,
        o.confirmations, o.created_at, o.updated_at, o.expires_at, o.completed_at,
        fc.ticker as from_ticker, fc.name as from_name, fc.icon_symbol as from_icon, fc.color as from_color,
        fc.rate_usd as from_rate_usd, fc.confirms_needed,
        tc.ticker as to_ticker, tc.name as to_name, tc.icon_symbol as to_icon, tc.color as to_color,
        fn.network_name as from_network_name
      FROM orders o
      JOIN currencies fc ON o.from_currency_id = fc.id
      JOIN currencies tc ON o.to_currency_id = tc.id
      LEFT JOIN networks fn ON fn.currency_id = fc.id AND fn.is_default = true
      WHERE o.id = $1
    `, [id]);

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    let order = result.rows[0];

    // Auto-cancel if expired and still pending
    if (order.status === 'pending' && order.expires_at && new Date(order.expires_at) < new Date()) {
      await pool.query(
        "UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1",
        [id]
      );
      order = { ...order, status: 'cancelled' };
    }

    // Auto-complete if confirmations reached the required amount
    const confirmsNeeded = parseInt(order.confirms_needed) || 15;
    if (order.status !== 'completed' && order.status !== 'cancelled' &&
        (order.confirmations || 0) >= confirmsNeeded) {
      await pool.query(
        "UPDATE orders SET status = 'completed', completed_at = NOW(), updated_at = NOW() WHERE id = $1",
        [id]
      );
      order = { ...order, status: 'completed', completed_at: new Date() };
    }
    res.json({
      id: order.id,
      from: {
        ticker: order.from_ticker,
        name: order.from_name,
        icon: order.from_icon,
        color: order.from_color,
        amount: parseFloat(order.from_amount),
        rate_usd: parseFloat(order.from_rate_usd),
        network: order.from_network_name || null,
      },
      to: {
        ticker: order.to_ticker,
        name: order.to_name,
        icon: order.to_icon,
        color: order.to_color,
        amount: parseFloat(order.to_amount),
      },
      rate: parseFloat(order.rate),
      confirms_needed: parseInt(order.confirms_needed) || 15,
      deposit_address: order.deposit_address,
      client_wallet: order.client_wallet,
      status: order.status,
      tx_hash_in: order.tx_hash_in,
      tx_hash_out: order.tx_hash_out,
      confirmations: order.confirmations || 0,
      created_at: order.created_at,
      expires_at: order.expires_at,
      completed_at: order.completed_at,
    });

  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ─── GET /api/news ───
router.get('/news', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM news WHERE is_visible = true ORDER BY sort_order ASC, created_at DESC LIMIT 20'
    );
    res.json(result.rows);
  } catch { res.json([]); }
});

// ─── GET /api/guides ───
router.get('/guides', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM guides WHERE is_visible = true ORDER BY sort_order ASC, created_at DESC'
    );
    res.json(result.rows);
  } catch { res.json([]); }
});

module.exports = router;
