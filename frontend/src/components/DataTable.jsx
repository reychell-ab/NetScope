/**
 * components/DataTable.jsx
 * Tabla de datos estilizada para mostrar flujos TCP/UDP y puertos.
 */

import React from 'react';

export default function DataTable({ columns, rows, maxRows = 10, accentColor = 'var(--accent-cyan)' }) {
  if (!rows || rows.length === 0) {
    return (
      <div style={styles.empty}>
        <span style={{ color: 'var(--text-muted)' }}>Sin datos disponibles</span>
      </div>
    );
  }

  const displayRows = rows.slice(0, maxRows);

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={{ ...styles.th, width: '32px', color: 'var(--text-muted)' }}>#</th>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  ...styles.th,
                  textAlign: col.align || 'left',
                  width: col.width,
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, idx) => (
            <tr key={idx} style={idx % 2 === 0 ? styles.trEven : styles.trOdd}>
              <td style={{ ...styles.td, color: 'var(--text-muted)', fontSize: '11px' }}>
                {idx + 1}
              </td>
              {columns.map((col) => (
                <td
                  key={col.key}
                  style={{
                    ...styles.td,
                    textAlign: col.align || 'left',
                    color: col.highlight ? accentColor : 'var(--text-primary)',
                    fontWeight: col.highlight ? '600' : '400',
                  }}
                >
                  {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  wrapper: {
    overflowX: 'auto',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
  },
  th: {
    padding: '10px 14px',
    background: 'var(--bg-surface)',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    fontSize: '10px',
    fontWeight: '700',
    borderBottom: '1px solid var(--border)',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '10px 14px',
    borderBottom: '1px solid rgba(26, 48, 72, 0.5)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '220px',
  },
  trEven: {
    background: 'transparent',
  },
  trOdd: {
    background: 'rgba(255, 255, 255, 0.015)',
  },
  empty: {
    padding: '24px',
    textAlign: 'center',
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    background: 'var(--bg-card)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
  },
};
