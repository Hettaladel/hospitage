const pool = require('../config/db');

async function migrate() {
    try {
        console.log('Starting migration...');

        // Add is_deleted
        try {
            await pool.query("ALTER TABLE messages ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE");
            console.log('Added is_deleted column');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('is_deleted column already exists');
            } else {
                console.error(e);
            }
        }

        // Add reaction
        try {
            await pool.query("ALTER TABLE messages ADD COLUMN reaction VARCHAR(50) DEFAULT NULL");
            console.log('Added reaction column');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('reaction column already exists');
            } else {
                console.error(e);
            }
        }

        console.log('Migration complete');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
