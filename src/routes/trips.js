import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { isPastDate, toDateOnly } from '../utils/date.js';
import { deleteLocalTripImage, saveTripImage } from '../utils/images.js';

export const tripsRouter = Router();

tripsRouter.get('/', async (_req, res, next) => {
  try {
    const trips = await query(
      `SELECT * FROM trips
       ORDER BY departure_date ASC, price ASC, place_name ASC`,
    );
    return res.json(trips.map(mapTrip));
  } catch (error) {
    return next(error);
  }
});

tripsRouter.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const validation = validateTrip(req.body);
    if (validation) return res.status(400).json({ message: validation });

    const imageUrl = await saveTripImage(req.body.imageUrl);
    const result = await query(
      `INSERT INTO trips
        (place_name, price, available_seats, departure_date, duration_days, description, image_url)
       VALUES
        (:placeName, :price, :availableSeats, :departureDate, :durationDays, :description, :imageUrl)`,
      {
        placeName: req.body.placeName.trim(),
        price: Number(req.body.price),
        availableSeats: Number(req.body.availableSeats),
        departureDate: req.body.departureDate,
        durationDays: Number(req.body.durationDays),
        description: req.body.description.trim(),
        imageUrl,
      },
    );
    const rows = await query('SELECT * FROM trips WHERE id = :id', { id: result.insertId });
    return res.status(201).json(mapTrip(rows[0]));
  } catch (error) {
    return next(error);
  }
});

tripsRouter.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const validation = validateTrip(req.body);
    if (validation) return res.status(400).json({ message: validation });

    const rows = await query('SELECT * FROM trips WHERE id = :id', { id: req.params.id });
    if (!rows.length) return res.status(404).json({ message: 'Sortie introuvable.' });

    const previousImage = rows[0].image_url;
    const imageUrl = await saveTripImage(req.body.imageUrl);
    await query(
      `UPDATE trips SET
        place_name = :placeName,
        price = :price,
        available_seats = :availableSeats,
        departure_date = :departureDate,
        duration_days = :durationDays,
        description = :description,
        image_url = :imageUrl
       WHERE id = :id`,
      {
        id: req.params.id,
        placeName: req.body.placeName.trim(),
        price: Number(req.body.price),
        availableSeats: Number(req.body.availableSeats),
        departureDate: req.body.departureDate,
        durationDays: Number(req.body.durationDays),
        description: req.body.description.trim(),
        imageUrl,
      },
    );

    if (req.body.imageUrl?.startsWith('data:image/')) {
      await deleteLocalTripImage(previousImage);
    }

    const updated = await query('SELECT * FROM trips WHERE id = :id', { id: req.params.id });
    return res.json(mapTrip(updated[0]));
  } catch (error) {
    return next(error);
  }
});

tripsRouter.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM trips WHERE id = :id', { id: req.params.id });
    if (!rows.length) return res.status(404).json({ message: 'Sortie introuvable.' });

    await query('DELETE FROM trips WHERE id = :id', { id: req.params.id });
    await deleteLocalTripImage(rows[0].image_url);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

function validateTrip(body) {
  if (!body.placeName?.trim() || !body.description?.trim() || !body.imageUrl?.trim()) return 'Tous les champs de la sortie sont obligatoires.';
  if (Number(body.price) <= 0) return 'Le prix doit etre positif.';
  if (Number(body.availableSeats) < 0) return 'Les places disponibles ne peuvent pas etre negatives.';
  if (isPastDate(body.departureDate)) return 'La date de sortie ne peut pas etre dans le passe.';
  if (Number(body.durationDays) <= 0) return "La duree de la sortie doit etre d'au moins 1 jour.";
  return '';
}

function mapTrip(row) {
  return {
    id: row.id,
    placeName: row.place_name,
    price: Number(row.price),
    availableSeats: row.available_seats,
    departureDate: toDateOnly(row.departure_date),
    durationDays: row.duration_days,
    description: row.description,
    imageUrl: row.image_url,
  };
}
