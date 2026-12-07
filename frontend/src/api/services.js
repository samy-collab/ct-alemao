import { http, request } from './http.js';

export const authApi = {
  me: () => http.get('/auth/me'),
  login: (data) => http.post('/auth/login', data),
  register: (data) => http.post('/auth/register', data),
  logout: () => http.post('/auth/logout'),
};

export const usersApi = {
  update: (data) => http.put('/users/me', data),
  changePassword: (data) => http.put('/users/me/password', data),
  remove: (password) => request('DELETE', '/users/me', { password }),
};

export const workoutsApi = {
  activities: () => http.get('/workouts/activities'),
  estimate: (params) => http.get('/workouts/estimate', params),
  list: (params) => http.get('/workouts', params),
  get: (id) => http.get(`/workouts/${id}`),
  create: (data) => http.post('/workouts', data),
  update: (id, data) => http.put(`/workouts/${id}`, data),
  remove: (id) => http.del(`/workouts/${id}`),
};

export const photosApi = {
  list: (params) => http.get('/photos', params),
  upload: (formData) => http.post('/photos', formData),
  update: (id, data) => http.put(`/photos/${id}`, data),
  remove: (id) => http.del(`/photos/${id}`),
};

export const schedulesApi = {
  list: () => http.get('/schedules'),
  today: (date) => http.get('/schedules/today', { date }),
  create: (data) => http.post('/schedules', data),
  update: (id, data) => http.put(`/schedules/${id}`, data),
  remove: (id) => http.del(`/schedules/${id}`),
};

export const mealsApi = {
  list: (from, to) => http.get('/meals', { from, to }),
  create: (data) => http.post('/meals', data),
  update: (id, data) => http.put(`/meals/${id}`, data),
  remove: (id) => http.del(`/meals/${id}`),
  setWater: (date, ml) => http.put('/meals/water', { date, ml }),
};

export const foodsApi = { search: (q) => http.get('/foods', { q }) };

export const calendarApi = {
  month: (year, month) => http.get('/calendar', { year, month }),
  mark: (date, kind, note) => http.put('/calendar/marks', { date, kind, note }),
  unmark: (date, kind) => http.del('/calendar/marks', { date, kind }),
};

export const statsApi = {
  dashboard: (date) => http.get('/stats/dashboard', { date }),
  energy: (params) => http.get('/stats/energy', params),
};
