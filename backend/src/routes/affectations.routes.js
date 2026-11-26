const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

/**
 * 1) POST /api/affectations
 * Création d'une affectation (ADMIN uniquement)
 * Body:
 * {
 *   "id_etudiant": 1,
 *   "id_stage": 2,
 *   "id_candidature": 3 (optionnel)
 * }
 */
router.post('/', auth('ADMIN'), async (req, res) => {
  const { id_etudiant, id_stage, id_candidature } = req.body;

  if (!id_etudiant || !id_stage) {
    return res.status(400).json({ message: 'id_etudiant et id_stage sont obligatoires' });
  }

  try {
    // Vérifier que l'étudiant existe
    const [etuRows] = await pool.query(
      'SELECT id_etudiant FROM etudiants WHERE id_etudiant = ?',
      [id_etudiant]
    );
    if (etuRows.length === 0) {
      return res.status(404).json({ message: 'Étudiant introuvable' });
    }

    // Vérifier que le stage existe
    const [stageRows] = await pool.query(
      'SELECT id_stage FROM stages WHERE id_stage = ?',
      [id_stage]
    );
    if (stageRows.length === 0) {
      return res.status(404).json({ message: 'Stage introuvable' });
    }

    // Vérifier qu'il n'y a pas déjà une affectation pour ce couple
    const [existing] = await pool.query(
      'SELECT id_affectation FROM affectations WHERE id_etudiant = ? AND id_stage = ?',
      [id_etudiant, id_stage]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Cet étudiant est déjà affecté à ce stage' });
    }

    // Créer l'affectation
    const [result] = await pool.query(
      `INSERT INTO affectations (id_etudiant, id_stage, id_candidature, source, statut, presence_validee)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [id_etudiant, id_stage, id_candidature || null, id_candidature ? 'CANDIDATURE' : 'ADMIN', 'EN_COURS']
    );

    res.status(201).json({
      message: 'Affectation créée avec succès',
      id_affectation: result.insertId,
    });
  } catch (error) {
    console.error('Erreur POST /api/affectations :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 2) GET /api/affectations/mes
 * L'étudiant voit ses affectations
 */
router.get('/mes', auth('ETUDIANT'), async (req, res) => {
  const id_utilisateur = req.user.id_utilisateur;

  try {
    const [etuRows] = await pool.query(
      'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
      [id_utilisateur]
    );
    if (etuRows.length === 0) {
      return res.status(400).json({ message: 'Profil étudiant introuvable' });
    }

    const id_etudiant = etuRows[0].id_etudiant;

    const [rows] = await pool.query(
      `SELECT a.id_affectation,
              a.date_affectation,
              a.source,
              a.statut,
              a.presence_validee,
              s.id_stage,
              s.titre,
              s.date_debut,
              s.date_fin
       FROM affectations a
       JOIN stages s ON a.id_stage = s.id_stage
       WHERE a.id_etudiant = ?
       ORDER BY s.date_debut DESC`,
      [id_etudiant]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/affectations/mes :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 3) GET /api/affectations/stage/:id_stage
 * L'hôpital ou l'admin voit les étudiants affectés à un stage
 */
router.get('/stage/:id_stage', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const { id_stage } = req.params;
  const id_utilisateur = req.user.id_utilisateur;
  const role = req.user.role;

  try {
    // Si HOPITAL, vérifier que le stage lui appartient
    if (role === 'HOPITAL') {
      const [checkRows] = await pool.query(
        `SELECT s.id_stage
         FROM stages s
         JOIN services srv ON s.id_service = srv.id_service
         JOIN hopitaux h ON srv.id_hopital = h.id_hopital
         WHERE s.id_stage = ? AND h.id_utilisateur = ?`,
        [id_stage, id_utilisateur]
      );
      if (checkRows.length === 0) {
        return res.status(403).json({ message: 'Vous n\'avez pas accès à ce stage' });
      }
    }

    const [rows] = await pool.query(
      `SELECT a.id_affectation,
              a.date_affectation,
              a.source,
              a.statut,
              a.presence_validee,
              e.id_etudiant,
              e.matricule,
              e.niveau_etude,
              e.specialite,
              u.nom,
              u.prenom
       FROM affectations a
       JOIN etudiants e ON a.id_etudiant = e.id_etudiant
       JOIN utilisateurs u ON e.id_utilisateur = u.id_utilisateur
       WHERE a.id_stage = ?
       ORDER BY u.nom, u.prenom`,
      [id_stage]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/affectations/stage/:id_stage :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 4) PATCH /api/affectations/:id/presence
 * L'hôpital ou l'admin valide la présence
 * Body:
 * {
 *   "presence_validee": true
 * }
 */
router.patch('/:id_affectation/presence', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const { id_affectation } = req.params;
  const { presence_validee } = req.body;
  const id_utilisateur = req.user.id_utilisateur;
  const role = req.user.role;

  try {
    // Vérifier que l'affectation existe et récupérer le stage
    const [rows] = await pool.query(
      `SELECT a.id_affectation, a.id_stage
       FROM affectations a
       WHERE a.id_affectation = ?`,
      [id_affectation]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Affectation introuvable' });
    }

    const id_stage = rows[0].id_stage;

    // Si HOPITAL, vérifier que le stage lui appartient
    if (role === 'HOPITAL') {
      const [checkRows] = await pool.query(
        `SELECT s.id_stage
         FROM stages s
         JOIN services srv ON s.id_service = srv.id_service
         JOIN hopitaux h ON srv.id_hopital = h.id_hopital
         WHERE s.id_stage = ? AND h.id_utilisateur = ?`,
        [id_stage, id_utilisateur]
      );
      if (checkRows.length === 0) {
        return res.status(403).json({ message: 'Vous n\'avez pas accès à cette affectation' });
      }
    }

    await pool.query(
      `UPDATE affectations
       SET presence_validee = ?
       WHERE id_affectation = ?`,
      [presence_validee ? 1 : 0, id_affectation]
    );

    res.json({ message: 'Présence mise à jour avec succès' });
  } catch (error) {
    console.error('Erreur PATCH /api/affectations/:id_affectation/presence :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 5) PATCH /api/affectations/:id/statut
 * ADMIN uniquement : changer le statut du stage pour cet étudiant
 * Body:
 * {
 *   "statut": "EN_COURS" | "TERMINE" | "ANNULE"
 * }
 */
router.patch('/:id_affectation/statut', auth('ADMIN'), async (req, res) => {
  const { id_affectation } = req.params;
  const { statut } = req.body;

  const statutsAutorises = ['EN_COURS', 'TERMINE', 'ANNULE'];

  if (!statut || !statutsAutorises.includes(statut)) {
    return res.status(400).json({ message: 'Statut invalide' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id_affectation FROM affectations WHERE id_affectation = ?',
      [id_affectation]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Affectation introuvable' });
    }

    await pool.query(
      `UPDATE affectations
       SET statut = ?
       WHERE id_affectation = ?`,
      [statut, id_affectation]
    );

    res.json({ message: 'Statut de l\'affectation mis à jour avec succès' });
  } catch (error) {
    console.error('Erreur PATCH /api/affectations/:id_affectation/statut :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
