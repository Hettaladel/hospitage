const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload.middleware');

/**
 * POST /api/applications/apply/:stageId
 * Submit application for a stage
 */
router.post('/apply/:stageId', auth(['ETUDIANT']), upload.fields([
    { name: 'cv', maxCount: 1 },
    { name: 'documents', maxCount: 4 }
]), async (req, res) => {
    const { stageId } = req.params;
    const { lettre_motivation } = req.body;

    try {
        // Get student ID from authenticated user
        const [student] = await pool.query(
            'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
            [req.user.id_utilisateur]
        );

        if (student.length === 0) {
            return res.status(404).json({ message: 'Étudiant non trouvé' });
        }

        const id_etudiant = student[0].id_etudiant;

        // Check if already applied
        const [existing] = await pool.query(
            'SELECT id_candidature FROM candidatures WHERE id_stage = ? AND id_etudiant = ?',
            [stageId, id_etudiant]
        );

        if (existing.length > 0) {
            return res.status(400).json({ message: 'Vous avez déjà postulé à ce stage' });
        }

        // Get file paths
        const cvPath = req.files?.cv ? req.files.cv[0].filename : null;
        const documentsArray = req.files?.documents ? req.files.documents.map(f => f.filename) : [];
        const documentsJson = JSON.stringify(documentsArray);

        // Insert application
        const [result] = await pool.query(
            `INSERT INTO candidatures (id_stage, id_etudiant, message_motivation, cv_path, documents_supplementaires)
       VALUES (?, ?, ?, ?, ?)`,
            [stageId, id_etudiant, lettre_motivation, cvPath, documentsJson]
        );

        res.status(201).json({
            message: 'Candidature envoyée avec succès',
            id_candidature: result.insertId
        });
    } catch (error) {
        console.error('Error submitting application:', error);
        res.status(500).json({ message: 'Erreur lors de l\'envoi de la candidature' });
    }
});

/**
 * GET /api/applications/student
 * Get all applications for the authenticated student
 */
router.get('/student', auth(['ETUDIANT']), async (req, res) => {
    try {
        const [student] = await pool.query(
            'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
            [req.user.id_utilisateur]
        );

        if (student.length === 0) {
            return res.status(404).json({ message: 'Étudiant non trouvé' });
        }

        const [applications] = await pool.query(
            `SELECT 
        c.*,
        s.titre as stage_titre,
        s.lieu,
        s.date_debut,
        s.date_fin,
        h.nom as nom_hopital,
        s.date_fin,
        h.nom as nom_hopital,
        CONCAT(u.nom, ' ', u.prenom) as encadrant_nom,
        u.id_utilisateur as encadrant_user_id
       FROM candidatures c
       JOIN stages s ON c.id_stage = s.id_stage
       LEFT JOIN services serv ON s.id_service = serv.id_service
       LEFT JOIN hopitaux h ON serv.id_hopital = h.id_hopital
       LEFT JOIN encadrants enc ON s.id_encadrant = enc.id_encadrant
       LEFT JOIN utilisateurs u ON enc.id_utilisateur = u.id_utilisateur
       WHERE c.id_etudiant = ?
       ORDER BY c.date_candidature DESC`,
            [student[0].id_etudiant]
        );

        res.json(applications);
    } catch (error) {
        console.error('Error fetching student applications:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des candidatures' });
    }
});

/**
 * GET /api/applications/stage/:stageId
 * Get all applications for a specific stage (for doctors)
 */
router.get('/stage/:stageId', auth(['ENCADRANT', 'ADMIN']), async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT 
        c.*,
        CONCAT(u.nom, ' ', u.prenom) as etudiant_nom,
        u.email as etudiant_email,
        et.annee_etude,
        et.matricule
       FROM candidatures c
       JOIN etudiants et ON c.id_etudiant = et.id_etudiant
       JOIN utilisateurs u ON et.id_utilisateur = u.id_utilisateur
       WHERE c.id_stage = ?
       ORDER BY c.date_candidature DESC`,
            [req.params.stageId]
        );

        res.json(applications);
    } catch (error) {
        console.error('Error fetching stage applications:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des candidatures' });
    }
});

/**
 * PUT /api/applications/:id/status
 * Update application status (accept/reject)
 */
router.put('/:id/status', auth(['ENCADRANT', 'ADMIN']), async (req, res) => {
    const { statut, message_reponse } = req.body;

    if (!['ACCEPTEE', 'REFUSEE'].includes(statut)) {
        return res.status(400).json({ message: 'Statut invalide' });
    }

    try {
        await pool.query(
            `UPDATE candidatures 
       SET statut = ?, message_reponse = ?, date_reponse = NOW()
       WHERE id_candidature = ?`,
            [statut, message_reponse, req.params.id]
        );

        res.json({ message: 'Statut mis à jour avec succès' });
    } catch (error) {
        console.error('Error updating application status:', error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour du statut' });
    }
});

/**
 * DELETE /api/applications/:id
 * Cancel an application (only if EN_ATTENTE)
 */
router.delete('/:id', auth(['ETUDIANT']), async (req, res) => {
    try {
        // Get student ID from authenticated user
        const [student] = await pool.query(
            'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
            [req.user.id_utilisateur]
        );

        if (student.length === 0) {
            return res.status(404).json({ message: 'Étudiant non trouvé' });
        }

        const id_etudiant = student[0].id_etudiant;
        const id_candidature = req.params.id;

        // Check if application exists and belongs to student
        const [application] = await pool.query(
            'SELECT * FROM candidatures WHERE id_candidature = ?',
            [id_candidature]
        );

        if (application.length === 0) {
            return res.status(404).json({ message: 'Candidature non trouvée' });
        }

        if (application[0].id_etudiant !== id_etudiant) {
            return res.status(403).json({ message: 'Non autorisé' });
        }

        if (application[0].statut !== 'EN_ATTENTE') {
            return res.status(400).json({ message: 'Impossible d\'annuler une candidature déjà traitée' });
        }

        // Delete application (Hard delete per plan)
        await pool.query(
            'DELETE FROM candidatures WHERE id_candidature = ?',
            [id_candidature]
        );

        res.json({ message: 'Candidature annulée avec succès' });
    } catch (error) {
        console.error('Error canceling application:', error);
        res.status(500).json({ message: 'Erreur lors de l\'annulation' });
    }
});

module.exports = router;
