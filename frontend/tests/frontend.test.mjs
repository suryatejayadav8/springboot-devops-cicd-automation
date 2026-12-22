import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, validateConfiguredApiBase } from '../src/api/client.js';
import {
  buildLocalToolUrl,
  isValidPublicHttpsUrl,
  resolveDevOpsServiceDisplay,
  sanitizeServiceDetails,
  sanitizeServiceText,
} from '../src/utils/devopsUrls.js';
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

test('isValidPublicHttpsUrl accepts valid public HTTPS URLs and rejects unsafe schemes, credentials, and malformed URLs', () => {
  const acceptedUrls = [
    'https://jenkins.example.com/job/StudentManagement-CI-CD',
    'https://sonarcloud.io/dashboard?id=Student-Management-DevOps',
    'https://grafana.my-devops.dev:8443/d/overview',
    'https://1.1.1.1/status',
    'https://8.8.8.8:443/health',
    'https://[2606:4700:4700::1111]/metrics',
    'https://[::ffff:8.8.8.8]/health',
  ];
  for (const candidate of acceptedUrls) {
    assert.equal(isValidPublicHttpsUrl(candidate), true, `Expected acceptance for ${candidate}`);
  }

  const rejectedSchemesAndMalformed = [
    '',
    null,
    undefined,
    'not-a-url',
    'https://',
    'https://exa mple.com',
    'https://[::1',
    'https://jenkins.example.com:abc',
    'http://jenkins.example.com',
    'http://1.1.1.1',
    'ftp://files.example.com/build',
    'javascript:alert(1)',
    'https://user:pass@jenkins.example.com',
    'https://token@ci.example.com/job/test',
    'https://ci.example.com:0/health',
    'https://ci.example.com:99999/health',
    'https://ci.example.com:/health',
    'https://127.1\\foo',
    'https://8.8.8\\foo',
    'https://%30%78%30%38%30%38%30%38%30%38',
    'https://%31%32%37.0.0.1',
  ];
  for (const candidate of rejectedSchemesAndMalformed) {
    assert.equal(isValidPublicHttpsUrl(candidate), false, `Expected rejection for ${String(candidate)}`);
  }
});

test('isValidPublicHttpsUrl rejects localhost, loopback, private, reserved, documentation, and non-standard IPv4 addresses', () => {
  const rejectedIpv4AndLocal = [
    'https://localhost:8084',
    'https://localhost.',
    'https://sub.localhost:8084',
    'https://0.0.0.0:8086',
    'https://0.10.20.30',
    'https://10.0.0.1:8080',
    'https://100.64.0.1:8080',
    'https://100.127.255.254:8080',
    'https://127.0.0.1:9000',
    'https://127.255.255.254:9000',
    'https://169.254.169.254/latest/meta-data',
    'https://172.16.0.1:9090',
    'https://172.31.255.254:3000',
    'https://192.0.0.1',
    'https://192.0.2.1/docs',
    'https://192.88.99.1',
    'https://192.168.1.25:9000',
    'https://198.18.0.1',
    'https://198.19.255.254',
    'https://198.51.100.10',
    'https://203.0.113.5',
    'https://224.0.0.1',
    'https://239.255.255.250',
    'https://240.0.0.1',
    'https://255.255.255.255',
    // Non-standard hexadecimal, octal, integer, and shorthand IPv4 formats
    'https://0x7f000001:8084',
    'https://0x08080808',
    'https://2130706433:8084',
    'https://134744072',
    'https://0177.0.0.1:8084',
    'https://010.010.010.010',
    'https://127.1:8084',
    'https://8.8.8',
  ];

  for (const candidate of rejectedIpv4AndLocal) {
    assert.equal(isValidPublicHttpsUrl(candidate), false, `Expected rejection for ${candidate}`);
  }
});

