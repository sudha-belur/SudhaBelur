const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

const ADMIN_TOKEN_KEY = 'sudhabelur_admin_token';

export function getAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  constructor(status, code, message, fields = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = false, signal } = options;
  const headers = {};
  if (!(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (auth && res.status === 401) {
      setAdminToken('');
    }
    const errInfo = payload?.error || {};
    throw new ApiError(
      res.status,
      errInfo.code || 'REQUEST_FAILED',
      errInfo.message || 'Unable to complete the request.',
      errInfo.fields || null
    );
  }
  return payload;
}

export const publicApi = {
  getCategories: () => request('/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return request(`/products${query ? `?${query}` : ''}`);
  },
  getProductBySlug: (slug) => request(`/products/${encodeURIComponent(slug)}`),
  getSiteSettings: () => request('/site-settings'),
  createAppointment: (data) => request('/appointments', { method: 'POST', body: data }),
  lookupAppointmentStatus: (tracking_credential) =>
    request('/appointments/status', { method: 'POST', body: { tracking_credential } }),
};

export const adminApi = {
  loginStep1: (credentials) =>
    request('/admin/auth/login', { method: 'POST', body: credentials }),
  verifyOtp: (payload) =>
    request('/admin/auth/verify-otp', { method: 'POST', body: payload }),
  resendOtp: (challenge_id) =>
    request('/admin/auth/resend-otp', { method: 'POST', body: { challenge_id } }),
  getMe: () => request('/admin/auth/me', { auth: true }),
  logout: () => request('/admin/auth/logout', { method: 'POST', auth: true }),

  getDashboard: () => request('/admin/dashboard', { auth: true }),

  listProducts: (params = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return request(`/admin/products${query ? `?${query}` : ''}`, { auth: true });
  },
  getProduct: (id) => request(`/admin/products/${encodeURIComponent(id)}`, { auth: true }),
  createProduct: (data) => request('/admin/products', { method: 'POST', body: data, auth: true }),
  updateProduct: (id, data) =>
    request(`/admin/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: data, auth: true }),
  deleteProduct: (id) =>
    request(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  getUploadSignature: (data) =>
    request('/admin/uploads/signature', { method: 'POST', body: data, auth: true }),
  uploadLocalImage: (productId, file) => {
    const fd = new FormData();
    fd.append('product_id', productId);
    fd.append('file', file);
    return request('/admin/uploads/local', { method: 'POST', body: fd, auth: true });
  },
  addProductImage: (productId, data) =>
    request(`/admin/products/${encodeURIComponent(productId)}/images`, {
      method: 'POST',
      body: data,
      auth: true,
    }),
  reorderProductImages: (productId, image_ids) =>
    request(`/admin/products/${encodeURIComponent(productId)}/images/reorder`, {
      method: 'PATCH',
      body: { image_ids },
      auth: true,
    }),
  deleteProductImage: (productId, imageId) =>
    request(
      `/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
      { method: 'DELETE', auth: true }
    ),

  listAppointments: (params = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return request(`/admin/appointments${query ? `?${query}` : ''}`, { auth: true });
  },
  getAppointment: (id) =>
    request(`/admin/appointments/${encodeURIComponent(id)}`, { auth: true }),
  updateAppointmentStatus: (id, data) =>
    request(`/admin/appointments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: data,
      auth: true,
    }),

  updateSiteSettings: (data) =>
    request('/admin/site-settings', { method: 'PATCH', body: data, auth: true }),
};
