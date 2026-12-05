import { http } from '@/lib/http';

export function login(username: string, password: string) {
  const data = {
    username,
    password
  };
  return http.post('/api/auth/login', data);
}

export function getSetupState() {
  return http.get('/api/auth/setup');
}

export function setupFirstAccount(username: string, password: string) {
  const data = {
    username,
    password
  };
  return http.post('/api/auth/setup', data);
}

export function logout() {
  return http.post('/api/auth/logout');
}

export function getAccount() {
  return http.get('/api/auth/account');
}

export function changePassword(
  username: string,
  currentPassword: string,
  password: string,
  code?: string
) {
  const data = {
    username,
    currentPassword,
    password,
    code
  };
  return http.post('/api/auth/password', data);
}

export function isPasswordUpdated() {
  return http.get('/api/auth/password');
}

export function listUsers() {
  return http.get('/api/auth/users');
}

export function createUser(username: string, password: string, role: string) {
  return http.post('/api/auth/users', { username, password, role });
}

export function setUserRole(username: string, role: string) {
  return http.post(`/api/auth/users/${encodeURIComponent(username)}/role`, { role });
}

export function resetUserPassword(username: string, password: string, adminPassword: string) {
  return http.post(`/api/auth/users/${encodeURIComponent(username)}/password`, {
    password,
    adminPassword
  });
}

export function deleteUser(username: string) {
  return http.delete(`/api/auth/users/${encodeURIComponent(username)}`);
}

export function getPreferences() {
  return http.get('/api/auth/preferences');
}

export function setPreferences(preferences: object) {
  return http.post('/api/auth/preferences', preferences);
}
