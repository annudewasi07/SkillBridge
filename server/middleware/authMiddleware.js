const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const configuredJwtSecret = process.env.JWT_SECRET;
if (process.env.NODE_ENV === 'production' && (!configuredJwtSecret || configuredJwtSecret.length < 32)) {
  throw new Error('Production requires a JWT_SECRET with at least 32 characters.');
}
const JWT_SECRET = configuredJwtSecret || crypto.randomBytes(48).toString('hex');

function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'] || req.headers['x-auth-token'];
  let token = null;

  if (authHeader) {
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      token = authHeader;
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized. Token is missing or invalid.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId || decoded.id;
    const studentId = decoded.studentId || userId;

    req.user = {
      id: userId,
      userId: userId,
      email: decoded.email,
      role: decoded.role,
      studentId: studentId
    };
    req.studentId = studentId;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Unauthorized. Token is missing or invalid.' });
  }
}

function requireAuth(req, res, next) {
  return authMiddleware(req, res, next);
}

function requireRoles(...allowedRoles) {
  const roles = new Set(allowedRoles.map((role) => String(role).toUpperCase()));
  return (req, res, next) => {
    if (!req.user || !roles.has(String(req.user.role || '').toUpperCase())) {
      return res.status(403).json({ success: false, error: 'You do not have permission to access this resource.' });
    }
    return next();
  };
}

module.exports = {
  authMiddleware,
  requireAuth,
  requireRoles,
  JWT_SECRET
};
