/**
 * App.jsx
 * Componente raíz de la aplicación NetScope.
 * Dos pestañas: Analizador de capturas | Asistente de captura (IA)
 */
import { useState } from "react";

import FileUploader from "./components/FileUploader";
import LoadingScreen from "./components/LoadingScreen";
import ReportView from "./components/ReportView";
import CaptureAssistant from "./components/CaptureAssistant";
import { useAnalyzer } from "./hooks/useAnalyzer";

export default function App() {
    const [activeTab, setActiveTab] = useState("analyzer");
  const { report, loading, error, progress, analyze, reset } = useAnalyzer();

  return (
    <div style={styles.root}>
      <div style={styles.scanLine} />

      <div style={styles.container}>

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <header style={styles.header}>
          <div style={styles.headerInner}>
            <div style={styles.logoRow}>
              <div style={styles.logoIcon}>
                <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="14" stroke="var(--accent-cyan)" strokeWidth="1.5" opacity="0.4" />
                  <circle cx="16" cy="16" r="9" stroke="var(--accent-cyan)" strokeWidth="1.5" opacity="0.6" />
                  <circle cx="16" cy="16" r="4" fill="var(--accent-cyan)" opacity="0.9" />
                  <line x1="16" y1="2" x2="16" y2="8" stroke="var(--accent-cyan)" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="16" y1="24" x2="16" y2="30" stroke="var(--accent-cyan)" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="2" y1="16" x2="8" y2="16" stroke="var(--accent-cyan)" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="24" y1="16" x2="30" y2="16" stroke="var(--accent-cyan)" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h1 style={styles.appTitle}>NetScope</h1>
                <p style={styles.appSubtitle}>Analizador de Tráfico de Red — Capa de Transporte</p>
              </div>
            </div>
            <div style={styles.badges}>
              <span className="tag tag-cyan">TCP / UDP</span>
              <span className="tag tag-green">OSI L4</span>
              <span className="tag tag-amber">.pcapng</span>
            </div>
          </div>
          <p style={styles.description}>
            Sube un archivo de captura para analizar sesiones TCP, datagramas UDP y protocolos de aplicación.
            Usa el asistente de IA para aprender cómo capturar tráfico correctamente.
          </p>
        </header>

        {/* ── Separador ──────────────────────────────────────────────────── */}
        <div style={styles.divider} />

        {/* ── Pestañas ───────────────────────────────────────────────────── */}
        <div style={styles.tabs}>
          <button
            style={{ ...styles.tab, ...(activeTab === 'analyzer' ? styles.tabActiveCyan : {}) }}
            onClick={() => setActiveTab('analyzer')}
          >
            📂 Analizador de Capturas
          </button>
          <button
            style={{ ...styles.tab, ...(activeTab === 'assistant' ? styles.tabActiveGreen : {}) }}
            onClick={() => setActiveTab('assistant')}
          >
            🤖 Asistente de Captura
          </button>
        </div>

        {/* ── Contenido principal ────────────────────────────────────────── */}
        <main style={styles.main}>

          {/* ── PESTAÑA: Asistente IA ───────────────────────────────────── */}
          {activeTab === 'assistant' && (
            <div className="animate-fade-in">
              <p style={styles.tabDescription}>
                Pregúntale al asistente cómo capturar tráfico TCP, UDP, DNS, HTTPS u otros protocolos
                con Wireshark o tcpdump. <strong>No envía datos de tu captura</strong> — solo responde
                preguntas sobre técnicas de captura.
              </p>
              <CaptureAssistant />
            </div>
          )}

          {/* ── PESTAÑA: Analizador ─────────────────────────────────────── */}
          {activeTab === 'analyzer' && (
            <>
              {/* Sin reporte: uploader */}
              {!report && !loading && (
                <div style={styles.uploaderWrapper} className="animate-fade-in">
                  <div style={styles.uploaderCard}>
                    <div style={styles.uploaderHeader}>
                      <div style={styles.uploaderTitle}>Seleccionar captura</div>
                      <div style={styles.uploaderSub}>
                        Formatos soportados: <code style={styles.code}>.pcap</code> y <code style={styles.code}>.pcapng</code>
                      </div>
                    </div>

                    <FileUploader onAnalyze={analyze} loading={loading} />

                    <div style={styles.howto}>
                      <div style={styles.howtoTitle}>¿Cómo se usa?</div>
                      <div style={styles.howtoSteps}>
                        {[
                          ['1', 'Captura tráfico con Wireshark o tcpdump y guarda el archivo .pcapng'],
                          ['2', 'Arrastra el archivo a la zona de carga o haz clic para seleccionarlo'],
                          ['3', 'Presiona "Analizar captura" y espera el reporte'],
                        ].map(([n, text]) => (
                          <div key={n} style={styles.howtoStep}>
                            <span style={styles.howtoNum}>{n}</span>
                            <span style={styles.howtoText}>{text}</span>
                          </div>
                        ))}
                      </div>

                      {/* Atajo al asistente */}
                      <div style={styles.assistantHint}>
                        <span>¿No sabes cómo capturar tráfico?</span>
                        <button
                          style={styles.hintBtn}
                          onClick={() => setActiveTab('assistant')}
                        >
                          🤖 Pregunta al asistente →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cargando */}
              {loading && <LoadingScreen message={progress} />}

              {/* Error */}
              {error && !loading && (
                <div style={styles.errorCard} className="animate-fade-in">
                  <div style={styles.errorIcon}>⚠️</div>
                  <div>
                    <div style={styles.errorTitle}>Error al procesar el archivo</div>
                    <div style={styles.errorMessage}>{error}</div>
                  </div>
                  <button onClick={reset} style={styles.errorBtn}>Intentar de nuevo</button>
                </div>
              )}

              {/* Reporte */}
              {report && !loading && (
                <ReportView report={report} onReset={reset} />
              )}
            </>
          )}
        </main>

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <footer style={styles.footer}>
          <span>NetScope · Análisis de Capa de Transporte · IF5000 Redes y Comunicación de Datos</span>
          <span style={{ color: 'var(--text-muted)' }}>Node.js + React + tshark + IA local</span>
        </footer>
      </div>

      <style>{`
        @keyframes scan {
          from { transform: translateY(-100vh); }
          to   { transform: translateY(100vh); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  root: { minHeight: '100vh', position: 'relative', zIndex: 1 },
  scanLine: {
    position: 'fixed', top: 0, left: 0, right: 0, height: '1px',
    background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.4), transparent)',
    animation: 'scan 8s linear infinite', pointerEvents: 'none', zIndex: 10,
  },
  container: { maxWidth: '960px', margin: '0 auto', padding: '0 24px 48px' },
  header: { paddingTop: '48px', paddingBottom: '24px' },
  headerInner: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    flexWrap: 'wrap', gap: '16px', marginBottom: '16px',
  },
  logoRow: { display: 'flex', alignItems: 'center', gap: '14px' },
  logoIcon: {
    width: '48px', height: '48px', borderRadius: '12px',
    background: 'rgba(0, 212, 255, 0.08)', border: '1px solid rgba(0, 212, 255, 0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  appTitle: {
    fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: '800',
    color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1, marginBottom: '4px',
  },
  appSubtitle: {
    fontSize: '12px', color: 'var(--text-muted)',
    fontFamily: 'var(--font-mono)', letterSpacing: '0.04em',
  },
  badges: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
  description: {
    fontFamily: 'var(--font-mono)', fontSize: '13px',
    color: 'var(--text-secondary)', lineHeight: '1.7', maxWidth: '640px',
  },
  divider: {
    height: '1px',
    background: 'linear-gradient(90deg, var(--border-bright), transparent)',
    marginBottom: '0',
  },
  // Pestañas
  tabs: {
    display: 'flex', gap: '0',
    borderBottom: '1px solid var(--border)',
    marginBottom: '28px',
  },
  tab: {
  background: 'none',
  borderTop: 'none',
  borderLeft: 'none',
  borderRight: 'none',
  borderBottomWidth: '2px',
  borderBottomStyle: 'solid',
  borderBottomColor: 'transparent',
  color: 'var(--text-muted)',
  fontFamily: 'var(--font-mono)',
  fontSize: '13px',
  padding: '12px 20px',
  cursor: 'pointer',
  transition: 'all 0.2s',
  marginBottom: '-1px',
},
tabActiveCyan: {
  color: 'var(--accent-cyan)',
  borderBottomColor: 'var(--accent-cyan)',
  background: 'rgba(0,212,255,0.04)',
},
tabActiveGreen: {
  color: 'var(--accent-green)',
  borderBottomColor: 'var(--accent-green)',
  background: 'rgba(0,255,136,0.04)',
},
  tabDescription: {
    fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--text-secondary)',
    lineHeight: '1.6', marginBottom: '16px',
    padding: '12px 16px', background: 'rgba(0,255,136,0.04)',
    border: '1px solid rgba(0,255,136,0.15)', borderRadius: 'var(--radius-md)',
  },
  main: { minHeight: '300px' },
  // Uploader
  uploaderWrapper: { display: 'flex', justifyContent: 'center' },
  uploaderCard: {
    width: '100%', maxWidth: '620px', background: 'var(--bg-card)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
    padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px',
  },
  uploaderHeader: { textAlign: 'center' },
  uploaderTitle: {
    fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: '700',
    color: 'var(--text-primary)', marginBottom: '6px',
  },
  uploaderSub: { fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-muted)' },
  code: {
    color: 'var(--accent-cyan)', background: 'rgba(0,212,255,0.1)',
    padding: '1px 6px', borderRadius: '3px',
  },
  howto: { borderTop: '1px solid var(--border)', paddingTop: '20px' },
  howtoTitle: {
    fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '12px',
  },
  howtoSteps: { display: 'flex', flexDirection: 'column', gap: '10px' },
  howtoStep: { display: 'flex', alignItems: 'flex-start', gap: '12px' },
  howtoNum: {
    width: '20px', height: '20px', borderRadius: '50%',
    background: 'rgba(0,212,255,0.15)', border: '1px solid rgba(0,212,255,0.3)',
    color: 'var(--accent-cyan)', fontSize: '10px', fontWeight: '700',
    fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center',
    justifyContent: 'center', flexShrink: 0,
  },
  howtoText: {
    fontSize: '12px', fontFamily: 'var(--font-mono)',
    color: 'var(--text-secondary)', lineHeight: '1.5',
  },
  assistantHint: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', gap: '8px', marginTop: '16px',
    padding: '10px 14px', borderRadius: 'var(--radius-md)',
    background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.15)',
    fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)',
  },
  hintBtn: {
    background: 'none', border: '1px solid rgba(0,255,136,0.3)',
    color: 'var(--accent-green)', borderRadius: 'var(--radius-sm)',
    padding: '4px 12px', fontSize: '12px', fontFamily: 'var(--font-mono)',
    cursor: 'pointer',
  },
  // Error
  errorCard: {
    display: 'flex', alignItems: 'flex-start', gap: '16px',
    background: 'rgba(255,68,68,0.05)', border: '1px solid rgba(255,68,68,0.3)',
    borderRadius: 'var(--radius-lg)', padding: '24px', flexWrap: 'wrap',
  },
  errorIcon: { fontSize: '24px', flexShrink: 0 },
  errorTitle: {
    fontFamily: 'var(--font-display)', fontSize: '16px',
    fontWeight: '700', color: 'var(--accent-red)', marginBottom: '6px',
  },
  errorMessage: {
    fontFamily: 'var(--font-mono)', fontSize: '13px',
    color: 'var(--text-secondary)', lineHeight: '1.5',
  },
  errorBtn: {
    marginLeft: 'auto', background: 'rgba(255,68,68,0.1)',
    border: '1px solid rgba(255,68,68,0.3)', color: 'var(--accent-red)',
    borderRadius: 'var(--radius-md)', padding: '8px 16px',
    cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: '12px',
    alignSelf: 'center', flexShrink: 0,
  },
  footer: {
    marginTop: '48px', paddingTop: '16px', borderTop: '1px solid var(--border)',
    display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px',
    fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)',
  },
};
