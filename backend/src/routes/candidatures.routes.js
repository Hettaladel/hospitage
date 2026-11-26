const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

/**
 * POST /api/candidatures
 * Un étudiant postule à un stage
 * Body :
 * {
 *   "id_stage": 1,
 *   "lettre_motivation": "..."
 * }
 */
router.post('/', auth('ETUDIANT'), async (req, res) => {
  const { id_stage, lettre_motivation } = req.body;
  const id_utilisateur = req.user.id_utilisateur;

  if (!id_stage) {
    return res.status(400).json({ message: 'id_stage est obligatoire' });
  }

  try {
    // Récupérer l'étudiant lié à l'utilisateur connecté
    const [etudiants] = await pool.query(
      'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
      [id_utilisateur]
    );

    if (etudiants.length === 0) {
      return res.status(400).json({ message: 'Profil étudiant introuvable' });
    }

    const id_etudiant = etudiants[0].id_etudiant;

    // Vérifier que le stage existe et est publié
    const [stages] = await pool.query(
      'SELECT id_stage, statut FROM stages WHERE id_stage = ?',
      [id_stage]
    );

    if (stages.length === 0) {
      return res.status(404).json({ message: 'Stage introuvable' });
    }

    if (stages[0].statut !== 'PUBLIE') {
      return res.status(400).json({ message: 'Ce stage n\'est pas ouvert aux candidatures' });
    }

    // Vérifier s'il existe déjà une candidature pour ce stage
    const [existing] = await pool.query(
      'SELECT id_candidature FROM candidatures WHERE id_etudiant = ? AND id_stage = ?',
      [id_etudiant, id_stage]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'Vous avez déjà postulé à ce stage' });
    }

    // Insérer la candidature
    const [result] = await pool.query(
      `INSERT INTO candidatures (id_etudiant, id_stage, lettre_motivation, statut)
       VALUES (?, ?, ?, 'EN_ATTENTE')`,
      [id_etudiant, id_stage, lettre_motivation || null]
    );

    res.status(201).json({
      message: 'Candidature envoyée avec succès',
      id_candidature: result.insertId,
    });
  } catch (error) {
    console.error('Erreur POST /api/candidatures :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * GET /api/candidatures/mes
 * L'étudiant voit ses propres candidatures
 */
router.get('/mes', auth('ETUDIANT'), async (req, res) => {
  const id_utilisateur = req.user.id_utilisateur;

  try {
    const [etudiants] = await pool.query(
      'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
      [id_utilisateur]
    );

    if (etudiants.length === 0) {
      return res.status(400).json({ message: 'Profil étudiant introuvable' });
    }

    const id_etudiant = etudiants[0].id_etudiant;

    const [rows] = await pool.query(
      `SELECT c.id_candidature,
              c.date_candidature,
              c.statut,
              c.lettre_motivation,
              c.commentaires,
              s.id_stage,
              s.titre,
              s.date_debut,
              s.date_fin
       FROM candidatures c
       JOIN stages s ON c.id_stage = s.id_stage
       WHERE c.id_etudiant = ?
       ORDER BY c.date_candidature DESC`,
      [id_etudiant]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/candidatures/mes :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * GET /api/candidatures/etudiant/:id_etudiant/stage/:id_stage
 * Check if a student has already applied to a specific stage
 */
router.get('/etudiant/:id_etudiant/stage/:id_stage', async (req, res) => {
  const { id_etudiant, id_stage } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT c.id_candidature,
              c.date_candidature,
              c.statut,
              c.lettre_motivation,
              c.commentaires
       FROM candidatures c
       WHERE c.id_etudiant = ? AND c.id_stage = ?`,
      [id_etudiant, id_stage]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/candidatures/etudiant/:id_etudiant/stage/:id_stage :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * GET /api/candidatures/stage/:id_stage
 * L'hôpital (ou l'admin) voit les candidatures pour un stage
 */
router.get('/stage/:id_stage', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const { id_stage } = req.params;
  const id_utilisateur = req.user.id_utilisateur;
  const role = req.user.role;

  try {
    // Si HOPITAL, vérifier que le stage lui appartient
    if (role === 'HOPITAL') {
      const [rowsCheck] = await pool.query(
        `SELECT s.id_stage
         FROM stages s
         JOIN services srv ON s.id_service = srv.id_service
         JOIN hopitaux h ON srv.id_hopital = h.id_hopital
         WHERE s.id_stage = ? AND h.id_utilisateur = ?`,
        [id_stage, id_utilisateur]
      );

      if (rowsCheck.length === 0) {
        return res.status(403).json({ message: 'Vous n\'avez pas accès à ce stage' });
      }
    }

    const [rows] = await pool.query(
      `SELECT c.id_candidature,
              c.date_candidature,
              c.statut,
              c.lettre_motivation,
              c.commentaires,
              e.id_etudiant,
              u.nom,
              u.prenom,
              e.matricule,
              e.niveau_etude,
              e.specialite
       FROM candidatures c
       JOIN etudiants e ON c.id_etudiant = e.id_etudiant
       JOIN utilisateurs u ON e.id_utilisateur = u.id_utilisateur
       WHERE c.id_stage = ?
       ORDER BY c.date_candidature DESC`,
      [id_stage]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/candidatures/stage/:id_stage :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * PATCH /api/candidatures/:id_candidature/statut
 * L'hôpital ou l'admin accepte/refuse une candidature
 * Body :
 * {
 *   "statut": "ACCEPTEE" | "REFUSEE" | "ANNULEE"
 *   "commentaires": "..."
 * }
 */
router.patch('/:id_candidature/statut', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const { id_candidature } = req.params;
  const { statut, commentaires } = req.body;
  const id_utilisateur = req.user.id_utilisateur;
  const role = req.user.role;

  const statutsAutorises = ['EN_ATTENTE', 'ACCEPTEE', 'REFUSEE', 'ANNULEE'];

  if (!statut || !statutsAutorises.includes(statut)) {
    return res.status(400).json({ message: 'Statut invalide' });
  }

  try {
    // Vérifier que la candidature existe
    const [rows] = await pool.query(
      `SELECT c.id_candidature, c.id_stage
       FROM candidatures c
       WHERE c.id_candidature = ?`,
      [id_candidature]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Candidature introuvable' });
    }

    const id_stage = rows[0].id_stage;

    // Si HOPITAL, vérifier qu'il s'agit bien d'un de ses stages
    if (role === 'HOPITAL') {
      const [rowsCheck] = await pool.query(
        `SELECT s.id_stage
         FROM stages s
         JOIN services srv ON s.id_service = srv.id_service
         JOIN hopitaux h ON srv.id_hopital = h.id_hopital
         WHERE s.id_stage = ? AND h.id_utilisateur = ?`,
        [id_stage, id_utilisateur]
      );

      if (rowsCheck.length === 0) {
        return res.status(403).json({ message: 'Vous n\'avez pas accès à cette candidature' });
      }
    }

    await pool.query(
      `UPDATE candidatures
       SET statut = ?, commentaires = ?
       WHERE id_candidature = ?`,
      [statut, commentaires || null, id_candidature]
    );

    res.json({ message: 'Statut de la candidature mis à jour avec succès' });
  } catch (error) {
    console.error('Erreur PATCH /api/candidatures/:id_candidature/statut :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
