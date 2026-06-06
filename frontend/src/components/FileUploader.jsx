/**
 * components/FileUploader.jsx
 * Componente de carga de archivos con drag-and-drop y botón de análisis.
 */

import React, { useRef, useState } from 'react';

export default function FileUploader({ onAnalyze, loading }) {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  function handleFile(f) {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (ext !== 'pcap' && ext !== 'pcapng') {
      alert('Solo se aceptan archivos .pcap o .pcapng');
      return;
    }
    setFile(f);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    handleFile(f);
  }

  function handleChange(e) {
    handleFile(e.target.files[0]);
  }

  function handleSubmit() {
    if (file && !loading) onAnalyze(file);
  }

  const formatBytes = (b) => {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(2)} MB`;
  };

  return (
    <div style={styles.wrapper}>
      {/* Drop zone */}
      <div
        style={{
          ...styles.dropZone,
          ...(dragOver ? styles.dropZoneActive : {}),
          ...(file ? styles.dropZoneHasFile : {}),
        }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !loading && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pcap,.pcapng"
          onChange={handleChange}
          style={{ display: 'none' }}
        />

        {file ? (
          <div style={styles.fileInfo}>
            <div style={styles.fileIcon}>📁</div>
            <div>
              <div style={styles.fileName}>{file.name}</div>
              <div style={styles.fileMeta}>{formatBytes(file.size)} · {file.name.split('.').pop().toUpperCase()}</div>
            </div>
            <button
              style={styles.clearBtn}
              onClick={(e) => { e.stopPropagation(); setFile(null); }}
            >✕</button>
          </div>
        ) : (
          <div style={styles.dropContent}>
            <div style={styles.uploadIcon}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L8 6H11V14H13V6H16L12 2Z" fill="var(--accent-cyan)" opacity="0.8" />
                <path d="M3 16V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V16" stroke="var(--accent-cyan)" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
              </svg>
            </div>
            <p style={styles.dropText}>
              Arrastra tu archivo <span style={{ color: 'var(--accent-cyan)' }}>.pcapng</span> o <span style={{ color: 'var(--accent-cyan)' }}>.pcap</span> aquí
            </p>
            <p style={styles.dropSubtext}>o haz clic para seleccionar</p>
          </div>
        )}
      </div>

      {/* Analyze button */}
      <button
        style={{
          ...styles.analyzeBtn,
          ...((!file || loading) ? styles.analyzeBtnDisabled : {}),
        }}
        onClick={handleSubmit}
        disabled={!file || loading}
      >
        {loading ? (
          <span style={styles.btnContent}>
            <span style={styles.spinner} />
            Procesando...
          </span>
        ) : (
          <span style={styles.btnContent}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20L17 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M8 11H14M11 8V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Analizar captura
          </span>
        )}
      </button>
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  dropZone: {
    border: '2px dashed var(--border-bright)',
    borderRadius: 'var(--radius-lg)',
    padding: '40px 32px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    background: 'var(--bg-input)',
    position: 'relative',
    overflow: 'hidden',
    minHeight: '140px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropZoneActive: {
    borderColor: 'var(--accent-cyan)',
    background: 'rgba(0, 212, 255, 0.05)',
    boxShadow: 'var(--shadow-glow-cyan)',
  },
  dropZoneHasFile: {
    borderStyle: 'solid',
    borderColor: 'rgba(0, 255, 136, 0.4)',
    background: 'rgba(0, 255, 136, 0.03)',
  },
  dropContent: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
  },
  uploadIcon: {
    marginBottom: '4px',
    opacity: 0.8,
  },
  dropText: {
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '14px',
  },
  dropSubtext: {
    color: 'var(--text-muted)',
    fontSize: '12px',
    fontFamily: 'var(--font-mono)',
  },
  fileInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    width: '100%',
  },
  fileIcon: {
    fontSize: '28px',
  },
  fileName: {
    color: 'var(--accent-green)',
    fontFamily: 'var(--font-mono)',
    fontSize: '14px',
    fontWeight: '700',
    wordBreak: 'break-all',
  },
  fileMeta: {
    color: 'var(--text-muted)',
    fontSize: '11px',
    marginTop: '2px',
    fontFamily: 'var(--font-mono)',
  },
  clearBtn: {
    marginLeft: 'auto',
    background: 'none',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    borderRadius: 'var(--radius-sm)',
    padding: '4px 8px',
    cursor: 'pointer',
    fontSize: '12px',
    fontFamily: 'var(--font-mono)',
    transition: 'all 0.15s',
    flexShrink: 0,
  },
  analyzeBtn: {
    width: '100%',
    padding: '14px 24px',
    background: 'linear-gradient(135deg, var(--accent-cyan) 0%, var(--accent-cyan-dim) 100%)',
    color: '#000',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    fontFamily: 'var(--font-display)',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 16px rgba(0, 212, 255, 0.3)',
    letterSpacing: '0.03em',
  },
  analyzeBtnDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  btnContent: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
  },
  spinner: {
    display: 'inline-block',
    width: '14px',
    height: '14px',
    border: '2px solid rgba(0,0,0,0.3)',
    borderTopColor: '#000',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
};
