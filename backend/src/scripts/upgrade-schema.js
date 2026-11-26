require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mysql = require('mysql2/promise');

async function upgradeSchema() {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('Upgrading encadrants table...');

        // 1. Add id_hopital
        try {
            await pool.query(`
            ALTER TABLE encadrants 
            ADD COLUMN id_hopital INT,
            ADD CONSTRAINT fk_encadrants_hopital FOREIGN KEY (id_hopital) REFERENCES hopitaux(id_hopital) ON DELETE SET NULL
        `);
            console.log('✅ Added id_hopital to encadrants');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('ℹ️ id_hopital already exists');
            } else {
                throw e;
            }
        }

        // 2. Add id_utilisateur
        try {
            await pool.query(`
            ALTER TABLE encadrants 
            ADD COLUMN id_utilisateur INT,
            ADD CONSTRAINT fk_encadrants_utilisateur FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE
        `);
            console.log('✅ Added id_utilisateur to encadrants');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('ℹ️ id_utilisateur already exists');
            } else {
                throw e;
            }
        }

        process.exit(0);
    } catch (error) {
        console.error('❌ Error upgrading schema:', error);
        process.exit(1);
    }
}

upgradeSchema();
