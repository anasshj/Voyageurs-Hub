import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, canActForUser, requireAdmin } from '../middleware/auth.js';
import { toIsoDateTime } from '../utils/date.js';
import { allowedStatuses, isValidEmail, isValidMoroccanPhone, normalizeStatus } from '../utils/validation.js';

export const inquiriesRouter = Router();

inquiriesRouter.get('/', authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const inquiries = await query('SELECT * FROM inquiries ORDER BY created_at DESC');
    return res.json(inquiries.map(mapInquiry));
  } catch (error) {
    return next(error);
  }
});

inquiriesRouter.post('/', authenticate, async (req, res, next) => {
  try {
    if (!canActForUser(req, req.body.userId)) return res.status(403).json({ message: 'Action interdite.' });

    const validation = await validateInquiry(req.body);
    if (validation) return res.status(400).json({ message: validation });

    const result = await query(
      `INSERT INTO inquiries
        (user_id, trip_id, trip_name, first_name, last_name, phone, email, message, status)
       VALUES
        (:userId, :tripId, :tripName, :firstName, :lastName, :phone, :email, :message, 'Nouvelle')`,
      {
        userId: Number(req.body.userId),
        tripId: req.body.tripId || null,
        tripName: req.body.tripName.trim(),
        firstName: req.body.firstName.trim(),
        lastName: req.body.lastName.trim(),
        phone: req.body.phone.trim(),
        email: req.body.email.trim(),
        message: req.body.message.trim(),
      },
    );

    const rows = await query('SELECT * FROM inquiries WHERE id = :id', { id: result.insertId });
    return res.status(201).json(mapInquiry(rows[0]));
  } catch (error) {
    return next(error);
  }
});

inquiriesRouter.patch('/:id/status', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const status = normalizeStatus(req.body.status);
    if (!allowedStatuses.includes(status)) return res.status(400).json({ message: 'Statut invalide.' });

    const result = await query('UPDATE inquiries SET status = :status WHERE id = :id', { id: req.params.id, status });
    if (!result.affectedRows) return res.status(404).json({ message: 'Demande introuvable.' });

    const rows = await query('SELECT * FROM inquiries WHERE id = :id', { id: req.params.id });
    return res.json(mapInquiry(rows[0]));
  } catch (error) {
    return next(error);
  }
});

inquiriesRouter.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await query('DELETE FROM inquiries WHERE id = :id', { id: req.params.id });
    if (!result.affectedRows) return res.status(404).json({ message: 'Demande introuvable.' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

async function validateInquiry(body) {
  if (Number(body.userId) <= 0) return 'Client introuvable.';
  if (!body.tripName?.trim()) return 'La sortie est obligatoire.';
  if (!body.firstName?.trim() || !body.lastName?.trim()) return 'Le prenom et le nom sont obligatoires.';
  if (!body.phone?.trim()) return 'Le telephone est obligatoire.';
  if (body.tripId && !isValidMoroccanPhone(body.phone)) return 'Telephone invalide. Utilisez un numero marocain comme 0612345678 ou +212612345678.';
  if (!isValidEmail(body.email)) return 'Adresse mail invalide. Exemple attendu: nom@example.com.';
  if (!body.message?.trim()) return 'Le message de la demande est obligatoire.';

  const users = await query('SELECT id FROM users WHERE id = :id AND is_admin = 0', { id: body.userId });
  if (!users.length) return 'Client introuvable.';
  if (body.tripId) {
    const trips = await query('SELECT id FROM trips WHERE id = :id', { id: body.tripId });
    if (!trips.length) return 'Sortie introuvable.';
  }
  return '';
}

function mapInquiry(row) {
  return {
    id: row.id,
    userId: row.user_id,
    tripId: row.trip_id,
    tripName: row.trip_name,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    email: row.email,
    message: row.message,
    status: normalizeStatus(row.status),
    createdAt: toIsoDateTime(row.created_at),
  };
}
