const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

/**
 * 🔁 Fonction utilitaire : vérifier que l'utilisateur a accès à une affectation
 * - ADMIN : accès à tout
 * - ETUDIANT : accès seulement à ses affectations
 * - HOPITAL : accès seulement aux affectations de SES stages
 */
async function userHasAccessToAffectation(id_affectation, user) {
  const { id_utilisateur, role } = user;

  if (role === 'ADMIN') {
    return true;
  }

  if (role === 'ETUDIANT') {
    const [rows] = await pool.query(
      `SELECT a.id_affectation
       FROM affectations a
       JOIN etudiants e ON a.id_etudiant = e.id_etudiant
       JOIN utilisateurs u ON e.id_utilisateur = u.id_utilisateur
       WHERE a.id_affectation = ? AND u.id_utilisateur = ?`,
      [id_affectation, id_utilisateur]
    );
    return rows.length > 0;
  }

  if (role === 'HOPITAL') {
    const [rows] = await pool.query(
      `SELECT a.id_affectation
       FROM affectations a
       JOIN stages s ON a.id_stage = s.id_stage
       JOIN services srv ON s.id_service = srv.id_service
       JOIN hopitaux h ON srv.id_hopital = h.id_hopital
       WHERE a.id_affectation = ? AND h.id_utilisateur = ?`,
      [id_affectation, id_utilisateur]
    );
    return rows.length > 0;
  }

  return false;
}

/**
 * 1) POST /api/documents
 * Ajouter un document lié à une affectation
 * Body:
 * {
 *   "id_affectation": 1,
 *   "type_document": "CONVENTION" | "RAPPORT" | "ATTESTATION" | "AUTRE",
 *   "fichier_url": "/uploads/mon_fichier.pdf"
 * }
 *
 * Règles d'accès :
 * - ETUDIANT : peut ajouter surtout RAPPORT sur SES affectations
 * - HOPITAL : peut ajouter ATTESTATION / CONVENTION / AUTRE sur ses affectations
 * - ADMIN : peut tout faire
 */
router.post('/', auth(), async (req, res) => {
  const { id_affectation, type_document, fichier_url } = req.body;
  const user = req.user;

  const typesAutorises = ['CONVENTION', 'RAPPORT', 'ATTESTATION', 'AUTRE'];

  if (!id_affectation || !type_document || !fichier_url) {
    return res.status(400).json({ message: 'Champs obligatoires manquants' });
  }

  if (!typesAutorises.includes(type_document)) {
    return res.status(400).json({ message: 'Type de document invalide' });
  }

  try {
    // Vérifier que l'affectation existe
    const [affRows] = await pool.query(
      'SELECT id_affectation FROM affectations WHERE id_affectation = ?',
      [id_affectation]
    );
    if (affRows.length === 0) {
      return res.status(404).json({ message: 'Affectation introuvable' });
    }

    // Vérifier que l'utilisateur a le droit d'accéder à cette affectation
    const hasAccess = await userHasAccessToAffectation(id_affectation, user);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Accès interdit à cette affectation' });
    }

    // (Optionnel) tu peux imposer des règles par rôle + type_document
    if (user.role === 'ETUDIANT' && type_document !== 'RAPPORT' && user.role !== 'ADMIN') {
      return res.status(403).json({
        message: 'Un étudiant ne peut ajouter que des documents de type RAPPORT',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO documents (id_affectation, id_utilisateur, type_document, fichier_url)
       VALUES (?, ?, ?, ?)`,
      [id_affectation, user.id_utilisateur, type_document, fichier_url]
    );

    res.status(201).json({
      message: 'Document ajouté avec succès',
      id_document: result.insertId,
    });
  } catch (error) {
    console.error('Erreur POST /api/documents :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 2) GET /api/documents/affectation/:id_affectation
 * Liste des documents pour une affectation
 * Accessible à l'étudiant concerné, à l'hôpital concerné, et à l'admin
 */
router.get('/affectation/:id_affectation', auth(), async (req, res) => {
  const { id_affectation } = req.params;
  const user = req.user;

  try {
    // Vérifier que l'utilisateur a accès à cette affectation
    const hasAccess = await userHasAccessToAffectation(id_affectation, user);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Accès interdit à cette affectation' });
    }

    const [rows] = await pool.query(
      `SELECT d.id_document,
              d.type_document,
              d.fichier_url,
              d.date_ajout,
              u.nom,
              u.prenom,
              u.role
       FROM documents d
       JOIN utilisateurs u ON d.id_utilisateur = u.id_utilisateur
       WHERE d.id_affectation = ?
       ORDER BY d.date_ajout DESC`,
      [id_affectation]
    );

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/documents/affectation/:id_affectation :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

/**
 * 3) DELETE /api/documents/:id_document
 * Suppression d'un document
 * - ADMIN : peut tout
 * - ETUDIANT : peut supprimer uniquement SES documents
 * - HOPITAL : peut supprimer uniquement SES documents
 */
router.delete('/:id_document', auth(), async (req, res) => {
  const { id_document } = req.params;
  const user = req.user;

  try {
    const [rows] = await pool.query(
      `SELECT d.id_document, d.id_utilisateur, d.id_affectation
       FROM documents d
       WHERE d.id_document = ?`,
      [id_document]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Document introuvable' });
    }

    const doc = rows[0];
    console.log('DELETE doc:', doc, 'user:', user);


    // ADMIN -> peut supprimer n'importe quoi
    if (user.role === 'ADMIN') {
      await pool.query('DELETE FROM documents WHERE id_document = ?', [id_document]);
      return res.json({ message: 'Document supprimé avec succès' });
    }

    // ETUDIANT -> NE PEUT SUPPRIMER QUE SES PROPRES DOCUMENTS
    if (user.role === 'ETUDIANT') {
      if (doc.id_utilisateur !== user.id_utilisateur) {
        return res.status(403).json({ message: 'Vous ne pouvez pas supprimer ce document' });
      }
    }

    // HOPITAL -> NE PEUT SUPPRIMER QUE SES PROPRES DOCUMENTS
    if (user.role === 'HOPITAL') {
      if (doc.id_utilisateur !== user.id_utilisateur) {
        return res.status(403).json({ message: 'Vous ne pouvez pas supprimer ce document' });
      }
    }

    await pool.query('DELETE FROM documents WHERE id_document = ?', [id_document]);
    res.json({ message: 'Document supprimé avec succès' });
  } catch (error) {
    console.error('Erreur DELETE /api/documents/:id_document :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});


module.exports = router;
