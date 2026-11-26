const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./config/db');
const utilisateursRoutes = require('./routes/utilisateurs.routes');
const authRoutes = require('./routes/auth.routes');
const doctorRoutes = require('./routes/doctor.routes'); // New Dashboard Routes
const stagesRoutes = require('./routes/stages.routes');
const candidaturesRoutes = require('./routes/candidatures.routes');
const affectationsRoutes = require('./routes/affectations.routes');
const evaluationsRoutes = require('./routes/evaluations.routes');
const documentsRoutes = require('./routes/documents.routes');
const encadrantsRoutes = require('./routes/encadrants.routes');
const messagesRoutes = require('./routes/messages.routes');
const savedStagesRoutes = require('./routes/saved-stages.routes');
const etudiantsRoutes = require('./routes/etudiants.routes');
const adminRoutes = require('./routes/admin.routes');
const hopitauxRoutes = require('./routes/hopitaux.routes');
const applicationsRoutes = require('./routes/applications.routes');

const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const app = express();

// Security & Optimization Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }, // Allow serving static files (uploads)
}));
app.use(compression());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Standard Middlewares
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Serve uploaded files

app.use('/api/stages', stagesRoutes);

// Route de test pour la BDD
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 + 1 AS result');
    res.json({ status: 'ok', db: true, result: rows[0].result });
  } catch (error) {
    console.error('Erreur /api/health :', error);
    res.status(500).json({ status: 'error', db: false });
  }
});

// Routes utilisateurs
app.use('/api/utilisateurs', utilisateursRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/stages', stagesRoutes);
app.use('/api/candidatures', candidaturesRoutes);
app.use('/api/affectations', affectationsRoutes);
app.use('/api/evaluations', evaluationsRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/encadrants', encadrantsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/saved-stages', savedStagesRoutes);
app.use('/api/etudiants', etudiantsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/hopitaux', hopitauxRoutes);
app.use('/api/applications', applicationsRoutes);
const fs = require('fs');
const path = require('path');

async function initDb() {
  try {
    const sqlPath = path.join(__dirname, '../database.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);

    for (const statement of statements) {
      // Use a separate connection or the pool. Pool is fine but simple query might fail on multi.
      // We iterate.
      try {
        await pool.query(statement);
      } catch (err) {
        // Ignore table exists errors
        if (err.code !== 'ER_TABLE_EXISTS_ERROR') {
          // console.error('DB Init partial error (might be ok):', err.message);
        }
      }
    }
    console.log('✅ Base de données synchronisée');
  } catch (error) {
    console.error('❌ Erreur initialisation DB:', error);
  }
}

// Lancement du serveur
const PORT = process.env.PORT || 3000;
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ Serveur démarré sur le port ${PORT} `);
  });
});
