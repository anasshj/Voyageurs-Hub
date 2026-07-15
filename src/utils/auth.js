import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function createToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.isAdmin ? 'admin' : 'client',
      email: user.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      issuer: process.env.JWT_ISSUER || 'voyageurs-hub-2',
      audience: process.env.JWT_AUDIENCE || 'voyageurs-hub-2-client',
    },
  );
}

export function toSession(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.isAdmin ? 'admin' : 'client',
    token: createToken(user),
  };
}
