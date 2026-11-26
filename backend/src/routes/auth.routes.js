const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

// 🔐 INSCRIPTION D'UN ETUDIANT
router.post('/register-etudiant', async (req, res) => {
  const {
    nom,
    prenom,
    email,
    mot_de_passe,
    matricule,
    niveau_etude,
    specialite,
  } = req.body;

  if (!nom || !prenom || !email || !mot_de_passe || !matricule || !niveau_etude || !specialite) {
    return res.status(400).json({ message: 'Champs obligatoires manquants' });
  }

  try {
    // Vérifier si l'email existe déjà
    const [existing] = await pool.query(
      'SELECT id_utilisateur FROM utilisateurs WHERE email = ?',
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }

    // Hacher le mot de passe
    const hash = await bcrypt.hash(mot_de_passe, 10);

    // Créer l'utilisateur (table utilisateurs)
    const [resultUser] = await pool.query(
      `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role)
       VALUES (?, ?, ?, ?, 'ETUDIANT')`,
      [nom, prenom, email, hash]
    );

    const id_utilisateur = resultUser.insertId;

    // Créer le profil étudiant
    await pool.query(
      `INSERT INTO etudiants (id_utilisateur, matricule, niveau_etude, specialite)
       VALUES (?, ?, ?, ?)`,
      [id_utilisateur, matricule, niveau_etude, specialite]
    );

    res.status(201).json({ message: 'Étudiant inscrit avec succès' });
  } catch (error) {
    console.error('Erreur /auth/register-etudiant :', error);
    res.status(500).json({ message: error.message || 'Erreur serveur' });
  }
});

// 🏥 INSCRIPTION D'UN MEDECIN
router.post('/register-medecin', async (req, res) => {
  const { nom, prenom, email, mot_de_passe, specialite, grade, id_hopital } = req.body;

  if (!nom || !prenom || !email || !mot_de_passe || !specialite) {
    return res.status(400).json({ message: 'Champs obligatoires manquants' });
  }

  try {
    const [existing] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }

    const hash = await bcrypt.hash(mot_de_passe, 10);

    const [resultUser] = await pool.query(
      `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role)
       VALUES (?, ?, ?, ?, 'MEDECIN')`,
      [nom, prenom, email, hash]
    );

    const id_utilisateur = resultUser.insertId;

    await pool.query(
      `INSERT INTO encadrants (id_utilisateur, id_hopital, nom, prenom, email, specialite, grade) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id_utilisateur, id_hopital || null, nom, prenom, email, specialite, grade || 'N/A']
    );

    res.status(201).json({ message: 'Médecin inscrit avec succès' });
  } catch (error) {
    console.error('Erreur /auth/register-medecin:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🛡️ INSCRIPTION ADMIN
router.post('/register-admin', async (req, res) => {
  const { nom, prenom, email, mot_de_passe } = req.body;

  if (!nom || !prenom || !email || !mot_de_passe) {
    return res.status(400).json({ message: 'Champs obligatoires manquants' });
  }

  try {
    const [existing] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }

    const hash = await bcrypt.hash(mot_de_passe, 10);

    await pool.query(
      `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role)
       VALUES (?, ?, ?, ?, 'ADMIN')`,
      [nom, prenom, email, hash]
    );

    res.status(201).json({ message: 'Administrateur inscrit avec succès' });
  } catch (error) {
    console.error('Erreur /auth/register-admin:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});


// 🔑 LOGIN (pour tous les rôles)
router.post('/login', async (req, res) => {
  const { email, mot_de_passe } = req.body;

  if (!email || !mot_de_passe) {
    return res.status(400).json({ message: 'Email et mot de passe requis' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT * FROM utilisateurs WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    const user = rows[0];

    const match = await bcrypt.compare(mot_de_passe, user.mot_de_passe_hash);
    if (!match) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    const token = jwt.sign(
      {
        id_utilisateur: user.id_utilisateur,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      message: 'Connexion réussie',
      token,
      utilisateur: {
        id_utilisateur: user.id_utilisateur,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Erreur /auth/login :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
