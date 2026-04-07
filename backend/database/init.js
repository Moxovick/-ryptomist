const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // In production (e.g. Render, Railway, Heroku) set DATABASE_URL with ?sslmode=require
  // or set DB_SSL=true in env. In local dev keep it false.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function initDatabase() {
  let client;
  try {
    client = await pool.connect();
  } catch (connErr) {
    console.error('[db] Cannot connect to PostgreSQL:', connErr.message);
    console.error('[db] DATABASE_URL:', process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:\/\/.*@/, '://*****@') : 'NOT SET');
    throw connErr;
  }

  try {
    await client.query('BEGIN');

    // ─── Currencies table ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS currencies (
        id SERIAL PRIMARY KEY,
        ticker VARCHAR(10) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        icon_symbol VARCHAR(10) DEFAULT '',
        icon_url VARCHAR(500) DEFAULT '',
        color VARCHAR(7) DEFAULT '#6366F1',
        rate_usd DECIMAL(20, 8) NOT NULL DEFAULT 0,
        min_amount DECIMAL(20, 8) DEFAULT 0.001,
        max_amount DECIMAL(20, 8) DEFAULT 100,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Networks table (ERC-20, TRC-20, etc.) ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS networks (
        id SERIAL PRIMARY KEY,
        currency_id INTEGER REFERENCES currencies(id) ON DELETE CASCADE,
        network_name VARCHAR(80) NOT NULL,
        network_code VARCHAR(20) NOT NULL,
        is_default BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS networks_uniq ON networks(currency_id, network_code);
    `);

    // ─── Wallets table ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS wallets (
        id SERIAL PRIMARY KEY,
        currency_id INTEGER REFERENCES currencies(id) ON DELETE CASCADE,
        network_id INTEGER REFERENCES networks(id) ON DELETE SET NULL,
        address VARCHAR(500) NOT NULL,
        label VARCHAR(100) DEFAULT '',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Orders table ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(20) PRIMARY KEY,
        from_currency_id INTEGER REFERENCES currencies(id),
        to_currency_id INTEGER REFERENCES currencies(id),
        from_amount DECIMAL(20, 8) NOT NULL,
        to_amount DECIMAL(20, 8) NOT NULL,
        rate DECIMAL(20, 8) NOT NULL,
        client_wallet VARCHAR(500) NOT NULL,
        client_email VARCHAR(255) NOT NULL,
        deposit_address VARCHAR(500) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        admin_notes TEXT DEFAULT '',
        tx_hash_in VARCHAR(200) DEFAULT '',
        tx_hash_out VARCHAR(200) DEFAULT '',
        ip_address VARCHAR(45) DEFAULT '',
        expires_at TIMESTAMP,
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Orders: add confirmations column if missing ───
    await client.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS confirmations INTEGER DEFAULT 0`);

    // ─── Currencies: add price_mode column if missing ───
    await client.query(`ALTER TABLE currencies ADD COLUMN IF NOT EXISTS price_mode VARCHAR(10) NOT NULL DEFAULT 'auto'`);

    // ─── Currencies: add confirms_needed column if missing ───
    await client.query(`ALTER TABLE currencies ADD COLUMN IF NOT EXISTS confirms_needed INTEGER NOT NULL DEFAULT 15`);

    // ─── Orders indexes ───
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_orders_status   ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_created  ON orders(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_orders_email    ON orders(client_email);
      CREATE INDEX IF NOT EXISTS idx_orders_expires  ON orders(expires_at) WHERE status = 'pending';
    `);
    // ─── Currencies ticker lookup ───
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_currencies_ticker ON currencies(ticker);
    `);

    // ─── Reviews table ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        author_name VARCHAR(100) NOT NULL,
        text TEXT NOT NULL,
        rating INTEGER DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
        date_label VARCHAR(50) DEFAULT '',
        is_visible BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── FAQ table ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS faq (
        id SERIAL PRIMARY KEY,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        is_visible BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Site settings (key-value) ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL,
        description VARCHAR(255) DEFAULT '',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Admin users ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Admin activity log ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS admin_logs (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER REFERENCES admins(id),
        action VARCHAR(100) NOT NULL,
        details TEXT DEFAULT '',
        ip_address VARCHAR(45) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ─── Popular pairs table ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS popular_pairs (
        id SERIAL PRIMARY KEY,
        from_currency_id INTEGER REFERENCES currencies(id) ON DELETE CASCADE,
        to_currency_id INTEGER REFERENCES currencies(id) ON DELETE CASCADE,
        sort_order INTEGER DEFAULT 0,
        is_visible BOOLEAN DEFAULT true
      );
    `);

    // ─── Stats table (editable from admin) ───
    await client.query(`
      CREATE TABLE IF NOT EXISTS stats (
        id SERIAL PRIMARY KEY,
        label VARCHAR(100) NOT NULL,
        value VARCHAR(50) NOT NULL,
        icon VARCHAR(10) DEFAULT '',
        sort_order INTEGER DEFAULT 0,
        is_visible BOOLEAN DEFAULT true
      );
      CREATE TABLE IF NOT EXISTS news (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        summary TEXT NOT NULL,
        content TEXT DEFAULT '',
        category VARCHAR(50) DEFAULT 'news',
        date_label VARCHAR(100) NOT NULL,
        image_url TEXT DEFAULT '',
        is_visible BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS guides (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        summary TEXT NOT NULL,
        content TEXT DEFAULT '',
        category VARCHAR(100) DEFAULT 'Руководство',
        read_time_min INTEGER DEFAULT 5,
        image_url TEXT DEFAULT '',
        is_visible BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query('COMMIT');

    // ─── Default settings seed (INSERT OR IGNORE) ───
    const defaultSettings = [
      ['site_name', 'Coinnswap', 'Название сайта'],
      ['support_email', 'support@coinnswap.com', 'Email поддержки'],
      ['support_telegram', '@coinnswap_support', 'Telegram поддержки'],
      ['maintenance_mode', 'false', 'Режим обслуживания'],
      ['exchange_fee', '0.02', 'Комиссия обмена (0.02 = 2%)'],
      ['order_timeout_minutes', '30', 'Таймаут заявки в минутах'],
      ['ticker_interval_sec', '4', 'Мин. интервал живой ленты (сек)'],
      ['ticker_interval_max_sec', '10', 'Макс. интервал живой ленты (сек)'],
      ['ticker_visible', 'true', 'Показывать живую ленту'],
      ['hero_title', 'Обменяйте крипту быстро и выгодно', 'Заголовок hero-секции'],
      ['hero_subtitle', 'Автоматический обмен без регистрации', 'Подзаголовок hero'],
      ['social_telegram', '', 'Telegram канал (пусто = не показывать)'],
      ['social_instagram', '', 'Instagram (пусто = не показывать)'],
      ['social_twitter', '', 'Twitter/X (пусто = не показывать)'],
      ['social_reddit', '', 'Reddit (пусто = не показывать)'],
      ['social_youtube', '', 'YouTube (пусто = не показывать)'],
      ['aml_sections', '[]', 'AML секции политики (JSON) — пусто = используются дефолтные секции из кода'],
    ];
    for (const [key, value, description] of defaultSettings) {
      await pool.query(
        'INSERT INTO settings (key, value, description) VALUES ($1, $2, $3) ON CONFLICT (key) DO NOTHING',
        [key, value, description]
      );
    }

    // ─── Default currencies seed ───
    const curCount = await pool.query('SELECT COUNT(*) FROM currencies');
    if (parseInt(curCount.rows[0].count) === 0) {
      const defaultCurrencies = [
        ['BTC',   'Bitcoin',       '₿',  '#F7931A', 95000,   0.0001,  10,      1],
        ['ETH',   'Ethereum',      'Ξ',  '#627EEA', 3400,    0.001,   500,     2],
        ['USDT',  'Tether',        '₮',  '#26A17B', 1.0,     10,      500000,  3],
        ['USDC',  'USD Coin',      '$',  '#2775CA', 1.0,     10,      500000,  4],
        ['SOL',   'Solana',        '◎',  '#9945FF', 200,     0.1,     50000,   5],
        ['BNB',   'BNB',           'B',  '#F3BA2F', 600,     0.01,    5000,    6],
        ['XRP',   'XRP',           '✕',  '#346AA9', 2.5,     10,      500000,  7],
        ['DOGE',  'Dogecoin',      'Ð',  '#C2A633', 0.35,    50,      5000000, 8],
        ['LTC',   'Litecoin',      'Ł',  '#BFBBBB', 100,     0.05,    5000,    9],
        ['TRX',   'TRON',          'T',  '#EF0027', 0.15,    100,     5000000, 10],
        ['ADA',   'Cardano',       'A',  '#0033AD', 0.8,     20,      500000,  11],
        ['MATIC', 'Polygon',       'M',  '#8247E5', 0.7,     20,      500000,  12],
        ['TON',   'Toncoin',       '◈',  '#0098EA', 5.5,     1,       50000,   13],
        ['ARB',   'Arbitrum',      'A',  '#96BEDC', 0.85,    10,      500000,  14],
        ['OP',    'Optimism',      'O',  '#FF0420', 1.6,     10,      500000,  15],
        ['AVAX',  'Avalanche',     'A',  '#E84142', 35,      0.5,     20000,   16],
        ['DOT',   'Polkadot',      '●',  '#E6007A', 7,       2,       100000,  17],
        ['LINK',  'Chainlink',     'L',  '#375BD2', 14,      1,       50000,   18],
        ['UNI',   'Uniswap',       'U',  '#FF007A', 8,       2,       50000,   19],
        ['ATOM',  'Cosmos',        'A',  '#2E3148', 8,       2,       50000,   20],
      ];
      for (const [ticker, name, icon_symbol, color, rate_usd, min_amount, max_amount, sort_order] of defaultCurrencies) {
        await pool.query(
          'INSERT INTO currencies (ticker, name, icon_symbol, color, rate_usd, min_amount, max_amount, sort_order, is_active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true) ON CONFLICT (ticker) DO NOTHING',
          [ticker, name, icon_symbol, color, rate_usd, min_amount, max_amount, sort_order]
        );
      }
      console.log('✅ Default currencies seeded');
    }

    // ─── Networks seed (always upsert — safe to re-run) ───
    {
      const nets = {
        BTC:  [['Bitcoin',                    'BTC',   true ],
               ['Lightning Network',           'LN',    false],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        ETH:  [['Ethereum (ERC-20)',           'ERC20', true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false],
               ['Arbitrum One',                'ARB',   false],
               ['Optimism',                    'OP',    false],
               ['Base',                        'BASE',  false],
               ['Polygon (MATIC)',             'MATIC', false]],
        USDT: [['TRON (TRC-20)',              'TRC20', true ],
               ['Ethereum (ERC-20)',           'ERC20', false],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false],
               ['Solana (SPL)',                'SPL',   false],
               ['TON',                         'TON',   false],
               ['Arbitrum One',                'ARB',   false],
               ['Polygon (MATIC)',             'MATIC', false],
               ['Avalanche C-Chain',           'AVAX',  false]],
        USDC: [['Ethereum (ERC-20)',           'ERC20', true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false],
               ['Solana (SPL)',                'SPL',   false],
               ['Arbitrum One',                'ARB',   false],
               ['Base',                        'BASE',  false],
               ['Polygon (MATIC)',             'MATIC', false],
               ['Avalanche C-Chain',           'AVAX',  false]],
        SOL:  [['Solana',                      'SOL',   true ]],
        BNB:  [['BNB Smart Chain (BEP-20)',    'BEP20', true ],
               ['Ethereum (ERC-20)',           'ERC20', false]],
        XRP:  [['XRP Ledger',                  'XRP',   true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        DOGE: [['Dogecoin',                    'DOGE',  true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        LTC:  [['Litecoin',                    'LTC',   true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        TRX:  [['TRON (TRC-20)',              'TRC20', true ]],
        ADA:  [['Cardano',                     'ADA',   true ]],
        MATIC:[['Polygon (MATIC)',             'MATIC', true ],
               ['Ethereum (ERC-20)',           'ERC20', false],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        TON:  [['TON Network',                 'TON',   true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        ARB:  [['Arbitrum One',                'ARB',   true ]],
        OP:   [['Optimism',                    'OP',    true ],
               ['Ethereum (ERC-20)',           'ERC20', false]],
        AVAX: [['Avalanche C-Chain',           'AVAX',  true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false],
               ['Ethereum (ERC-20)',           'ERC20', false]],
        DOT:  [['Polkadot',                    'DOT',   true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
        LINK: [['Ethereum (ERC-20)',           'ERC20', true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false],
               ['Arbitrum One',                'ARB',   false]],
        UNI:  [['Ethereum (ERC-20)',           'ERC20', true ],
               ['Arbitrum One',                'ARB',   false],
               ['Optimism',                    'OP',    false]],
        ATOM: [['Cosmos Hub',                  'ATOM',  true ],
               ['BNB Smart Chain (BEP-20)',    'BEP20', false]],
      };
      for (const [ticker, networkList] of Object.entries(nets)) {
        const cur = await pool.query('SELECT id FROM currencies WHERE ticker = $1', [ticker]);
        if (!cur.rows.length) continue;
        const curId = cur.rows[0].id;
        for (const [network_name, network_code, is_default] of networkList) {
          await pool.query(
            `INSERT INTO networks (currency_id, network_name, network_code, is_default)
             VALUES ($1,$2,$3,$4)
             ON CONFLICT (currency_id, network_code) DO UPDATE SET network_name = EXCLUDED.network_name`,
            [curId, network_name, network_code, is_default]
          );
        }
      }
      console.log('✅ Networks upserted');
    }

    // ─── Default reviews seed ───
    const reviewCount = await pool.query('SELECT COUNT(*) FROM reviews');
    if (parseInt(reviewCount.rows[0].count) === 0) {
      await pool.query(`INSERT INTO reviews (author_name, text, rating, date_label, sort_order) VALUES
        ('Алексей М.', 'Отличный сервис! Обмен прошёл за 10 минут, всё чисто и понятно. Буду пользоваться снова.', 5, '3 дня назад', 1),
        ('Наталья К.', 'Пользуюсь уже год. Всегда быстро, курс лучше чем на других сервисах. Рекомендую!', 5, '1 нед. назад', 2),
        ('Dmitri S.', 'Удобно что не нужна регистрация. Поддержка ответила за 5 минут. Всё отлично.', 5, '2 нед. назад', 3)
      `);
    }

    // ─── Default FAQ seed ───
    const faqCount = await pool.query('SELECT COUNT(*) FROM faq');
    if (parseInt(faqCount.rows[0].count) === 0) {
      await pool.query(`INSERT INTO faq (question, answer, sort_order) VALUES
        ('Как быстро происходит обмен?', 'Большинство обменов завершается за 5–30 минут. В 95% случаев — до 15 минут. Скорость зависит от времени подтверждения транзакции в блокчейне.', 1),
        ('Нужна ли регистрация?', 'Нет. Для обмена не нужен аккаунт, верификация или KYC для стандартных сумм. Только адрес кошелька и (опционально) email для уведомлений.', 2),
        ('Каков минимальный размер обмена?', 'Минимальные суммы указаны для каждой пары обмена. Обычно эквивалент 10–20 USD. Максимальные суммы также ограничены для каждой валюты.', 3),
        ('Что делать, если обмен задержался?', 'Если прошло более 1 часа с момента подтверждения вашей транзакции — напишите в поддержку и укажите ID заявки (формат CS-XXXXXXXX).', 4),
        ('Безопасно ли использовать сервис?', 'Да. Все данные зашифрованы по AES-256. Мы работаем по non-custodial модели — средства не хранятся на нашей стороне. 5 лет работы без инцидентов.', 5),
        ('Сколько подтверждений нужно?', 'Зависит от сети: BTC — 2, ETH — 12, большинство других — 1–6. Время подтверждения в блокчейне вне нашего контроля.', 6)
      `);
    }

    // ─── Default stats seed ───
    const statsCount = await pool.query('SELECT COUNT(*) FROM stats');
    if (parseInt(statsCount.rows[0].count) === 0) {
      await pool.query(`INSERT INTO stats (label, value, icon, sort_order) VALUES
        ('Обменов завершено', '500K+', '✓', 1),
        ('Лет на рынке', '5', '★', 2),
        ('Стран охвата', '150+', '🌍', 3),
        ('Uptime', '99.7%', '⚡', 4)
      `);
    }

    console.log('✅ Database initialized successfully');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[db] Init failed at query:', error.message);
    if (error.code) console.error('[db] PG error code:', error.code);
    throw error;
  } finally {
    client.release();
  }
}

// Run if called directly
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { pool, initDatabase };
