# 🔍 NetScope — Analizador de Tráfico de Red

Aplicación web completa para analizar archivos de captura de tráfico de red en formato `.pcapng` / `.pcap`, enfocada en la **Capa de Transporte del modelo OSI/TCP-IP**.

---

## 📸 Características

- **Carga de archivos** `.pcapng` / `.pcap` desde el navegador (drag & drop o selección)
- **Análisis TCP**: sesiones, three-way handshake, cierres FIN/RST, flujos y puertos
- **Análisis UDP**: datagramas, flujos, puertos, tráfico multicast/broadcast
- **Clasificación de protocolos** de aplicación por número de puerto (HTTP, HTTPS, DNS, SSH, FTP, SMTP, RDP, DHCP, NTP y más)
- **Resumen con IA local**: módulo heurístico que genera observaciones narrativas del tráfico
- **Interfaz React** moderna con visualizaciones y tablas interactivas

---

## 🏗️ Arquitectura

```
pcap-analyzer/
├── backend/                    # Servidor Node.js + Express
│   ├── routes/
│   │   └── analyze.js         # Endpoint POST /api/analyze
│   ├── services/
│   │   ├── tsharkService.js   # Extracción de paquetes con tshark
│   │   ├── tcpAnalyzer.js     # Análisis de sesiones TCP
│   │   ├── udpAnalyzer.js     # Análisis de datagramas UDP
│   │   ├── protocolClassifier.js  # Clasificación de protocolos
│   │   └── aiSummaryService.js    # Generador de resumen IA
│   ├── uploads/               # Almacenamiento temporal de archivos
│   ├── server.js              # Punto de entrada del servidor
│   └── package.json
├── frontend/                  # Aplicación React + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileUploader.jsx   # Zona de carga de archivos
│   │   │   ├── LoadingScreen.jsx  # Indicador de procesamiento
│   │   │   ├── ReportView.jsx     # Vista completa del reporte
│   │   │   ├── StatCard.jsx       # Tarjeta de métrica
│   │   │   ├── SectionHeader.jsx  # Encabezado de sección
│   │   │   ├── DataTable.jsx      # Tabla de flujos/puertos
│   │   │   └── ProtocolChart.jsx  # Gráfico de protocolos
│   │   ├── hooks/
│   │   │   └── useAnalyzer.js    # Hook de llamada al API
│   │   ├── utils/
│   │   │   └── formatters.js     # Utilidades de formato
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── pnpm-workspace.yaml
└── package.json
```

---

## ✅ Requisitos Previos

