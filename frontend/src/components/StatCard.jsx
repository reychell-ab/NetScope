/**
 * components/StatCard.jsx
 * Tarjeta para mostrar una métrica individual con etiqueta y valor.
 */

import React from 'react';

export default function StatCard({ label, value, accent = 'cyan', icon, sub }) {
  const accentColors = {
    cyan:   { text: 'var(--accent-cyan)',   bg: 'rgba(0, 212, 255, 0.08)',   border: 'rgba(0, 212, 255, 0.2)' },
    green:  { text: 'var(--accent-green)',  bg: 'rgba(0, 255, 136, 0.08)',   border: 'rgba(0, 255, 136, 0.2)' },
    amber:  { text: 'var(--accent-amber)',  bg: 'rgba(255, 179, 0, 0.08)',   border: 'rgba(255, 179, 0, 0.2)' },
    red:    { text: 'var(--accent-red)',    bg: 'rgba(255, 68, 68, 0.08)',    border: 'rgba(255, 68, 68, 0.2)' },
    purple: { text: 'var(--accent-purple)', bg: 'rgba(168, 85, 247, 0.08)',  border: 'rgba(168, 85, 247, 0.2)' },
  };

  const c = accentColors[accent] || accentColors.cyan;

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: `1px solid ${c.border}`,
      borderRadius: 'var(--radius-lg)',
      padding: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      position: 'relative',
      overflow: 'hidden',
      transition: 'border-color 0.2s',
    }}>
      {/* Accent corner */}
      <div style={{
        position: 'absolute',
        top: 0, right: 0,
        width: '60px', height: '60px',
        background: c.bg,
        borderBottomLeftRadius: '60px',
        pointerEvents: 'none',
      }} />

      {icon && (
        <div style={{ fontSize: '20px', lineHeight: 1 }}>{icon}</div>
      )}

      <div style={{
        fontSize: '26px',
        fontWeight: '800',
        fontFamily: 'var(--font-display)',
        color: c.text,
        lineHeight: 1,
      }}>
        {value ?? '—'}
      </div>

      <div style={{
        fontSize: '11px',
        color: 'var(--text-secondary)',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        fontFamily: 'var(--font-mono)',
      }}>
        {label}
      </div>

      {sub && (
        <div style={{
          fontSize: '11px',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          {sub}
        </div>
      )}
    </div>
  );
}
