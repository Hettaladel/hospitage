const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Save a stage
router.post('/', async (req, res) => {
    try {
        const { id_etudiant, id_stage } = req.body;

        if (!id_etudiant || !id_stage) {
            return res.status(400).json({ message: 'Données manquantes' });
        }

        const [result] = await pool.query(
            'INSERT INTO stages_sauvegardes (id_etudiant, id_stage) VALUES (?, ?)',
            [id_etudiant, id_stage]
        );

        res.status(201).json({
            message: 'Stage sauvegardé',
            id_sauvegarde: result.insertId
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Stage déjà sauvegardé' });
        }
        console.error('Erreur /saved-stages POST:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Remove saved stage
router.delete('/:etudiantId/:stageId', async (req, res) => {
    try {
        const { etudiantId, stageId } = req.params;

        await pool.query(
            'DELETE FROM stages_sauvegardes WHERE id_etudiant = ? AND id_stage = ?',
            [etudiantId, stageId]
        );

        res.json({ message: 'Stage retiré des sauvegardes' });
    } catch (error) {
        console.error('Erreur /saved-stages DELETE:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Get student's saved stages
router.get('/etudiant/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [stages] = await pool.query(
            `SELECT ss.id_sauvegarde, ss.date_sauvegarde,
              s.id_stage, s.titre, s.description, s.lieu, s.date_debut, s.date_fin, s.nb_places,
              h.nom as nom_hopital, srv.nom_service
       FROM stages_sauvegardes ss
       JOIN stages s ON ss.id_stage = s.id_stage
       JOIN services srv ON s.id_service = srv.id_service
       JOIN hopitaux h ON srv.id_hopital = h.id_hopital
       WHERE ss.id_etudiant = ?
       ORDER BY ss.date_sauvegarde DESC`,
            [id]
        );

        res.json(stages);
    } catch (error) {
        console.error('Erreur /saved-stages/etudiant/:id GET:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Check if stage is saved
router.get('/check/:etudiantId/:stageId', async (req, res) => {
    try {
        const { etudiantId, stageId } = req.params;

        const [result] = await pool.query(
            'SELECT id_sauvegarde FROM stages_sauvegardes WHERE id_etudiant = ? AND id_stage = ?',
            [etudiantId, stageId]
        );

        res.json({ isSaved: result.length > 0 });
    } catch (error) {
        console.error('Erreur /saved-stages/check GET:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

module.exports = router;