| Requisito | Versión mínima | Notas |
|-----------|----------------|-------|
| **Node.js** | 18.x o superior | [nodejs.org](https://nodejs.org) |
| **pnpm** | 8.x o superior | `npm install -g pnpm` |
| **tshark** | 3.x o superior | Incluido con Wireshark |

### Instalar tshark

**Ubuntu/Debian:**
```bash
sudo apt install tshark
```

**macOS (Homebrew):**
```bash
brew install wireshark
```

**Windows:**
Descargar Wireshark desde [wireshark.org](https://www.wireshark.org/download.html).  
Asegurarse de que `tshark.exe` esté en el PATH del sistema.

Verificar instalación:
```bash
tshark --version
```

---

## 🚀 Instalación y Ejecución

### 1. Clonar o descomprimir el proyecto

```bash
cd pcap-analyzer
```

### 2. Instalar todas las dependencias (desde la raíz)

```bash
pnpm install
```

### 3. Ejecutar el backend

```bash
cd backend
pnpm dev
```

El servidor arrancará en: `http://localhost:3001`

### 4. Ejecutar el frontend (en otra terminal)

```bash
cd frontend
pnpm dev
```

La interfaz web estará disponible en: `http://localhost:5173`

### Alternativa: Ejecutar ambos con un solo comando (desde la raíz)

```bash
pnpm dev
```

---

## 📁 Cómo analizar un archivo .pcapng

1. Abre `http://localhost:5173` en tu navegador
2. Arrastra el archivo `.pcapng` a la zona de carga, o haz clic para seleccionarlo
3. Presiona el botón **"Analizar captura"**
4. Espera mientras el backend procesa el archivo con tshark
5. Explora el reporte completo con estadísticas TCP, UDP, protocolos e IA

### Capturar tráfico para pruebas

Con **Wireshark**: iniciar captura → detener → Archivo → Guardar como → `.pcapng`

Con **tcpdump**:
```bash
sudo tcpdump -i eth0 -w captura.pcapng
```

---

## 🔬 Explicación técnica del análisis

### Detección de sesiones TCP

tshark asigna automáticamente un índice de flujo (`tcp.stream`) a cada sesión TCP.  
El analyzer agrupa los paquetes por este índice para identificar conversaciones individuales.

### Detección de Three-Way Handshake

Se analiza la secuencia de flags TCP en cada flujo:
- **SYN** (`0x002`): primer paquete sin ACK — inicio de conexión
- **SYN+ACK** (`0x012`): respuesta del servidor
- **ACK** (`0x010`): confirmación del cliente — handshake completo

Un handshake se considera **completo** cuando los tres pasos aparecen en orden dentro del mismo flujo.

### Detección de FIN y RST

- **FIN** (`0x001`): cierre ordenado — el host señala que no enviará más datos
- **RST** (`0x004`): cierre abrupto — la conexión fue rechazada o interrumpida

### Análisis de datagramas UDP

UDP no tiene sesiones formales. El analyzer agrupa los paquetes por el par  
`IP_origen:puerto_origen → IP_destino:puerto_destino` para identificar "flujos" o conversaciones UDP.

Se detecta tráfico **multicast** (rango 224.0.0.0/4) y **broadcast** (255.255.255.255 o últimos octetos .255).

### Clasificación de protocolos de aplicación

Se usa una tabla de puertos bien conocidos (IANA) junto con el campo `_ws.col.Protocol` que tshark detecta mediante análisis de disección profunda de paquetes (DPI).  
La clasificación da prioridad al protocolo detectado por tshark y usa el puerto como fallback.

### Módulo de IA (heurística local)

El módulo `aiSummaryService.js` implementa un sistema de reglas que evalúa los resultados numéricos y produce observaciones narrativas contextualizadas, sin depender de APIs externas ni modelos de lenguaje.

---

## 🌐 API REST

### `POST /api/analyze`

**Request:** `multipart/form-data` con campo `file` (.pcap o .pcapng)

**Response JSON:**
```json
{
  "success": true,
  "report": {
    "meta": { "filename": "...", "fileSize": 123456, "totalPackets": 5000, "captureDuration": 30.5 },
    "tcpStats": {
      "totalSessions": 120,
      "completedHandshakes": 95,
      "incompleteConnections": 25,
      "finCloses": 80,
      "rstCloses": 15,
      "topPorts": [{ "port": 443, "count": 3200 }],
      "topFlows": [{ "src": "192.168.1.10:54321", "dst": "8.8.8.8:443", "packets": 150 }]
    },
    "udpStats": {
      "totalDatagrams": 800,
      "totalFlows": 45,
      "topFlows": [...],
      "topPorts": [...],
      "multicastCount": 12,
      "broadcastCount": 5,
      "specialTraffic": ["Multicast 224.0.0.251"]
    },
    "protocols": [{ "name": "HTTPS/TLS", "count": 3200, "color": "#10B981" }],
    "aiSummary": {
      "severity": "normal",
      "observations": ["📊 El tráfico predominante es TCP (80%)...", "..."]
    }
  }
}
```

---

## 🛠️ Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Backend | Node.js 18, Express 4, Multer |
| Análisis | tshark (child_process) |
| Frontend | React 18, Vite 5 |
| Gráficos | Recharts |
| Gestor de paquetes | pnpm (workspace) |

---

## 📄 Licencia

Proyecto académico — uso educativo libre.
