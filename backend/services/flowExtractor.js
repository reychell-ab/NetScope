/**
 * services/flowExtractor.js
 *
 * Construye una lista de flujos enriquecidos a partir de los paquetes
 * crudos extraídos por tsharkService. Cada flujo contiene las
 * características numéricas que necesita el módulo K-Means.
 *
 * Un "flujo" (flow) agrupa todos los paquetes que comparten el par:
 *   IP_origen:puerto_origen → IP_destino:puerto_destino  (y protocolo)
 *
 * Para TCP se usa además tcp.stream de Wireshark como clave primaria,
 * que es más preciso que la tupla 5.
 *
 * Características extraídas por flujo:
 *   protocol          'TCP' | 'UDP'
 *   srcIp, srcPort    extremo origen
 *   dstIp, dstPort    extremo destino
 *   totalPackets      cantidad de paquetes
 *   totalBytes        bytes totales (suma de frame.len)
 *   duration          duración en segundos (max_time - min_time)
 *   avgPacketSize     totalBytes / totalPackets
 *   bytesPerSecond    totalBytes / duration  (0 si duration=0)
 *   packetsPerSecond  totalPackets / duration (0 si duration=0)
 *   appProtocol       protocolo de aplicación inferido por puerto
 *   tcpFlags          objeto con booleanos: syn, synAck, fin, rst
 *   hasRst            cierre abrupto detectado
 *   hasFin            cierre limpio detectado
 *   isComplete        handshake TCP completo
 */

const PORT_TO_PROTOCOL = require('./protocolClassifier').PORT_MAP || {
  20: 'FTP', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP',
  53: 'DNS', 67: 'DHCP', 68: 'DHCP', 80: 'HTTP', 110: 'POP3',
  123: 'NTP', 143: 'IMAP', 161: 'SNMP', 389: 'LDAP', 443: 'HTTPS',
  445: 'SMB', 3306: 'MySQL', 3389: 'RDP', 5432: 'PostgreSQL',
  6379: 'Redis', 8080: 'HTTP', 8443: 'HTTPS', 27017: 'MongoDB',
};

const FLAG_SYN = 0x002;
const FLAG_ACK = 0x010;
const FLAG_FIN = 0x001;
const FLAG_RST = 0x004;

/**
 * Infiere el protocolo de aplicación a partir del número de puerto destino.
 * Usa también el campo _ws.col.Protocol de tshark cuando está disponible.
 */
function inferAppProtocol(packet, dstPort) {
  const wsProto = (packet['_ws.col.Protocol'] || '').toUpperCase();
  if (wsProto.includes('DNS'))  return 'DNS';
  if (wsProto.includes('TLS') || wsProto.includes('SSL')) return 'HTTPS';
  if (wsProto.includes('HTTP')) return 'HTTP';
  if (wsProto.includes('SSH'))  return 'SSH';
  if (wsProto.includes('FTP'))  return 'FTP';
  if (wsProto.includes('SMTP')) return 'SMTP';
  if (wsProto.includes('DHCP') || wsProto.includes('BOOTP')) return 'DHCP';
  if (wsProto.includes('NTP'))  return 'NTP';
  if (wsProto.includes('RDP'))  return 'RDP';
  if (wsProto.includes('SMB'))  return 'SMB';
  return PORT_TO_PROTOCOL[dstPort] || 'Desconocido';
}

/**
 * Construye flujos TCP agrupando por tcp.stream.
 * @param {Array} packets
 * @returns {Array} flows
 */
