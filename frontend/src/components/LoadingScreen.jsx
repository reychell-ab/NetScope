/**
 * components/LoadingScreen.jsx
 * Indicador de carga mientras se procesa el archivo.
 */

import React from 'react';

export default function LoadingScreen({ message }) {
  return (
    <div style={styles.wrapper}>
      <div style={styles.inner}>
        {/* Animated radar circle */}
        <div style={styles.radarWrapper}>
          <div style={styles.radarOuter} />
          <div style={styles.radarMid} />
          <div style={styles.radarInner} />
          <div style={styles.radarDot} />
        </div>

        <div style={styles.textBlock}>
          <div style={styles.label}>Procesando captura</div>
          <div style={styles.message}>{message || 'Analizando paquetes...'}</div>
          <div style={styles.dots}>
            <span style={{ ...styles.dot, animationDelay: '0s' }} />
            <span style={{ ...styles.dot, animationDelay: '0.2s' }} />
            <span style={{ ...styles.dot, animationDelay: '0.4s' }} />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes radar-pulse {
          0% { transform: scale(0.8); opacity: 0.8; }
          100% { transform: scale(2); opacity: 0; }
        }
        @keyframes dot-blink {
          0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
        @keyframes rotate-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 24px',
  },
  inner: {
    display: 'flex',
    alignItems: 'center',
    gap: '32px',
  },
  radarWrapper: {
    position: 'relative',
    width: '64px',
    height: '64px',
    flexShrink: 0,
  },
  radarOuter: {
    position: 'absolute',
    inset: 0,
    borderRadius: '50%',
    border: '1px solid rgba(0, 212, 255, 0.2)',
    animation: 'radar-pulse 1.5s ease-out infinite',
  },
  radarMid: {
    position: 'absolute',
    inset: '12px',
    borderRadius: '50%',
    border: '1px solid rgba(0, 212, 255, 0.4)',
    animation: 'radar-pulse 1.5s ease-out 0.3s infinite',
  },
  radarInner: {
    position: 'absolute',
    inset: '20px',
    borderRadius: '50%',
    border: '2px solid var(--accent-cyan)',
    borderTopColor: 'transparent',
    animation: 'rotate-slow 0.8s linear infinite',
  },
  radarDot: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--accent-cyan)',
    boxShadow: '0 0 8px var(--accent-cyan)',
  },
  textBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontFamily: 'var(--font-display)',
    fontSize: '16px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  message: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--accent-cyan)',
    minHeight: '18px',
  },
  dots: {
    display: 'flex',
    gap: '6px',
    marginTop: '4px',
  },
  dot: {
    display: 'inline-block',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--accent-cyan)',
    animation: 'dot-blink 1.2s infinite',
  },
};
