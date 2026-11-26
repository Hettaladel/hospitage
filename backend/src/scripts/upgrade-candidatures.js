require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mysql = require('mysql2/promise');

async function upgradeCandidatures() {
    let pool;
    try {
        pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('Upgrading candidatures table...');

        const queries = [
            "ALTER TABLE candidatures ADD COLUMN cv_path VARCHAR(255) AFTER message_motivation",
            "ALTER TABLE candidatures ADD COLUMN documents_supplementaires TEXT AFTER cv_path",
            "ALTER TABLE candidatures ADD COLUMN message_reponse TEXT AFTER date_reponse"
        ];

        for (const query of queries) {
            try {
                await pool.query(query);
                console.log(`✅ Executed: ${query}`);
            } catch (e) {
                if (e.code === 'ER_DUP_FIELDNAME') {
                    console.log(`ℹ️ Column already exists: ${query.split('ADD COLUMN ')[1].split(' ')[0]}`);
                } else {
                    console.error(`❌ Error executing ${query}:`, e.message);
                }
            }
        }

    } catch (error) {
        console.error('❌ Connectivity Error:', error);
    } finally {
        if (pool) await pool.end();
    }
}

upgradeCandidatures();
