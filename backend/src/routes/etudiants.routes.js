const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const auth = require('../middleware/auth');

// Get all students (Admin)
router.get('/', auth('ADMIN'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                e.id_etudiant, 
                e.matricule, 
                e.niveau_etude, 
                e.specialite, 
                u.nom, 
                u.prenom, 
                u.email,
                u.id_utilisateur
            FROM etudiants e
            JOIN utilisateurs u ON e.id_utilisateur = u.id_utilisateur
        `);
        res.json(rows);
    } catch (error) {
        console.error('Erreur GET /api/etudiants :', error);
        res.status(500).json({ message: 'Erreur serveur' });
    }
});

// Get etudiant by user ID
router.get('/by-user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const [etudiants] = await pool.query(
            'SELECT id_etudiant, matricule, niveau_etude, specialite FROM etudiants WHERE id_utilisateur = ?',
            [userId]
        );

        if (etudiants.length === 0) {
            return res.status(404).json({ message: 'Étudiant non trouvé' });
        }

        res.json(etudiants[0]);
    } catch (error) {
        console.error('Erreur /etudiants/by-user/:userId GET:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

module.exports = router;
