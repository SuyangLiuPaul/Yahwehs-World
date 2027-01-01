// Save a pointer, never a second copy of progress. Opening a title card or cancelling a load does not count.
const key = 'gx.activity';
export function beganActivity() {
  try { localStorage.setItem(key, location.pathname); } catch { /* optional */ }
}
export function lastActivity() {
  try { return localStorage.getItem(key); } catch { return null; }
}
