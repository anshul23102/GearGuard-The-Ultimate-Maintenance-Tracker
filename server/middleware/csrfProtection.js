import csrf from 'csurf';
import cookieParser from 'cookie-parser';

/**
 * CSRF protection middleware
 * Validates CSRF tokens on state-mutating operations
 */
const csrfProtection = csrf({ cookie: false });

export function csrfProtectionMiddleware(req, res, next) {
  csrfProtection(req, res, (err) => {
    if (err) {
      return res.status(403).json({ error: 'CSRF token validation failed' });
    }
    next();
  });
}

export function generateCsrfToken(req, res) {
  const token = req.csrfToken();
  res.json({ csrfToken: token });
}

export function validateCsrfToken(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return next();
  }
  
  const token = req.body._csrf || req.headers['x-csrf-token'];
  if (!token) {
    return res.status(403).json({
      error: 'CSRF token missing',
      details: 'Include _csrf in form body or x-csrf-token in headers'
    });
  }
  
  csrfProtection(req, res, (err) => {
    if (err) {
      return res.status(403).json({ error: 'CSRF token validation failed' });
    }
    next();
  });
}
