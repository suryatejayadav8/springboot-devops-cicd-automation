const PRIVATE_DOCKER_HOST_MAP = {
  'host.docker.internal:8084': { port: 8084 },
  'host.docker.internal:9000': { port: 9000 },
  'student-management-prometheus:9090': { port: 9090 },
  'student-management-grafana:3000': { port: 3000 },
};

const LOCAL_SERVICE_DEFAULTS = {
  jenkins: { port: 8084, path: '/job/StudentManagement-CI-CD' },
  sonarqube: { port: 9000, path: '/dashboard?id=Student-Management-DevOps' },
  prometheus: { port: 9090, path: '' },
  grafana: { port: 3000, path: '' },
};

const INTERNAL_HOST_SUFFIXES = [
  '.internal',
  '.local',
  '.localhost',
  '.localdomain',
  '.lan',
  '.home',
  '.corp',
  '.intranet',
  '.intra',
  '.docker',
  '.svc',
  '.cluster',
  '.cluster.local',
  '.private',
  '.arpa',
  '.localnet',
  '.test',
  '.invalid',
  '.example',
];

const DOCKER_SERVICE_HOSTNAMES = new Set([
  'localhost',
  'host.docker.internal',
  'gateway.docker.internal',
  'kubernetes.docker.internal',
  'jenkins',
  'sonarqube',
  'prometheus',
  'grafana',
  'mysql',
  'backend',
  'frontend',
  'db',
  'redis',
]);

const HOST_DETAIL_KEYS = new Set([
  'host',
  'hostname',
  'server',
  'instance',
  'target',
  'node',
  'upstream',
  'endpoint',
  'address',
  'addr',
  'domain',
  'origin',
]);

function isUrlDetailKey(key) {
  const normalized = String(key || '').toLowerCase();
  return (
    normalized === 'url' ||
    normalized === 'urls' ||
    normalized === 'uri' ||
    normalized === 'uris' ||
    normalized === 'link' ||
    normalized === 'links' ||
    normalized === 'href' ||
    normalized.endsWith('url') ||
    normalized.endsWith('urls') ||
    normalized.endsWith('uri') ||
    normalized.endsWith('uris') ||
    normalized.endsWith('link') ||
    normalized.endsWith('links') ||
    normalized.endsWith('href')
  );
}

function parseIpv4Octets(ipv4) {
  if (typeof ipv4 !== 'string') return null;
  const parts = ipv4.split('.');
  if (parts.length !== 4) return null;
  const octets = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    // Reject leading-zero octal/ambiguous notation (e.g. 0177 or 00)
    if (part.length > 1 && part.startsWith('0')) return null;
    const value = Number(part);
    if (!Number.isInteger(value) || value < 0 || value > 255) return null;
    octets.push(value);
  }
  return octets;
}

function isSpecialOrPrivateIpv4Octets(octets) {
  if (!octets || octets.length !== 4) return true;
  const [a, b, c] = octets;
  if (a === 0) return true; // 0.0.0.0/8 "This" network
  if (a === 10) return true; // 10.0.0.0/8 Private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 Shared Address Space (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 Loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 Link-Local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 Private
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 IETF Protocol Assignments
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return true; // 192.88.99.0/24 Deprecated 6to4 Relay
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 Private
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 TEST-NET-3
  if (a >= 224) return true; // 224.0.0.0/4 Multicast and 240.0.0.0/4 Reserved/Broadcast
  return false;
}

