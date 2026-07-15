import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { toDateOnly } from '../utils/date.js';

export const clientsRouter = Router();

clientsRouter.use(authenticate, requireAdmin);

clientsRouter.get('/', async (_req, res, next) => {
  try {
    const clients = await query(
      `SELECT * FROM users
       WHERE is_admin = 0
       ORDER BY last_name ASC, first_name ASC`,
    );
    return res.json(clients.map(mapClient));
  } catch (error) {
    return next(error);
  }
});

clientsRouter.delete('/:id', async (req, res, next) => {
  try {
    const result = await query('DELETE FROM users WHERE id = :id AND is_admin = 0', { id: req.params.id });
    if (!result.affectedRows) return res.status(404).json({ message: 'Client introuvable.' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

function mapClient(row) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    birthDate: toDateOnly(row.birth_date),
    address: row.address,
    phone: row.phone,
    email: row.email,
  };
}
