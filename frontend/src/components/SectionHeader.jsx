/**
 * components/SectionHeader.jsx
 * Encabezado de sección con línea decorativa y badge.
 */

import React from 'react';

export default function SectionHeader({ title, badge, color = 'cyan', icon }) {
  const colors = {
    cyan:   'var(--accent-cyan)',
    green:  'var(--accent-green)',
    amber:  'var(--accent-amber)',
    purple: 'var(--accent-purple)',
  };

  const c = colors[color] || colors.cyan;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      marginBottom: '20px',
    }}>
      {icon && <span style={{ fontSize: '18px' }}>{icon}</span>}

      <div style={{
        width: '3px',
        height: '22px',
        background: c,
        borderRadius: '2px',
        boxShadow: `0 0 8px ${c}`,
        flexShrink: 0,
      }} />

      <h2 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '16px',
        fontWeight: '700',
        color: 'var(--text-primary)',
        letterSpacing: '0.02em',
      }}>
        {title}
      </h2>

      {badge !== undefined && (
        <span style={{
          marginLeft: 'auto',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          color: c,
          background: `${c}1a`,
          border: `1px solid ${c}4d`,
          borderRadius: 'var(--radius-sm)',
          padding: '2px 8px',
        }}>
          {badge}
        </span>
      )}
    </div>
  );
}
