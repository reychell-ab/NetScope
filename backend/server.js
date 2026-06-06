/**
 * server.js
 * Punto de entrada del servidor Express.
 * Configura middlewares, rutas y arranca el servidor en el puerto definido.
 */

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const analyzeRouter = require('./routes/analyze');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Middlewares ───────────────────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Asegurar que la carpeta /uploads exista al iniciar
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ─── Rutas ─────────────────────────────────────────────────────────────────────
app.use('/api', analyzeRouter);

// Health-check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Servidor PCAP Analyzer corriendo.' });
});

// ─── Arrancar servidor ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅  Servidor corriendo en http://localhost:${PORT}`);
});
