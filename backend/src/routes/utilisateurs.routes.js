const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');  


router.get('/', auth('ADMIN'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id_utilisateur, nom, prenom, email, role FROM utilisateurs'
    );
    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /utilisateurs :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
