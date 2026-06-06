/**
 * components/CaptureAssistant.jsx
 *
 * Chat conversacional con Claude que ayuda al usuario a entender
 * CÓMO capturar tráfico de red. No envía ni analiza capturas.
 */

import React, { useState, useRef, useEffect } from 'react';

// Sugerencias de preguntas rápidas para el usuario
const QUICK_QUESTIONS = [
  '¿Cómo capturo tráfico TCP en Wireshark?',
  '¿Qué filtro uso para ver solo DNS?',
  '¿Cómo guardo una captura en .pcapng?',
  '¿Cómo capturo tráfico HTTPS?',
  '¿Cómo genero tráfico de prueba?',
  '¿Qué es un three-way handshake?',
];

// Mensaje inicial del asistente
const WELCOME_MESSAGE = {
  role: 'assistant',
  content: '¡Hola! Soy tu asistente de captura de tráfico de red 📡\n\nPuedo ayudarte a entender **cómo capturar tráfico** con Wireshark o tcpdump — filtros, interfaces, protocolos, y más.\n\n¿Qué quieres capturar hoy?',
};

export default function CaptureAssistant() {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Auto-scroll al último mensaje
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

 function getLocalResponse(question) {
  const q = question.toLowerCase();

  if (q.includes("tcp") && q.includes("wireshark")) {
    return "Para capturar tráfico TCP en Wireshark, selecciona la interfaz activa, inicia la captura y usa el filtro `tcp`. Para ver intentos de conexión puedes usar `tcp.flags.syn == 1`.";
  }

  if (q.includes("tcpdump") && q.includes("tcp")) {
    return "Para capturar TCP con tcpdump puedes usar: `tcpdump -i any tcp -w tcp_capture.pcapng`. Luego abres ese archivo en Wireshark o lo analizas con NetScope.";
  }

  if (q.includes("udp")) {
    return "Para capturar tráfico UDP usa el filtro `udp` en Wireshark. Con tcpdump puedes usar: `tcpdump -i any udp -w udp_capture.pcapng`.";
  }

  if (q.includes("dns")) {
    return "DNS normalmente usa el puerto 53. En Wireshark puedes usar el filtro `dns` o `udp.port == 53`. Con tcpdump: `tcpdump -i any port 53 -w dns_capture.pcapng`.";
  }

  if (q.includes("https") || q.includes("tls")) {
    return "HTTPS normalmente usa TCP puerto 443. En Wireshark puedes filtrar con `tcp.port == 443` o `tls`. El contenido estará cifrado, pero puedes analizar IPs, puertos, handshakes TLS, cantidad de paquetes y volumen de tráfico.";
  }

  if (q.includes("http")) {
    return "HTTP normalmente usa TCP puerto 80. En Wireshark puedes usar `http` o `tcp.port == 80`. Con tcpdump: `tcpdump -i any tcp port 80 -w http_capture.pcapng`.";
  }

  if (q.includes("pcapng") || q.includes("guardar")) {
    return "En Wireshark, después de capturar tráfico, ve a `File > Save As` y guarda el archivo con extensión `.pcapng`. Ese archivo puedes subirlo a NetScope.";
  }

  if (q.includes("three-way") || q.includes("handshake")) {
    return "El three-way handshake es el proceso de establecimiento de conexión TCP: `SYN → SYN-ACK → ACK`. Si los tres pasos aparecen, la conexión TCP se considera establecida.";
  }

  if (q.includes("tráfico de prueba") || q.includes("generar tráfico") || q.includes("prueba")) {
    return "Puedes generar tráfico de prueba abriendo una página web, haciendo consultas DNS con `nslookup`, usando `ping`, descargando un archivo pequeño o visitando sitios HTTP/HTTPS mientras Wireshark captura.";
  }

  if (q.includes("filtro") || q.includes("filtrar")) {
    return "Filtros útiles en Wireshark: `tcp`, `udp`, `dns`, `http`, `tls`, `tcp.port == 443`, `udp.port == 53`, `ip.addr == TU_IP`.";
  }

  return "Solo puedo ayudarte con captura y análisis básico de tráfico TCP, UDP, DNS, HTTP, HTTPS, Wireshark, tcpdump y archivos `.pcapng`.";
}

function sendMessage(text) {
  const userText = (text || input).trim();
  if (!userText || loading) return;

  setInput("");
  setError(null);

  const newMessages = [...messages, { role: "user", content: userText }];
  setMessages(newMessages);
  setLoading(true);

  setTimeout(() => {
    const reply = getLocalResponse(userText);

    setMessages([
      ...newMessages,
      {
        role: "assistant",
        content: reply,
      },
    ]);

    setLoading(false);
    inputRef.current?.focus();
  }, 300);
}

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function renderMessage(msg, idx) {
    const isUser = msg.role === 'user';
    // Renderizado básico de markdown: **negrita**, `código`, saltos de línea
    const formatted = msg.content
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code style="background:rgba(0,212,255,0.1);color:var(--accent-cyan);padding:1px 6px;border-radius:3px;font-family:var(--font-mono);font-size:12px">$1</code>')
      .replace(/\n/g, '<br/>');

    return (
      <div key={idx} style={{ ...styles.msgRow, justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
        {!isUser && (
          <div style={styles.avatar}>🤖</div>
        )}
        <div style={{
          ...styles.bubble,
          ...(isUser ? styles.bubbleUser : styles.bubbleAssistant),
        }}>
          <div dangerouslySetInnerHTML={{ __html: formatted }} />
        </div>
        {isUser && (
          <div style={styles.avatar}>👤</div>
        )}
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.statusDot} />
          <div>
            <div style={styles.headerTitle}>Asistente de Captura</div>
           <div style={styles.headerSub}>IA local basada en reglas · Sin API key</div>
          </div>
        </div>
        <button
          onClick={() => setMessages([WELCOME_MESSAGE])}
          style={styles.clearBtn}
          title="Limpiar conversación"
        >
          ↺ Nueva conversación
        </button>
      </div>

      {/* Mensajes */}
      <div style={styles.messages}>
        {messages.map(renderMessage)}

        {loading && (
          <div style={{ ...styles.msgRow, justifyContent: 'flex-start' }}>
            <div style={styles.avatar}>🤖</div>
            <div style={{ ...styles.bubble, ...styles.bubbleAssistant, ...styles.typingBubble }}>
              <span style={styles.dot} />
              <span style={{ ...styles.dot, animationDelay: '0.2s' }} />
              <span style={{ ...styles.dot, animationDelay: '0.4s' }} />
            </div>
          </div>
        )}

        {error && (
          <div style={styles.errorMsg}>
            ⚠️ {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Preguntas rápidas */}
      <div style={styles.quickSection}>
        <div style={styles.quickLabel}>Preguntas rápidas</div>
        <div style={styles.quickList}>
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              style={styles.quickBtn}
              onClick={() => sendMessage(q)}
              disabled={loading}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div style={styles.inputRow}>
        <textarea
          ref={inputRef}
          style={styles.textarea}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Pregunta cómo capturar tráfico... (Enter para enviar)"
          rows={2}
          disabled={loading}
        />
        <button
          style={{
            ...styles.sendBtn,
            ...((!input.trim() || loading) ? styles.sendBtnDisabled : {}),
          }}
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
        >
          {loading ? '...' : '➤'}
        </button>
      </div>

      <style>{`
        @keyframes dot-bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    height: '580px',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 20px',
    borderBottom: '1px solid var(--border)',
    background: 'var(--bg-surface)',
    flexShrink: 0,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'var(--accent-green)',
    boxShadow: '0 0 6px var(--accent-green)',
    flexShrink: 0,
  },
  headerTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '14px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  headerSub: {
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--text-muted)',
    marginTop: '1px',
  },
  clearBtn: {
    background: 'none',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    borderRadius: 'var(--radius-sm)',
    padding: '4px 10px',
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    cursor: 'pointer',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  msgRow: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '8px',
  },
  avatar: {
    fontSize: '18px',
    flexShrink: 0,
    marginBottom: '2px',
  },
  bubble: {
    maxWidth: '78%',
    padding: '10px 14px',
    borderRadius: 'var(--radius-md)',
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    lineHeight: '1.6',
  },
  bubbleUser: {
    background: 'rgba(0, 212, 255, 0.12)',
    border: '1px solid rgba(0, 212, 255, 0.25)',
    color: 'var(--text-primary)',
    borderBottomRightRadius: '4px',
  },
  bubbleAssistant: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    color: 'var(--text-secondary)',
    borderBottomLeftRadius: '4px',
  },
  typingBubble: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    padding: '12px 16px',
  },
  dot: {
    display: 'inline-block',
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: 'var(--accent-cyan)',
    animation: 'dot-bounce 1.2s infinite',
  },
  errorMsg: {
    background: 'rgba(255, 68, 68, 0.08)',
    border: '1px solid rgba(255, 68, 68, 0.25)',
    borderRadius: 'var(--radius-md)',
    padding: '10px 14px',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--accent-red)',
  },
  quickSection: {
    padding: '10px 16px',
    borderTop: '1px solid var(--border)',
    flexShrink: 0,
  },
  quickLabel: {
    fontSize: '10px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: '6px',
  },
  quickList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  quickBtn: {
    background: 'rgba(0, 212, 255, 0.06)',
    border: '1px solid rgba(0, 212, 255, 0.2)',
    color: 'var(--accent-cyan)',
    borderRadius: 'var(--radius-sm)',
    padding: '4px 10px',
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  },
  inputRow: {
    display: 'flex',
    gap: '8px',
    padding: '12px 16px',
    borderTop: '1px solid var(--border)',
    background: 'var(--bg-surface)',
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    background: 'var(--bg-input)',
    border: '1px solid var(--border-bright)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    padding: '8px 12px',
    resize: 'none',
    outline: 'none',
    lineHeight: '1.5',
  },
  sendBtn: {
    background: 'var(--accent-cyan)',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    color: '#000',
    fontSize: '16px',
    fontWeight: '700',
    width: '44px',
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'opacity 0.15s',
  },
  sendBtnDisabled: {
    opacity: 0.35,
    cursor: 'not-allowed',
  },
};
