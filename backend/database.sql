CREATE DATABASE IF NOT EXISTS stages_medecine;
USE stages_medecine;

CREATE TABLE IF NOT EXISTS hopitaux (
    id_hopital INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    adresse VARCHAR(255),
    ville VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS utilisateurs (
    id_utilisateur INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    mot_de_passe_hash VARCHAR(255) NOT NULL,
    role ENUM('ETUDIANT', 'MEDECIN', 'ADMIN') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS etudiants (
    id_etudiant INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur INT NOT NULL,
    matricule VARCHAR(50) UNIQUE,
    niveau_etude VARCHAR(50),
    specialite VARCHAR(100),
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS services (
    id_service INT AUTO_INCREMENT PRIMARY KEY,
    nom_service VARCHAR(255) NOT NULL,
    id_hopital INT NOT NULL,
    FOREIGN KEY (id_hopital) REFERENCES hopitaux(id_hopital) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS encadrants (
    id_encadrant INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    specialite VARCHAR(100),
    grade VARCHAR(100),
    capacite_max INT DEFAULT 5,
    email VARCHAR(255) UNIQUE,
    id_utilisateur INT,
    id_hopital INT,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_hopital) REFERENCES hopitaux(id_hopital) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS stages (
    id_stage INT AUTO_INCREMENT PRIMARY KEY,
    id_service INT NOT NULL,
    id_encadrant INT,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    lieu VARCHAR(255),
    date_debut DATE,
    date_fin DATE,
    nb_places INT DEFAULT 1,
    statut VARCHAR(50) DEFAULT 'PUBLIE',
    annee_requise INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (id_service) REFERENCES services(id_service) ON DELETE CASCADE,
    FOREIGN KEY (id_encadrant) REFERENCES encadrants(id_encadrant) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS candidatures (
    id_candidature INT AUTO_INCREMENT PRIMARY KEY,
    id_etudiant INT NOT NULL,
    id_stage INT NOT NULL,
    id_encadrant INT,
    statut ENUM('EN_ATTENTE', 'ACCEPTEE', 'REFUSEE') DEFAULT 'EN_ATTENTE',
    date_candidature TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_reponse TIMESTAMP NULL,
    message_motivation TEXT,
    lettre_motivation TEXT,
    commentaires TEXT,
    cv_path VARCHAR(255),
    documents_supplementaires TEXT,
    message_reponse TEXT,
    FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant) ON DELETE CASCADE,
    FOREIGN KEY (id_stage) REFERENCES stages(id_stage) ON DELETE CASCADE,
    FOREIGN KEY (id_encadrant) REFERENCES encadrants(id_encadrant) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS messages (
    id_message INT AUTO_INCREMENT PRIMARY KEY,
    id_expediteur INT NOT NULL,
    id_destinataire INT NOT NULL,
    contenu TEXT NOT NULL,
    lu BOOLEAN DEFAULT FALSE,
    is_deleted BOOLEAN DEFAULT FALSE,
    reaction VARCHAR(50) DEFAULT NULL,
    date_envoi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_expediteur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_destinataire) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stages_sauvegardes (
    id_sauvegarde INT AUTO_INCREMENT PRIMARY KEY,
    id_etudiant INT NOT NULL,
    id_stage INT NOT NULL,
    date_sauvegarde TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant) ON DELETE CASCADE,
    FOREIGN KEY (id_stage) REFERENCES stages(id_stage) ON DELETE CASCADE,
    UNIQUE KEY unique_save (id_etudiant, id_stage)
);


