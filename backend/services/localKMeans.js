/**
 * services/localKMeans.js
 *
 * Motor de clustering K-Means implementado en JavaScript puro.
 * Sin dependencias externas. Funciona 100% local en el backend.
 *
 * Algoritmo:
 *  1. Seleccionar K centroides iniciales con K-Means++ (mejor convergencia)
 *  2. Asignar cada punto al centroide más cercano (distancia Euclidiana)
 *  3. Recalcular centroides como media de los puntos asignados
 *  4. Repetir hasta convergencia o maxIter iteraciones
 *
 * Referencia: MacQueen, J. (1967). "Some Methods for classification and
 * Analysis of Multivariate Observations". Proceedings of 5th Berkeley
 * Symposium on Mathematical Statistics and Probability.
 */

// ── Utilidades matemáticas ────────────────────────────────────────────────────

/** Distancia Euclidiana entre dos vectores de igual dimensión. */
function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/** Media aritmética de un array de números. */
function mean(arr) {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

// ── Normalización Min-Max ─────────────────────────────────────────────────────

/**
 * Normaliza una matriz de vectores (rows × cols) al rango [0, 1] por columna.
 * Columnas constantes se dejan en 0 para evitar división por cero.
 *
 * @param {number[][]} matrix
 * @returns {{ normalized: number[][], mins: number[], maxs: number[] }}
 */
function minMaxNormalize(matrix) {
  if (matrix.length === 0) return { normalized: [], mins: [], maxs: [] };
  const cols = matrix[0].length;
  const mins = new Array(cols).fill(Infinity);
  const maxs = new Array(cols).fill(-Infinity);

  for (const row of matrix) {
    for (let c = 0; c < cols; c++) {
      if (row[c] < mins[c]) mins[c] = row[c];
      if (row[c] > maxs[c]) maxs[c] = row[c];
    }
  }

  const normalized = matrix.map(row =>
    row.map((v, c) => {
      const range = maxs[c] - mins[c];
      return range === 0 ? 0 : (v - mins[c]) / range;
    })
  );

  return { normalized, mins, maxs };
}

// ── Inicialización K-Means++ ──────────────────────────────────────────────────

/**
 * Selecciona K centroides iniciales usando K-Means++.
 * El primer centroide es aleatorio; los siguientes se eligen con probabilidad
 * proporcional al cuadrado de la distancia al centroide más cercano ya elegido.
 * Esto reduce significativamente el riesgo de mala convergencia.
 *
 * @param {number[][]} points
 * @param {number} k
 * @param {Function} rng - Generador de números aleatorios [0,1)
 * @returns {number[][]} K centroides iniciales
 */
function kMeansPlusPlus(points, k, rng) {
  const centroids = [];

  // Primer centroide: aleatorio
  const firstIdx = Math.floor(rng() * points.length);
  centroids.push([...points[firstIdx]]);

  for (let ci = 1; ci < k; ci++) {
    // Calcular D²(x) = distancia² al centroide más cercano para cada punto
    const distances = points.map(p => {
      const minDist = Math.min(...centroids.map(c => euclideanDistance(p, c)));
      return minDist * minDist;
    });

    const totalD2 = distances.reduce((s, d) => s + d, 0);
    let threshold = rng() * totalD2;

    let chosen = points.length - 1;
    for (let i = 0; i < distances.length; i++) {
      threshold -= distances[i];
      if (threshold <= 0) { chosen = i; break; }
    }
    centroids.push([...points[chosen]]);
  }

  return centroids;
}

// ── Algoritmo K-Means ─────────────────────────────────────────────────────────

/**
 * Ejecuta K-Means sobre una lista de vectores numéricos.
 *
 * @param {number[][]} points   - Vectores normalizados
 * @param {number}     k        - Número de clusters
 * @param {number}     maxIter  - Máximo de iteraciones (default 100)
 * @param {number}     seed     - Semilla para reproducibilidad (default 42)
 * @returns {{ labels: number[], centroids: number[][], iterations: number }}
 */
function kmeans(points, k, maxIter = 100, seed = 42) {
  if (points.length === 0) return { labels: [], centroids: [], iterations: 0 };
  if (points.length <= k) {
    // Si hay menos puntos que clusters, asignar uno por uno
    return {
      labels: points.map((_, i) => i % k),
      centroids: points.slice(0, k),
      iterations: 0,
    };
  }

  // RNG determinista basado en semilla (LCG)
  let s = seed;
  const rng = () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };

  // Inicializar centroides con K-Means++
  let centroids = kMeansPlusPlus(points, k, rng);
  let labels = new Array(points.length).fill(0);
  let iter = 0;

  for (iter = 0; iter < maxIter; iter++) {
    // ── Paso E: asignar cada punto al centroide más cercano ──────────────
    const newLabels = points.map(p => {
      let minDist = Infinity;
      let best = 0;
      for (let ci = 0; ci < centroids.length; ci++) {
        const d = euclideanDistance(p, centroids[ci]);
        if (d < minDist) { minDist = d; best = ci; }
      }
      return best;
    });

    // ── Verificar convergencia ────────────────────────────────────────────
    const converged = newLabels.every((l, i) => l === labels[i]);
    labels = newLabels;
    if (converged) break;

    // ── Paso M: recalcular centroides como media de los asignados ────────
    const dims = points[0].length;
    const newCentroids = Array.from({ length: k }, () => new Array(dims).fill(0));
    const counts = new Array(k).fill(0);

    for (let i = 0; i < points.length; i++) {
      const ci = labels[i];
      counts[ci]++;
      for (let d = 0; d < dims; d++) {
        newCentroids[ci][d] += points[i][d];
      }
    }

    for (let ci = 0; ci < k; ci++) {
      if (counts[ci] > 0) {
        for (let d = 0; d < dims; d++) {
          newCentroids[ci][d] /= counts[ci];
        }
      } else {
        // Cluster vacío: reinicializar con punto aleatorio
        newCentroids[ci] = [...points[Math.floor(rng() * points.length)]];
      }
    }

    centroids = newCentroids;
  }

  return { labels, centroids, iterations: iter };
}

