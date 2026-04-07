const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

// Fail fast: refuse to start if JWT_SECRET is not set in production
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_SECRET env variable is not set. Refusing to start in production.');
    process.exit(1);
  } else {
    console.warn('WARNING: JWT_SECRET is not set. Using insecure development fallback. Set JWT_SECRET in .env before deploying.');
  }
}

const SECRET = JWT_SECRET || 'dev-only-fallback-do-not-use-in-production';

function generateToken(admin) {
  return jwt.sign(
    { id: admin.id, username: admin.username },
    SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  const token = header.split(' ')[1];
  // Basic sanity: tokens should not be excessively long
  if (token.length > 512) {
    return res.status(401).json({ error: 'Невалидный токен' });
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    req.admin = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Токен истёк, войдите снова' });
    }
    return res.status(401).json({ error: 'Невалидный токен' });
  }
}

module.exports = { generateToken, authMiddleware };
