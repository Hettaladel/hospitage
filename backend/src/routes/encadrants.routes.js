const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

/**
 * GET /api/encadrants
 * - ADMIN : voit tous les encadrants
 * - HOPITAL : voit seulement ses encadrants
 */
router.get('/', auth(['ADMIN', 'HOPITAL']), async (req, res) => {
  const user = req.user;

  try {
    let sql = `
      SELECT e.id_encadrant,
             e.id_utilisateur,
             e.nom,
             e.prenom,
             e.specialite,
             e.grade,
             e.capacite_max,
             h.id_hopital,
             h.nom AS nom_hopital,
             (
                SELECT COUNT(*)
                FROM candidatures c
                JOIN stages s ON c.id_stage = s.id_stage
                WHERE s.id_encadrant = e.id_encadrant
                  AND c.statut = 'ACCEPTEE'
             ) AS nombre_etudiants_acceptes
      FROM encadrants e
      LEFT JOIN hopitaux h ON e.id_hopital = h.id_hopital
      WHERE 1 = 1
    `;
    const params = [];

    // si HOPITAL : filtrer sur son hôpital
    if (user.role === 'HOPITAL') {
      sql += ` AND h.id_utilisateur = ?`;
      params.push(user.id_utilisateur);
    }

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/encadrants :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * POST /api/encadrants
 * Création d'un encadrant
 * - HOPITAL : ajoute ses encadrants
 * - ADMIN : peut choisir l'hôpital
 */
router.post('/', auth(['ADMIN', 'HOPITAL']), async (req, res) => {
  const user = req.user;
  let { id_hopital, nom, prenom, specialite, grade, capacite_max } = req.body;

  if (!nom || !prenom) {
    return res.status(400).json({ message: 'Nom et prénom obligatoires' });
  }

  try {
    // si HOPITAL connecté, on force id_hopital
    if (user.role === 'HOPITAL') {
      const [rowsHop] = await pool.query(
        'SELECT id_hopital FROM hopitaux WHERE id_utilisateur = ?',
        [user.id_utilisateur]
      );
      if (rowsHop.length === 0) {
        return res.status(400).json({ message: "Hôpital introuvable pour cet utilisateur" });
      }
      id_hopital = rowsHop[0].id_hopital;
    }

    if (!id_hopital) {
      return res.status(400).json({ message: "id_hopital obligatoire (ADMIN ou HOPITAL)" });
    }

    const [result] = await pool.query(
      `INSERT INTO encadrants (id_hopital, nom, prenom, specialite, grade, capacite_max)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id_hopital, nom, prenom, specialite || null, grade || null, capacite_max || 0]
    );

    res.status(201).json({
      message: 'Encadrant créé avec succès',
      id_encadrant: result.insertId,
    });
  } catch (error) {
    console.error('Erreur POST /api/encadrants :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * PUT /api/encadrants/:id
 * Modifier un encadrant
 */
router.put('/:id', auth(['ADMIN', 'HOPITAL']), async (req, res) => {
  const { id } = req.params;
  const user = req.user;
  const { nom, prenom, specialite, grade, capacite_max, statut } = req.body;

  try {
    // récupérer l'encadrant + vérifier droit HOPITAL
    const [rows] = await pool.query(
      `SELECT e.*, h.id_utilisateur
       FROM encadrants e
       JOIN hopitaux h ON e.id_hopital = h.id_hopital
       WHERE e.id_encadrant = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Encadrant introuvable' });
    }

    const enc = rows[0];

    if (user.role === 'HOPITAL' && enc.id_utilisateur !== user.id_utilisateur) {
      return res.status(403).json({ message: "Vous ne pouvez pas modifier cet encadrant" });
    }

    const newNom = nom || enc.nom;
    const newPrenom = prenom || enc.prenom;
    const newSpecialite = specialite !== undefined ? specialite : enc.specialite;
    const newGrade = grade !== undefined ? grade : enc.grade;
    const newCapacite = capacite_max !== undefined ? capacite_max : enc.capacite_max;
    const newStatut = statut || enc.statut;

    await pool.query(
      `UPDATE encadrants
       SET nom = ?, prenom = ?, specialite = ?, grade = ?, capacite_max = ?, statut = ?
       WHERE id_encadrant = ?`,
      [newNom, newPrenom, newSpecialite, newGrade, newCapacite, newStatut, id]
    );

    res.json({ message: 'Encadrant mis à jour avec succès' });
  } catch (error) {
    console.error('Erreur PUT /api/encadrants/:id :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * DELETE /api/encadrants/:id
 */
router.delete('/:id', auth(['ADMIN', 'HOPITAL']), async (req, res) => {
  const { id } = req.params;
  const user = req.user;

  try {
    const [rows] = await pool.query(
      `SELECT e.*, h.id_utilisateur
       FROM encadrants e
       JOIN hopitaux h ON e.id_hopital = h.id_hopital
       WHERE e.id_encadrant = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Encadrant introuvable' });
    }

    const enc = rows[0];

    if (user.role === 'HOPITAL' && enc.id_utilisateur !== user.id_utilisateur) {
      return res.status(403).json({ message: "Vous ne pouvez pas supprimer cet encadrant" });
    }

    await pool.query('DELETE FROM encadrants WHERE id_encadrant = ?', [id]);
    res.json({ message: 'Encadrant supprimé avec succès' });
  } catch (error) {
    console.error('Erreur DELETE /api/encadrants/:id :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
