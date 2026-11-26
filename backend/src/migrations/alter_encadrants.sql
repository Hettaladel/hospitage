ALTER TABLE encadrants ADD COLUMN id_utilisateur INT AFTER id_encadrant;
ALTER TABLE encadrants ADD CONSTRAINT fk_encadrants_utilisateurs FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE;
