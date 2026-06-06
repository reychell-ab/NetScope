/**
 * components/AIReport.jsx
 *
 * Visualización del informe de IA local basado en K-Means.
 * Muestra clusters, anomalías y narrativa generada localmente.
 */

import React, { useState } from 'react';
import SectionHeader from './SectionHeader';

// ── Helpers ───────────────────────────────────────────────────────────────────

const CLUSTER_COLORS = [
  { border: 'rgba(0,255,136,0.3)',  bg: 'rgba(0,255,136,0.06)',  text: 'var(--accent-green)',  dot: '#00ff88', label: 'Liviano' },
  { border: 'rgba(255,179,0,0.3)',  bg: 'rgba(255,179,0,0.06)',  text: 'var(--accent-amber)',  dot: '#ffb300', label: 'Medio' },
  { border: 'rgba(255,68,68,0.3)',  bg: 'rgba(255,68,68,0.06)',  text: 'var(--accent-red)',    dot: '#ff4444', label: 'Pesado' },
];

const ANOMALY_ICONS = {
  alto_volumen_paquetes: '📦',
  alto_volumen_bytes:    '💾',
  alta_frecuencia:       '⚡',
  cierre_rst:            '🔴',
  conexion_incompleta:   '🔗',
  puerto_desconocido:    '❓',
};

function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

/** Renderiza markdown ligero: **negrita** y saltos de línea */
function renderMarkdown(text) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--text-primary)">$1</strong>')
    .replace(/\n/g, '<br/>');
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

// ── ClusterCard ───────────────────────────────────────────────────────────────