function buildTcpFlows(packets) {
  const tcpPackets = packets.filter(p => p['tcp.stream'] !== null && p['ip.src']);
  const streamMap = new Map();

  for (const p of tcpPackets) {
    const sid = p['tcp.stream'];
    if (!streamMap.has(sid)) {
      streamMap.set(sid, {
        protocol: 'TCP',
        srcIp: p['ip.src'],
        srcPort: p['tcp.srcport'],
        dstIp: p['ip.dst'],
        dstPort: p['tcp.dstport'],
        packets: [],
        minTime: Infinity,
        maxTime: -Infinity,
        synSeen: false,
        synAckSeen: false,
        ackAfterSynAck: false,
        finSeen: false,
        rstSeen: false,
        appProtocol: 'Desconocido',
      });
    }

    const flow = streamMap.get(sid);
    flow.packets.push(p);

    const t = parseFloat(p['frame.time_relative']) || 0;
    if (t < flow.minTime) flow.minTime = t;
    if (t > flow.maxTime) flow.maxTime = t;

    const flags = p['tcp.flagsInt'] || 0;
    if ((flags & FLAG_SYN) && !(flags & FLAG_ACK)) flow.synSeen = true;
    if ((flags & FLAG_SYN) && (flags & FLAG_ACK))  flow.synAckSeen = true;
    if (flow.synAckSeen && (flags & FLAG_ACK) && !(flags & FLAG_SYN)) flow.ackAfterSynAck = true;
    if (flags & FLAG_FIN) flow.finSeen = true;
    if (flags & FLAG_RST) flow.rstSeen = true;

    // Inferir protocolo de aplicación con la primera oportunidad que tengamos
    if (flow.appProtocol === 'Desconocido' && p['tcp.dstport'] !== null) {
      flow.appProtocol = inferAppProtocol(p, p['tcp.dstport']);
    }
  }

  return [...streamMap.values()].map(flow => {
    const totalPackets = flow.packets.length;
    const totalBytes   = flow.packets.reduce((s, p) => s + (p['frame.len'] || 0), 0);
    const duration     = flow.maxTime === -Infinity ? 0 : Math.max(0, flow.maxTime - flow.minTime);
    const avgPacketSize   = totalPackets > 0 ? totalBytes / totalPackets : 0;
    const bytesPerSecond  = duration > 0 ? totalBytes / duration : 0;
    const packetsPerSecond = duration > 0 ? totalPackets / duration : 0;

    return {
      protocol: 'TCP',
      srcIp:   flow.srcIp,
      srcPort: flow.srcPort,
      dstIp:   flow.dstIp,
      dstPort: flow.dstPort,
      totalPackets,
      totalBytes,
      duration,
      avgPacketSize,
      bytesPerSecond,
      packetsPerSecond,
      appProtocol: flow.appProtocol,
      hasRst:      flow.rstSeen,
      hasFin:      flow.finSeen,
      isComplete:  flow.synSeen && flow.synAckSeen && flow.ackAfterSynAck,
    };
  });
}

/**
 * Construye flujos UDP agrupando por tupla 5.
 * @param {Array} packets
 * @returns {Array} flows
 */
function buildUdpFlows(packets) {
  const udpPackets = packets.filter(p => p['udp.srcport'] !== null && p['ip.src']);
  const flowMap = new Map();

  for (const p of udpPackets) {
    const key = `${p['ip.src']}:${p['udp.srcport']}->${p['ip.dst']}:${p['udp.dstport']}`;
    if (!flowMap.has(key)) {
      flowMap.set(key, {
        protocol: 'UDP',
        srcIp:   p['ip.src'],
        srcPort: p['udp.srcport'],
        dstIp:   p['ip.dst'],
        dstPort: p['udp.dstport'],
        packets: [],
        minTime: Infinity,
        maxTime: -Infinity,
        appProtocol: inferAppProtocol(p, p['udp.dstport']),
      });
    }

    const flow = flowMap.get(key);
    flow.packets.push(p);

    const t = parseFloat(p['frame.time_relative']) || 0;
    if (t < flow.minTime) flow.minTime = t;
    if (t > flow.maxTime) flow.maxTime = t;
  }

  return [...flowMap.values()].map(flow => {
    const totalPackets    = flow.packets.length;
    const totalBytes      = flow.packets.reduce((s, p) => s + (p['frame.len'] || 0), 0);
    const duration        = flow.maxTime === -Infinity ? 0 : Math.max(0, flow.maxTime - flow.minTime);
    const avgPacketSize   = totalPackets > 0 ? totalBytes / totalPackets : 0;
    const bytesPerSecond  = duration > 0 ? totalBytes / duration : 0;
    const packetsPerSecond = duration > 0 ? totalPackets / duration : 0;

    return {
      protocol: 'UDP',
      srcIp:   flow.srcIp,
      srcPort: flow.srcPort,
      dstIp:   flow.dstIp,
      dstPort: flow.dstPort,
      totalPackets,
      totalBytes,
      duration,
      avgPacketSize,
      bytesPerSecond,
      packetsPerSecond,
      appProtocol: flow.appProtocol,
      hasRst:      false,
      hasFin:      false,
      isComplete:  true, // UDP no tiene handshake
    };
  });
}

/**
 * Punto de entrada: construye todos los flujos (TCP + UDP).
 * @param {Array} packets - paquetes de tsharkService
 * @returns {Array} Lista unificada de flujos enriquecidos
 */
function extractFlows(packets) {
  const tcpFlows = buildTcpFlows(packets);
  const udpFlows = buildUdpFlows(packets);
  return [...tcpFlows, ...udpFlows];
}

module.exports = { extractFlows };