function parseIpv6Groups(rawIpv6) {
  if (typeof rawIpv6 !== 'string' || !rawIpv6 || rawIpv6.includes('%')) {
    return null;
  }
  const normalized = rawIpv6.toLowerCase();
  const doubleColonParts = normalized.split('::');
  if (doubleColonParts.length > 2) {
    return null;
  }

  const parseSegmentList = (segmentStr) => {
    if (!segmentStr) return [];
    const tokens = segmentStr.split(':');
    const result = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      if (!token) return null;
      if (token.includes('.')) {
        if (i !== tokens.length - 1) return null;
        const octets = parseIpv4Octets(token);
        if (!octets) return null;
        result.push((octets[0] << 8) | octets[1]);
        result.push((octets[2] << 8) | octets[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        result.push(parseInt(token, 16));
      }
    }
    return result;
  };

  if (doubleColonParts.length === 1) {
    const groups = parseSegmentList(doubleColonParts[0]);
    if (!groups || groups.length !== 8) return null;
    return groups;
  }

  // Trailing embedded IPv4 is only valid on the right-hand side of ::
  if (doubleColonParts[0].includes('.')) {
    return null;
  }
  const left = parseSegmentList(doubleColonParts[0]);
  const right = parseSegmentList(doubleColonParts[1]);
  if (!left || !right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...new Array(missing).fill(0), ...right];
}

function isSpecialOrPrivateIpv6(rawHost) {
  if (typeof rawHost !== 'string' || !rawHost) return true;
  if (rawHost.includes('%')) return true;

  const bare =
    rawHost.startsWith('[') && rawHost.endsWith(']')
      ? rawHost.slice(1, -1)
      : rawHost;
  const groups = parseIpv6Groups(bare);
  if (!groups) return true;

  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;

  // ::/128 Unspecified
  if (groups.every((g) => g === 0)) return true;
  // ::1/128 Loopback
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0 && g6 === 0 && g7 === 1) {
    return true;
  }
  // ::ffff:0:0/96 IPv4-mapped IPv6
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    const mappedOctets = [(g6 >> 8) & 0xff, g6 & 0xff, (g7 >> 8) & 0xff, g7 & 0xff];
    return isSpecialOrPrivateIpv4Octets(mappedOctets);
  }
  // ::/96 IPv4-compatible IPv6
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    const compatOctets = [(g6 >> 8) & 0xff, g6 & 0xff, (g7 >> 8) & 0xff, g7 & 0xff];
    return isSpecialOrPrivateIpv4Octets(compatOctets);
  }
  // 64:ff9b::/96 Well-known NAT64
  if (g0 === 0x0064 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    const nat64Octets = [(g6 >> 8) & 0xff, g6 & 0xff, (g7 >> 8) & 0xff, g7 & 0xff];
    return isSpecialOrPrivateIpv4Octets(nat64Octets);
  }
  // 64:ff9b:1::/48 Local-use NAT64
  if (g0 === 0x0064 && g1 === 0xff9b && g2 === 0x0001) return true;
  // 100::/64 Discard-Only prefix
  if (g0 === 0x0100 && g1 === 0 && g2 === 0 && g3 === 0) return true;
  // 2001::/32 Teredo, 2001:2::/48 Benchmarking, 2001:10::/28 & 2001:20::/28 ORCHID, 2001:db8::/32 & 3fff::/20 Documentation
  if (g0 === 0x2001 && g1 === 0) return true;
  if (g0 === 0x2001 && g1 === 0x0002 && g2 === 0) return true;
  if (g0 === 0x2001 && ((g1 & 0xfff0) === 0x0010 || (g1 & 0xfff0) === 0x0020)) return true;
  if (g0 === 0x2001 && g1 === 0x0db8) return true;
  if (g0 === 0x3fff && g1 <= 0x0fff) return true;
  // 2002::/16 6to4 (check embedded IPv4 if private/reserved, or treat embedded private as unsafe)
  if (g0 === 0x2002) {
    const sixToFourOctets = [(g1 >> 8) & 0xff, g1 & 0xff, (g2 >> 8) & 0xff, g2 & 0xff];
    if (isSpecialOrPrivateIpv4Octets(sixToFourOctets)) return true;
  }
  // fc00::/7 Unique Local Address
  if ((g0 & 0xfe00) === 0xfc00) return true;
  // fe80::/10 Link-Local Unicast
  if ((g0 & 0xffc0) === 0xfe80) return true;
  // fec0::/10 Deprecated Site-Local
  if ((g0 & 0xffc0) === 0xfec0) return true;
  // ff00::/8 Multicast
  if ((g0 & 0xff00) === 0xff00) return true;

  return false;
}

