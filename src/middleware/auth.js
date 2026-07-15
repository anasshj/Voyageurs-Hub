import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';

  if (!token) {
    return res.status(401).json({ message: 'Authentification requise.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: process.env.JWT_ISSUER || 'voyageurs-hub-2',
      audience: process.env.JWT_AUDIENCE || 'voyageurs-hub-2-client',
    });
    req.user = {
      id: Number(payload.sub),
      role: payload.role,
      email: payload.email,
    };
    return next();
  } catch {
    return res.status(401).json({ message: 'Session invalide ou expiree.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Acces administrateur requis.' });
  }
  return next();
}

export function canActForUser(req, userId) {
  return req.user?.role === 'admin' || req.user?.id === Number(userId);
}
