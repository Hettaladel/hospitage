const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

/**
 * GET /api/stages
 * Liste des stages + recherche + filtre par lieu
 */
router.get('/', async (req, res) => {
  const { search, lieu, student_year } = req.query;
  // Exemples :
  //  /api/stages?search=medecine
  //  /api/stages?lieu=Boumerdes
  //  /api/stages?search=medecine&lieu=Boumerdes
  //  /api/stages?student_year=4  (for smart sorting)
  try {
    let sql = `
  SELECT 
      s.id_stage,
      s.titre,
      s.description,
      s.lieu,
      s.date_debut,
      s.date_fin,
      s.nb_places,
      s.statut,
      s.annee_requise,
      (
        SELECT COUNT(*)
        FROM candidatures c
        WHERE c.id_stage = s.id_stage AND c.statut = 'ACCEPTEE'
      ) AS accepted_count,

      srv.id_service,
      srv.nom_service,

      h.id_hopital,
      h.nom AS nom_hopital,

      e.id_encadrant,
      e.nom AS encadrant_nom,
      e.prenom AS encadrant_prenom,
      e.specialite AS encadrant_specialite,
      e.grade AS encadrant_grade,
      e.capacite_max AS encadrant_capacite

  FROM stages s
  JOIN services srv ON s.id_service = srv.id_service
  JOIN hopitaux h   ON srv.id_hopital = h.id_hopital
  LEFT JOIN encadrants e ON s.id_encadrant = e.id_encadrant
  WHERE 1=1
`;

    const params = [];

    // Recherche par texte (titre + description)
    if (search) {
      sql += `
        AND (s.titre LIKE ? OR s.description LIKE ?)
      `;
      params.push(`%${search}%`, `%${search}%`);
    }

    // Filtre par lieu
    if (lieu) {
      sql += `
        AND s.lieu LIKE ?
      `;
      params.push(`%${lieu}%`);
    }

    // Filter out stages where the student is already accepted
    if (req.query.exclude_student_id) {
      sql += ` AND s.id_stage NOT IN (
            SELECT id_stage 
            FROM candidatures 
            WHERE id_etudiant = ? AND statut = 'ACCEPTEE'
        )`;
      params.push(req.query.exclude_student_id);
    }

    // Smart sorting: prioritize stages matching student's year
    if (student_year) {
      sql += ` ORDER BY 
        CASE 
          WHEN s.annee_requise = ? THEN 0
          WHEN s.annee_requise IS NULL THEN 1
          ELSE 2
        END,
        s.date_debut DESC`;
      params.push(parseInt(student_year));
    } else {
      // Default: Sort by last updated (or created) first
      // Assuming updated_at might be NULL initially, we can coalesce or just sort desc
      // Best to sort by updated_at DESC, then date_debut DESC
      sql += ` ORDER BY s.updated_at DESC, s.created_at DESC`;
    }

    const [rows] = await pool.query(sql, params);

    // Debug log for annee_requise
    if (rows.length > 0) {
      console.log('GET /stages sample annee_requise values:', rows.slice(0, 3).map(r => ({ id: r.id_stage, year: r.annee_requise })));
    }

    res.json(rows);

  } catch (error) {
    console.error('Erreur GET /api/stages :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * GET /api/stages/count
 * Nombre total de stages
 */
router.get('/count', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT COUNT(*) as total FROM stages');
    res.json({ total: rows[0].total });
  } catch (error) {
    console.error('Erreur GET /api/stages/count :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});


/**
 * GET /api/stages/:id
 * Détails d'un stage
 */
router.get('/:id', auth(), async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT s.id_stage,
              s.titre,
              s.description,
              s.lieu,   
              s.date_debut,
              s.date_fin,
              s.nb_places,
              s.statut,
              s.annee_requise,
              srv.id_service,
              srv.nom_service,
              h.id_hopital,
              h.nom AS nom_hopital
       FROM stages s
       JOIN services srv ON s.id_service = srv.id_service
       JOIN hopitaux h   ON srv.id_hopital = h.id_hopital
       WHERE s.id_stage = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Stage introuvable' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Erreur GET /api/stages/:id :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * POST /api/stages
 * Création d'un stage (HOPITAL ou ADMIN)
 */
router.post('/', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  console.log('REQ BODY STAGE =>', req.body);
  const { id_service, id_encadrant, titre, description, date_debut, date_fin, nb_places, lieu, statut, annee_requise } = req.body;

  if (
    !titre ||
    !date_debut ||
    !date_fin ||
    !nb_places ||
    !lieu
  ) {
    return res.status(400).json({ message: "Champs obligatoires manquants" });
  }

  try {
    let finalServiceId = id_service;

    // Logic for Encadrant-based creation (Admin or Hospital picking an encadrant)
    if (id_encadrant) {
      // 1. Fetch Encadrant details
      const [encs] = await pool.query('SELECT * FROM encadrants WHERE id_encadrant = ?', [id_encadrant]);
      if (encs.length === 0) return res.status(404).json({ message: "Encadrant introuvable" });
      const enc = encs[0];

      // 2. Derive Service from Specialite + Hopital
      // Note: enc.id_hopital must exist. If null, we check if logic can handle it via 'lieu' text lookup?
      let hospitalId = enc.id_hopital;

      if (!hospitalId) {
        // Try to resolve hospital from 'lieu' name if provided
        if (lieu) {
          const [hops] = await pool.query('SELECT id_hopital FROM hopitaux WHERE nom = ? OR nom LIKE ?', [lieu, `%${lieu}%`]);
          if (hops.length > 0) {
            hospitalId = hops[0].id_hopital;
          }
        }

        if (!hospitalId) {
          return res.status(400).json({ message: "Cet encadrant n'est rattaché à aucun hôpital et le lieu indiqué n'a pas été trouvé." });
        }
      }

      const [existingServices] = await pool.query(
        'SELECT id_service FROM services WHERE id_hopital = ? AND nom_service = ?',
        [hospitalId, enc.specialite]
      );

      if (existingServices.length > 0) {
        finalServiceId = existingServices[0].id_service;
      } else {
        // Create Service "on the fly" if it doesn't exist? 
        const [newSvc] = await pool.query(
          'INSERT INTO services (nom_service, id_hopital) VALUES (?, ?)',
          [enc.specialite, hospitalId]
        );
        finalServiceId = newSvc.insertId;
      }
    }

    if (!finalServiceId) {
      return res.status(400).json({ message: "Impossible de déterminer le service (id_service ou id_encadrant requis)" });
    }

    const [result] = await pool.query(
      `INSERT INTO stages (id_service, id_encadrant, titre, description, lieu, date_debut, date_fin, nb_places, statut, annee_requise)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [finalServiceId, id_encadrant || null, titre, description, lieu, date_debut, date_fin, nb_places, statut || 'PUBLIE', annee_requise || null]
    );

    res.status(201).json({
      message: 'Stage créé avec succès',
      id_stage: result.insertId,
    });
  } catch (error) {
    console.error('Erreur POST /api/stages :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * PUT /api/stages/:id
 * Modification d'un stage (HOPITAL ou ADMIN)
 */
router.put('/:id', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const { id } = req.params;
  const { titre, description, date_debut, date_fin, nb_places, statut, lieu, id_encadrant, annee_requise } = req.body;

  console.log('=== UPDATE STAGE ===');
  console.log('Stage ID:', id);
  console.log('annee_requise received:', annee_requise);
  console.log('annee_requise type:', typeof annee_requise);

  try {
    const [existing] = await pool.query('SELECT * FROM stages WHERE id_stage = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Stage introuvable' });
    }

    const stage = existing[0];

    const newTitre = titre || stage.titre;
    const newDescription = description !== undefined ? description : stage.description;
    const newDateDebut = date_debut || stage.date_debut;
    const newDateFin = date_fin || stage.date_fin;
    const newNbPlaces = nb_places || stage.nb_places;
    const newStatut = statut || stage.statut;
    const newLieu = lieu || stage.lieu;
    const newIdEncadrant = id_encadrant || stage.id_encadrant;
    const newAnneeRequise = annee_requise !== undefined ? annee_requise : stage.annee_requise;

    console.log('Old annee_requise:', stage.annee_requise);
    console.log('New annee_requise:', newAnneeRequise);

    await pool.query(
      `UPDATE stages
       SET titre = ?, description = ?, lieu = ?, date_debut = ?, date_fin = ?, nb_places = ?, statut = ?, id_encadrant = ?, annee_requise = ?, updated_at = NOW()
       WHERE id_stage = ?`,
      [newTitre, newDescription, newLieu, newDateDebut, newDateFin, newNbPlaces, newStatut, newIdEncadrant, newAnneeRequise, id]
    );

    console.log('Update successful');

    res.json({ message: 'Stage mis à jour avec succès' });
  } catch (error) {
    console.error('Erreur PUT /api/stages/:id :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * DELETE /api/stages/:id
 * Suppression d'un stage (HOPITAL ou ADMIN)
 */
router.delete('/:id', auth(['HOPITAL', 'ADMIN']), async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await pool.query('SELECT id_stage FROM stages WHERE id_stage = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Stage introuvable' });
    }

    await pool.query('DELETE FROM stages WHERE id_stage = ?', [id]);

    res.json({ message: 'Stage supprimé avec succès' });
  } catch (error) {
    console.error('Erreur DELETE /api/stages/:id :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