// ── Extracción de características de flujos ───────────────────────────────────

/**
 * Mapa de protocolos de aplicación a código numérico para K-Means.
 * Protocolos similares reciben valores cercanos.
 */
const PROTO_ENCODE = {
  'DNS':         1,
  'DHCP':        2,
  'NTP':         3,
  'HTTP':        4,
  'HTTPS':       5,
  'FTP':         6,
  'SSH':         7,
  'SMTP':        8,
  'RDP':         9,
  'SMB':        10,
  'Telnet':     11,
  'SNMP':       12,
  'LDAP':       13,
  'MySQL':      14,
  'PostgreSQL': 15,
  'Redis':      16,
  'MongoDB':    17,
  'Desconocido': 0,
};

/**
 * Convierte un flujo en un vector numérico de 8 dimensiones:
 *  [0] totalPackets
 *  [1] totalBytes
 *  [2] duration
 *  [3] avgPacketSize
 *  [4] bytesPerSecond
 *  [5] packetsPerSecond
 *  [6] dstPort  (número de puerto destino)
 *  [7] protocolEncoded  (ver PROTO_ENCODE)
 *
 * @param {Object} flow
 * @returns {number[]}
 */
function flowToVector(flow) {
  return [
    flow.totalPackets    || 0,
    flow.totalBytes      || 0,
    flow.duration        || 0,
    flow.avgPacketSize   || 0,
    flow.bytesPerSecond  || 0,
    flow.packetsPerSecond || 0,
    flow.dstPort         || 0,
    PROTO_ENCODE[flow.appProtocol] || 0,
  ];
}

// ── Análisis de clusters ──────────────────────────────────────────────────────

/**
 * Calcula el "tamaño" promedio de un cluster a partir del promedio
 * de bytes por flujo. Usado para etiquetar los clusters semánticamente.
 */
function clusterLabel(avgBytes) {
  if (avgBytes < 2000)   return 'liviano';
  if (avgBytes < 50000)  return 'medio';
  return 'pesado';
}

/**
 * Retorna el protocolo más frecuente en una lista de flujos.
 */