test('isValidPublicHttpsUrl rejects private, special-purpose, mapped/compatible, and zoned IPv6 addresses', () => {
  const rejectedIpv6 = [
    'https://[::]:8084',
    'https://[::1]:8084',
    'https://[0:0:0:0:0:0:0:1]:8084',
    'https://[fc00::1]:9000',
    'https://[fd12:3456::1]:9000',
    'https://[fe80::1]:8080',
    'https://[fec0::1]:8080',
    'https://[ff02::1]:8080',
    'https://[2001:db8::1]:8080',
    'https://[3fff::1]:8080',
    'https://[100::1]:8080',
    'https://[2001::1]:8080',
    'https://[64:ff9b:1::1]:8080',
    // IPv4-mapped and IPv4-compatible IPv6 for private/reserved IPv4
    'https://[::ffff:127.0.0.1]:8084',
    'https://[::ffff:10.0.0.5]:9090',
    'https://[::ffff:192.168.1.10]:3000',
    'https://[::ffff:169.254.169.254]',
    'https://[::ffff:192.0.2.1]',
    'https://[0:0:0:0:0:ffff:7f00:1]:8084',
    'https://[::127.0.0.1]:8084',
    'https://[::10.0.0.1]:9090',
    'https://[::192.168.1.1]:3000',
    // Zone identifiers
    'https://[fe80::1%eth0]:8080',
    'https://[fe80::1%25eth0]:8080',
    'https://[2606:4700:4700::1111%25eth0]',
  ];

  for (const candidate of rejectedIpv6) {
    assert.equal(isValidPublicHttpsUrl(candidate), false, `Expected rejection for ${candidate}`);
  }
});

test('isValidPublicHttpsUrl rejects Docker hostnames, single-label names, and internal DNS suffixes', () => {
  const rejectedHostnames = [
    'https://host.docker.internal:8084',
    'https://gateway.docker.internal',
    'https://kubernetes.docker.internal',
    'https://jenkins:8080',
    'https://sonarqube:9000',
    'https://prometheus:9090',
    'https://grafana:3000',
    'https://mysql:3306',
    'https://intranet-server',
    'https://student-management-backend:8086',
    'https://student-management-prometheus:9090',
    'https://sonar.internal/dashboard',
    'https://prometheus.local:9090',
    'https://grafana.localdomain',
    'https://ci.lan',
    'https://nas.home',
    'https://app.corp',
    'https://portal.intranet',
    'https://ci.intra',
    'https://sonar.docker',
    'https://backend.default.svc.cluster.local',
    'https://metrics.private',
    'https://router.home.arpa',
    'https://service.test',
    'https://service.invalid',
    'https://service.example',
    'https://jenkins.internal',
  ];

  for (const candidate of rejectedHostnames) {
    assert.equal(isValidPublicHttpsUrl(candidate), false, `Expected rejection for ${candidate}`);
  }
});

test('resolveDevOpsServiceDisplay blocks internal URLs in production while preserving existing status values', () => {
  for (const [status, privateUrl] of [
    ['CONNECTED', 'http://localhost:8084/job/StudentManagement-CI-CD'],
    ['AUTH_REQUIRED', 'http://host.docker.internal:9000/dashboard?id=Student-Management-DevOps'],
    ['NOT_CONNECTED', 'http://student-management-prometheus:9090'],
    ['NO_ANALYSIS', 'https://[fd00::1]:9000'],
    ['LOCAL_ONLY', 'http://127.0.0.1:8084'],
    ['NOT_CONFIGURED', ''],
  ]) {
    const prod = resolveDevOpsServiceDisplay({
      serviceKey: 'jenkins',
      service: { status, url: privateUrl },
      candidateUrl: privateUrl,
      localRuntime: false,
    });
    assert.equal(prod.browserUrl, '');
    assert.equal(prod.status, status);
    assert.equal(prod.isLocalOnly, status !== 'NOT_CONFIGURED');
  }

  const prodWithoutStatus = resolveDevOpsServiceDisplay({
    serviceKey: 'sonarqube',
    service: null,
    candidateUrl: '',
    localRuntime: false,
  });
  assert.equal(prodWithoutStatus.browserUrl, '');
  assert.equal(prodWithoutStatus.isLocalOnly, true);
  assert.equal(prodWithoutStatus.status, 'LOCAL_ONLY');

  const publicProd = resolveDevOpsServiceDisplay({
    serviceKey: 'jenkins',
    service: { status: 'CONNECTED', url: 'https://ci.example.com/job/StudentManagement-CI-CD' },
    candidateUrl: 'https://ci.example.com/job/StudentManagement-CI-CD',
    localRuntime: false,
  });
  assert.equal(publicProd.browserUrl, 'https://ci.example.com/job/StudentManagement-CI-CD');
  assert.equal(publicProd.isLocalOnly, false);
  assert.equal(publicProd.status, 'CONNECTED');
});

