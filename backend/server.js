const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
require('dotenv').config();

const { initDatabase } = require('./database/init');
const { apiLimiter, getLimiter } = require('./middleware/security');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

// Force HTTPS in production
if (process.env.NODE_ENV === 'production') {
  app.use(function(req, res, next) {
    if (req.headers['x-forwarded-proto'] === 'http') {
      return res.redirect(301, 'https://' + req.headers.host + req.url);
    }
    next();
  });
}

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false,
  hsts: process.env.NODE_ENV === 'production'
    ? { maxAge: 31536000, includeSubDomains: true }
    : false,
}));

// CORS — блокируем неизвестные origins
app.use(cors({
  origin: function(origin, callback) {
    var allowed = (process.env.CORS_ORIGIN || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    // Разрешаем запросы без origin (curl, мобильные приложения, Postman)
    if (!origin) return callback(null, true);
    if (allowed.indexOf('*') !== -1 || allowed.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('CORS: origin ' + origin + ' not allowed'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Parsing — 100kb is more than enough for a crypto exchange API
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Request logging — method, path, status code, response time, IP
app.use(function(req, res, next) {
  const start = Date.now();
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  res.on('finish', function() {
    const ms = Date.now() - start;
    const safePath = req.path.substring(0, 80);
    const status = res.statusCode;
    // Color-code by status: 2xx=green, 4xx=yellow, 5xx=red, else plain
    const tag = status >= 500 ? '[ERR]' : status >= 400 ? '[WARN]' : '[REQ]';
    const slow = ms > 2000 ? ' ⚠ SLOW' : ms > 500 ? ' (slow)' : '';
    console.log(tag + ' ' + new Date().toLocaleTimeString() + ' ' + req.method + ' ' + safePath +
      ' → ' + status + ' (' + ms + 'ms)' + (ip ? ' [' + ip + ']' : '') + slow);
  });
  next();
});

// Health check — BEFORE rate limiter so monitoring tools don't get throttled
app.get('/api/health', function(req, res) {
  var { pool } = require('./database/init');
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    db: { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount },
  });
});

// Rate limiting:
// - GET/HEAD: generous limiter (120/min) — handles polling without blocking real users
// - POST/PATCH/DELETE: strict limiter (60/15min) — write operations
// - Admin routes: no limit (frequent polling from dashboard)
app.use('/api/', function(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return getLimiter(req, res, next);
  return apiLimiter(req, res, next);
});

// Static files
app.use('/icons', express.static(path.join(__dirname, 'public', 'icons')));

// API Routes
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Serve frontend (production)
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client', 'build')));
  app.get('*', function(req, res) {
    res.sendFile(path.join(__dirname, 'client', 'build', 'index.html'));
  });
}

// Error handler
app.use(function(err, req, res, next) {
  console.error('[ERROR]', req.method, req.path, '→', err.message || err);
  if (err.message && err.message.includes('CORS')) {
    return res.status(403).json({ error: 'CORS: origin not allowed' });
  }
  res.status(500).json({ error: 'Server error' });
});

// Глобальный перехват необработанных ошибок
process.on('unhandledRejection', function(reason, promise) {
  console.error('[UNHANDLED REJECTION]', reason);
});
process.on('uncaughtException', function(err) {
  console.error('[UNCAUGHT EXCEPTION]', err.message, err.stack);
});

// Start
async function start() {
  try {
    console.log('─── Starting CoinSwap backend ───');
    console.log('  NODE_ENV:      ', process.env.NODE_ENV || 'development');
    console.log('  PORT:          ', process.env.PORT || 3001);
    console.log('  DATABASE_URL:  ', process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:\/\/.*@/, '://*****@') : '⚠ NOT SET');
    console.log('  CORS_ORIGIN:   ', process.env.CORS_ORIGIN || '⚠ NOT SET');

    console.log('[db] Connecting to database...');
    await initDatabase();
    console.log('[db] ✓ Database ready');

    var fs = require('fs');
    var iconsDir = path.join(__dirname, 'public', 'icons');
    if (!fs.existsSync(iconsDir)) {
      fs.mkdirSync(iconsDir, { recursive: true });
    }

    // ─── Авто-отмена просроченных заявок (каждую минуту) ───
    var { pool } = require('./database/init');

    // Логируем все события пула — чтобы видеть проблемы с соединением
    pool.on('error', function(err) {
      console.error('[db] ✗ Pool error:', err.message, err.code || '');
    });
    pool.on('connect', function() {
      console.log('[db] + New connection opened (total=' + pool.totalCount + ' idle=' + pool.idleCount + ')');
    });
    pool.on('remove', function() {
      console.log('[db] - Connection removed (total=' + pool.totalCount + ' idle=' + pool.idleCount + ')');
    });

    // Периодический статус пула (каждые 5 минут)
    setInterval(function() {
      console.log('[db] Pool status — total=' + pool.totalCount + ' idle=' + pool.idleCount + ' waiting=' + pool.waitingCount);
    }, 5 * 60 * 1000);
    setInterval(async function() {
      try {
        var result = await pool.query(
          "UPDATE orders SET status = 'cancelled', updated_at = NOW() " +
          "WHERE status = 'pending' AND expires_at < NOW() " +
          "RETURNING id"
        );
        if (result.rowCount > 0) {
          console.log('[cron] Отменено просроченных заявок: ' + result.rowCount +
            ' — ' + result.rows.map(function(r) { return r.id; }).join(', '));
        }
      } catch (e) {
        console.error('[cron] Ошибка авто-отмены:', e.message);
      }
    }, 60 * 1000); // каждые 60 секунд
    console.log('[cron] Auto-cancel started (every 60s)');

    // ─── Авто-обновление курсов с Binance (каждые 5 минут) ───
    // Binance Public API: бесплатно, без ключа, лимит 1200 req/мин
    var https = require('https');
    // Тикер → символ пары USDT на Binance
    var BINANCE_SYMBOLS = {
      BTC:'BTCUSDT', ETH:'ETHUSDT', BNB:'BNBUSDT', SOL:'SOLUSDT',
      XRP:'XRPUSDT', DOGE:'DOGEUSDT', ADA:'ADAUSDT', TRX:'TRXUSDT',
      AVAX:'AVAXUSDT', TON:'TONUSDT', DOT:'DOTUSDT', LINK:'LINKUSDT',
      LTC:'LTCUSDT', MATIC:'MATICUSDT', UNI:'UNIUSDT', ATOM:'ATOMUSDT',
      NEAR:'NEARUSDT', APT:'APTUSDT', ARB:'ARBUSDT', OP:'OPUSDT',
      SUI:'SUIUSDT', FTM:'FTMUSDT', USDC:'USDCUSDT',
    };
    // USDT всегда = 1, не нужен запрос
    var STABLE_PRICE = { USDT: 1.0, USDC: 1.0 };

    // Проверяем существует ли колонка price_mode (на случай если миграция не применилась)
    var hasPriceModeCol = false;
    try {
      var colCheck = await pool.query(
        "SELECT 1 FROM information_schema.columns WHERE table_name='currencies' AND column_name='price_mode'"
      );
      hasPriceModeCol = colCheck.rows.length > 0;
      if (!hasPriceModeCol) {
        console.warn('[rates] ⚠ Колонка price_mode не найдена — применяем миграцию...');
        await pool.query("ALTER TABLE currencies ADD COLUMN IF NOT EXISTS price_mode VARCHAR(10) NOT NULL DEFAULT 'auto'");
        await pool.query("ALTER TABLE currencies ADD COLUMN IF NOT EXISTS confirms_needed INTEGER NOT NULL DEFAULT 15");
        hasPriceModeCol = true;
        console.log('[rates] ✓ Миграция price_mode применена');
      }
    } catch (e) {
      console.error('[rates] Ошибка проверки колонки:', e.message);
    }

    async function updateRatesFromBinance() {
      try {
        var curResult = await pool.query('SELECT ticker FROM currencies WHERE is_active = true');
        var tickers = curResult.rows.map(function(r) { return r.ticker; });

        // Стейблы сразу обновляем без запроса
        var prices = {};
        tickers.forEach(function(t) { if (STABLE_PRICE[t]) prices[t] = STABLE_PRICE[t]; });

        // Остальные — запрос к Binance
        var toFetch = tickers.filter(function(t) { return BINANCE_SYMBOLS[t] && !STABLE_PRICE[t]; });
        if (toFetch.length > 0) {
          var symbolsJson = encodeURIComponent(JSON.stringify(toFetch.map(function(t) { return BINANCE_SYMBOLS[t]; })));
          var url = 'https://api.binance.com/api/v3/ticker/price?symbols=' + symbolsJson;
          console.log('[rates] Запрос Binance (' + toFetch.length + ' монет)...');
          var data = await new Promise(function(resolve, reject) {
            https.get(url, { headers: { 'Accept': 'application/json' } }, function(res) {
              var body = '';
              res.on('data', function(c) { body += c; });
              res.on('end', function() {
                try { resolve(JSON.parse(body)); } catch(e) { reject(e); }
              });
            }).on('error', reject).setTimeout(10000, function() { this.destroy(); reject(new Error('timeout')); });
          });

          if (!Array.isArray(data)) {
            console.error('[rates] Binance вернул неожиданный ответ:', JSON.stringify(data).substring(0, 200));
            return;
          }

          // Строим обратный маппинг symbol → ticker
          var reverseMap = {};
          Object.entries(BINANCE_SYMBOLS).forEach(function(e) { reverseMap[e[1]] = e[0]; });
          data.forEach(function(item) {
            var ticker = reverseMap[item.symbol];
            var price = parseFloat(item.price);
            if (ticker && price > 0) prices[ticker] = price;
          });
        }

        var updated = 0, skipped = 0;
        for (var ticker in prices) {
          var price = prices[ticker];
          try {
            var whereClause = hasPriceModeCol
              ? "WHERE ticker = $2 AND price_mode = 'auto'"
              : "WHERE ticker = $2";
            var upd = await pool.query(
              'UPDATE currencies SET rate_usd = $1, updated_at = NOW() ' + whereClause + ' RETURNING ticker',
              [price, ticker]
            );
            if (upd.rowCount > 0) updated++; else skipped++;
          } catch (upErr) {
            console.error('[rates] Ошибка обновления ' + ticker + ':', upErr.message);
          }
        }
        console.log('[rates] ✓ Обновлено: ' + updated + ', пропущено (manual/нет): ' + skipped);
      } catch (e) {
        console.error('[rates] Binance fetch failed:', e.message);
      }
    }
    updateRatesFromBinance();
    setInterval(updateRatesFromBinance, 5 * 60 * 1000);
    console.log('[cron] Rate update started (every 5 min, source: Binance)');

    app.listen(PORT, function() {
      console.log('');
      console.log('✓ CoinSwap server running on port ' + PORT);
      console.log('  API:       http://localhost:' + PORT + '/api');
      console.log('  Admin API: http://localhost:' + PORT + '/api/admin');
      console.log('  Health:    http://localhost:' + PORT + '/api/health');
      console.log('');
    });
  } catch (error) {
    console.error('');
    console.error('✗ FAILED TO START SERVER');
    console.error('  Message:', error.message);
    if (error.code) console.error('  Code:   ', error.code);
    if (error.code === 'ECONNREFUSED') {
      console.error('  → База данных недоступна. Проверьте что PostgreSQL запущен и DATABASE_URL правильный.');
    } else if (error.code === 'ENOTFOUND') {
      console.error('  → Хост базы данных не найден. Проверьте DATABASE_URL.');
    } else if (error.code === '28P01' || error.code === '28000') {
      console.error('  → Неверный логин/пароль к базе данных.');
    } else if (error.code === '3D000') {
      console.error('  → База данных не существует. Создайте её или проверьте имя в DATABASE_URL.');
    } else if (error.code === 'EADDRINUSE') {
      console.error('  → Порт ' + PORT + ' уже занят. Остановите другой процесс или смените PORT в .env.');
    }
    console.error('');
    process.exit(1);
  }
}

start();

module.exports = app;
