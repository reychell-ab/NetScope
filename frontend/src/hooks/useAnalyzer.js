/**
 * hooks/useAnalyzer.js
 * Custom hook que encapsula la lógica de llamada al API de análisis.
 */

import { useState } from 'react';

export function useAnalyzer() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState('');

  async function analyze(file) {
    if (!file) {
      setError('Por favor selecciona un archivo .pcapng o .pcap.');
      return;
    }

    setLoading(true);
    setError(null);
    setReport(null);

    const progressMessages = [
      '📡 Leyendo paquetes con tshark...',
      '🔍 Analizando sesiones TCP...',
      '📦 Procesando datagramas UDP...',
      '🏷️  Clasificando protocolos de aplicación...',
      '🧠 Generando resumen con IA...',
    ];

    let msgIndex = 0;
    setProgress(progressMessages[0]);

    const interval = setInterval(() => {
      msgIndex = (msgIndex + 1) % progressMessages.length;
      setProgress(progressMessages[msgIndex]);
    }, 1800);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Error al procesar el archivo.');
      }

      setReport(data.report);
    } catch (err) {
      setError(err.message || 'Error de conexión con el servidor.');
    } finally {
      clearInterval(interval);
      setLoading(false);
      setProgress('');
    }
  }

  function reset() {
    setReport(null);
    setError(null);
    setLoading(false);
    setProgress('');
  }

  return { report, loading, error, progress, analyze, reset };
}