test('sanitizeServiceText and sanitizeServiceDetails hide internal URLs, private IPs, and Docker names in nested details', () => {
  assert.equal(
    sanitizeServiceText('Jenkins service not reachable at http://localhost:8084', false),
    'Jenkins service not reachable at [internal URL hidden]'
  );
  assert.equal(
    sanitizeServiceText('SonarQube failed at https://[fd00::1]:9000/api or host.docker.internal:9000.', false),
    'SonarQube failed at [internal URL hidden] or [internal URL hidden].'
  );
  assert.equal(
    sanitizeServiceText('Dialed 192.168.1.25:9090, 10.0.0.5, 169.254.169.254, and [fe80::1]:8080 from 8.4 DB.', false),
    'Dialed [internal URL hidden], [internal URL hidden], [internal URL hidden], and [internal URL hidden] from 8.4 DB.'
  );
  assert.equal(
    sanitizeServiceText('Connected to https://ci.example.com/job/StudentManagement-CI-CD', false),
    'Connected to https://ci.example.com/job/StudentManagement-CI-CD'
  );
  assert.equal(
    sanitizeServiceText('Public link https://jenkins.example.com/frontend/redis/db remains visible.', false),
    'Public link https://jenkins.example.com/frontend/redis/db remains visible.'
  );
  assert.equal(
    sanitizeServiceText('Jenkins is running at jenkins:8084', false),
    'Jenkins is running at [internal URL hidden]'
  );
  assert.equal(
    sanitizeServiceText('Database: mysql:3306', false),
    'Database: [internal URL hidden]'
  );
  assert.equal(
    sanitizeServiceText('Backend endpoint: backend:8086/api/students', false),
    'Backend endpoint: [internal URL hidden]'
  );
  assert.equal(
    sanitizeServiceText('Prometheus: prometheus:9090', false),
    'Prometheus: [internal URL hidden]'
  );
  assert.equal(
    sanitizeServiceText(
      'Services: SONARQUBE:9000/api, Grafana:3000/d/main, frontend:3001/status, REDIS:6379, db:3306/app.',
      false
    ),
    'Services: [internal URL hidden], [internal URL hidden], [internal URL hidden], [internal URL hidden], [internal URL hidden].'
  );
  assert.equal(
    sanitizeServiceText('Host: frontend, Cache: REDIS, Database: db, available on frontend', false),
    'Host: [internal URL hidden], Cache: [internal URL hidden], Database: [internal URL hidden], available on [internal URL hidden]'
  );
  assert.equal(sanitizeServiceText('frontend', false), '[internal URL hidden]');
  assert.equal(sanitizeServiceText('REDIS', false), '[internal URL hidden]');
  assert.equal(sanitizeServiceText('db', false), '[internal URL hidden]');
  assert.equal(
    sanitizeServiceText('Protocol-relative //localhost:8084 and octal 0177.0.0.1:8084 blocked', false),
    'Protocol-relative [internal URL hidden] and octal [internal URL hidden] blocked'
  );
  assert.equal(
    sanitizeServiceText('Reserved hosts service.test, service.invalid, and service.example failed', false),
    'Reserved hosts [internal URL hidden], [internal URL hidden], and [internal URL hidden] failed'
  );
  assert.equal(
    sanitizeServiceText('Jenkins service not reachable at http://localhost:8084', true),
    'Jenkins service not reachable at http://localhost:8084'
  );

  const sanitizedDetails = sanitizeServiceDetails(
    {
      url: 'http://student-management-prometheus:9090',
      endpointUrl: 'https://192.168.1.10:9090/metrics',
      publicDashboard: 'https://status.example.com/grafana',
      dashboardUrl: 'https://grafana.example.com/d/prod',
      host: 'jenkins',
      target: '10.0.0.8:9090',
      note: 'Scraped from 127.0.0.1:8086/actuator/prometheus and sonar.internal:9000',
      scrapeTargetUp: true,
      metricsEndpoint: '/actuator/prometheus',
      endpoint: '/actuator/prometheus',
      address: 'redis',
      nested: {
        internalUri: 'http://host.docker.internal:8084',
        publicLink: 'https://ci.example.com/build/13',
        targets: ['192.168.1.50:9090', 'https://metrics.example.com/prom', 'http://localhost:3000'],
        urls: ['http://localhost:9090', 'https://prom.example.com/graph'],
      },
      recentBuilds: [
        { number: 13, result: 'SUCCESS', url: 'http://localhost:8084/job/StudentManagement-CI-CD/13/' },
        { number: 14, result: 'SUCCESS', url: 'https://ci.example.com/job/StudentManagement-CI-CD/14/' },
      ],
    },
    false
  );
  assert.deepEqual(sanitizedDetails, {
    publicDashboard: 'https://status.example.com/grafana',
    dashboardUrl: 'https://grafana.example.com/d/prod',
    host: '[internal host hidden]',
    target: '[internal host hidden]',
    note: 'Scraped from [internal URL hidden] and [internal URL hidden]',
    scrapeTargetUp: true,
    metricsEndpoint: '/actuator/prometheus',
    endpoint: '/actuator/prometheus',
    address: '[internal host hidden]',
    nested: {
      publicLink: 'https://ci.example.com/build/13',
      targets: ['[internal URL hidden]', 'https://metrics.example.com/prom', '[internal URL hidden]'],
      urls: ['https://prom.example.com/graph'],
    },
    recentBuilds: [
      { number: 13, result: 'SUCCESS' },
      { number: 14, result: 'SUCCESS', url: 'https://ci.example.com/job/StudentManagement-CI-CD/14/' },
    ],
  });
});

