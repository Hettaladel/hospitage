const pool = require('../config/db');
const bcrypt = require('bcryptjs');

async function createDummyUsers() {
    try {
        console.log('Creating dummy users...');
        const hash = await bcrypt.hash('123456', 10);

        // Create a Student
        const [student] = await pool.query(
            `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role)
       VALUES ('Etudiant', 'Test', 'student.test@example.com', ?, 'ETUDIANT')`,
            [hash]
        );
        console.log('Created Student ID:', student.insertId);

        // Create a Doctor
        const [doctor] = await pool.query(
            `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role)
       VALUES ('Medecin', 'Test', 'doctor.test@example.com', ?, 'MEDECIN')`,
            [hash]
        );
        console.log('Created Doctor ID:', doctor.insertId);

        const [countRows] = await pool.query('SELECT COUNT(*) as count FROM utilisateurs');
        console.log('New Total User Count:', countRows[0].count);

    } catch (error) {
        console.error('Error creating dummy users:', error);
    } finally {
        process.exit();
    }
}

createDummyUsers();
