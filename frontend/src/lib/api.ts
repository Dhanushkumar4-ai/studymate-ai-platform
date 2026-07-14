import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('studymate_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('studymate_token');
      localStorage.removeItem('studymate_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ── Auth ──
export const authAPI = {
  register: (data: { name: string; email: string; password: string; role: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateTheme: (theme: string) => api.patch('/auth/theme', { theme }),
};

// ── Courses ──
export const coursesAPI = {
  getAll: () => api.get('/courses'),
  getPublic: () => api.get('/courses/public'),
  getById: (id: string) => api.get(`/courses/${id}`),
  create: (data: object) => api.post('/courses', data),
  update: (id: string, data: object) => api.patch(`/courses/${id}`, data),
  delete: (id: string) => api.delete(`/courses/${id}`),
  enroll: (id: string) => api.post(`/courses/${id}/enroll`),
  unenroll: (id: string) => api.post(`/courses/${id}/unenroll`),
};

// ── Materials ──
export const materialsAPI = {
  getByCourse: (courseId: string, type?: string) =>
    api.get(`/materials/${courseId}${type ? `?type=${type}` : ''}`),
  getSingle: (id: string) => api.get(`/materials/single/${id}`),
  upload: (formData: FormData) =>
    api.post('/materials/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id: string) => api.delete(`/materials/delete/${id}`),
};

// ── Assignments ──
export const assignmentsAPI = {
  getByCourse: (courseId: string) => api.get(`/assignments/${courseId}`),
  create: (data: object) => api.post('/assignments', data),
  update: (id: string, data: object) => api.patch(`/assignments/${id}`, data),
  delete: (id: string) => api.delete(`/assignments/${id}`),
};

// ── Announcements ──
export const announcementsAPI = {
  getByCourse: (courseId: string) => api.get(`/announcements/${courseId}`),
  create: (data: object) => api.post('/announcements', data),
  markRead: (id: string) => api.patch(`/announcements/${id}/read`),
  delete: (id: string) => api.delete(`/announcements/${id}`),
};

// ── AI Features ──
export const aiAPI = {
  chat: (data: object) => api.post('/ai/chat', data),
  summarize: (data: object) => api.post('/ai/summarize', data),
  generateQuiz: (data: object) => api.post('/ai/quiz/generate', data),
  submitQuiz: (data: object) => api.post('/ai/quiz/submit', data),
  generateFlashcards: (data: object) => api.post('/ai/flashcards/generate', data),
  getFlashcards: (courseId: string) => api.get(`/ai/flashcards/${courseId}`),
  generateStudyPlan: (data: object) => api.post('/ai/study-plan', data),
  getStudyPlan: (courseId: string) => api.get(`/ai/study-plan/${courseId}`),
  codeAssist: (data: object) => api.post('/ai/code-assist', data),
};

// ── Performance ──
export const performanceAPI = {
  get: (studentId: string) => api.get(`/performance/${studentId}`),
};

// ── Search ──
export const searchAPI = {
  semantic: (q: string, courseId?: string) =>
    api.get(`/search?q=${encodeURIComponent(q)}${courseId ? `&courseId=${courseId}` : ''}`),
};

export default api;
