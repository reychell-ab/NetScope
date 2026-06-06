/**
 * services/tcpAnalyzer.js
 * Analiza los paquetes TCP para extraer estadísticas de sesiones,
 * handshakes, cierres y flujos más activos.
 *
 * Flags TCP relevantes (bits del campo tcp.flags):
 *   FIN = 0x001  (bit 0)
 *   SYN = 0x002  (bit 1)
 *   RST = 0x004  (bit 2)
 *   ACK = 0x010  (bit 4)
 *
 * Three-way handshake: SYN → SYN+ACK → ACK
 * - Paquete 1: flags & SYN y NO ACK  (0x002)
 * - Paquete 2: flags & SYN y ACK     (0x012)
 * - Paquete 3: flags & ACK y NO SYN  (0x010)
 */

const FLAG_FIN = 0x001;
const FLAG_SYN = 0x002;
const FLAG_RST = 0x004;
const FLAG_ACK = 0x010;

/**
 * Analiza todos los paquetes y extrae estadísticas TCP.
 * @param {Array} packets - Lista de paquetes parseados por tsharkService
 * @returns {Object} Estadísticas TCP
 */
function analyze(packets) {
  // Filtrar solo paquetes TCP (tienen puerto TCP origen definido)
  const tcpPackets = packets.filter((p) => p['tcp.srcport'] !== null);

  if (tcpPackets.length === 0) {
    return {
      totalSessions: 0,
      completedHandshakes: 0,
      incompleteConnections: 0,
      finCloses: 0,
      rstCloses: 0,
      topPorts: [],
      topFlows: [],
      totalTcpPackets: 0,
    };
  }

  // ── Agrupar por stream TCP (tcp.stream es el índice de flujo de Wireshark) ──
  const streams = new Map(); // streamId → { packets: [], hasSyn, hasSynAck, hasAck, hasFin, hasRst }

  for (const p of tcpPackets) {
    const streamId = p['tcp.stream'];
    if (streamId === null) continue;

    if (!streams.has(streamId)) {
      streams.set(streamId, {
        packets: [],
        synSeen: false,
        synAckSeen: false,
        ackAfterSynAck: false,
        finSeen: false,
        rstSeen: false,
        srcIp: p['ip.src'],
        dstIp: p['ip.dst'],
        srcPort: p['tcp.srcport'],
        dstPort: p['tcp.dstport'],
      });
    }

    const stream = streams.get(streamId);
    stream.packets.push(p);

    const flags = p['tcp.flagsInt'];

    // Detectar SYN puro (SYN sin ACK)
    if ((flags & FLAG_SYN) && !(flags & FLAG_ACK)) {
      stream.synSeen = true;
    }

    // Detectar SYN+ACK
    if ((flags & FLAG_SYN) && (flags & FLAG_ACK)) {
      stream.synAckSeen = true;
    }

    // Detectar ACK puro después de haber visto SYN+ACK (tercer paso del handshake)
    if (stream.synAckSeen && (flags & FLAG_ACK) && !(flags & FLAG_SYN)) {
      stream.ackAfterSynAck = true;
    }

    // Detectar FIN
    if (flags & FLAG_FIN) {
      stream.finSeen = true;
    }

    // Detectar RST
    if (flags & FLAG_RST) {
      stream.rstSeen = true;
    }
  }

  // ── Calcular métricas por stream ────────────────────────────────────────────
  let completedHandshakes = 0;
  let finCloses = 0;
  let rstCloses = 0;

  for (const [, stream] of streams) {
    if (stream.synSeen && stream.synAckSeen && stream.ackAfterSynAck) {
      completedHandshakes++;
    }
    if (stream.finSeen) finCloses++;
    if (stream.rstSeen) rstCloses++;
  }

  const totalSessions = streams.size;
  const incompleteConnections = totalSessions - completedHandshakes;

  // ── Puertos TCP más usados ───────────────────────────────────────────────────
  const portCount = new Map();

  for (const p of tcpPackets) {
    // Contamos el puerto de destino como "servicio al que se accede"
    const dport = p['tcp.dstport'];
    if (dport !== null) {
      portCount.set(dport, (portCount.get(dport) || 0) + 1);
    }
    const sport = p['tcp.srcport'];
    if (sport !== null) {
      portCount.set(sport, (portCount.get(sport) || 0) + 1);
    }
  }

  const topPorts = [...portCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([port, count]) => ({ port, count }));

  // ── Pares origen-destino más activos (flujos) ────────────────────────────────
  const flowCount = new Map();

  for (const p of tcpPackets) {
    if (!p['ip.src'] || !p['ip.dst'] || p['tcp.srcport'] === null || p['tcp.dstport'] === null) continue;

    // Normalizar el flujo en una sola dirección usando el stream ID o la combinación IP+puerto
    const flowKey = `${p['ip.src']}:${p['tcp.srcport']} → ${p['ip.dst']}:${p['tcp.dstport']}`;
    flowCount.set(flowKey, (flowCount.get(flowKey) || 0) + 1);
  }

  const topFlows = [...flowCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([flow, packets]) => {
      const [src, dst] = flow.split(' → ');
      return { src, dst, packets };
    });

  return {
    totalSessions,
    completedHandshakes,
    incompleteConnections: Math.max(0, incompleteConnections),
    finCloses,
    rstCloses,
    topPorts,
    topFlows,
    totalTcpPackets: tcpPackets.length,
  };
}

module.exports = { analyze };
