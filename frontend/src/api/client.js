const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = RAW_API_BASE;

export function isLocalRuntime() {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function isRemoteWithoutApiBase() {
  return !isLocalRuntime() && !RAW_API_BASE;
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${RAW_API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (networkErr) {
    const message = isRemoteWithoutApiBase()
      ? 'CONFIGURATION_REQUIRED: VITE_API_BASE_URL is not configured for production.'
      : `OFFLINE: Unable to reach backend API (${networkErr.message || 'network failure'}).`;
    const error = new Error(message);
    error.code = isRemoteWithoutApiBase() ? 'CONFIGURATION_REQUIRED' : 'OFFLINE';
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    let message =
      data && typeof data === 'object' && data.message
        ? data.message
        : `Request failed with status ${response.status}`;

    if (response.status === 404 && (!data || typeof data !== 'object' || !data.message)) {
      message = isRemoteWithoutApiBase()
        ? 'CONFIGURATION_REQUIRED: VITE_API_BASE_URL is not set. Configure your public HTTPS Spring Boot backend URL in Vercel.'
        : `API endpoint ${path} returned HTTP 404. Ensure the Spring Boot backend is running and proxy/API URL is configured.`;
    }
    const error = new Error(message);
    error.status = response.status;
    error.code = isRemoteWithoutApiBase() ? 'CONFIGURATION_REQUIRED' : 'OFFLINE';
    error.data = data;
    throw error;
  }

  if (!isJson) {
    const message = isRemoteWithoutApiBase()
      ? 'CONFIGURATION_REQUIRED: Received HTML instead of JSON because VITE_API_BASE_URL is unset.'
      : `Unexpected non-JSON response (${contentType || 'unknown'}) from ${path}.`;
    const error = new Error(message);
    error.code = isRemoteWithoutApiBase() ? 'CONFIGURATION_REQUIRED' : 'OFFLINE';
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
