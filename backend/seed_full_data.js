const pool = require('./src/config/db');
const bcrypt = require('bcryptjs');

// Constants for realistic data
const hospitals = [
    // Algiers
    { nom: 'CHU Mustapha Pacha', ville: 'Alger Centre', adresse: 'Place du 1er Mai' },
    { nom: 'CHU Bab El Oued (Lamine Debaghine)', ville: 'Bab El Oued', adresse: 'Boulevard Said Touati' },
    { nom: 'CHU Beni Messous (Issad Hassani)', ville: 'Beni Messous', adresse: 'Route de l\'Hôpital' },
    { nom: 'EPH Kouba (Bachir Mentouri)', ville: 'Kouba', adresse: 'Avenue des Frères Abbad' },
    { nom: 'EHS Zemirli', ville: 'El Harrach', adresse: 'Route de Beaulieu' },
    { nom: 'CHU Parnet (Nafissa Hamoud)', ville: 'Hussein Dey', adresse: 'Rue Boudjemaa Moghni' },
    { nom: 'EPH Bologhine (Ibn Ziri)', ville: 'Bologhine', adresse: 'Rue Ziar Abdelkader' },
    { nom: 'EPH El Kettar', ville: 'Bab El Oued', adresse: 'Rue El Kettar' },
    { nom: 'EHS Ben Aknoun', ville: 'Ben Aknoun', adresse: 'Chemin des Deux Bassins' },
    { nom: 'Centre Anticancéreux Pierre et Marie Curie (CPMC)', ville: 'Alger Centre', adresse: 'Avenue Battandier' },

    // Oran
    { nom: 'CHU Oran (Dr Benzerdjeb)', ville: 'Oran', adresse: 'Plateau Michel' },
    { nom: 'EHU Oran (1er Novembre 1954)', ville: 'Oran', adresse: 'Bir El Djir' },

    // Constantine
    { nom: 'CHU Constantine (Benbadis)', ville: 'Constantine', adresse: 'Cité Ibn Sina' },

    // Blida
    { nom: 'CHU Blida (Frantz Fanon)', ville: 'Blida', adresse: 'Boulevard des Martyrs' }
];

const specialties = [
    'Cardiologie', 'Pneumologie', 'Pédiatrie', 'Chirurgie Générale',
    'Orthopédie', 'Gynécologie', 'Neurologie', 'Dermatologie',
    'Ophtalmologie', 'Gastro-entérologie', 'Psychiatrie',
    'Endocrinologie', 'Néphrologie', 'Rhumatologie',
    'Hématologie', 'Oncologie', 'Urologie', 'ORL'
];

const servicesMapping = {
    'Cardiologie': ['Service de Cardiologie A', 'Service de Cardiologie B', 'Urgences Cardiologiques'],
    'Pédiatrie': ['Pédiatrie Générale', 'Néonatologie', 'Urgences Pédiatriques'],
    'Chirurgie Générale': ['Chirurgie Viscérale', 'Chirurgie Thoracique', 'Bloc Opératoire'],
    'Gynécologie': ['Maternité', 'Gynécologie Obstétrique'],
    'Neurologie': ['Neurologie Clinique', 'Neurophysiologie'],
};

const firstNames = [
    'Mohamed', 'Amine', 'Yacine', 'Karim', 'Sofiane', 'Mehdi', 'Walid', 'Omar', 'Youcef', 'Ahmed',
    'Anis', 'Bilal', 'Hichem', 'Khaled', 'Lotfi', 'Mourad', 'Nabil', 'Riad', 'Samir', 'Tarek',
    'Sarah', 'Leila', 'Amel', 'Imene', 'Meriem', 'Fatima', 'Yasmine', 'Rania', 'Khadija', 'Nour',
    'Amina', 'Chiraz', 'Dalila', 'Fella', 'Houda', 'Lamia', 'Manel', 'Nadia', 'Sabrina', 'Zineb'
];

const lastNames = [
    'Benali', 'Saidi', 'Moussaoui', 'Belkacem', 'Dahmani', 'Zerrouki', 'Bouzid', 'Latreche', 'Haddad',
    'Brahimi', 'Mansouri', 'Toumi', 'Mokhtari', 'Ouali', 'Meziane', 'Amrane', 'Bedjaoui', 'Chaouch',
    'Djedid', 'Fekir', 'Gusmia', 'Hamdi', 'Ighil', 'Jouini', 'Khelifa', 'Laouar', 'Menasra',
    'Nedjari', 'Oukil', 'Rahmani', 'Souilah', 'Tabti', 'Zitouni', 'Ait Kaci', 'Benamar'
];

const stageTitles = [
    'Stage d\'observation clinique', 'Garde aux urgences', 'Assistance opératoire',
    'Consultations externes', 'Suivi des patients hospitalisés', 'Initiation à la recherche clinique',
    'Stage de perfectionnement', 'Rotation en soins intensifs', 'Stage pratique de fin d\'études'
];