function ClusterCard({ cluster, colorScheme, totalFlows }) {
  const pct = totalFlows > 0 ? Math.round((cluster.flowCount / totalFlows) * 100) : 0;

  return (
    <div style={{
      background: colorScheme.bg,
      border: `1px solid ${colorScheme.border}`,
      borderRadius: 'var(--radius-lg)',
      padding: '18px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    }}>
      {/* Cabecera del cluster */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '10px', height: '10px', borderRadius: '50%',
            background: colorScheme.dot,
            boxShadow: `0 0 8px ${colorScheme.dot}`,
          }} />
          <span style={{
            fontFamily: 'var(--font-display)', fontSize: '14px',
            fontWeight: '700', color: colorScheme.text,
          }}>
            Cluster {cluster.clusterId + 1} — {colorScheme.label}
          </span>
        </div>
        <span style={{
          fontSize: '11px', fontFamily: 'var(--font-mono)',
          color: colorScheme.text,
          background: `${colorScheme.dot}22`,
          border: `1px solid ${colorScheme.border}`,
          borderRadius: 'var(--radius-sm)', padding: '2px 8px',
        }}>
          {cluster.flowCount} flujos · {pct}%
        </span>
      </div>

      {/* Barra de proporción */}
      <div style={{ height: '3px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`,
          background: colorScheme.dot, borderRadius: '2px',
          transition: 'width 0.8s ease',
        }} />
      </div>

      {/* Métricas */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {[
          ['TCP / UDP', `${cluster.tcpFlows} / ${cluster.udpFlows}`],
          ['Prom. por flujo', formatBytes(cluster.avgBytes)],
          ['Prom. paquetes', `${cluster.avgPackets} pkts`],
          ['Throughput prom.', `${formatBytes(cluster.avgBytesPerSec)}/s`],
        ].map(([label, value]) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
            <span style={{ fontSize: '13px', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', fontWeight: '600' }}>{value}</span>
          </div>
        ))}
      </div>

      {/* Protocolos del cluster */}
      {cluster.topProtocols?.length > 0 && (
        <div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
            Protocolos
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {cluster.topProtocols.map(p => (
              <span key={p.name} style={{
                fontSize: '11px', fontFamily: 'var(--font-mono)',
                color: colorScheme.text,
                background: `${colorScheme.dot}18`,
                border: `1px solid ${colorScheme.border}`,
                borderRadius: 'var(--radius-sm)', padding: '2px 8px',
              }}>
                {p.name} ({p.count})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function AIReport({ aiSummary }) {
  const [showAllAnomalies, setShowAllAnomalies] = useState(false);

  if (!aiSummary) return null;

  const { clusters = [], anomalies = [], narrative = [], totalFlows, k, method, iterations } = aiSummary;
  const visibleAnomalies = showAllAnomalies ? anomalies : anomalies.slice(0, 4);

  return (
    <div style={styles.wrapper}>
      {/* Header */}
      <SectionHeader title="IA Local de Análisis de Tráfico" icon="🧠" color="green" />

      {/* Badge de método */}
      <div style={styles.methodBadge}>
        <span style={styles.methodIcon}>⚙️</span>
        <div>
          <div style={styles.methodTitle}>IA local basada en K-Means</div>
          <div style={styles.methodSub}>
            {method} · {totalFlows} flujos analizados · K = {k} clusters · {iterations} iteración(es)
          </div>
        </div>
        <span style={styles.localTag}>📍 Análisis local</span>
      </div>

      {/* Clusters */}
      <div style={styles.subsectionTitle}>Clustering de flujos de red</div>
      {clusters.length === 0 ? (
        <div style={styles.empty}>No hay suficientes flujos para generar clusters.</div>
      ) : (
        <div style={styles.clustersGrid}>
          {clusters.map((cluster, idx) => (
            <ClusterCard
              key={cluster.clusterId}
              cluster={cluster}
              colorScheme={CLUSTER_COLORS[idx] || CLUSTER_COLORS[2]}
              totalFlows={totalFlows}
            />
          ))}
        </div>
      )}

      {/* Anomalías */}
      <div style={{ ...styles.subsectionTitle, marginTop: '20px' }}>
        Anomalías detectadas
        {anomalies.length > 0 && (
          <span style={styles.anomalyCount}>{anomalies.length}</span>
        )}
      </div>

      {anomalies.length === 0 ? (
        <div style={styles.noAnomalies}>
          ✅ No se detectaron patrones anómalos en los flujos analizados.
        </div>
      ) : (
        <>
          <div style={styles.anomaliesList}>
            {visibleAnomalies.map((a, i) => (
              <div key={i} style={styles.anomalyItem}>
                <span style={styles.anomalyIcon}>{ANOMALY_ICONS[a.type] || '⚠️'}</span>
                <div>
                  <div style={styles.anomalyType}>
                    {a.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </div>
                  <div style={styles.anomalyDesc}>{a.description}</div>
                </div>
              </div>
            ))}
          </div>
          {anomalies.length > 4 && (
            <button
              style={styles.showMoreBtn}
              onClick={() => setShowAllAnomalies(v => !v)}
            >
              {showAllAnomalies ? '▲ Mostrar menos' : `▼ Ver ${anomalies.length - 4} más`}
            </button>
          )}
        </>
      )}

      {/* Narrativa */}
      <div style={{ ...styles.subsectionTitle, marginTop: '20px' }}>Informe narrativo</div>
      <div style={styles.narrativeBlock}>
        {narrative.map((para, i) => (
          <p key={i} style={{
            ...styles.narrativePara,
            ...(para.startsWith('\n') ? { marginTop: '8px' } : {}),
          }}>
            {renderMarkdown(para.trim())}
          </p>
        ))}
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    background: 'var(--bg-card)',
    border: '1px solid rgba(0,255,136,0.2)',
    borderRadius: 'var(--radius-lg)',
    padding: '24px',
  },
  methodBadge: {
    display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap',
    background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.2)',
    borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '24px',
  },
  methodIcon: { fontSize: '20px', flexShrink: 0 },
  methodTitle: {
    fontFamily: 'var(--font-display)', fontSize: '13px',
    fontWeight: '700', color: 'var(--accent-green)',
  },
  methodSub: {
    fontFamily: 'var(--font-mono)', fontSize: '11px',
    color: 'var(--text-muted)', marginTop: '2px',
  },
  localTag: {
    marginLeft: 'auto', flexShrink: 0, fontSize: '11px',
    fontFamily: 'var(--font-mono)', color: 'var(--accent-green)',
    background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.25)',
    borderRadius: 'var(--radius-sm)', padding: '3px 10px',
  },
  subsectionTitle: {
    fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px',
    display: 'flex', alignItems: 'center', gap: '8px',
  },
  anomalyCount: {
    background: 'rgba(255,68,68,0.15)', color: 'var(--accent-red)',
    border: '1px solid rgba(255,68,68,0.3)', borderRadius: '10px',
    fontSize: '10px', padding: '1px 7px', fontWeight: '700',
  },
  clustersGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px',
  },
  empty: {
    padding: '20px', textAlign: 'center', fontFamily: 'var(--font-mono)',
    fontSize: '13px', color: 'var(--text-muted)',
    background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
  },
  noAnomalies: {
    padding: '14px 16px', fontFamily: 'var(--font-mono)', fontSize: '13px',
    color: 'var(--accent-green)', background: 'rgba(0,255,136,0.05)',
    border: '1px solid rgba(0,255,136,0.2)', borderRadius: 'var(--radius-md)',
  },
  anomaliesList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  anomalyItem: {
    display: 'flex', gap: '12px', alignItems: 'flex-start',
    padding: '10px 14px', background: 'rgba(255,68,68,0.04)',
    border: '1px solid rgba(255,68,68,0.15)', borderRadius: 'var(--radius-md)',
  },
  anomalyIcon: { fontSize: '16px', flexShrink: 0, marginTop: '1px' },
  anomalyType: {
    fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--accent-red)',
    fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px',
  },
  anomalyDesc: { fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', lineHeight: '1.5' },
  showMoreBtn: {
    marginTop: '8px', background: 'none', border: '1px solid var(--border)',
    color: 'var(--text-muted)', borderRadius: 'var(--radius-sm)',
    padding: '5px 14px', fontSize: '11px', fontFamily: 'var(--font-mono)', cursor: 'pointer',
  },
  narrativeBlock: {
    background: 'var(--bg-surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)', padding: '16px 20px',
    display: 'flex', flexDirection: 'column', gap: '8px',
  },
  narrativePara: {
    fontFamily: 'var(--font-mono)', fontSize: '13px',
    color: 'var(--text-secondary)', lineHeight: '1.7', margin: 0,
  },
};
