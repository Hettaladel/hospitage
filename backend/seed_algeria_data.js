const pool = require('./src/config/db');
const bcrypt = require('bcryptjs');

const hospitals = [
    { nom: 'CHU Mustapha Pacha', ville: 'Alger Centre', adresse: 'Place du 1er Mai' },
    { nom: 'CHU Bab El Oued', ville: 'Bab El Oued', adresse: 'Boulevard Said Touati' },
    { nom: 'CHU Beni Messous', ville: 'Beni Messous', adresse: 'Route de l\'Hôpital' },
    { nom: 'EPH Kouba', ville: 'Kouba', adresse: 'Avenue des Frères Abbad' },
    { nom: 'EHS Zemirli', ville: 'El Harrach', adresse: 'Route de Beaulieu' },
    { nom: 'CHU Parnet (Nafissa Hamoud)', ville: 'Hussein Dey', adresse: 'Rue Boudjemaa Moghni' },
    { nom: 'CHU Oran (Dr Benzerdjeb)', ville: 'Oran', adresse: 'Plateau Michel' },
    { nom: 'CHU Constantine (Benbadis)', ville: 'Constantine', adresse: 'Cité Ibn Sina' }
];

const specialties = [
    'Cardiologie', 'Pneumologie', 'Pédiatrie', 'Chirurgie Générale',
    'Orthopédie', 'Gynécologie', 'Neurologie', 'Dermatologie',
    'Ophtalmologie', 'Gastro-entérologie', 'Psychiatrie'
];

const firstNames = ['Mohamed', 'Amine', 'Yacine', 'Karim', 'Sofiane', 'Mehdi', 'Walid', 'Omar', 'Youcef', 'Ahmed', 'Sarah', 'Leila', 'Amel', 'Imene', 'Meriem', 'Fatima', 'Yasmine', 'Rania', 'Khadija', 'Nour'];
const lastNames = ['Benali', 'Saidi', 'Moussaoui', 'Belkacem', 'Dahmani', 'Zerrouki', 'Bouzid', 'Latreche', 'Haddad', 'Brahimi', 'Mansouri', 'Toumi', 'Mokhtari', 'Ouali', 'Meziane'];

const getRandomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function seed() {
    console.log('🌱 Starting seed...');

    try {
        // 1. Insert Hospitals
        console.log('🏥 Seeding Hospitals...');
        const hospitalIds = [];
        for (const h of hospitals) {
            // Check if exists
            const [exists] = await pool.query('SELECT id_hopital FROM hopitaux WHERE nom = ?', [h.nom]);
            let id;
            if (exists.length > 0) {
                id = exists[0].id_hopital;
            } else {
                const [res] = await pool.query('INSERT INTO hopitaux (nom, ville, adresse) VALUES (?, ?, ?)', [h.nom, h.ville, h.adresse]);
                id = res.insertId;
            }
            hospitalIds.push(id);
        }

        const password = await bcrypt.hash('123456', 10);

        // 2. Insert Doctors (Medecins) - 15 doctors
        console.log('👨‍⚕️ Seeding Doctors...');
        for (let i = 0; i < 15; i++) {
            const nom = getRandomElement(lastNames);
            const prenom = getRandomElement(firstNames);
            const email = `dr.${nom.toLowerCase()}.${prenom.toLowerCase()}.${i}@hospitage.dz`;

            // Check if user exists
            const [uExists] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [email]);
            if (uExists.length === 0) {
                const [uRes] = await pool.query(
                    'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?, ?)',
                    [nom, prenom, email, password, 'MEDECIN']
                );

                const hopitalId = getRandomElement(hospitalIds);
                const spec = getRandomElement(specialties);
                const grade = getRandomElement(['Assistant', 'Maître Assistant', 'Professeur']);

                await pool.query(
                    'INSERT INTO encadrants (id_utilisateur, id_hopital, nom, prenom, email, specialite, grade, capacite_max) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [uRes.insertId, hopitalId, nom, prenom, email, spec, grade, Math.floor(Math.random() * 5) + 3]
                );
            }
        }

        // 3. Insert Students (Etudiants) - 30 students
        console.log('🎓 Seeding Students...');
        for (let i = 0; i < 30; i++) {
            const nom = getRandomElement(lastNames);
            const prenom = getRandomElement(firstNames);
            const email = `etud.${nom.toLowerCase()}.${prenom.toLowerCase()}.${i}@univ-alger.dz`;

            const [uExists] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [email]);
            if (uExists.length === 0) {
                const [uRes] = await pool.query(
                    'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?, ?)',
                    [nom, prenom, email, password, 'ETUDIANT']
                );

                const niveau = getRandomElement(['4ème Année', '5ème Année', '6ème Année']);
                // Generate a random matricule
                const matricule = `202${Math.floor(Math.random() * 10)}${Math.floor(Math.random() * 1000000)}`;

                await pool.query(
                    'INSERT INTO etudiants (id_utilisateur, matricule, niveau_etude) VALUES (?, ?, ?)',
                    [uRes.insertId, matricule, niveau]
                );
            }
        }

        console.log('✅ Seeding completed successfully!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
}

seed();
