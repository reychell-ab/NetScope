/**
 * components/ReportView.jsx
 * Vista principal del reporte de análisis.
 * Muestra todas las secciones: resumen, TCP, UDP, protocolos e IA.
 */

import React from 'react';
import AIReport from './AIReport';
import StatCard from './StatCard';
import SectionHeader from './SectionHeader';
import DataTable from './DataTable';
import ProtocolChart from './ProtocolChart';
import { formatNumber, formatBytes, formatDate, formatDuration } from '../utils/formatters';

// ── Helper: barra de progreso simple ────────────────────────────────────────
function ProgressBar({ value, max, color = 'var(--accent-cyan)' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
      <div style={{
        flex: 1, height: '4px',
        background: 'var(--border)',
        borderRadius: '2px',
        overflow: 'hidden',
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: color,
          borderRadius: '2px',
          transition: 'width 0.6s ease',
        }} />
      </div>
      <span style={{
        fontSize: '11px',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        minWidth: '34px',
        textAlign: 'right',
      }}>{pct}%</span>
    </div>
  );
}

// ── Helper: card contenedor de sección ──────────────────────────────────────
function Card({ children, style = {} }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      padding: '24px',
      ...style,
    }}>
      {children}
    </div>
  );
}

export default function ReportView({ report, onReset }) {
  const { meta, tcpStats, udpStats, protocols, aiSummary } = report;
  const totalTransport = tcpStats.totalTcpPackets + udpStats.totalDatagrams;

  // Columnas para tabla de flujos TCP
  const tcpFlowCols = [
    { key: 'src', label: 'Origen', width: '180px' },
    { key: 'dst', label: 'Destino', width: '180px' },
    { key: 'packets', label: 'Paquetes', align: 'right', highlight: true },
  ];

  // Columnas para tabla de flujos UDP
  const udpFlowCols = [
    { key: 'src', label: 'Origen', width: '180px' },
    { key: 'dst', label: 'Destino', width: '180px' },
    { key: 'datagrams', label: 'Datagramas', align: 'right', highlight: true },
  ];

  // Columnas para tabla de puertos
  const portCols = [
    { key: 'port', label: 'Puerto', highlight: true },
    { key: 'count', label: 'Ocurrencias', align: 'right',
      render: (v) => formatNumber(v)
    },
  ];

  return (
    <div style={styles.wrapper} className="animate-fade-in">
      {/* Header del reporte */}
      <div style={styles.reportHeader}>
        <div>
          <div style={styles.reportTitle}>
            Reporte de análisis
          </div>
          <div style={styles.reportMeta}>
            <span style={styles.metaChip}>📁 {meta.filename}</span>
            <span style={styles.metaChip}>📦 {formatBytes(meta.fileSize)}</span>
            <span style={styles.metaChip}>🕐 {formatDate(meta.analyzedAt)}</span>
          </div>
        </div>
        <button onClick={onReset} style={styles.resetBtn}>
          ← Nueva captura
        </button>
      </div>

      {/* ── 1. Resumen General ─────────────────────────────────────────────── */}
      <Card className="animate-fade-in-delay-1">
        <SectionHeader title="Resumen General" icon="📊" color="cyan" />
        <div style={styles.statsGrid}>
          <StatCard
            label="Total de paquetes"
            value={formatNumber(meta.totalPackets)}
            accent="cyan"
            icon="📦"
          />
          <StatCard
            label="Duración captura"
            value={formatDuration(meta.captureDuration)}
            accent="green"
            icon="⏱️"
          />
          <StatCard
            label="Paquetes TCP"
            value={formatNumber(tcpStats.totalTcpPackets)}
            accent="cyan"
            icon="🔗"
            sub={totalTransport > 0
              ? `${Math.round((tcpStats.totalTcpPackets / totalTransport) * 100)}% del total TCP+UDP`
              : undefined}
          />
          <StatCard
            label="Datagramas UDP"
            value={formatNumber(udpStats.totalDatagrams)}
            accent="amber"
            icon="📡"
            sub={totalTransport > 0
              ? `${Math.round((udpStats.totalDatagrams / totalTransport) * 100)}% del total TCP+UDP`
              : undefined}
          />
        </div>

        {/* Barras de distribución */}
        {totalTransport > 0 && (
          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={styles.barRow}>
              <span style={styles.barLabel}>TCP</span>
              <ProgressBar value={tcpStats.totalTcpPackets} max={totalTransport} color="var(--accent-cyan)" />
            </div>
            <div style={styles.barRow}>
              <span style={styles.barLabel}>UDP</span>
              <ProgressBar value={udpStats.totalDatagrams} max={totalTransport} color="var(--accent-amber)" />
            </div>
          </div>
        )}
      </Card>

      {/* ── 2. Estadísticas TCP ────────────────────────────────────────────── */}
      <Card className="animate-fade-in-delay-2">
        <SectionHeader
          title="Estadísticas TCP"
          icon="🔗"
          color="cyan"
          badge={`${formatNumber(tcpStats.totalTcpPackets)} paquetes`}
        />

        <div style={styles.statsGrid}>
          <StatCard label="Sesiones TCP" value={formatNumber(tcpStats.totalSessions)} accent="cyan" />
          <StatCard label="Handshakes completos" value={formatNumber(tcpStats.completedHandshakes)} accent="green" icon="✅" />
          <StatCard label="Conexiones incompletas" value={formatNumber(tcpStats.incompleteConnections)} accent="amber" icon="⚠️" />
          <StatCard label="Cierres FIN" value={formatNumber(tcpStats.finCloses)} accent="purple" icon="🔒" />
          <StatCard label="Cierres RST (abruptos)" value={formatNumber(tcpStats.rstCloses)} accent="red" icon="🚨" />
        </div>

        {/* Tasa de handshake */}
        {tcpStats.totalSessions > 0 && (
          <div style={{ marginTop: '20px' }}>
            <div style={styles.barRow}>
              <span style={{ ...styles.barLabel, minWidth: '180px' }}>
                Handshakes / Sesiones
              </span>
              <ProgressBar
                value={tcpStats.completedHandshakes}
                max={tcpStats.totalSessions}
                color="var(--accent-green)"
              />
            </div>
          </div>
        )}

        {/* Top flujos TCP */}
        <div style={{ marginTop: '24px' }}>
          <div style={styles.subTitle}>Top flujos TCP (src → dst)</div>
          <DataTable columns={tcpFlowCols} rows={tcpStats.topFlows} accentColor="var(--accent-cyan)" />
        </div>

        {/* Top puertos TCP */}
        {tcpStats.topPorts?.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <div style={styles.subTitle}>Puertos TCP más usados</div>
            <DataTable columns={portCols} rows={tcpStats.topPorts} accentColor="var(--accent-cyan)" />
          </div>
        )}
      </Card>

      {/* ── 3. Estadísticas UDP ────────────────────────────────────────────── */}
      <Card className="animate-fade-in-delay-3">
        <SectionHeader
          title="Estadísticas UDP"
          icon="📡"
          color="amber"
          badge={`${formatNumber(udpStats.totalDatagrams)} datagramas`}
        />

        <div style={styles.statsGrid}>
          <StatCard label="Total datagramas" value={formatNumber(udpStats.totalDatagrams)} accent="amber" />
          <StatCard label="Flujos únicos UDP" value={formatNumber(udpStats.totalFlows)} accent="cyan" />
          <StatCard label="Tráfico multicast" value={formatNumber(udpStats.multicastCount)} accent="purple" icon="📢" />
          <StatCard label="Tráfico broadcast" value={formatNumber(udpStats.broadcastCount)} accent="amber" icon="📣" />
        </div>

        {/* Tráfico especial detectado */}
        {udpStats.specialTraffic?.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <div style={styles.subTitle}>Tráfico especial detectado</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
              {udpStats.specialTraffic.map((item, i) => (
                <span key={i} style={styles.specialChip}>{item}</span>
              ))}
            </div>
          </div>
        )}

        {/* Top flujos UDP */}
        <div style={{ marginTop: '24px' }}>
          <div style={styles.subTitle}>Top flujos UDP (src → dst)</div>
          <DataTable columns={udpFlowCols} rows={udpStats.topFlows} accentColor="var(--accent-amber)" />
        </div>

        {/* Top puertos UDP */}
        {udpStats.topPorts?.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <div style={styles.subTitle}>Puertos UDP más usados</div>
            <DataTable columns={portCols} rows={udpStats.topPorts} accentColor="var(--accent-amber)" />
          </div>
        )}
      </Card>

      {/* ── 4. Protocolos de Aplicación ───────────────────────────────────── */}
      <Card className="animate-fade-in-delay-4">
        <SectionHeader
          title="Protocolos de Aplicación"
          icon="🏷️"
          color="purple"
          badge={`${protocols.filter(p => p.name !== 'Otro').length} detectados`}
        />

        {/* Gráfico de barras */}
        <ProtocolChart protocols={protocols} />

        {/* Lista de protocolos con barras */}
        <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {protocols.slice(0, 12).map((proto) => {
            const total = protocols.reduce((s, p) => s + p.count, 0);
            return (
              <div key={proto.name} style={styles.protoRow}>
                <div style={{
                  ...styles.protoDot,
                  background: proto.color,
                  boxShadow: `0 0 6px ${proto.color}`,
                }} />
                <span style={styles.protoName}>{proto.name}</span>
                <ProgressBar value={proto.count} max={total} color={proto.color} />
                <span style={styles.protoCount}>{formatNumber(proto.count)}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* ── 5. IA Local K-Means ───────────────────────────────────────────── */}
      <div className="animate-fade-in-delay-5">
        <AIReport aiSummary={aiSummary} />
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  reportHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px',
    flexWrap: 'wrap',
  },
  reportTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '22px',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginBottom: '8px',
  },
  reportMeta: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  metaChip: {
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '3px 10px',
  },
  resetBtn: {
    background: 'transparent',
    border: '1px solid var(--border-bright)',
    color: 'var(--text-secondary)',
    borderRadius: 'var(--radius-md)',
    padding: '8px 16px',
    cursor: 'pointer',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    transition: 'all 0.2s',
    flexShrink: 0,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: '12px',
  },
  barRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  barLabel: {
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-muted)',
    minWidth: '32px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  subTitle: {
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: '10px',
  },
  specialChip: {
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--accent-amber)',
    background: 'rgba(255, 179, 0, 0.1)',
    border: '1px solid rgba(255, 179, 0, 0.2)',
    borderRadius: 'var(--radius-sm)',
    padding: '3px 10px',
  },
  protoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  protoDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    flexShrink: 0,
  },
  protoName: {
    fontSize: '12px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-secondary)',
    minWidth: '120px',
    flexShrink: 0,
  },
  protoCount: {
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-muted)',
    minWidth: '60px',
    textAlign: 'right',
    flexShrink: 0,
  },
  // (estilos de IA movidos a AIReport.jsx)
};
