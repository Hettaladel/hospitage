const pool = require('../config/db');

async function promoteUser() {
    try {
        console.log('Promoting user ID 1 to ADMIN...');
        const [result] = await pool.query('UPDATE utilisateurs SET role = "ADMIN" WHERE id_utilisateur = 1');
        console.log('Update result:', result);

        if (result.affectedRows > 0) {
            console.log('✅ User promoted successfully. Please log out and log back in.');
        } else {
            console.log('⚠️ No user found with ID 1.');
        }

    } catch (error) {
        console.error('Error updating database:', error);
    } finally {
        process.exit();
    }
}

promoteUser();
