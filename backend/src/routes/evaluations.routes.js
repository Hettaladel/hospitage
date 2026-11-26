const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

/**
 * 1) POST /api/evaluations
 * Création ou mise à jour d'une évaluation (HOPITAL ou ADMIN)
 * Body:
 * {
 *   "id_affectation": 1,
 *   "note_competence": 4,
 *   "note_comportement": 5,
 *   "note_ponctualite": 5,
 *   "commentaire": "Très bon stage"
 * }
 */
router.post('/', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const {
    id_affectation,
    note_competence,
    note_comportement,
    note_ponctualite,
    commentaire,
  } = req.body;

  const id_utilisateur = req.user.id_utilisateur;
  const role = req.user.role;

  if (!id_affectation) {
    return res.status(400).json({ message: 'id_affectation est obligatoire' });
  }

  try {
    // Vérifier que l'affectation existe et récupérer le stage
    const [affRows] = await pool.query(
      `SELECT a.id_affectation, a.id_stage
       FROM affectations a
       WHERE a.id_affectation = ?`,
      [id_affectation]
    );

    if (affRows.length === 0) {
      return res.status(404).json({ message: 'Affectation introuvable' });
    }

    const id_stage = affRows[0].id_stage;

    // Si HOPITAL, vérifier que ce stage appartient bien à cet hôpital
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

    // Vérifier si une évaluation existe déjà pour cette affectation
    const [evalRows] = await pool.query(
      'SELECT id_evaluation FROM evaluations WHERE id_affectation = ?',
      [id_affectation]
    );

    if (evalRows.length === 0) {
      // Création
      const [result] = await pool.query(
        `INSERT INTO evaluations
         (id_affectation, id_evaluateur, note_competence, note_comportement, note_ponctualite, commentaire)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          id_affectation,
          id_utilisateur,
          note_competence ?? null,
          note_comportement ?? null,
          note_ponctualite ?? null,
          commentaire ?? null,
        ]
      );

      return res.status(201).json({
        message: 'Évaluation créée avec succès',
        id_evaluation: result.insertId,
      });
    } else {
      // Mise à jour
      const id_evaluation = evalRows[0].id_evaluation;

      await pool.query(
        `UPDATE evaluations
         SET id_evaluateur = ?, note_competence = ?, note_comportement = ?, note_ponctualite = ?, commentaire = ?
         WHERE id_evaluation = ?`,
        [
          id_utilisateur,
          note_competence ?? null,
          note_comportement ?? null,
          note_ponctualite ?? null,
          commentaire ?? null,
          id_evaluation,
        ]
      );

      return res.json({ message: 'Évaluation mise à jour avec succès' });
    }
  } catch (error) {
    console.error('Erreur POST /api/evaluations :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 2) GET /api/evaluations/mes
 * L'étudiant voit ses évaluations
 */
router.get('/mes', auth('ETUDIANT'), async (req, res) => {
  const id_utilisateur = req.user.id_utilisateur;

  try {
    // Récupérer l'id_etudiant
    const [etuRows] = await pool.query(
      'SELECT id_etudiant FROM etudiants WHERE id_utilisateur = ?',
      [id_utilisateur]
    );

    if (etuRows.length === 0) {
      return res.status(400).json({ message: 'Profil étudiant introuvable' });
    }

    const id_etudiant = etuRows[0].id_etudiant;

    const [rows] = await pool.query(
      `SELECT ev.id_evaluation,
              ev.date_evaluation,
              ev.note_competence,
              ev.note_comportement,
              ev.note_ponctualite,
              ev.commentaire,
              a.id_affectation,
              s.id_stage,
              s.titre,
              s.date_debut,
              s.date_fin,
              srv.nom_service,
              h.nom AS nom_hopital
       FROM evaluations ev
       JOIN affectations a ON ev.id_affectation = a.id_affectation
       JOIN stages s ON a.id_stage = s.id_stage
       JOIN services srv ON s.id_service = srv.id_service
       JOIN hopitaux h ON srv.id_hopital = h.id_hopital
       WHERE a.id_etudiant = ?
       ORDER BY ev.date_evaluation DESC`,
      [id_etudiant]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/evaluations/mes :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 3) GET /api/evaluations/stage/:id_stage
 * L'hôpital ou l'admin voit les évaluations des étudiants d'un stage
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
      `SELECT ev.id_evaluation,
              ev.date_evaluation,
              ev.note_competence,
              ev.note_comportement,
              ev.note_ponctualite,
              ev.commentaire,
              a.id_affectation,
              e.id_etudiant,
              e.matricule,
              e.niveau_etude,
              e.specialite,
              u.nom,
              u.prenom
       FROM evaluations ev
       JOIN affectations a ON ev.id_affectation = a.id_affectation
       JOIN etudiants e ON a.id_etudiant = e.id_etudiant
       JOIN utilisateurs u ON e.id_utilisateur = u.id_utilisateur
       WHERE a.id_stage = ?
       ORDER BY u.nom, u.prenom`,
      [id_stage]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/evaluations/stage/:id_stage :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