function dominantProtocol(flows) {
  const counts = {};
  for (const f of flows) {
    counts[f.appProtocol] = (counts[f.appProtocol] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Desconocido';
}

// ── Detección de anomalías ────────────────────────────────────────────────────

/**
 * Detecta flujos anómalos usando umbrales estadísticos.
 * Para cada métrica calcula la media y desviación estándar;
 * un flujo es anómalo si supera media + 2*std en alguna métrica clave.
 *
 * @param {Array} flows
 * @returns {Array} Lista de anomalías [{flowIndex, type, description}]
 */
function detectAnomalies(flows) {
  if (flows.length === 0) return [];

  const anomalies = [];

  // Calcular estadísticas de referencia
  const pkts  = flows.map(f => f.totalPackets);
  const bytes = flows.map(f => f.totalBytes);
  const bps   = flows.map(f => f.bytesPerSecond);
  const pps   = flows.map(f => f.packetsPerSecond);

  const stddev = arr => {
    const m = mean(arr);
    return Math.sqrt(mean(arr.map(v => (v - m) ** 2)));
  };

  const thresholds = {
    packets:  mean(pkts)  + 2 * stddev(pkts),
    bytes:    mean(bytes) + 2 * stddev(bytes),
    bps:      mean(bps)   + 2 * stddev(bps),
    pps:      mean(pps)   + 2 * stddev(pps),
  };

  // Conteo de datagramas UDP por puerto destino
  const udpPortCount = {};
  for (const f of flows) {
    if (f.protocol === 'UDP') {
      udpPortCount[f.dstPort] = (udpPortCount[f.dstPort] || 0) + f.totalPackets;
    }
  }
  const maxUdpPortPkts = Math.max(...Object.values(udpPortCount), 0);

  for (let i = 0; i < flows.length; i++) {
    const f = flows[i];

    if (f.totalPackets > thresholds.packets) {
      anomalies.push({
        index: i,
        type: 'alto_volumen_paquetes',
        description: `Flujo ${f.protocol} ${f.srcIp}:${f.srcPort} → ${f.dstIp}:${f.dstPort} con ${f.totalPackets} paquetes (muy por encima del promedio).`,
      });
    }

    if (f.totalBytes > thresholds.bytes) {
      anomalies.push({
        index: i,
        type: 'alto_volumen_bytes',
        description: `Flujo ${f.protocol} ${f.srcIp} → ${f.dstIp}:${f.dstPort} transfirió ${(f.totalBytes / 1024).toFixed(1)} KB (volumen inusualmente alto).`,
      });
    }

    if (f.packetsPerSecond > thresholds.pps && f.packetsPerSecond > 50) {
      anomalies.push({
        index: i,
        type: 'alta_frecuencia',
        description: `Flujo ${f.protocol} ${f.dstIp}:${f.dstPort} con ${f.packetsPerSecond.toFixed(1)} paquetes/seg (tasa muy elevada, posible escaneo o flood).`,
      });
    }

    if (f.protocol === 'TCP' && f.hasRst) {
      anomalies.push({
        index: i,
        type: 'cierre_rst',
        description: `Conexión TCP ${f.srcIp}:${f.srcPort} → ${f.dstIp}:${f.dstPort} cerrada abruptamente con RST.`,
      });
    }

    if (f.protocol === 'TCP' && !f.isComplete && !f.hasRst && !f.hasFin) {
      anomalies.push({
        index: i,
        type: 'conexion_incompleta',
        description: `Sesión TCP ${f.srcIp}:${f.srcPort} → ${f.dstIp}:${f.dstPort} sin handshake completo (posible captura parcial o intento fallido).`,
      });
    }

    // Puerto destino poco común (>1023 y no en protocolos conocidos)
    if (f.dstPort > 1023 && f.appProtocol === 'Desconocido' && f.totalPackets > 10) {
      anomalies.push({
        index: i,
        type: 'puerto_desconocido',
        description: `Flujo ${f.protocol} hacia puerto poco común ${f.dstPort} con ${f.totalPackets} paquetes y protocolo no identificado.`,
      });
    }
  }

  // Limitar a las 15 anomalías más relevantes para no saturar el reporte
  return anomalies.slice(0, 15);
}

// ── Punto de entrada principal ────────────────────────────────────────────────

/**
 * Ejecuta el análisis K-Means completo sobre la lista de flujos.
 *
 * @param {Array}  flows  - Flujos de flowExtractor.js
 * @param {number} k      - Número de clusters (default 3)
 * @returns {Object} Resultado completo del análisis de IA
 */
function analyze(flows, k = 3) {
  if (flows.length === 0) {
    return {
      k,
      totalFlows: 0,
      clusters: [],
      anomalies: [],
      narrative: ['⚠️ No se encontraron flujos suficientes para realizar el análisis de clustering.'],
      iterations: 0,
      method: 'K-Means (K-Means++ init)',
    };
  }

  // ── 1. Construir vectores y normalizar ────────────────────────────────────
  const rawVectors = flows.map(flowToVector);
  const { normalized } = minMaxNormalize(rawVectors);

  // ── 2. Ajustar K si hay menos flujos que clusters ─────────────────────────
  const effectiveK = Math.min(k, flows.length);

  // ── 3. Ejecutar K-Means ───────────────────────────────────────────────────
  const { labels, centroids, iterations } = kmeans(normalized, effectiveK);

  // ── 4. Construir descripción de cada cluster ──────────────────────────────
  const clusterFlows = Array.from({ length: effectiveK }, () => []);
  flows.forEach((f, i) => clusterFlows[labels[i]].push(f));

  // Ordenar clusters de menor a mayor volumen (bytes promedio)
  const clusterStats = clusterFlows.map((cFlows, ci) => {
    const avgBytes  = cFlows.length > 0 ? mean(cFlows.map(f => f.totalBytes)) : 0;
    const avgPkts   = cFlows.length > 0 ? mean(cFlows.map(f => f.totalPackets)) : 0;
    const avgBps    = cFlows.length > 0 ? mean(cFlows.map(f => f.bytesPerSecond)) : 0;
    const tcpCount  = cFlows.filter(f => f.protocol === 'TCP').length;
    const udpCount  = cFlows.filter(f => f.protocol === 'UDP').length;
    const domProto  = dominantProtocol(cFlows);
    const label     = clusterLabel(avgBytes);

    // Top 3 protocolos de aplicación
    const protoCounts = {};
    for (const f of cFlows) {
      protoCounts[f.appProtocol] = (protoCounts[f.appProtocol] || 0) + 1;
    }
    const topProtocols = Object.entries(protoCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, count]) => ({ name, count }));

    return {
      clusterId:       ci,
      label,
      flowCount:       cFlows.length,
      tcpFlows:        tcpCount,
      udpFlows:        udpCount,
      avgBytes:        Math.round(avgBytes),
      avgPackets:      Math.round(avgPkts),
      avgBytesPerSec:  Math.round(avgBps),
      dominantProtocol: domProto,
      topProtocols,
      centroid:        centroids[ci],
    };
  });

  // Ordenar: cluster 0 = más liviano, cluster N-1 = más pesado
  clusterStats.sort((a, b) => a.avgBytes - b.avgBytes);
  // Reasignar IDs consecutivos tras ordenar
  clusterStats.forEach((c, i) => { c.clusterId = i; });

  // ── 5. Detectar anomalías ─────────────────────────────────────────────────
  const anomalies = detectAnomalies(flows);

  // ── 6. Generar narrativa local con plantillas ─────────────────────────────
  const narrative = generateNarrative(flows, clusterStats, anomalies, iterations, effectiveK);

  return {
    k: effectiveK,
    totalFlows: flows.length,
    clusters: clusterStats,
    anomalies,
    narrative,
    iterations,
    method: 'K-Means con inicialización K-Means++ y normalización Min-Max',
  };
}

