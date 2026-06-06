/**
 * services/udpAnalyzer.js
 * Analiza los paquetes UDP para extraer datagramas, flujos, puertos más usados
 * y detectar tráfico multicast/broadcast.
 *
 * En UDP no existe sesión como tal (es sin conexión), pero podemos agrupar
 * datagramas por el par IP:puerto origen → IP:puerto destino para identificar
 * "flujos" o "conversaciones UDP".
 *
 * Rangos de direcciones especiales:
 *  - Broadcast IPv4: 255.255.255.255 o IP terminada en .255
 *  - Multicast IPv4: 224.0.0.0 – 239.255.255.255
 *  - Broadcast Ethernet: ff:ff:ff:ff:ff:ff
 *  - Multicast Ethernet: comienza con 01:
 */

/**
 * Verifica si una dirección IP es multicast (224.0.0.0/4).
 * @param {string} ip
 * @returns {boolean}
 */
function isMulticast(ip) {
  if (!ip) return false;
  const first = parseInt(ip.split('.')[0]);
  return first >= 224 && first <= 239;
}

/**
 * Verifica si una dirección IP es broadcast.
 * Considera 255.255.255.255 y cualquier IP que termine en .255.
 * @param {string} ip
 * @returns {boolean}
 */
function isBroadcast(ip) {
  if (!ip) return false;
  if (ip === '255.255.255.255') return true;
  const parts = ip.split('.');
  return parts.length === 4 && parts[3] === '255';
}

/**
 * Verifica si la MAC destino es broadcast o multicast Ethernet.
 * @param {string} mac
 * @returns {{ broadcast: boolean, multicast: boolean }}
 */
function checkEthDst(mac) {
  if (!mac) return { broadcast: false, multicast: false };
  const lower = mac.toLowerCase();
  if (lower === 'ff:ff:ff:ff:ff:ff') return { broadcast: true, multicast: false };
  // Multicast Ethernet: primer octeto con bit LSB = 1
  const firstOctet = parseInt(lower.split(':')[0], 16);
  if (!isNaN(firstOctet) && firstOctet & 0x01) return { broadcast: false, multicast: true };
  return { broadcast: false, multicast: false };
}

/**
 * Analiza todos los paquetes y extrae estadísticas UDP.
 * @param {Array} packets - Lista de paquetes parseados por tsharkService
 * @returns {Object} Estadísticas UDP
 */
function analyze(packets) {
  // Filtrar solo paquetes UDP
  const udpPackets = packets.filter((p) => p['udp.srcport'] !== null);

  if (udpPackets.length === 0) {
    return {
      totalDatagrams: 0,
      totalFlows: 0,
      topFlows: [],
      topPorts: [],
      multicastCount: 0,
      broadcastCount: 0,
      specialTraffic: [],
    };
  }

  // ── Agrupar flujos UDP ───────────────────────────────────────────────────────
  const flowMap = new Map(); // "srcIP:srcPort → dstIP:dstPort" → count

  let multicastCount = 0;
  let broadcastCount = 0;
  const specialSet = new Set();

  for (const p of udpPackets) {
    const srcIp = p['ip.src'] || '';
    const dstIp = p['ip.dst'] || '';
    const srcPort = p['udp.srcport'];
    const dstPort = p['udp.dstport'];

    // Detectar tráfico especial
    if (isMulticast(dstIp)) {
      multicastCount++;
      specialSet.add(`Multicast ${dstIp}`);
    }
    if (isBroadcast(dstIp)) {
      broadcastCount++;
      specialSet.add(`Broadcast ${dstIp}`);
    }

    const { broadcast: ethBcast, multicast: ethMcast } = checkEthDst(p['eth.dst']);
    if (ethBcast) {
      broadcastCount++;
      specialSet.add('Broadcast Ethernet (ff:ff:ff:ff:ff:ff)');
    }
    if (ethMcast) {
      multicastCount++;
    }

    if (!srcIp || !dstIp || srcPort === null || dstPort === null) continue;

    const flowKey = `${srcIp}:${srcPort} → ${dstIp}:${dstPort}`;
    flowMap.set(flowKey, (flowMap.get(flowKey) || 0) + 1);
  }

  // ── Puertos UDP más usados ────────────────────────────────────────────────────
  const portCount = new Map();

  for (const p of udpPackets) {
    if (p['udp.dstport'] !== null) {
      portCount.set(p['udp.dstport'], (portCount.get(p['udp.dstport']) || 0) + 1);
    }
    if (p['udp.srcport'] !== null) {
      portCount.set(p['udp.srcport'], (portCount.get(p['udp.srcport']) || 0) + 1);
    }
  }

  const topPorts = [...portCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([port, count]) => ({ port, count }));

  // ── Top flujos UDP ────────────────────────────────────────────────────────────
  const topFlows = [...flowMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([flow, datagrams]) => {
      const [src, dst] = flow.split(' → ');
      return { src, dst, datagrams };
    });

  return {
    totalDatagrams: udpPackets.length,
    totalFlows: flowMap.size,
    topFlows,
    topPorts,
    multicastCount,
    broadcastCount,
    specialTraffic: [...specialSet],
  };
}

module.exports = { analyze };
