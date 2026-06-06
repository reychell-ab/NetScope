/**
 * services/tsharkService.js
 * Ejecuta tshark sobre el archivo .pcapng y devuelve los paquetes parseados.
 *
 * Campos extraídos por paquete (usando tshark -T fields):
 *  - frame.number        Número de trama
 *  - frame.time_relative Tiempo relativo desde el inicio de la captura
 *  - ip.src              IP origen
 *  - ip.dst              IP destino
 *  - _ws.col.Protocol    Protocolo detectado por Wireshark (DPI)
 *  - tcp.srcport         Puerto TCP origen
 *  - tcp.dstport         Puerto TCP destino
 *  - tcp.flags           Flags TCP en hexadecimal
 *  - tcp.stream          Índice de stream TCP (asignado por Wireshark)
 *  - udp.srcport         Puerto UDP origen
 *  - udp.dstport         Puerto UDP destino
 *  - frame.len           Longitud del frame en bytes
 *  - eth.dst             MAC destino (para detectar broadcast/multicast)
 */


const { execFile } = require('child_process');
const { promisify } = require('util');
const fs = require('fs');

const execFileAsync = promisify(execFile);

// Ruta de TShark.
// En Windows apunta al ejecutable de Wireshark.
// En Linux/Mac normalmente está en el PATH como 'tshark'.
// Puede sobreescribirse con la variable de entorno TSHARK_PATH.
const TSHARK_PATH =
  process.env.TSHARK_PATH || 'C:\\Program Files\\Wireshark\\tshark.exe';

/**
 * Verifica que tshark esté instalado en el sistema.
 * Lanza un error descriptivo si no se encuentra.
 */
async function checkTshark() {
  try {
    if (!fs.existsSync(TSHARK_PATH)) {
      throw new Error(`No existe el archivo: ${TSHARK_PATH}`);
    }
    await execFileAsync(TSHARK_PATH, ['--version']);
  } catch (err) {
    throw new Error(
      'tshark no se pudo ejecutar. Verifica que Wireshark/TShark esté instalado. ' +
      `Ruta usada: ${TSHARK_PATH}. Error: ${err.message}`
    );
  }
}

/**
 * Extrae todos los paquetes del archivo usando tshark y los convierte
 * en un array de objetos estructurados.
 *
 * @param {string} filePath - Ruta absoluta al archivo .pcapng/.pcap
 * @returns {{ packets: Array, totalPackets: number, captureDuration: number }}
 */
async function extractRawData(filePath) {
  await checkTshark();

  // Campos a extraer de cada paquete
  const fields = [
    'frame.number',
    'frame.time_relative',
    'ip.src',
    'ip.dst',
    '_ws.col.Protocol',
    'tcp.srcport',
    'tcp.dstport',
    'tcp.flags',
    'tcp.stream',
    'udp.srcport',
    'udp.dstport',
    'frame.len',
    'eth.dst',
  ];

  // Construir argumentos para tshark
  const args = [
    '-r', filePath,       // leer archivo
    '-T', 'fields',       // salida por campos
    '-E', 'separator=|',  // separador de campos
    '-E', 'header=y',     // incluir encabezado
    '-E', 'occurrence=f', // solo primera ocurrencia de cada campo
  ];

  fields.forEach((f) => args.push('-e', f));

  let stdout = '';

  try {
    const result = await execFileAsync(TSHARK_PATH, args, {
      maxBuffer: 200 * 1024 * 1024, // 200 MB buffer
      timeout: 120000,              // 2 minutos timeout
    });
    stdout = result.stdout;
  } catch (err) {
    throw new Error(`Error al ejecutar tshark: ${err.message}`);
  }

  const lines = stdout.split('\n').filter(Boolean);

  if (lines.length < 2) {
    throw new Error('El archivo no contiene paquetes legibles o está vacío.');
  }

  // Primera línea: encabezados
  const headers = lines[0].split('|');
  const packets = [];
  let maxTime = 0;

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split('|');
    if (values.length !== headers.length) continue;

    const packet = {};
    headers.forEach((h, idx) => {
      packet[h.trim()] = values[idx]?.trim() ?? '';
    });

    // Parsear campos numéricos
    packet['frame.number'] = parseInt(packet['frame.number']) || 0;
    packet['frame.len']    = parseInt(packet['frame.len'])    || 0;

    packet['tcp.srcport'] = packet['tcp.srcport'] ? parseInt(packet['tcp.srcport']) : null;
    packet['tcp.dstport'] = packet['tcp.dstport'] ? parseInt(packet['tcp.dstport']) : null;
    packet['tcp.stream']  = packet['tcp.stream'] !== '' ? parseInt(packet['tcp.stream']) : null;
    packet['udp.srcport'] = packet['udp.srcport'] ? parseInt(packet['udp.srcport']) : null;
    packet['udp.dstport'] = packet['udp.dstport'] ? parseInt(packet['udp.dstport']) : null;

    // Convertir flags TCP de hex a entero para comparaciones de bits
    if (packet['tcp.flags']) {
      packet['tcp.flagsInt'] = parseInt(packet['tcp.flags'], 16);
    } else {
      packet['tcp.flagsInt'] = 0;
    }

    const t = parseFloat(packet['frame.time_relative']) || 0;
    if (t > maxTime) maxTime = t;

    packets.push(packet);
  }

  return {
    packets,
    totalPackets: packets.length,
    captureDuration: parseFloat(maxTime.toFixed(4)),
  };
}

module.exports = { extractRawData };
