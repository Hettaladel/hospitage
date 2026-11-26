-- Create candidatures table for stage applications
CREATE TABLE IF NOT EXISTS candidatures (
  id_candidature INT PRIMARY KEY AUTO_INCREMENT,
  id_stage INT NOT NULL,
  id_etudiant INT NOT NULL,
  lettre_motivation TEXT,
  cv_path VARCHAR(255),
  documents_supplementaires TEXT,
  statut ENUM('EN_ATTENTE', 'ACCEPTEE', 'REFUSEE') DEFAULT 'EN_ATTENTE',
  date_candidature DATETIME DEFAULT CURRENT_TIMESTAMP,
  date_reponse DATETIME,
  message_reponse TEXT,
  FOREIGN KEY (id_stage) REFERENCES stages(id_stage) ON DELETE CASCADE,
  FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant) ON DELETE CASCADE
);
