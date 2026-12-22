const DEFAULT_TIMEOUT_MS = 10000;

function readEnvApiBase() {
  try {
    return (import.meta?.env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export const API_BASE_URL = readEnvApiBase();

export function isLocalRuntime() {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function validateConfiguredApiBase(apiBase = API_BASE_URL, localRuntime = isLocalRuntime()) {
  const trimmed = (apiBase || '').trim().replace(/\/+$/, '');
  if (localRuntime && !trimmed) {
    return { valid: true, reason: '', code: '' };
  }
  if (!trimmed) {
    return {
      valid: false,
      code: 'CONFIGURATION_REQUIRED',
      reason: 'CONFIGURATION_REQUIRED: VITE_API_BASE_URL is not configured for production.',
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      code: 'CONFIGURATION_REQUIRED',
      reason: 'CONFIGURATION_REQUIRED: VITE_API_BASE_URL must be a valid URL.',
    };
  }

  if (!localRuntime) {
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1') {
      return {
        valid: false,
        code: 'CONFIGURATION_REQUIRED',
        reason: 'CONFIGURATION_REQUIRED: Production VITE_API_BASE_URL cannot point to localhost.',
      };
    }
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        code: 'CONFIGURATION_REQUIRED',
        reason: 'CONFIGURATION_REQUIRED: Production VITE_API_BASE_URL must use HTTPS.',
      };
    }
  }

  return { valid: true, reason: '', code: '' };
}

export function isRemoteWithoutApiBase() {
  return !validateConfiguredApiBase(API_BASE_URL, isLocalRuntime()).valid;
}

export function createApiClient({
  apiBase = API_BASE_URL,
  fetchImpl = globalThis.fetch,
  validateConfig = () => validateConfiguredApiBase(apiBase, isLocalRuntime()),
  isRemoteUnconfigured,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const normalizedBase = (apiBase || '').trim().replace(/\/+$/, '');
  const inFlightGets = new Map();

  async function executeRequest(path, options = {}) {
    if (typeof isRemoteUnconfigured === 'function') {
      if (isRemoteUnconfigured()) {
        const error = new Error(
          'CONFIGURATION_REQUIRED: VITE_API_BASE_URL is not configured for production.'
        );
        error.code = 'CONFIGURATION_REQUIRED';
        throw error;
      }
    } else {
      const validation = validateConfig();
      if (!validation.valid) {
        const error = new Error(validation.reason);
        error.code = validation.code || 'CONFIGURATION_REQUIRED';
        throw error;
      }
    }

    const method = (options.method || 'GET').toUpperCase();
    const url = `${normalizedBase}${path}`;
    const controller = new AbortController();
    const externalSignal = options.signal;

    let abortedByCaller = false;
    let timedOut = false;

    const onExternalAbort = () => {
      abortedByCaller = true;
      controller.abort();
    };
    if (externalSignal) {
      if (externalSignal.aborted) {
        abortedByCaller = true;
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, options.timeoutMs || timeoutMs);

    let response;
    try {
      response = await fetchImpl(url, {
        ...options,
        method,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
    } catch (err) {
      if (abortedByCaller) {
        const abortErr = new Error('Request cancelled.');
        abortErr.code = 'ABORTED';
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      if (timedOut || err?.name === 'AbortError') {
        const timeoutErr = new Error(
          `OFFLINE: Request to ${path} timed out after ${Math.round((options.timeoutMs || timeoutMs) / 1000)}s.`
        );
        timeoutErr.code = 'OFFLINE';
        throw timeoutErr;
      }
      const networkErr = new Error(
        `OFFLINE: Unable to reach backend API (${err?.message || 'network failure'}).`
      );
      networkErr.code = 'OFFLINE';
      throw networkErr;
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }

    if (response.status === 204) {
      return null;
    }

    const contentType = (response.headers?.get?.('content-type') || '').toLowerCase();
    const isJsonHeader = contentType.includes('application/json');
    const rawText = await response.text();

    let data = rawText;
    let jsonParseFailed = false;
    if (isJsonHeader) {
      if (!rawText.trim()) {
        jsonParseFailed = true;
      } else {
        try {
          data = JSON.parse(rawText);
        } catch {
          jsonParseFailed = true;
        }
      }
    }

    if (!response.ok) {
      let message =
        data && typeof data === 'object' && data.message
          ? data.message
          : `Request failed with status ${response.status}`;

      if (response.status === 404 && (!data || typeof data !== 'object' || !data.message)) {
        message = `API endpoint ${path} returned HTTP 404. Ensure the Spring Boot backend is running and VITE_API_BASE_URL is configured.`;
      }
      const httpErr = new Error(message);
      httpErr.status = response.status;
      httpErr.code = 'HTTP_ERROR';
      httpErr.data = data;
      throw httpErr;
    }

    if (!isJsonHeader || jsonParseFailed) {
      const invalidErr = new Error(
        jsonParseFailed
          ? `INVALID_RESPONSE: Backend returned malformed JSON from ${path}.`
          : `INVALID_RESPONSE: Expected JSON from ${path} but received ${contentType || 'non-JSON'} content.`
      );
      invalidErr.code = 'INVALID_RESPONSE';
      throw invalidErr;
    }

    return data;
  }

  function request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const shouldDedupe = method === 'GET' && !options.signal && options.dedupe !== false;
    if (!shouldDedupe) {
      return executeRequest(path, options);
    }
    if (inFlightGets.has(path)) {
      return inFlightGets.get(path);
    }
    const promise = executeRequest(path, options).finally(() => {
      inFlightGets.delete(path);
    });
    inFlightGets.set(path, promise);
    return promise;
  }

  return {
    request,
    studentApi: {
      getAll: (name = '', options = {}) => {
        const trimmed = (name || '').trim();
        const query = trimmed ? `?name=${encodeURIComponent(trimmed)}` : '';
        return request(`/api/students${query}`, options);
      },
      getById: (id, options = {}) =>
        request(`/api/students/${encodeURIComponent(id)}`, options),
      create: (payload, options = {}) =>
        request('/api/students', {
          ...options,
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      update: (id, payload, options = {}) =>
        request(`/api/students/${encodeURIComponent(id)}`, {
          ...options,
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      remove: (id, options = {}) =>
        request(`/api/students/${encodeURIComponent(id)}`, {
          ...options,
          method: 'DELETE',
        }),
    },
    devopsApi: {
      getOverview: (options = {}) => request('/api/devops/overview', options),
      getHealth: (options = {}) => request('/actuator/health', options),
    },
  };
}

const defaultClient = createApiClient();
export const studentApi = defaultClient.studentApi;
export const devopsApi = defaultClient.devopsApi;
