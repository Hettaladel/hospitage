const pool = require('./src/config/db');

async function addPending() {
    try {
        // Get an encadrant (doctor)
        const [docs] = await pool.query('SELECT id_encadrant, id_hopital FROM encadrants LIMIT 1');
        if (docs.length === 0) { console.log('No doctors found'); process.exit(1); }
        const doc = docs[0];

        // Get a service
        const [servs] = await pool.query('SELECT id_service FROM services WHERE id_hopital = ? LIMIT 1', [doc.id_hopital]);
        if (servs.length === 0) { console.log('No services found'); process.exit(1); }
        const serv = servs[0];

        // Insert Pending Stage
        await pool.query(
            `INSERT INTO stages (id_service, id_encadrant, titre, description, lieu, date_debut, date_fin, nb_places, statut, annee_requise) 
             VALUES (?, ?, ?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 2 MONTH), 4, 'EN_ATTENTE', 6)`,
            [serv.id_service, doc.id_encadrant, 'Stage Observation - EN ATTENTE', 'Description stage en attente', 'Service Cardio']
        );

        console.log('✅ Added Pending Stage');
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

addPending();
