const rateLimit = require('express-rate-limit');

function onRateLimitHit(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  console.warn(`[rate-limit] BLOCKED ${req.method} ${req.path} — IP: ${ip}`);
}

// GET limiter — generous: 120 req/min per IP (handles ~15 concurrent PayPages polling every 8s)
const getLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: 'Слишком много запросов, попробуйте через минуту' },
  standardHeaders: true,
  legacyHeaders: false,
  handler: function(req, res, next, options) {
    onRateLimitHit(req, res);
    res.status(options.statusCode).json(options.message);
  },
});

// Write limiter — strict: 60 req/15min per IP (POST/PATCH/DELETE)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { error: 'Слишком много запросов, попробуйте позже' },
  standardHeaders: true,
  legacyHeaders: false,
  handler: function(req, res, next, options) {
    onRateLimitHit(req, res);
    res.status(options.statusCode).json(options.message);
  },
});

// Strict limiter for order creation — 5 orders per minute per IP
const orderLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Слишком много заявок, подождите минуту' },
  handler: function(req, res, next, options) {
    onRateLimitHit(req, res);
    res.status(options.statusCode).json(options.message);
  },
});

// Auth attempts limiter — 5 attempts / 15 min (stricter than before)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Слишком много попыток входа, попробуйте через 15 минут' },
  handler: function(req, res, next, options) {
    onRateLimitHit(req, res);
    res.status(options.statusCode).json(options.message);
  },
});

// Sanitize string input: trim + strip HTML tags and dangerous chars
function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/[<>"'`]/g, '');
}

// Sanitize search query: strip wildcards and special LIKE chars
function sanitizeSearch(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/[%_<>"'`\\]/g, '');
}

// Safe integer parsing with bounds check
function safeInt(val, defaultVal, min, max) {
  const n = parseInt(val, 10);
  if (isNaN(n)) return defaultVal;
  if (min !== undefined && n < min) return min;
  if (max !== undefined && n > max) return max;
  return n;
}

// Validate email (basic RFC-compatible check + max length)
function isValidEmail(email) {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Validate wallet address:
// Accepts BTC (26-34 chars), ETH (0x + 40 hex), Tron (T + 33 chars),
// Solana (32-44 base58), and most other crypto addresses.
// Dots allowed for name services (e.g. .eth), colons for URIs.
function isValidWallet(address) {
  if (!address) return false;
  const len = address.length;
  // Minimum real-world crypto address is 25 chars (old BTC), max ~128 (some chains)
  if (len < 25 || len > 128) return false;
  // Must only contain safe alphanumeric + common address chars
  return /^[a-zA-Z0-9._\-:]+$/.test(address);
}

module.exports = {
  apiLimiter,
  getLimiter,
  orderLimiter,
  authLimiter,
  sanitize,
  sanitizeSearch,
  safeInt,
  isValidEmail,
  isValidWallet,
};
