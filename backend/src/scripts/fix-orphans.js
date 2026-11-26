require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function fixOrphans() {
    const connectionConfig = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        database: process.env.DB_NAME || 'stages_medecine'
    };
    if (process.env.DB_PASSWORD !== undefined) {
        connectionConfig.password = process.env.DB_PASSWORD;
    }

    const pool = mysql.createPool(connectionConfig);

    try {
        // Get orphans
        const [orphans] = await pool.query('SELECT * FROM encadrants WHERE id_utilisateur IS NULL');
        console.log(`Found ${orphans.length} orphans.`);

        const hashedPassword = await bcrypt.hash('123456', 10);

        for (const orphan of orphans) {
            console.log(`Processing orphan: ${orphan.nom} ${orphan.prenom} (${orphan.email})`);

            // Check if user already exists (maybe case mismatch preventing previous SQL JOIN?)
            const [users] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [orphan.email]);

            let userId;
            if (users.length > 0) {
                console.log(`User already exists with ID ${users[0].id_utilisateur}. Linking...`);
                userId = users[0].id_utilisateur;
            } else {
                console.log(`Creating new user for ${orphan.email}...`);
                const [res] = await pool.query(
                    'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?, ?)',
                    [orphan.nom, orphan.prenom, orphan.email, hashedPassword, 'MEDECIN']
                );
                userId = res.insertId;
            }

            // Link
            await pool.query('UPDATE encadrants SET id_utilisateur = ? WHERE id_encadrant = ?', [userId, orphan.id_encadrant]);
            console.log(`Linked encadrant ${orphan.id_encadrant} to user ${userId}.`);
        }
        console.log('Done.');

    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}

fixOrphans();
