// JWT authentication and role authorization.
const jwt = require('jsonwebtoken');

// Checks the "Authorization: Bearer <token>" header and sets req.user = {id, role, email}.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  const token = header.slice('Bearer '.length);
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
}

// Use after requireAuth. Example: requireRole('rep', 'admin').
// Hiding buttons in the UI is only convenience; the server enforces roles here.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You are not allowed to do this.' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
