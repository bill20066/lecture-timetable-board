// The only place the frontend talks to the server: one request() helper
// plus one function per endpoint.
const BASE = import.meta.env.VITE_API_URL || ''; // usually empty: same address

function getToken() {
  return localStorage.getItem('token');
}

// Clear stored login data (used on 401 and by AuthContext on 'auth-expired').
export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      signal,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err; // request cancelled on purpose
    throw new Error('Cannot reach the server. Check your internet and try again.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response: leave data null and use the status below.
  }

  if (res.status === 401) {
    // Session no longer valid: clear storage and tell AuthContext to log out.
    clearAuth();
    window.dispatchEvent(new Event('auth-expired'));
  }

  if (!res.ok) {
    throw new Error((data && data.error) || 'Something went wrong. Please try again.');
  }
  return data;
}

export function login(email, password) {
  return request('/api/auth/login', { method: 'POST', body: { email, password } });
}

export function register(payload) {
  return request('/api/auth/register', { method: 'POST', body: payload });
}

export function me() {
  return request('/api/auth/me');
}

export function courses() {
  return request('/api/courses');
}

export function addCourse(payload) {
  return request('/api/courses', { method: 'POST', body: payload });
}

export function follow(courseId) {
  return request(`/api/courses/${courseId}/follow`, { method: 'POST' });
}

export function unfollow(courseId) {
  return request(`/api/courses/${courseId}/follow`, { method: 'DELETE' });
}

export function timetable(courseId, signal) {
  const query = courseId ? '?course=' + courseId : '';
  return request('/api/timetable' + query, { signal });
}

export function addEntry(payload) {
  return request('/api/timetable', { method: 'POST', body: payload });
}

export function updateEntry(id, payload) {
  return request(`/api/timetable/${id}`, { method: 'PUT', body: payload });
}

export function deleteEntry(id) {
  return request(`/api/timetable/${id}`, { method: 'DELETE' });
}

export function announcements(courseId, signal) {
  const query = courseId ? '?course=' + courseId : '';
  return request('/api/announcements' + query, { signal });
}

export function addAnnouncement(payload) {
  return request('/api/announcements', { method: 'POST', body: payload });
}

export function deleteAnnouncement(id) {
  return request(`/api/announcements/${id}`, { method: 'DELETE' });
}

// --- v2 additions: events, push, rep codes, admin ---

export function events(courseId, signal) {
  const query = courseId ? '?course=' + courseId : '';
  return request('/api/events' + query, { signal });
}

export function addEvent(payload) {
  return request('/api/events', { method: 'POST', body: payload });
}

export function deleteEvent(id) {
  return request(`/api/events/${id}`, { method: 'DELETE' });
}

export function getPushPublicKey() {
  return request('/api/push/public-key');
}

export function subscribePush(subscription) {
  return request('/api/push/subscribe', { method: 'POST', body: subscription });
}

export function unsubscribePush(endpoint) {
  return request('/api/push/unsubscribe', { method: 'POST', body: { endpoint } });
}

export function repCodes() {
  return request('/api/rep-codes');
}

export function createRepCode(label) {
  return request('/api/rep-codes', { method: 'POST', body: { label } });
}

export function deleteRepCode(id) {
  return request(`/api/rep-codes/${id}`, { method: 'DELETE' });
}

export function adminRecords() {
  return request('/api/admin/records');
}

export function departments() {
  return request('/api/departments');
}
