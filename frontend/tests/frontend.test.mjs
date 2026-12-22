import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, validateConfiguredApiBase } from '../src/api/client.js';
import { normalizeStudentPayload, validateStudentForm } from '../src/utils/validation.js';

function jsonResponse(body, status = 200, contentType = 'application/json') {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name) => (name.toLowerCase() === 'content-type' ? contentType : null),
    },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

test('validateStudentForm validates required fields and normalizes payload', () => {
  assert.equal(
    validateStudentForm({ name: '', email: 'a@b.com', course: 'CSE', age: '21', phone: '9876543210' }),
    'Full Name is required.'
  );
  assert.equal(
    validateStudentForm({ name: 'Bommena Suryateja', email: 'bad-email', course: 'CSE', age: '21', phone: '9876543210' }),
    'Please enter a valid email address.'
  );
  assert.equal(
    validateStudentForm({ name: 'Bommena Suryateja', email: 'surya@example.com', course: 'CSE', age: '0', phone: '9876543210' }),
    'Age must be a whole number between 1 and 120.'
  );
  assert.equal(
    validateStudentForm({ name: 'Bommena Suryateja', email: 'surya@example.com', course: 'CSE', age: '21', phone: '' }),
    'Phone number is required.'
  );
  assert.equal(
    validateStudentForm({ name: ' Bommena Suryateja ', email: ' surya@example.com ', course: ' CSE ', age: '21', phone: ' 9876543210 ' }),
    ''
  );
  assert.deepEqual(
    normalizeStudentPayload({ name: ' Bommena Suryateja ', email: ' surya@example.com ', course: ' CSE ', age: '21', phone: ' 9876543210 ' }),
    { name: 'Bommena Suryateja', email: 'surya@example.com', course: 'CSE', age: 21, phone: '9876543210' }
  );
});

test('createApiClient rejects remote requests immediately when VITE_API_BASE_URL is unset or invalid', async () => {
  assert.equal(validateConfiguredApiBase('', false).valid, false);
  assert.equal(validateConfiguredApiBase('http://localhost:8086', false).valid, false);
  assert.equal(validateConfiguredApiBase('http://api.example.com', false).valid, false);
  assert.equal(validateConfiguredApiBase('not-a-url', false).valid, false);
  assert.equal(validateConfiguredApiBase('https://api.example.com', false).valid, true);
  assert.equal(validateConfiguredApiBase('', true).valid, true);

  let called = false;
  const client = createApiClient({
    apiBase: 'http://localhost:8086',
    validateConfig: () => validateConfiguredApiBase('http://localhost:8086', false),
    fetchImpl: async () => {
      called = true;
      return jsonResponse([]);
    },
  });

  await assert.rejects(
    () => client.studentApi.getAll(),
    (err) => err.code === 'CONFIGURATION_REQUIRED'
  );
  assert.equal(called, false);
});

test('createApiClient handles invalid JSON and non-JSON HTML responses safely', async () => {
  const malformedClient = createApiClient({
    apiBase: 'https://api.example.com',
    isRemoteUnconfigured: () => false,
    fetchImpl: async () => jsonResponse('{not-valid-json', 200, 'application/json'),
  });
  await assert.rejects(
    () => malformedClient.devopsApi.getOverview(),
    (err) => err.code === 'INVALID_RESPONSE'
  );

  const htmlClient = createApiClient({
    apiBase: 'https://api.example.com',
    isRemoteUnconfigured: () => false,
    fetchImpl: async () => jsonResponse('<!doctype html><html></html>', 200, 'text/html'),
  });
  await assert.rejects(
    () => htmlClient.studentApi.getAll(),
    (err) => err.code === 'INVALID_RESPONSE'
  );
});

test('createApiClient handles request timeout via AbortController', async () => {
  const timeoutClient = createApiClient({
    apiBase: 'https://api.example.com',
    isRemoteUnconfigured: () => false,
    timeoutMs: 25,
    fetchImpl: (_url, { signal }) =>
      new Promise((_, reject) => {
        signal.addEventListener('abort', () => {
          const abortError = new Error('Aborted');
          abortError.name = 'AbortError';
          reject(abortError);
        });
      }),
  });

  await assert.rejects(
    () => timeoutClient.devopsApi.getHealth(),
    (err) => err.code === 'OFFLINE' && err.message.includes('timed out')
  );
});

test('createApiClient deduplicates concurrent GET requests and supports full CRUD paths', async () => {
  const calls = [];
  const client = createApiClient({
    apiBase: 'https://api.example.com/',
    isRemoteUnconfigured: () => false,
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method });
      if (init.method === 'DELETE') {
        return jsonResponse('', 204, '');
      }
      return jsonResponse({ ok: true });
    },
  });

  const [r1, r2] = await Promise.all([
    client.studentApi.getAll(),
    client.studentApi.getAll(),
  ]);
  assert.deepEqual(r1, { ok: true });
  assert.deepEqual(r2, { ok: true });
  assert.equal(calls.length, 1);

  await client.studentApi.getById(5);
  await client.studentApi.create({ name: 'Test' });
  await client.studentApi.update(5, { name: 'Updated' });
  await client.studentApi.remove(5);

  assert.deepEqual(calls, [
    { url: 'https://api.example.com/api/students', method: 'GET' },
    { url: 'https://api.example.com/api/students/5', method: 'GET' },
    { url: 'https://api.example.com/api/students', method: 'POST' },
    { url: 'https://api.example.com/api/students/5', method: 'PUT' },
    { url: 'https://api.example.com/api/students/5', method: 'DELETE' },
  ]);
});
