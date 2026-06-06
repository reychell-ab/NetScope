/**
 * services/aiSummaryService.js
 *
 * Orquesta la IA local de análisis de tráfico.
 * Recibe los paquetes crudos, construye flujos enriquecidos,
 * aplica K-Means y devuelve el resultado completo.
 *
 * Sin APIs externas. Sin API keys. 100% local.
 */

const { extractFlows } = require('./flowExtractor');
const { analyze }      = require('./localKMeans');

/**
 * Genera el informe de IA local.
 *
 * @param {{ tcpStats, udpStats, protocols, packets }} data
 *   - tcpStats, udpStats, protocols: estadísticas ya calculadas (para compatibilidad)
 *   - packets: array de paquetes crudos de tsharkService (necesario para K-Means)
 * @returns {Object} Resultado del análisis K-Means
 */
function generateSummary({ tcpStats, udpStats, protocols, packets = [] }) {
  console.log('🧠 Ejecutando IA local (K-Means)...');

  // Construir flujos enriquecidos
  const flows = extractFlows(packets);
  console.log(`   → ${flows.length} flujos construidos para clustering`);

  // Aplicar K-Means con k=3 clusters
  const result = analyze(flows, 3);
  console.log(`   → ${result.iterations} iteraciones, ${result.clusters.length} clusters`);

  return {
    ...result,
    source: 'local-kmeans',
    severity: result.anomalies.length > 3 ? 'warning' : 'normal',
  };
}

module.exports = { generateSummary };
