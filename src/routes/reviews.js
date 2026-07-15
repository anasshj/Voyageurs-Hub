import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, canActForUser, requireAdmin } from '../middleware/auth.js';
import { toIsoDateTime } from '../utils/date.js';

export const reviewsRouter = Router();

reviewsRouter.get('/', async (_req, res, next) => {
  try {
    const reviews = await query(reviewSelect('WHERE r.is_published = 1 ORDER BY r.created_at DESC'));
    return res.json(reviews.map(mapReview));
  } catch (error) {
    return next(error);
  }
});

reviewsRouter.get('/admin', authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const reviews = await query(reviewSelect('ORDER BY r.created_at DESC'));
    return res.json(reviews.map(mapReview));
  } catch (error) {
    return next(error);
  }
});

reviewsRouter.post('/', authenticate, async (req, res, next) => {
  try {
    if (!canActForUser(req, req.body.userId)) return res.status(403).json({ message: 'Action interdite.' });
    if (Number(req.body.rating) < 1 || Number(req.body.rating) > 5 || !req.body.message?.trim()) {
      return res.status(400).json({ message: 'La note et le commentaire sont obligatoires.' });
    }

    const users = await query('SELECT id FROM users WHERE id = :id AND is_admin = 0', { id: req.body.userId });
    if (!users.length) return res.status(400).json({ message: 'Client introuvable.' });

    const result = await query(
      'INSERT INTO reviews (user_id, rating, message, is_published) VALUES (:userId, :rating, :message, 1)',
      {
        userId: Number(req.body.userId),
        rating: Number(req.body.rating),
        message: req.body.message.trim(),
      },
    );
    const rows = await query(reviewSelect('WHERE r.id = :id'), { id: result.insertId });
    return res.status(201).json(mapReview(rows[0]));
  } catch (error) {
    return next(error);
  }
});

reviewsRouter.patch('/:id/publish', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await query(
      'UPDATE reviews SET is_published = :isPublished WHERE id = :id',
      { id: req.params.id, isPublished: req.body.isPublished ? 1 : 0 },
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Avis introuvable.' });

    const rows = await query(reviewSelect('WHERE r.id = :id'), { id: req.params.id });
    return res.json(mapReview(rows[0]));
  } catch (error) {
    return next(error);
  }
});

reviewsRouter.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await query('DELETE FROM reviews WHERE id = :id', { id: req.params.id });
    if (!result.affectedRows) return res.status(404).json({ message: 'Avis introuvable.' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

function reviewSelect(suffix) {
  return `SELECT r.*, u.first_name, u.last_name
    FROM reviews r
    JOIN users u ON u.id = r.user_id
    ${suffix}`;
}

function mapReview(row) {
  return {
    id: row.id,
    userId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    rating: row.rating,
    message: row.message,
    isPublished: Boolean(row.is_published),
    createdAt: toIsoDateTime(row.created_at),
  };
}
