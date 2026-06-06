/**
 * services/protocolClassifier.js
 * Clasifica el tráfico capturado en protocolos de capa de aplicación
 * usando los números de puerto conocidos y el campo de protocolo de tshark.
 *
 * Referencias de puertos bien conocidos (IANA):
 *   HTTP   → 80
 *   HTTPS  → 443
 *   DNS    → 53
 *   FTP    → 20, 21
 *   SSH    → 22
 *   Telnet → 23
 *   SMTP   → 25
 *   POP3   → 110
 *   IMAP   → 143
 *   RDP    → 3389
 *   DHCP   → 67, 68
 *   NTP    → 123
 *   SNMP   → 161, 162
 *   LDAP   → 389
 *   SMB    → 445
 *   MySQL  → 3306
 *   PostgreSQL → 5432
 *   Redis  → 6379
 *   MongoDB → 27017
 */

// Mapa de puerto → nombre de protocolo
const PORT_TO_PROTOCOL = {
  20: 'FTP (Data)',
  21: 'FTP (Control)',
  22: 'SSH',
  23: 'Telnet',
  25: 'SMTP',
  53: 'DNS',
  67: 'DHCP (Server)',
  68: 'DHCP (Client)',
  80: 'HTTP',
  110: 'POP3',
  123: 'NTP',
  143: 'IMAP',
  161: 'SNMP',
  162: 'SNMP Trap',
  389: 'LDAP',
  443: 'HTTPS/TLS',
  445: 'SMB',
  3306: 'MySQL',
  3389: 'RDP',
  5432: 'PostgreSQL',
  6379: 'Redis',
  8080: 'HTTP Alternativo',
  8443: 'HTTPS Alternativo',
  27017: 'MongoDB',
};

// Colores asociados a cada protocolo (para visualización en el frontend)
const PROTOCOL_COLORS = {
  'HTTP': '#3B82F6',
  'HTTPS/TLS': '#10B981',
  'DNS': '#F59E0B',
  'FTP (Data)': '#8B5CF6',
  'FTP (Control)': '#8B5CF6',
  'SSH': '#EF4444',
  'SMTP': '#6366F1',
  'DHCP (Server)': '#EC4899',
  'DHCP (Client)': '#EC4899',
  'NTP': '#14B8A6',
  'RDP': '#F97316',
  'SMB': '#64748B',
  'Telnet': '#A855F7',
  'POP3': '#06B6D4',
  'IMAP': '#0EA5E9',
  'SNMP': '#84CC16',
  'LDAP': '#D97706',
  'MySQL': '#0891B2',
  'PostgreSQL': '#1D4ED8',
  'Redis': '#DC2626',
  'MongoDB': '#16A34A',
  'HTTP Alternativo': '#60A5FA',
  'HTTPS Alternativo': '#34D399',
  'Otro': '#94A3B8',
};

/**
 * Determina el protocolo de aplicación de un paquete según sus puertos
 * y el campo de protocolo de tshark.
 *
 * @param {Object} packet - Paquete parseado
 * @returns {string|null} Nombre del protocolo o null si no se identifica
 */
function getProtocol(packet) {
  // Primero intentar con el campo de protocolo de tshark (más preciso)
  const wsProto = packet['_ws.col.Protocol']?.toUpperCase();

  if (wsProto) {
    if (wsProto.includes('DNS')) return 'DNS';
    if (wsProto.includes('TLS') || wsProto.includes('SSL')) return 'HTTPS/TLS';
    if (wsProto.includes('HTTP')) return 'HTTP';
    if (wsProto.includes('SSH')) return 'SSH';
    if (wsProto.includes('FTP')) return wsProto.includes('DATA') ? 'FTP (Data)' : 'FTP (Control)';
    if (wsProto.includes('SMTP')) return 'SMTP';
    if (wsProto.includes('DHCP') || wsProto.includes('BOOTP')) return 'DHCP (Server)';
    if (wsProto.includes('NTP')) return 'NTP';
    if (wsProto.includes('RDP')) return 'RDP';
    if (wsProto.includes('SMB')) return 'SMB';
    if (wsProto.includes('TELNET')) return 'Telnet';
    if (wsProto.includes('POP')) return 'POP3';
    if (wsProto.includes('IMAP')) return 'IMAP';
    if (wsProto.includes('SNMP')) return 'SNMP';
    if (wsProto.includes('LDAP')) return 'LDAP';
  }

  // Fallback: usar número de puerto
  const ports = [
    packet['tcp.srcport'],
    packet['tcp.dstport'],
    packet['udp.srcport'],
    packet['udp.dstport'],
  ].filter((p) => p !== null && p !== undefined);

  for (const port of ports) {
    if (PORT_TO_PROTOCOL[port]) return PORT_TO_PROTOCOL[port];
  }

  return null;
}

/**
 * Clasifica todos los paquetes y devuelve conteos por protocolo de aplicación.
 * @param {Array} packets - Lista de paquetes parseados
 * @returns {Array} Lista de protocolos con conteos y colores, ordenada por frecuencia
 */
function classify(packets) {
  const protocolCount = new Map();
  let unknownCount = 0;

  for (const p of packets) {
    // Solo analizar paquetes IP con TCP o UDP
    if (!p['ip.src']) continue;

    const proto = getProtocol(p);

    if (proto) {
      protocolCount.set(proto, (protocolCount.get(proto) || 0) + 1);
    } else {
      unknownCount++;
    }
  }

  const result = [...protocolCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      name,
      count,
      color: PROTOCOL_COLORS[name] || PROTOCOL_COLORS['Otro'],
    }));

  // Incluir "Otro" si hay paquetes no clasificados
  if (unknownCount > 0) {
    result.push({
      name: 'Otro',
      count: unknownCount,
      color: PROTOCOL_COLORS['Otro'],
    });
  }

  return result;
}

module.exports = { classify, PORT_MAP: PORT_TO_PROTOCOL };
