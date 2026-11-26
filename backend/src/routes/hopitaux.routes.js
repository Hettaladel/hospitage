const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all hospitals
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM hopitaux ORDER BY nom');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching hospitals:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des hôpitaux' });
    }
});

// Add a new hospital (Admin only)
router.post('/', auth('ADMIN'), async (req, res) => {
    const { nom, adresse, ville } = req.body;
    if (!nom || !ville) {
        return res.status(400).json({ message: 'Le nom et la ville sont requis' });
    }

    try {
        const [result] = await pool.query(
            'INSERT INTO hopitaux (nom, adresse, ville) VALUES (?, ?, ?)',
            [nom, adresse, ville]
        );
        res.status(201).json({
            id_hopital: result.insertId,
            nom,
            adresse,
            ville
        });
    } catch (error) {
        console.error('Error adding hospital:', error);
        res.status(500).json({ message: 'Erreur lors de l\'ajout de l\'hôpital' });
    }
});

// Update a hospital (Admin only)
router.put('/:id', auth('ADMIN'), async (req, res) => {
    const { id } = req.params;
    const { nom, adresse, ville } = req.body;

    try {
        const [result] = await pool.query(
            'UPDATE hopitaux SET nom = ?, adresse = ?, ville = ? WHERE id_hopital = ?',
            [nom, adresse, ville, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Hôpital non trouvé' });
        }

        res.json({ id_hopital: id, nom, adresse, ville });
    } catch (error) {
        console.error('Error updating hospital:', error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour de l\'hôpital' });
    }
});

// Delete a hospital (Admin only)
router.delete('/:id', auth('ADMIN'), async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await pool.query('DELETE FROM hopitaux WHERE id_hopital = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Hôpital non trouvé' });
        }

        res.json({ message: 'Hôpital supprimé avec succès' });
    } catch (error) {
        console.error('Error deleting hospital:', error);
        res.status(500).json({ message: 'Erreur lors de la suppression de l\'hôpital' });
    }
});

module.exports = router;
