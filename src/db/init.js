import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, query } from '../config/db.js';
import { hashPassword } from '../utils/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, 'schema.sql');

export async function initializeDatabase() {
  const schema = await fs.readFile(schemaPath, 'utf8');
  const statements = schema.split(';').map((statement) => statement.trim()).filter(Boolean);

  for (const statement of statements) {
    await pool.query(statement);
  }

  await seedAdmin();
  await seedTrips();
}

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@voyageurshub.ma').trim().toLowerCase();
  const existing = await query('SELECT id FROM users WHERE email = :email LIMIT 1', { email });
  if (existing.length) return;

  const password = process.env.ADMIN_PASSWORD || 'ChangeMe_VoyageursHub_2026!';
  await query(
    `INSERT INTO users
      (first_name, last_name, birth_date, address, phone, email, password_hash, is_admin)
     VALUES
      (:firstName, :lastName, :birthDate, :address, :phone, :email, :passwordHash, 1)`,
    {
      firstName: 'Admin',
      lastName: 'Hub',
      birthDate: '1990-01-01',
      address: 'Marrakech',
      phone: '+212600000000',
      email,
      passwordHash: await hashPassword(password),
    },
  );
}

async function seedTrips() {
  const existing = await query('SELECT id FROM trips LIMIT 1');
  if (existing.length) return;

  const today = new Date();
  const datePlus = (days) => {
    const date = new Date(today);
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  };

  const trips = [
    {
      placeName: 'Marrakech',
      price: 250,
      availableSeats: 18,
      departureDate: datePlus(2),
      durationDays: 1,
      description: 'Visite guidee de la medina, Jardin Majorelle et pause the dans un riad traditionnel.',
      imageUrl: 'https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80',
    },
    {
      placeName: 'Essaouira',
      price: 300,
      availableSeats: 12,
      departureDate: datePlus(4),
      durationDays: 1,
      description: "Journee au bord de l'Atlantique avec ancienne medina, port historique et temps libre.",
      imageUrl: 'https://images.unsplash.com/photo-1548018560-c7196548e84d?auto=format&fit=crop&w=1200&q=80',
    },
    {
      placeName: 'Ouzoud',
      price: 380,
      availableSeats: 10,
      departureDate: datePlus(7),
      durationDays: 2,
      description: "Excursion aux cascades d'Ouzoud avec balade panoramique et dejeuner optionnel.",
      imageUrl: 'https://images.unsplash.com/photo-1518002054494-3a6f94352e9d?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const trip of trips) {
    await query(
      `INSERT INTO trips
        (place_name, price, available_seats, departure_date, duration_days, description, image_url)
       VALUES
        (:placeName, :price, :availableSeats, :departureDate, :durationDays, :description, :imageUrl)`,
      trip,
    );
  }
}
