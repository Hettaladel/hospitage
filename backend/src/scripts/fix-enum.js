require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mysql = require('mysql2/promise');

async function fixEnum() {
    let pool;
    try {
        pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('Fixing status ENUM...');

        // 1. Temporarily allow all 4 values to safe update
        await pool.query("ALTER TABLE candidatures MODIFY COLUMN statut ENUM('EN_ATTENTE', 'ACCEPTE', 'REFUSE', 'ACCEPTEE', 'REFUSEE') DEFAULT 'EN_ATTENTE'");
        console.log('✅ Temporary ENUM expansion done.');

        // 2. Migrate data
        await pool.query("UPDATE candidatures SET statut = 'ACCEPTEE' WHERE statut = 'ACCEPTE'");
        await pool.query("UPDATE candidatures SET statut = 'REFUSEE' WHERE statut = 'REFUSE'");
        console.log('✅ Data migrated.');

        // 3. Finalize ENUM
        await pool.query("ALTER TABLE candidatures MODIFY COLUMN statut ENUM('EN_ATTENTE', 'ACCEPTEE', 'REFUSEE') DEFAULT 'EN_ATTENTE'");
        console.log('✅ ENUM definition finalized to (EN_ATTENTE, ACCEPTEE, REFUSEE).');

    } catch (error) {
        console.error('❌ Error fixing ENUM:', error);
    } finally {
        if (pool) await pool.end();
    }
}

fixEnum();
