const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && data.message) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const studentApi = {
  getAll: (name = '') => {
    const trimmed = name.trim();
    const query = trimmed ? `?name=${encodeURIComponent(trimmed)}` : '';
    return request(`/api/students${query}`);
  },
  getById: (id) => request(`/api/students/${encodeURIComponent(id)}`),
  create: (payload) =>
    request('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    request(`/api/students/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    request(`/api/students/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

export const devopsApi = {
  getOverview: () => request('/api/devops/overview'),
  getHealth: () => request('/actuator/health'),
};