test('resolveDevOpsServiceDisplay maps Docker internal URLs and localhost fallbacks during local development', () => {
  const localJenkins = resolveDevOpsServiceDisplay({
    serviceKey: 'jenkins',
    service: { status: 'CONNECTED', url: 'http://host.docker.internal:8084/job/StudentManagement-CI-CD' },
    candidateUrl: 'http://host.docker.internal:8084/job/StudentManagement-CI-CD',
    localRuntime: true,
    localHostname: 'localhost',
  });
  assert.equal(localJenkins.browserUrl, 'http://localhost:8084/job/StudentManagement-CI-CD');
  assert.equal(localJenkins.isLocalOnly, false);

  const localSonar = resolveDevOpsServiceDisplay({
    serviceKey: 'sonarqube',
    service: { status: 'CONNECTED', url: 'http://host.docker.internal:9000/dashboard?id=Student-Management-DevOps' },
    candidateUrl: 'http://host.docker.internal:9000/dashboard?id=Student-Management-DevOps',
    localRuntime: true,
    localHostname: 'localhost',
  });
  assert.equal(localSonar.browserUrl, 'http://localhost:9000/dashboard?id=Student-Management-DevOps');

  const localProm = resolveDevOpsServiceDisplay({
    serviceKey: 'prometheus',
    service: { status: 'CONNECTED', url: 'http://student-management-prometheus:9090' },
    candidateUrl: 'http://student-management-prometheus:9090',
    localRuntime: true,
    localHostname: 'localhost',
  });
  assert.equal(localProm.browserUrl, 'http://localhost:9090');

  const localGrafanaFallback = resolveDevOpsServiceDisplay({
    serviceKey: 'grafana',
    service: null,
    candidateUrl: '',
    localRuntime: true,
    localHostname: '127.0.0.1',
  });
  assert.equal(localGrafanaFallback.browserUrl, buildLocalToolUrl('grafana', '127.0.0.1'));
  assert.equal(localGrafanaFallback.browserUrl, 'http://127.0.0.1:3000');

  const localJenkinsFallback = resolveDevOpsServiceDisplay({
    serviceKey: 'jenkins',
    service: { status: 'NOT_CONNECTED', url: '' },
    candidateUrl: '',
    localRuntime: true,
    localHostname: 'localhost',
  });
  assert.equal(localJenkinsFallback.browserUrl, 'http://localhost:8084/job/StudentManagement-CI-CD');
  assert.equal(localJenkinsFallback.status, 'NOT_CONNECTED');
});
