import { Router } from 'express';
import { query } from '../config/db.js';
import { hashPassword, toSession, verifyPassword } from '../utils/auth.js';
import { isValidEmail, isValidMoroccanPhone } from '../utils/validation.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const validation = validateRegister(req.body);
    if (validation) return res.status(400).json({ message: validation });

    const email = req.body.email.trim().toLowerCase();
    const exists = await query('SELECT id FROM users WHERE email = :email LIMIT 1', { email });
    if (exists.length) {
      return res.status(409).json({ message: 'Cette adresse mail est deja utilisee. Essayez de vous connecter ou utilisez une autre adresse.' });
    }

    await query(
      `INSERT INTO users
        (first_name, last_name, birth_date, address, phone, email, password_hash, is_admin)
       VALUES
        (:firstName, :lastName, :birthDate, :address, :phone, :email, :passwordHash, 0)`,
      {
        firstName: req.body.firstName.trim(),
        lastName: req.body.lastName.trim(),
        birthDate: req.body.birthDate,
        address: req.body.address.trim(),
        phone: req.body.phone.trim(),
        email,
        passwordHash: await hashPassword(req.body.password),
      },
    );

    return res.status(201).json({
      message: 'Compte cree. Connectez-vous avec votre adresse mail et votre mot de passe.',
      email,
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const users = await query('SELECT * FROM users WHERE email = :email LIMIT 1', { email });
    const user = users[0];

    if (!user || !(await verifyPassword(String(req.body.password || ''), user.password_hash))) {
      return res.status(401).json({ message: 'Adresse mail ou mot de passe incorrect.' });
    }

    return res.json(mapSessionUser(user));
  } catch (error) {
    return next(error);
  }
});

function validateRegister(body) {
  if (!body.firstName?.trim() || !body.lastName?.trim()) return 'Le prenom et le nom sont obligatoires.';
  if (!body.birthDate) return 'La date de naissance est obligatoire.';

  const birthDate = new Date(`${body.birthDate}T00:00:00`);
  const minimumBirthDate = new Date();
  minimumBirthDate.setFullYear(minimumBirthDate.getFullYear() - 12);
  if (Number.isNaN(birthDate.getTime()) || birthDate > minimumBirthDate) {
    return "La date de naissance n'est pas valide. Le client doit avoir au moins 12 ans.";
  }

  if (!body.address?.trim()) return "L'adresse est obligatoire.";
  if (!isValidMoroccanPhone(body.phone)) return 'Telephone invalide. Utilisez un numero marocain comme 0612345678 ou +212612345678.';
  if (!isValidEmail(body.email)) return 'Adresse mail invalide. Exemple attendu: nom@example.com.';
  if (!body.password?.trim()) return 'Le mot de passe est obligatoire.';
  if (body.password.length < 6) return 'Le mot de passe doit contenir au moins 6 caracteres.';
  return '';
}

function mapSessionUser(row) {
  return toSession({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    isAdmin: Boolean(row.is_admin),
  });
}