// ── Generador de narrativa local ──────────────────────────────────────────────

/**
 * Construye el informe narrativo en español usando plantillas de texto.
 * No usa ningún LLM externo.
 *
 * @param {Array} flows
 * @param {Array} clusters
 * @param {Array} anomalies
 * @param {number} iterations
 * @param {number} k
 * @returns {string[]} Array de párrafos del informe
 */
function generateNarrative(flows, clusters, anomalies, iterations, k) {
  const lines = [];
  const tcpTotal = flows.filter(f => f.protocol === 'TCP').length;
  const udpTotal = flows.filter(f => f.protocol === 'UDP').length;
  const totalBytes = flows.reduce((s, f) => s + f.totalBytes, 0);

  // ── Resumen general ───────────────────────────────────────────────────────
  lines.push(
    `📊 **Resumen general:** La IA local analizó ${flows.length} flujos de red en total ` +
    `(${tcpTotal} TCP y ${udpTotal} UDP), con un volumen acumulado de ` +
    `${(totalBytes / 1024).toFixed(1)} KB transferidos. ` +
    `El algoritmo K-Means convergió en ${iterations} iteración(es).`
  );

  // ── Clusters ──────────────────────────────────────────────────────────────
  lines.push(`\n🔵 **Clusters encontrados (K = ${k}):**`);

  const clusterDescriptions = ['liviano', 'medio', 'pesado'];
  const clusterEmoji = ['🟢', '🟡', '🔴'];
  const clusterInterpretations = [
    'Flujos de corta duración o bajo volumen, típicos de consultas DNS, pings, o conexiones breves.',
    'Flujos de tamaño moderado, asociados a navegación web, transferencias ligeras o comunicación interactiva.',
    'Flujos de alto volumen o larga duración, característicos de descargas, streaming, sesiones HTTPS persistentes o transferencias de datos.',
  ];

  clusters.forEach((cluster, idx) => {
    const emoji = clusterEmoji[idx] || '⚪';
    const interp = clusterInterpretations[idx] || 'Flujos con características mixtas.';
    const protos = cluster.topProtocols.map(p => `${p.name} (${p.count})`).join(', ');

    lines.push(
      `  ${emoji} **Cluster ${idx + 1} — Tráfico ${cluster.label}:** ` +
      `${cluster.flowCount} flujo(s) · Prom. ${(cluster.avgBytes / 1024).toFixed(1)} KB/flujo · ` +
      `Protocolo dominante: ${cluster.dominantProtocol}. ` +
      `Protocolos: ${protos || 'N/A'}. ${interp}`
    );
  });

  // ── Protocolos más frecuentes ─────────────────────────────────────────────
  const protoCounts = {};
  for (const f of flows) {
    protoCounts[f.appProtocol] = (protoCounts[f.appProtocol] || 0) + 1;
  }
  const topProtos = Object.entries(protoCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  lines.push(
    `\n🏷️  **Protocolos de aplicación más frecuentes:** ` +
    topProtos.map(([n, c]) => `${n} (${c} flujos)`).join(', ') + '.'
  );

  // ── Anomalías ─────────────────────────────────────────────────────────────
  if (anomalies.length === 0) {
    lines.push(`\n✅ **Anomalías:** No se detectaron patrones inusuales en los flujos analizados.`);
  } else {
    const types = [...new Set(anomalies.map(a => a.type))];
    const typeLabels = {
      alto_volumen_paquetes: 'flujos con alto volumen de paquetes',
      alto_volumen_bytes: 'flujos con alto volumen de bytes',
      alta_frecuencia: 'flujos con alta tasa de transmisión',
      cierre_rst: 'cierres TCP abruptos por RST',
      conexion_incompleta: 'conexiones TCP incompletas',
      puerto_desconocido: 'flujos hacia puertos desconocidos',
    };
    const typeDesc = types.map(t => typeLabels[t] || t).join(', ');
    lines.push(
      `\n⚠️  **Anomalías detectadas (${anomalies.length}):** Se identificaron ${typeDesc}. ` +
      `Estos patrones pueden indicar escaneo de puertos, tráfico interrumpido, ` +
      `conexiones rechazadas o aplicaciones no identificadas.`
    );
  }

  // ── Interpretación del tráfico dominante ─────────────────────────────────
  const heaviestCluster = [...clusters].sort((a, b) => b.avgBytes - a.avgBytes)[0];
  if (heaviestCluster) {
    const domProto = heaviestCluster.dominantProtocol;
    const interpretations = {
      'HTTPS': 'comunicaciones web cifradas, navegación o APIs seguras',
      'HTTP':  'tráfico web sin cifrar; se recomienda migrar a HTTPS',
      'DNS':   'alta actividad de resolución de nombres de dominio',
      'SSH':   'acceso remoto seguro a servidores',
      'FTP':   'transferencia de archivos sin cifrado',
      'RDP':   'escritorio remoto de Windows',
      'SMB':   'compartición de archivos en red local',
      'NTP':   'sincronización de tiempo en la red',
      'DHCP':  'asignación dinámica de direcciones IP',
    };
    const interp = interpretations[domProto] || 'actividad de red diversa o no identificada';
    lines.push(
      `\n📡 **Tráfico dominante:** El cluster de mayor volumen está asociado principalmente a ` +
      `${domProto}, lo cual sugiere ${interp}.`
    );
  }

  // ── Limitaciones de la IA ─────────────────────────────────────────────────
  lines.push(
    `\n🔬 **Limitaciones de la IA local:** El análisis K-Means agrupa flujos por similitud ` +
    `estadística, pero no puede inspeccionar el contenido de los paquetes (payload). ` +
    `Los protocolos cifrados como HTTPS se identifican solo por puerto, no por contenido. ` +
    `Las anomalías se detectan estadísticamente (media ± 2σ), por lo que capturas ` +
    `muy cortas o con pocos flujos pueden producir resultados menos precisos.`
  );

  return lines;
}

module.exports = { analyze, flowToVector, minMaxNormalize, kmeans };
