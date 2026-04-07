const bcrypt = require('bcryptjs');
const { pool } = require('./database/init');
require('dotenv').config();

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    var hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'changeme123', 12);
    await client.query(
      'INSERT INTO admins (username, password_hash) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING',
      [process.env.ADMIN_USERNAME || 'admin', hash]
    );

    var currencies = [
      { ticker: 'BTC',   name: 'Bitcoin',    icon: 'B', color: '#F7931A', rate: 67500,  min: 0.0005, max: 10 },
      { ticker: 'ETH',   name: 'Ethereum',   icon: 'E', color: '#627EEA', rate: 3450,   min: 0.01,   max: 100 },
      { ticker: 'USDT',  name: 'Tether',     icon: 'T', color: '#26A17B', rate: 1,      min: 10,     max: 500000 },
      { ticker: 'LTC',   name: 'Litecoin',   icon: 'L', color: '#BFBBBB', rate: 85,     min: 0.1,    max: 500 },
      { ticker: 'XRP',   name: 'Ripple',     icon: 'X', color: '#00AAE4', rate: 0.62,   min: 10,     max: 100000 },
      { ticker: 'SOL',   name: 'Solana',     icon: 'S', color: '#9945FF', rate: 178,    min: 0.05,   max: 200 },
      { ticker: 'DOGE',  name: 'Dogecoin',   icon: 'D', color: '#C2A633', rate: 0.15,   min: 50,     max: 500000 },
      { ticker: 'TRX',   name: 'Tron',       icon: 'R', color: '#FF0013', rate: 0.12,   min: 50,     max: 500000 },
      { ticker: 'BNB',   name: 'BNB',        icon: 'N', color: '#F3BA2F', rate: 610,    min: 0.01,   max: 50 },
      { ticker: 'ADA',   name: 'Cardano',    icon: 'A', color: '#0033AD', rate: 0.45,   min: 10,     max: 100000 },
      { ticker: 'MATIC', name: 'Polygon',    icon: 'M', color: '#8247E5', rate: 0.58,   min: 10,     max: 100000 },
      { ticker: 'AVAX',  name: 'Avalanche',  icon: 'V', color: '#E84142', rate: 35.2,   min: 0.1,    max: 1000 },
    ];

    for (var i = 0; i < currencies.length; i++) {
      var c = currencies[i];
      await client.query(
        'INSERT INTO currencies (ticker, name, icon_symbol, color, rate_usd, min_amount, max_amount, sort_order) VALUES ($1::text, $2::text, $3::text, $4::text, $5::numeric, $6::numeric, $7::numeric, $8::integer) ON CONFLICT (ticker) DO UPDATE SET name=$2::text, icon_symbol=$3::text, color=$4::text, rate_usd=$5::numeric, min_amount=$6::numeric, max_amount=$7::numeric, sort_order=$8::integer, updated_at=CURRENT_TIMESTAMP',
        [String(c.ticker), String(c.name), String(c.icon), String(c.color), Number(c.rate), Number(c.min), Number(c.max), Number(i)]
      );
    }

    var defaultWallets = [
      { ticker: 'BTC',  address: 'YOUR_BTC_ADDRESS_HERE' },
      { ticker: 'ETH',  address: 'YOUR_ETH_ADDRESS_HERE' },
      { ticker: 'USDT', address: 'YOUR_USDT_TRC20_ADDRESS_HERE' },
      { ticker: 'LTC',  address: 'YOUR_LTC_ADDRESS_HERE' },
      { ticker: 'XRP',  address: 'YOUR_XRP_ADDRESS_HERE' },
      { ticker: 'SOL',  address: 'YOUR_SOL_ADDRESS_HERE' },
      { ticker: 'DOGE', address: 'YOUR_DOGE_ADDRESS_HERE' },
      { ticker: 'TRX',  address: 'YOUR_TRX_ADDRESS_HERE' },
      { ticker: 'BNB',  address: 'YOUR_BNB_ADDRESS_HERE' },
      { ticker: 'ADA',  address: 'YOUR_ADA_ADDRESS_HERE' },
      { ticker: 'MATIC',address: 'YOUR_MATIC_ADDRESS_HERE' },
      { ticker: 'AVAX', address: 'YOUR_AVAX_ADDRESS_HERE' },
    ];

    for (var wi = 0; wi < defaultWallets.length; wi++) {
      var w = defaultWallets[wi];
      var res = await client.query('SELECT id FROM currencies WHERE ticker = $1', [w.ticker]);
      if (res.rows.length > 0) {
        var cid = res.rows[0].id;
        var ex = await client.query('SELECT 1 FROM wallets WHERE currency_id = $1', [cid]);
        if (ex.rows.length === 0) {
          await client.query(
            'INSERT INTO wallets (currency_id, address, label, is_active) VALUES ($1::integer, $2::text, $3::text, true)',
            [cid, String(w.address), w.ticker + ' Main Wallet']
          );
        }
      }
    }

    var networks = [
      { ticker: 'BTC', nets: [{ name: 'Bitcoin', code: 'BTC', def: true }] },
      { ticker: 'ETH', nets: [{ name: 'Ethereum (ERC-20)', code: 'ERC20', def: true }] },
      { ticker: 'USDT', nets: [{ name: 'Tron (TRC-20)', code: 'TRC20', def: true }, { name: 'Ethereum (ERC-20)', code: 'ERC20', def: false }] },
      { ticker: 'BNB', nets: [{ name: 'BNB Smart Chain (BEP-20)', code: 'BEP20', def: true }] },
      { ticker: 'SOL', nets: [{ name: 'Solana', code: 'SOL', def: true }] },
      { ticker: 'TRX', nets: [{ name: 'Tron', code: 'TRC20', def: true }] },
    ];

    for (var ni = 0; ni < networks.length; ni++) {
      var n = networks[ni];
      var nres = await client.query('SELECT id FROM currencies WHERE ticker = $1', [n.ticker]);
      if (nres.rows.length > 0) {
        var ncid = nres.rows[0].id;
        for (var nj = 0; nj < n.nets.length; nj++) {
          var net = n.nets[nj];
          var nex = await client.query('SELECT 1 FROM networks WHERE currency_id = $1 AND network_code = $2', [ncid, net.code]);
          if (nex.rows.length === 0) {
            await client.query(
              'INSERT INTO networks (currency_id, network_name, network_code, is_default) VALUES ($1::integer, $2::text, $3::text, $4::boolean)',
              [ncid, String(net.name), String(net.code), Boolean(net.def)]
            );
          }
        }
      }
    }

    var reviews = [
      { name: '\u0410\u043b\u0435\u043a\u0441\u0435\u0439 \u041c.', text: '\u041e\u0431\u043c\u0435\u043d\u044f\u043b BTC \u043d\u0430 USDT \u0437\u0430 10 \u043c\u0438\u043d\u0443\u0442. \u041a\u0443\u0440\u0441 \u043b\u0443\u0447\u0448\u0435, \u0447\u0435\u043c \u043d\u0430 \u0431\u0438\u0440\u0436\u0430\u0445. \u0420\u0435\u043a\u043e\u043c\u0435\u043d\u0434\u0443\u044e!', rating: 5, date: '2 \u0434\u043d\u044f \u043d\u0430\u0437\u0430\u0434' },
      { name: '\u0418\u0440\u0438\u043d\u0430 \u041a.', text: '\u041f\u043e\u043b\u044c\u0437\u0443\u044e\u0441\u044c \u0443\u0436\u0435 \u043f\u043e\u043b\u0433\u043e\u0434\u0430, \u043d\u0438 \u0440\u0430\u0437\u0443 \u043d\u0435 \u0431\u044b\u043b\u043e \u043f\u0440\u043e\u0431\u043b\u0435\u043c. \u0412\u0441\u0451 \u0447\u0451\u0442\u043a\u043e \u0438 \u0431\u044b\u0441\u0442\u0440\u043e.', rating: 5, date: '5 \u0434\u043d\u0435\u0439 \u043d\u0430\u0437\u0430\u0434' },
      { name: '\u0414\u043c\u0438\u0442\u0440\u0438\u0439 \u0412.', text: '\u0423\u0434\u043e\u0431\u043d\u044b\u0439 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441 \u0438 \u0431\u044b\u0441\u0442\u0440\u0430\u044f \u043e\u0431\u0440\u0430\u0431\u043e\u0442\u043a\u0430. \u041f\u043e\u0434\u0434\u0435\u0440\u0436\u043a\u0430 \u043e\u0442\u0432\u0435\u0442\u0438\u043b\u0430 \u0437\u0430 5 \u043c\u0438\u043d\u0443\u0442.', rating: 4, date: '1 \u043d\u0435\u0434\u0435\u043b\u044e \u043d\u0430\u0437\u0430\u0434' },
    ];

    for (var ri = 0; ri < reviews.length; ri++) {
      var r = reviews[ri];
      var rex = await client.query('SELECT 1 FROM reviews WHERE author_name = $1', [r.name]);
      if (rex.rows.length === 0) {
        await client.query(
          'INSERT INTO reviews (author_name, text, rating, date_label, sort_order) VALUES ($1::text, $2::text, $3::integer, $4::text, $5::integer)',
          [String(r.name), String(r.text), Number(r.rating), String(r.date), Number(ri)]
        );
      }
    }

    var faqs = [
      { q: '\u041a\u0430\u043a \u043f\u0440\u043e\u0438\u0441\u0445\u043e\u0434\u0438\u0442 \u043e\u0431\u043c\u0435\u043d?', a: '\u0412\u044b \u0441\u043e\u0437\u0434\u0430\u0451\u0442\u0435 \u0437\u0430\u044f\u0432\u043a\u0443, \u043e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u0435\u0442\u0435 \u043a\u0440\u0438\u043f\u0442\u043e\u0432\u0430\u043b\u044e\u0442\u0443 \u043d\u0430 \u0443\u043a\u0430\u0437\u0430\u043d\u043d\u044b\u0439 \u0430\u0434\u0440\u0435\u0441. \u041f\u043e\u0441\u043b\u0435 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u044f \u0442\u0440\u0430\u043d\u0437\u0430\u043a\u0446\u0438\u0438 \u043c\u044b \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0438 \u043e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u0435\u043c \u043e\u0431\u043c\u0435\u043d\u044f\u043d\u043d\u044b\u0435 \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0430 \u043d\u0430 \u0432\u0430\u0448 \u043a\u043e\u0448\u0435\u043b\u0451\u043a.' },
      { q: '\u0421\u043a\u043e\u043b\u044c\u043a\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438 \u0437\u0430\u043d\u0438\u043c\u0430\u0435\u0442 \u043e\u0431\u043c\u0435\u043d?', a: '\u0421\u0440\u0435\u0434\u043d\u0435\u0435 \u0432\u0440\u0435\u043c\u044f 5-30 \u043c\u0438\u043d\u0443\u0442, \u0432 \u0437\u0430\u0432\u0438\u0441\u0438\u043c\u043e\u0441\u0442\u0438 \u043e\u0442 \u0441\u043a\u043e\u0440\u043e\u0441\u0442\u0438 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u044f \u0432 \u0431\u043b\u043e\u043a\u0447\u0435\u0439\u043d\u0435.' },
      { q: '\u041d\u0443\u0436\u043d\u0430 \u043b\u0438 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044f?', a: '\u041d\u0435\u0442. \u0412\u044b \u043c\u043e\u0436\u0435\u0442\u0435 \u0441\u043e\u0432\u0435\u0440\u0448\u0430\u0442\u044c \u043e\u0431\u043c\u0435\u043d\u044b \u0430\u043d\u043e\u043d\u0438\u043c\u043d\u043e, \u0443\u043a\u0430\u0437\u0430\u0432 \u0442\u043e\u043b\u044c\u043a\u043e email \u0434\u043b\u044f \u0443\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u0439 \u0438 \u0430\u0434\u0440\u0435\u0441 \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430.' },
      { q: '\u041a\u0430\u043a\u043e\u0439 \u043c\u0438\u043d\u0438\u043c\u0430\u043b\u044c\u043d\u044b\u0439 \u0440\u0430\u0437\u043c\u0435\u0440 \u043e\u0431\u043c\u0435\u043d\u0430?', a: '\u041c\u0438\u043d\u0438\u043c\u0430\u043b\u044c\u043d\u0430\u044f \u0441\u0443\u043c\u043c\u0430 \u0437\u0430\u0432\u0438\u0441\u0438\u0442 \u043e\u0442 \u0432\u0430\u043b\u044e\u0442\u044b. \u041e\u0431\u044b\u0447\u043d\u043e \u044d\u0442\u043e \u044d\u043a\u0432\u0438\u0432\u0430\u043b\u0435\u043d\u0442 $10.' },
      { q: '\u0427\u0442\u043e \u0434\u0435\u043b\u0430\u0442\u044c \u0435\u0441\u043b\u0438 \u043e\u0431\u043c\u0435\u043d \u0437\u0430\u0432\u0438\u0441?', a: '\u0421\u0432\u044f\u0436\u0438\u0442\u0435\u0441\u044c \u0441 \u043f\u043e\u0434\u0434\u0435\u0440\u0436\u043a\u043e\u0439, \u0443\u043a\u0430\u0437\u0430\u0432 ID \u0437\u0430\u044f\u0432\u043a\u0438. \u041c\u044b \u0440\u0430\u0437\u0431\u0435\u0440\u0451\u043c\u0441\u044f \u0432 \u043a\u0440\u0430\u0442\u0447\u0430\u0439\u0448\u0438\u0435 \u0441\u0440\u043e\u043a\u0438.' },
      { q: '\u0411\u0435\u0437\u043e\u043f\u0430\u0441\u0435\u043d \u043b\u0438 \u043e\u0431\u043c\u0435\u043d?', a: '\u041c\u044b \u0438\u0441\u043f\u043e\u043b\u044c\u0437\u0443\u0435\u043c \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u0434\u0430\u043d\u043d\u044b\u0445, \u043d\u0435 \u0445\u0440\u0430\u043d\u0438\u043c \u043b\u0438\u0447\u043d\u0443\u044e \u0438\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044e \u0438 \u043d\u0435 \u0438\u043c\u0435\u0435\u043c \u0434\u043e\u0441\u0442\u0443\u043f\u0430 \u043a \u0432\u0430\u0448\u0438\u043c \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430\u043c.' },
    ];

    for (var fi = 0; fi < faqs.length; fi++) {
      var f = faqs[fi];
      var fex = await client.query('SELECT 1 FROM faq WHERE question = $1', [f.q]);
      if (fex.rows.length === 0) {
        await client.query(
          'INSERT INTO faq (question, answer, sort_order) VALUES ($1::text, $2::text, $3::integer)',
          [String(f.q), String(f.a), Number(fi)]
        );
      }
    }

    var stats = [
      { label: '\u0417\u0430\u0432\u0435\u0440\u0448\u0451\u043d\u043d\u044b\u0445 \u043e\u0431\u043c\u0435\u043d\u043e\u0432', value: '15,000+', icon: '' },
      { label: '\u041a\u0440\u0438\u043f\u0442\u043e\u0432\u0430\u043b\u044e\u0442', value: '50+', icon: '' },
      { label: '\u0421\u0440\u0435\u0434\u043d\u0435\u0435 \u0432\u0440\u0435\u043c\u044f', value: '< 15 \u043c\u0438\u043d', icon: '' },
      { label: '\u041f\u043e\u0434\u0434\u0435\u0440\u0436\u043a\u0430', value: '24/7', icon: '' },
    ];

    for (var si = 0; si < stats.length; si++) {
      var s = stats[si];
      var sex = await client.query('SELECT 1 FROM stats WHERE label = $1', [s.label]);
      if (sex.rows.length === 0) {
        await client.query(
          'INSERT INTO stats (label, value, icon, sort_order) VALUES ($1::text, $2::text, $3::text, $4::integer)',
          [String(s.label), String(s.value), String(s.icon), Number(si)]
        );
      }
    }

    var settings = [
      { key: 'exchange_fee', value: '0.02', desc: 'Exchange fee (0.02 = 2%)' },
      { key: 'order_timeout_minutes', value: '30', desc: 'Order timeout minutes' },
      { key: 'site_name', value: 'Coinnswap', desc: 'Site name' },
      { key: 'support_email', value: 'support@coinnswap.com', desc: 'Support email' },
      { key: 'support_telegram', value: '@coinnswap_support', desc: 'Support telegram' },
      { key: 'maintenance_mode', value: 'false', desc: 'Maintenance mode' },
      { key: 'hero_title', value: '\u041c\u0433\u043d\u043e\u0432\u0435\u043d\u043d\u044b\u0439 \u043e\u0431\u043c\u0435\u043d \u043a\u0440\u0438\u043f\u0442\u043e\u0432\u0430\u043b\u044e\u0442', desc: 'Hero title' },
      { key: 'hero_subtitle', value: '\u0411\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u044b\u0439 \u043e\u0431\u043c\u0435\u043d \u0431\u0435\u0437 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438 \u0438 \u0432\u0435\u0440\u0438\u0444\u0438\u043a\u0430\u0446\u0438\u0438. \u041b\u0443\u0447\u0448\u0438\u0435 \u043a\u0443\u0440\u0441\u044b, \u043c\u0433\u043d\u043e\u0432\u0435\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0435\u0432\u043e\u0434\u044b, \u043f\u043e\u043b\u043d\u0430\u044f \u043a\u043e\u043d\u0444\u0438\u0434\u0435\u043d\u0446\u0438\u0430\u043b\u044c\u043d\u043e\u0441\u0442\u044c.', desc: 'Hero subtitle' },
    ];

    for (var sti = 0; sti < settings.length; sti++) {
      var st = settings[sti];
      await client.query(
        'INSERT INTO settings (key, value, description) VALUES ($1::text, $2::text, $3::text) ON CONFLICT (key) DO NOTHING',
        [String(st.key), String(st.value), String(st.desc)]
      );
    }

    // ─── NEWS ───
    var newsItems = [
      { title: 'Bitcoin превысил $100 000 — рекорд за всю историю', summary: 'BTC установил новый исторический максимум на фоне роста институционального интереса. Эксперты прогнозируют дальнейший рост до конца года.', category: 'news', date_label: '3 дня назад' },
      { title: 'Ethereum завершил переход на Proof-of-Stake', summary: 'Обновление сети снизило потребление энергии на 99.95%. Комиссии за транзакции значительно сократились для конечных пользователей.', category: 'news', date_label: '1 неделю назад' },
      { title: 'USDT обогнал USDC по объёму транзакций', summary: 'Tether вернул себе первое место по суточному обороту после обновления инфраструктуры в сетях TRC-20 и ERC-20.', category: 'news', date_label: '2 недели назад' },
    ];
    for (var ni = 0; ni < newsItems.length; ni++) {
      var n = newsItems[ni];
      await client.query(
        'INSERT INTO news (title,summary,category,date_label,is_visible,sort_order) VALUES ($1,$2,$3,$4,true,$5) ON CONFLICT DO NOTHING',
        [n.title, n.summary, n.category, n.date_label, ni]
      );
    }

    // ─── GUIDES ───
    var guideItems = [
      { title: 'Как сделать первый обмен', summary: 'Пошаговое руководство для новичков: выбор пары, ввод данных, отправка средств и получение крипты на кошелёк.', category: 'Для новичков', read_time: 3 },
      { title: 'Как отследить статус заявки', summary: 'Все способы мониторинга вашего обмена: через страницу отслеживания, email-уведомления и блокчейн-эксплорер.', category: 'Руководство', read_time: 2 },
      { title: 'Почему курс отличается от биржевого', summary: 'Объясняем из чего складывается курс обмена: комиссии, спред, агрегация с нескольких бирж и влияние объёма сделки.', category: 'Обучение', read_time: 4 },
      { title: 'Как безопасно проводить обмены', summary: 'Лучшие практики безопасности: проверка адресов кошельков, использование VPN, защита от фишинга и советы по анонимности.', category: 'Безопасность', read_time: 5 },
    ];
    for (var gi = 0; gi < guideItems.length; gi++) {
      var g = guideItems[gi];
      await client.query(
        'INSERT INTO guides (title,summary,category,read_time_min,is_visible,sort_order) VALUES ($1,$2,$3,$4,true,$5) ON CONFLICT DO NOTHING',
        [g.title, g.summary, g.category, g.read_time, gi]
      );
    }

    var pairs = [
      ['BTC', 'USDT'], ['ETH', 'USDT'], ['BTC', 'ETH'],
      ['USDT', 'BTC'], ['LTC', 'BTC'], ['SOL', 'USDT'],
    ];

    for (var pi = 0; pi < pairs.length; pi++) {
      var fromTicker = pairs[pi][0];
      var toTicker = pairs[pi][1];
      var fromRes = await client.query('SELECT id FROM currencies WHERE ticker = $1', [fromTicker]);
      var toRes = await client.query('SELECT id FROM currencies WHERE ticker = $1', [toTicker]);
      if (fromRes.rows.length && toRes.rows.length) {
        var fid = fromRes.rows[0].id;
        var tid = toRes.rows[0].id;
        var pex = await client.query('SELECT 1 FROM popular_pairs WHERE from_currency_id = $1 AND to_currency_id = $2', [fid, tid]);
        if (pex.rows.length === 0) {
          await client.query(
            'INSERT INTO popular_pairs (from_currency_id, to_currency_id, sort_order) VALUES ($1::integer, $2::integer, $3::integer)',
            [fid, tid, Number(pi)]
          );
        }
      }
    }

    await client.query('COMMIT');
    console.log('Database seeded successfully');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  var init = require('./database/init');
  init.initDatabase().then(function() { return seed(); }).then(function() { process.exit(0); }).catch(function() { process.exit(1); });
}

module.exports = { seed: seed };
