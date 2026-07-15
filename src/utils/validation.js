export const allowedStatuses = ['Nouvelle', 'Contacte', 'Confirmee', 'Annulee'];

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

export function normalizePhone(value) {
  return String(value || '').trim().replace(/[\s.-]/g, '');
}

export function isValidMoroccanPhone(value) {
  return /^(?:\+212|0)[5-7][0-9]{8}$/.test(normalizePhone(value));
}

export function normalizeStatus(value) {
  const status = String(value || '').trim();
  const aliases = {
    New: 'Nouvelle',
    Contacte: 'Contacte',
    Confirmee: 'Confirmee',
    Annulee: 'Annulee',
  };
  return aliases[status] || status || 'Nouvelle';
}