const messagesMotivation = [
    "Je suis très intéressé par ce stage car je souhaite me spécialiser dans ce domaine.",
    "Votre service a une excellente réputation et j'aimerais beaucoup apprendre auprès de votre équipe.",
    "Je suis un étudiant sérieux et ponctuel, prêt à m'investir pleinement.",
    "Ce stage correspond parfaitement à mon projet professionnel.",
    "J'ai déjà effectué un stage similaire et je souhaite approfondir mes connaissances."
];

const getRandomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

async function seed() {
    console.log('🌱 Starting COMPLETE seed...');

    try {
        // --- 1. Hospitals & Services ---
        console.log('🏥 Seeding Hospitals and Services...');
        const hospitalIds = [];
        const serviceIds = []; // Stores objects { id: x, id_hopital: y, specialite: z }

        for (const h of hospitals) {
            let hopId;
            const [exists] = await pool.query('SELECT id_hopital FROM hopitaux WHERE nom = ?', [h.nom]);
            if (exists.length > 0) {
                hopId = exists[0].id_hopital;
            } else {
                const [res] = await pool.query('INSERT INTO hopitaux (nom, ville, adresse) VALUES (?, ?, ?)', [h.nom, h.ville, h.adresse]);
                hopId = res.insertId;
            }
            hospitalIds.push(hopId);

            // Add Services for this hospital (Random selection of specialties)
            // Each hospital gets 5-10 services
            const numServices = getRandomInt(5, 10);
            const shuffledSpecs = specialties.sort(() => 0.5 - Math.random());
            const selectedSpecs = shuffledSpecs.slice(0, numServices);

            for (const spec of selectedSpecs) {
                // Determine service name: sometimes specific, sometimes generic
                let serviceName = `Service de ${spec}`;
                if (servicesMapping[spec]) {
                    serviceName = getRandomElement(servicesMapping[spec]);
                } else if (Math.random() > 0.7) {
                    serviceName = `Unité de ${spec}`;
                }

                // Check/Insert Service
                const [sExists] = await pool.query('SELECT id_service FROM services WHERE nom_service = ? AND id_hopital = ?', [serviceName, hopId]);
                let sId;
                if (sExists.length > 0) {
                    sId = sExists[0].id_service;
                } else {
                    const [sRes] = await pool.query('INSERT INTO services (nom_service, id_hopital) VALUES (?, ?)', [serviceName, hopId]);
                    sId = sRes.insertId;
                }
                serviceIds.push({ id: sId, id_hopital: hopId, specialite: spec });
            }
        }

        const password = await bcrypt.hash('123456', 10);

        // --- 2. Doctors (Medecins) ---
        console.log('👨‍⚕️ Seeding Doctors...');
        const doctorIds = []; // { id: x, id_hopital: y, specialite: z }

        // Ensure at least one doctor per service mapping exists to have valid stages later
        // But to keep it simple, we'll create ~50 doctors assigned to random hospitals/services
        for (let i = 0; i < 50; i++) {
            const nom = getRandomElement(lastNames);
            const prenom = getRandomElement(firstNames);
            const email = `dr.${nom.toLowerCase().replace(' ', '')}.${prenom.toLowerCase().replace(' ', '')}.${i}@hospitage.dz`;

            const [uExists] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [email]);
            if (uExists.length === 0) {
                const [uRes] = await pool.query(
                    'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?, ?)',
                    [nom, prenom, email, password, 'MEDECIN']
                );

                const uId = uRes.insertId;
                const targetService = getRandomElement(serviceIds); // Assign doctor to a valid service context

                const grade = getRandomElement(['Maître Assistant', 'Maître de Conférences A', 'Maître de Conférences B', 'Professeur', 'Chef de Service']);

                const [eRes] = await pool.query(
                    'INSERT INTO encadrants (id_utilisateur, id_hopital, nom, prenom, email, specialite, grade, capacite_max) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [uId, targetService.id_hopital, nom, prenom, email, targetService.specialite, grade, getRandomInt(3, 10)]
                );

                doctorIds.push({ id: eRes.insertId, id_hopital: targetService.id_hopital, specialite: targetService.specialite, id_service: targetService.id });
            }
        }

        // Fetch existing doctors if we didn't just add them (in case of re-run) to have a pool
        const [allDocs] = await pool.query('SELECT id_encadrant, id_hopital, specialite FROM encadrants');
        const finalDoctorPool = allDocs.length > 0 ? allDocs : doctorIds; // Use DB as source of truth

        // --- 3. Stages ---
        console.log('🏥 Seeding Stages...');
        const stageIds = [];
        // Create 60 stages
        for (let i = 0; i < 60; i++) {
            // Pick a doctor -> defines hospital and specialty
            if (finalDoctorPool.length === 0) break;
            const doc = getRandomElement(finalDoctorPool);

            // Find a service in that hospital corresponding to that specialty or close
            // For simplicity, find any service in that hospital:
            const [servicesInHosp] = await pool.query('SELECT id_service FROM services WHERE id_hopital = ?', [doc.id_hopital]);
            if (servicesInHosp.length === 0) continue;
            const serv = getRandomElement(servicesInHosp);

            const titre = `${getRandomElement(stageTitles)} - ${doc.specialite}`;
            const description = `Stage pratique encadré par Dr. ${getRandomElement(lastNames)}. Objectifs : apprentissage des bases de la ${doc.specialite.toLowerCase()}. Présence obligatoire le matin.`;
            const lieu = getRandomElement(['Pavillon A', 'Pavillon B', 'Bloc central', 'Consultations 2ème étage']);

            // Dates: mix of past, running, and future
            const now = new Date();
            let dStart, dEnd;
            const r = Math.random();
            if (r < 0.3) {
                // Past
                dEnd = getRandomDate(new Date(2023, 0, 1), new Date(now.getTime() - 86400000));
                dStart = new Date(dEnd.getTime() - (getRandomInt(15, 60) * 86400000));
            } else if (r < 0.6) {
                // Current
                dStart = new Date(now.getTime() - (getRandomInt(5, 20) * 86400000));
                dEnd = new Date(now.getTime() + (getRandomInt(10, 40) * 86400000));
            } else {
                // Future
                dStart = getRandomDate(new Date(now.getTime() + 86400000), new Date(2025, 11, 31));
                dEnd = new Date(dStart.getTime() + (getRandomInt(15, 60) * 86400000));
            }

            const status = r < 0.3 ? 'ARCHIVE' : 'PUBLIE'; // Older ones archived
            const annee = getRandomElement([4, 5, 6]);

            const [stRes] = await pool.query(
                `INSERT INTO stages (id_service, id_encadrant, titre, description, lieu, date_debut, date_fin, nb_places, statut, annee_requise) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [serv.id_service, doc.id_encadrant, titre, description, lieu, dStart, dEnd, getRandomInt(2, 6), status, annee]
            );
            stageIds.push(stRes.insertId);
        }

        // --- 4. Students (Users) ---
        console.log('🎓 Seeding Students...');
        const studentIds = [];
        for (let i = 0; i < 100; i++) {
            const nom = getRandomElement(lastNames);
            const prenom = getRandomElement(firstNames);
            const email = `etud.${nom.toLowerCase().replace(' ', '')}.${prenom.toLowerCase().replace(' ', '')}.${getRandomInt(1000, 9999)}@univ-alger.dz`;

            const [uExists] = await pool.query('SELECT id_utilisateur FROM utilisateurs WHERE email = ?', [email]);
            if (uExists.length === 0) {
                const [uRes] = await pool.query(
                    'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?, ?)',
                    [nom, prenom, email, password, 'ETUDIANT']
                );

                const niveau = getRandomElement(['4ème Année', '5ème Année', '6ème Année', '7ème Année (Interne)']);
                const matricule = `202${getRandomInt(0, 4)}${getRandomInt(300000, 399999)}`;

                const [etRes] = await pool.query(
                    'INSERT INTO etudiants (id_utilisateur, matricule, niveau_etude) VALUES (?, ?, ?)',
                    [uRes.insertId, matricule, niveau]
                );
                studentIds.push(etRes.insertId);
            }
        }

        const [allStudents] = await pool.query('SELECT id_etudiant FROM etudiants');
        const finalStudentPool = allStudents.map(s => s.id_etudiant);

        // --- 5. Candidatures ---
        console.log('📝 Seeding Candidatures...');
        // Create 200 candidatures
        // Ensure no duplicates for (student, stage)
        const candidaturesSet = new Set();

        // Fetch valid stages
        const [validStages] = await pool.query('SELECT id_stage, id_encadrant, nb_places FROM stages');

        let attempts = 0;
        let createdCount = 0;

        while (createdCount < 200 && attempts < 1000) {
            attempts++;
            if (finalStudentPool.length === 0 || validStages.length === 0) break;

            const randStudentId = getRandomElement(finalStudentPool);
            const randStage = getRandomElement(validStages);
            const key = `${randStudentId}-${randStage.id_stage}`;

            if (!candidaturesSet.has(key)) {
                candidaturesSet.add(key);

                let statut = 'EN_ATTENTE';
                const r = Math.random();
                if (r < 0.2) statut = 'REFUSEE';
                else if (r < 0.5) {
                    // check if stage full?? nah just set accepted
                    statut = 'ACCEPTEE';
                }

                // Response date only if not pending
                let dateReponse = null;
                if (statut !== 'EN_ATTENTE') {
                    dateReponse = new Date();
                }

                await pool.query(
                    `INSERT INTO candidatures (id_etudiant, id_stage, id_encadrant, statut, message_motivation, date_reponse)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [randStudentId, randStage.id_stage, randStage.id_encadrant, statut, getRandomElement(messagesMotivation), dateReponse]
                );
                createdCount++;
            }
        }


        console.log('✅ FULL Seeding completed successfully!');
        console.log(`Summary:
        - Hospitals checked/added: ${hospitals.length}
        - Doctors added: ~50
        - Services added: ~${hospitals.length * 7}
        - Stages added: 60
        - Students added: 100
        - Candidatures added: ${createdCount}
        `);
        process.exit(0);

    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
}

seed();