function looksLikeNumericOrAmbiguousIpv4(host) {
  if (!host) return false;
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }
  const parts = host.split('.');
  if (parts.length > 1 && parts.every((p) => /^(?:0x[0-9a-f]+|0[0-7]*|\d+)$/i.test(p))) {
    return parseIpv4Octets(host) === null;
  }
  return false;
}

function isValidPortString(portPart) {
  if (!/^\d{1,5}$/.test(portPart)) return false;
  const portNum = Number(portPart);
  return portNum >= 1 && portNum <= 65535;
}

function hasDisallowedRawAuthority(rawUrl) {
  const match = rawUrl.match(/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\/([^/?#\\]+)/);
  if (!match) return true;
  const authority = match[1];
  if (!authority || authority.includes('@') || authority.includes('%')) {
    return true;
  }

  if (authority.startsWith('[')) {
    const closingIdx = authority.indexOf(']');
    if (closingIdx === -1) return true;
    const after = authority.slice(closingIdx + 1);
    if (after) {
      if (!after.startsWith(':') || !isValidPortString(after.slice(1))) return true;
    }
    return false;
  }

  if (authority.includes('[') || authority.includes(']')) {
    return true;
  }
  const colonIdx = authority.indexOf(':');
  let rawHost = authority;
  if (colonIdx !== -1) {
    if (authority.indexOf(':', colonIdx + 1) !== -1) {
      return true;
    }
    const portPart = authority.slice(colonIdx + 1);
    if (!isValidPortString(portPart)) {
      return true;
    }
    rawHost = authority.slice(0, colonIdx);
  }
  const normalizedRawHost = rawHost.toLowerCase().replace(/\.+$/, '');
  return !normalizedRawHost || looksLikeNumericOrAmbiguousIpv4(normalizedRawHost);
}

export function isPrivateOrLocalHostname(hostname) {
  const raw = (hostname || '').trim().toLowerCase().replace(/\.+$/, '');
  if (!raw) return true;

  if ((raw.startsWith('[') && raw.endsWith(']')) || raw.includes(':')) {
    return isSpecialOrPrivateIpv6(raw);
  }

  if (looksLikeNumericOrAmbiguousIpv4(raw)) {
    return true;
  }

  if (
    DOCKER_SERVICE_HOSTNAMES.has(raw) ||
    raw.endsWith('.docker.internal') ||
    raw.startsWith('docker.for.mac.') ||
    raw.startsWith('docker.for.win.') ||
    raw.startsWith('student-management-') ||
    INTERNAL_HOST_SUFFIXES.some((suffix) => raw.endsWith(suffix))
  ) {
    return true;
  }

  const ipv4Octets = parseIpv4Octets(raw);
  if (ipv4Octets) {
    return isSpecialOrPrivateIpv4Octets(ipv4Octets);
  }

  // Single-label hostnames (e.g. jenkins, sonarqube, mysql)
  if (!raw.includes('.')) {
    return true;
  }

  const labels = raw.split('.');
  if (
    labels.some(
      (label) => !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)
    )
  ) {
    return true;
  }

  // Top-level label must not be purely numeric
  if (/^\d+$/.test(labels[labels.length - 1])) {
    return true;
  }

  return false;
}

export function isValidPublicHttpsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\s\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  if (hasDisallowedRawAuthority(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return false;
    }
    return !isPrivateOrLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function buildLocalToolUrl(serviceKey, localHostname = 'localhost') {
  const spec = LOCAL_SERVICE_DEFAULTS[serviceKey];
  if (!spec) return '';
  const safeHost = localHostname === '127.0.0.1' ? '127.0.0.1' : 'localhost';
  return `http://${safeHost}:${spec.port}${spec.path}`;
}

function sanitizeNonPublicSegment(segment) {
  if (!segment) return segment;

  // 1b. Filter protocol-relative internal URLs (e.g. //localhost:8084, //192.168.1.1, //jenkins:8080)
  let sanitized = segment.replace(
    /(?<=^|\s)\/\/([^\s"'<>()/?#]+(?::\d{1,5})?(?:\/[^\s"'<>()]*)?)/gi,
    (match, authAndPath) => {
      const trailing = match.match(/[.,;!?]+$/)?.[0] || '';
      const candidate = `https://${trailing ? authAndPath.slice(0, -trailing.length) : authAndPath}`;
      if (isValidPublicHttpsUrl(candidate)) {
        return match;
      }
      return `[internal URL hidden]${trailing}`;
    }
  );

  // 2. Filter un-schemed bracketed IPv6 literals when private/reserved
  sanitized = sanitized.replace(/\[[0-9a-f:.%]+\](?::\d{1,5})?(?:\/[^\s"'<>()]*)?/gi, (match) => {
    const trailing = match.match(/[.,;!?]+$/)?.[0] || '';
    const clean = trailing ? match.slice(0, -trailing.length) : match;
    const endBracket = clean.indexOf(']');
    const bracketedHost = clean.slice(0, endBracket + 1);
    if (isSpecialOrPrivateIpv6(bracketedHost)) {
      return `[internal URL hidden]${trailing}`;
    }
    return match;
  });

  // 3. Filter un-schemed IPv4 literals (including octal/ambiguous 4-part) when private/reserved/special-purpose
  sanitized = sanitized.replace(/(?<![\d.])(\d{1,4}(?:\.\d{1,4}){3})(?::\d{1,5})?(?:\/[^\s"'<>()]*)?(?![\d.])/g, (match, ipPart) => {
    const trailing = match.match(/[.,;!?]+$/)?.[0] || '';
    const octets = parseIpv4Octets(ipPart);
    if (octets && isSpecialOrPrivateIpv4Octets(octets)) {
      return `[internal URL hidden]${trailing}`;
    }
    if (!octets && looksLikeNumericOrAmbiguousIpv4(ipPart)) {
      try {
        const normalized = new URL(`https://${ipPart}`).hostname;
        const normOctets = parseIpv4Octets(normalized);
        if (!normOctets || isSpecialOrPrivateIpv4Octets(normOctets)) {
          return `[internal URL hidden]${trailing}`;
        }
      } catch {
        return `[internal URL hidden]${trailing}`;
      }
    }
    return match;
  });

  // 3. Filter un-schemed bare private/loopback/link-local IPv6 tokens
  sanitized = sanitized.replace(/(?<![0-9a-f:])((?:::ffff:(?:\d{1,3}\.){3}\d{1,3}|::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}|::1|::|f[cd][0-9a-f]{0,2}:[0-9a-f:]+|fe[89ab][0-9a-f]?:[0-9a-f:]+)(?:%[a-z0-9_.-]+)?)(?![0-9a-f:])/gi, (match, ipv6Token) => {
    if (ipv6Token === '::' || isSpecialOrPrivateIpv6(ipv6Token)) {
      return '[internal URL hidden]';
    }
    return match;
  });

  // 4. Filter un-schemed single-label Docker service hostnames with ports or paths
  sanitized = sanitized.replace(
    /(?<![a-z0-9.-])(?:jenkins|sonarqube|prometheus|grafana|mysql|backend|frontend|redis|db)(?::\d{1,5}(?:\/[^\s"'<>()]*)?|\/[a-z0-9._~!$&'()*+,;=:@%/-]*)(?![a-z0-9-]|(?:\.[a-z0-9-]))/gi,
    (match) => {
      const trailing = match.match(/[.,;!?]+$/)?.[0] || '';
      return `[internal URL hidden]${trailing}`;
    }
  );

  // 5. Filter bare single-label Docker service hostnames in explicit host/endpoint contexts
  sanitized = sanitized.replace(
    /(\b(?:host|hostname|server|endpoint|target|upstream|instance|node|cache|database)\s*[:=]\s*)(?:jenkins|sonarqube|prometheus|grafana|mysql|backend|frontend|redis|db)(?![a-z0-9-]|(?:\.[a-z0-9-]))/gi,
    '$1[internal URL hidden]'
  );
  sanitized = sanitized.replace(
    /(\b(?:running|reachable|available|exposed|hosted)\s+(?:at|on)\s+)(?:jenkins|sonarqube|prometheus|grafana|mysql|backend|frontend|redis|db)(?![a-z0-9-]|(?:\.[a-z0-9-]))/gi,
    '$1[internal URL hidden]'
  );
  sanitized = sanitized.replace(
    /(\b(?:connecting|connected|proxying|forwarding|pointing)\s+to\s+)(?:frontend|redis|db)(?![a-z0-9-]|(?:\.[a-z0-9-]))/gi,
    '$1[internal URL hidden]'
  );

  // 6. Filter un-schemed localhost, Docker hostnames, and internal/reserved DNS suffixes
  sanitized = sanitized.replace(
    /(?<![a-z0-9.-])(?:localhost|(?:[a-z0-9-]+\.)*docker\.internal|student-management-[a-z0-9-]+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:internal|local|localhost|localdomain|lan|home|corp|intranet|intra|docker|svc|cluster(?:\.local)?|private|arpa|localnet|test|invalid|example))(?::\d{1,5})?(?:\/[^\s"'<>()]*)?(?![a-z0-9-]|(?:\.[a-z0-9-]))/gi,
    (match) => {
      const trailing = match.match(/[.,;!?]+$/)?.[0] || '';
      return `[internal URL hidden]${trailing}`;
    }
  );

  return sanitized;
}

export function sanitizeServiceText(text, localRuntime = false) {
  if (text === null || text === undefined) return '';
  const str = String(text);
  if (localRuntime || !str) return str;

  if (/^(?:jenkins|sonarqube|prometheus|grafana|mysql|backend|frontend|redis|db)$/i.test(str.trim())) {
    return '[internal URL hidden]';
  }

  const schemePattern = /(?:[a-z][a-z0-9+.-]*:\/\/|jdbc:[a-z0-9:+.-]*:\/\/)[^\s"'<>()]+/gi;
  let output = '';
  let lastIndex = 0;

  for (const match of str.matchAll(schemePattern)) {
    const start = match.index ?? 0;
    const rawMatched = match[0];
    if (start > lastIndex) {
      output += sanitizeNonPublicSegment(str.slice(lastIndex, start));
    }
    const trailing = rawMatched.match(/[.,;!?]+$/)?.[0] || '';
    const candidate = trailing ? rawMatched.slice(0, -trailing.length) : rawMatched;
    if (isValidPublicHttpsUrl(candidate)) {
      output += rawMatched;
    } else {
      output += `[internal URL hidden]${trailing}`;
    }
    lastIndex = start + rawMatched.length;
  }

  if (lastIndex < str.length) {
    output += sanitizeNonPublicSegment(str.slice(lastIndex));
  }

  return output;
}

function isInternalHostValue(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Relative URL paths (e.g. '/actuator/prometheus') are not hostnames
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return false;
  if (isValidPublicHttpsUrl(trimmed)) return false;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) return true;

  let hostPart = trimmed.startsWith('//') ? trimmed.slice(2) : trimmed;
  if (hostPart.startsWith('[')) {
    const close = hostPart.indexOf(']');
    if (close === -1) return true;
    hostPart = hostPart.slice(0, close + 1);
  } else {
    hostPart = hostPart.split('/')[0].replace(/:\d{1,5}$/, '');
  }
  return isPrivateOrLocalHostname(hostPart);
}

export function sanitizeServiceDetails(details, localRuntime = false) {
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    return {};
  }
  if (localRuntime) {
    return { ...details };
  }

  const sanitizeArrayItem = (item, parentKey = '') => {
    if (item === null || item === undefined) return item;
    if (typeof item === 'string') {
      if (isUrlDetailKey(parentKey)) {
        return isValidPublicHttpsUrl(item) ? item.trim() : null;
      }
      if (HOST_DETAIL_KEYS.has(parentKey.toLowerCase()) && isInternalHostValue(item)) {
        return '[internal host hidden]';
      }
      return sanitizeServiceText(item, false);
    }
    if (Array.isArray(item)) {
      return item
        .map((nested) => sanitizeArrayItem(nested, parentKey))
        .filter((nested) => nested !== null && nested !== undefined);
    }
    if (typeof item === 'object') {
      return sanitizeServiceDetails(item, false);
    }
    return item;
  };

  const clean = {};
  for (const [key, value] of Object.entries(details)) {
    if (value === null || value === undefined) continue;

    const normalizedKey = key.toLowerCase();
    if (isUrlDetailKey(normalizedKey)) {
      if (typeof value === 'string') {
        if (isValidPublicHttpsUrl(value)) {
          clean[key] = value.trim();
        }
      } else if (Array.isArray(value)) {
        const filtered = value
          .map((item) => sanitizeArrayItem(item, key))
          .filter((item) => item !== null && item !== undefined);
        if (filtered.length > 0) {
          clean[key] = filtered;
        }
      } else if (typeof value === 'object') {
        const nestedObj = sanitizeServiceDetails(value, false);
        if (Object.keys(nestedObj).length > 0) {
          clean[key] = nestedObj;
        }
      }
      continue;
    }

    if (HOST_DETAIL_KEYS.has(normalizedKey) && typeof value === 'string') {
      clean[key] = isInternalHostValue(value) ? '[internal host hidden]' : sanitizeServiceText(value, false);
      continue;
    }

    if (typeof value === 'string') {
      clean[key] = sanitizeServiceText(value, false);
    } else if (Array.isArray(value)) {
      clean[key] = value
        .map((item) => sanitizeArrayItem(item, key))
        .filter((item) => item !== null && item !== undefined);
    } else if (typeof value === 'object') {
      clean[key] = sanitizeServiceDetails(value, false);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

export function resolveDevOpsServiceDisplay({
  serviceKey,
  service,
  candidateUrl,
  localRuntime,
  localHostname = 'localhost',
}) {
  const rawStatus = service?.status;

  if (!localRuntime) {
    const status = rawStatus || 'LOCAL_ONLY';

    if (
      status === 'LOCAL_ONLY' ||
      status === 'NOT_PUBLICLY_AVAILABLE' ||
      status === 'NOT_CONFIGURED'
    ) {
      return {
        status,
        browserUrl: '',
        isLocalOnly: status !== 'NOT_CONFIGURED',
      };
    }

    const chosenUrl = isValidPublicHttpsUrl(candidateUrl)
      ? candidateUrl.trim()
      : isValidPublicHttpsUrl(service?.url)
      ? service.url.trim()
      : '';

    return {
      status,
      browserUrl: chosenUrl,
      isLocalOnly: !chosenUrl,
    };
  }

  const status = rawStatus || 'NOT_CONNECTED';
  if (status === 'LOCAL_ONLY' || status === 'NOT_PUBLICLY_AVAILABLE') {
    return {
      status,
      browserUrl: '',
      isLocalOnly: true,
    };
  }

  const source = (candidateUrl || service?.url || '').trim();
  if (!source) {
    return {
      status,
      browserUrl: buildLocalToolUrl(serviceKey, localHostname),
      isLocalOnly: false,
    };
  }

  try {
    const parsed = new URL(source);
    const mapped = PRIVATE_DOCKER_HOST_MAP[parsed.host.toLowerCase()];
    if (mapped) {
      const safeHost = localHostname === '127.0.0.1' ? '127.0.0.1' : 'localhost';
      const suffix =
        parsed.pathname === '/' && !parsed.search ? '' : `${parsed.pathname}${parsed.search}`;
      return {
        status,
        browserUrl: `http://${safeHost}:${mapped.port}${suffix}`,
        isLocalOnly: false,
      };
    }
    return {
      status,
      browserUrl: source,
      isLocalOnly: false,
    };
  } catch {
    return {
      status,
      browserUrl: buildLocalToolUrl(serviceKey, localHostname),
      isLocalOnly: false,
    };
  }
}
