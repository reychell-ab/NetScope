/**
 * routes/analyze.js
 * Define el endpoint POST /api/analyze.
 * Recibe el archivo .pcapng vía multer, lo procesa y devuelve el reporte JSON.
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const tsharkService = require('../services/tsharkService');
const tcpAnalyzer = require('../services/tcpAnalyzer');
const udpAnalyzer = require('../services/udpAnalyzer');
const protocolClassifier = require('../services/protocolClassifier');
const aiSummaryService = require('../services/aiSummaryService');

const router = express.Router();

// ─── Configuración de Multer ───────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    // Nombre único para evitar colisiones
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

// Filtro: solo aceptar .pcapng y .pcap
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.pcapng' || ext === '.pcap') {
    cb(null, true);
  } else {
    cb(new Error('Formato no válido. Solo se aceptan archivos .pcapng o .pcap.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB máximo
});

// ─── Endpoint principal ────────────────────────────────────────────────────────
router.post('/analyze', upload.single('file'), async (req, res) => {
  const filePath = req.file?.path;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió ningún archivo.' });
    }

    console.log(`📂 Procesando archivo: ${req.file.originalname} (${req.file.size} bytes)`);

    // 1. Extraer datos crudos con tshark
    const rawData = await tsharkService.extractRawData(filePath);

    // 2. Analizar TCP
    const tcpStats = tcpAnalyzer.analyze(rawData.packets);

    // 3. Analizar UDP
    const udpStats = udpAnalyzer.analyze(rawData.packets);

    // 4. Clasificar protocolos de aplicación
    const protocols = protocolClassifier.classify(rawData.packets);

    // 5. Generar resumen con IA/heurística
    const aiSummary = aiSummaryService.generateSummary({ tcpStats, udpStats, protocols, packets: rawData.packets });

    // 6. Armar reporte final
    const report = {
      meta: {
        filename: req.file.originalname,
        fileSize: req.file.size,
        analyzedAt: new Date().toISOString(),
        totalPackets: rawData.totalPackets,
        captureDuration: rawData.captureDuration,
      },
      tcpStats,
      udpStats,
      protocols,
      aiSummary,
    };

    return res.json({ success: true, report });
  } catch (err) {
    console.error('❌ Error al analizar el archivo:', err.message);
    return res.status(500).json({ error: err.message || 'Error interno al procesar el archivo.' });
  } finally {
    // Eliminar el archivo temporal después de procesar
    if (filePath && fs.existsSync(filePath)) {
      fs.unlink(filePath, (unlinkErr) => {
        if (unlinkErr) console.warn('⚠️  No se pudo eliminar archivo temporal:', unlinkErr.message);
      });
    }
  }
});

// Manejo de errores de multer
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

module.exports = router;
