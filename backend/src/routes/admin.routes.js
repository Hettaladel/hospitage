const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/admin/stats
router.get('/stats', auth('ADMIN'), async (req, res) => {
    try {
        // Get counts by role
        const [userCounts] = await pool.query('SELECT role, COUNT(*) as count FROM utilisateurs GROUP BY role');
        const counts = userCounts.reduce((acc, row) => {
            acc[row.role] = row.count;
            return acc;
        }, {});

        // Other stats
        const [hospitals] = await pool.query('SELECT COUNT(*) as count FROM hopitaux');
        const [wilayas] = await pool.query('SELECT COUNT(DISTINCT ville) as count FROM hopitaux');
        const [stages] = await pool.query('SELECT COUNT(*) as count FROM stages');

        // Pending validations (count CANDIDATURES with status 'EN_ATTENTE')
        const [validations] = await pool.query("SELECT COUNT(*) as count FROM candidatures WHERE statut = 'EN_ATTENTE'");

        res.json({
            total_students: counts['ETUDIANT'] || 0,
            total_doctors: counts['MEDECIN'] || 0,
            total_admins: counts['ADMIN'] || 0,
            total_users: (counts['ETUDIANT'] || 0) + (counts['MEDECIN'] || 0) + (counts['ADMIN'] || 0),
            total_hospitals: hospitals[0].count,
            active_wilayas: wilayas[0].count,
            total_stages: stages[0].count,
            pending_validations: validations[0].count
        });
    } catch (error) {
        console.error('Error fetching admin stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/admin/stats/pending-candidatures
// Fetches detailed list of pending applications
router.get('/stats/pending-candidatures', auth('ADMIN'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                c.id_candidature,
                c.date_candidature,
                u_student.nom as student_nom,
                u_student.prenom as student_prenom,
                u_doc.nom as doctor_nom,
                u_doc.prenom as doctor_prenom,
                s.titre as stage_titre,
                s.date_debut
            FROM candidatures c
            JOIN etudiants e ON c.id_etudiant = e.id_etudiant
            JOIN utilisateurs u_student ON e.id_utilisateur = u_student.id_utilisateur
            JOIN stages s ON c.id_stage = s.id_stage
            JOIN encadrants enc ON s.id_encadrant = enc.id_encadrant
            JOIN utilisateurs u_doc ON enc.id_utilisateur = u_doc.id_utilisateur
            WHERE c.statut = 'EN_ATTENTE'
            ORDER BY c.date_candidature DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching pending candidatures:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/admin/stats/top-specialties
// Fetches the top 5 requested specialties
router.get('/stats/top-specialties', auth('ADMIN'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                s.nom_service, 
                COUNT(c.id_candidature) as count 
            FROM candidatures c 
            JOIN stages st ON c.id_stage = st.id_stage 
            JOIN services s ON st.id_service = s.id_service 
            GROUP BY s.nom_service 
            ORDER BY count DESC 
            LIMIT 5
        `);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching top specialties:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/admin/distribution
router.get('/distribution', auth('ADMIN'), async (req, res) => {
    try {
        // Fetch flat data: Hospital | Service | Count
        const [rows] = await pool.query(`
            SELECT 
                h.id_hopital,
                h.nom as hospital_name,
                srv.nom_service as specialty_name,
                COUNT(c.id_candidature) as student_count
            FROM hopitaux h
            JOIN services srv ON h.id_hopital = srv.id_hopital
            JOIN stages st ON srv.id_service = st.id_service
            JOIN candidatures c ON st.id_stage = c.id_stage
            WHERE c.statut = 'ACCEPTEE'
            GROUP BY h.id_hopital, h.nom, srv.nom_service
            ORDER BY h.nom, srv.nom_service
        `);

        // Process into nested structure
        const distribution = rows.reduce((acc, row) => {
            let hospital = acc.find(h => h.id_hopital === row.id_hopital);
            if (!hospital) {
                hospital = {
                    id_hopital: row.id_hopital,
                    hospital_name: row.hospital_name,
                    total_students: 0,
                    specialties: []
                };
                acc.push(hospital);
            }

            hospital.specialties.push({
                name: row.specialty_name,
                count: row.student_count
            });
            hospital.total_students += row.student_count;
            return acc;
        }, []);

        // Sort by total students descending
        distribution.sort((a, b) => b.total_students - a.total_students);

        res.json(distribution);
    } catch (error) {
        console.error('Error fetching distribution:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/admin/stats/supply-demand
// Fetches Supply (Stages) vs Demand (Students) per year
router.get('/stats/supply-demand', auth('ADMIN'), async (req, res) => {
    try {
        // 1. Get Demand (Students per year)
        const [students] = await pool.query('SELECT niveau_etude, COUNT(*) as count FROM etudiants GROUP BY niveau_etude');

        // 2. Get Supply (Stages per required year)
        const [stages] = await pool.query('SELECT annee_requise, COUNT(*) as count FROM stages GROUP BY annee_requise');

        // Initialize data structure for years 4, 5, 6, 7
        const data = {
            4: { students: 0, stages: 0, label: '4ème' },
            5: { students: 0, stages: 0, label: '5ème' },
            6: { students: 0, stages: 0, label: '6ème' },
            7: { students: 0, stages: 0, label: '7ème' }
        };

        // Map Students
        students.forEach(row => {
            let year = 0;
            if (row.niveau_etude.includes('4')) year = 4;
            else if (row.niveau_etude.includes('5')) year = 5;
            else if (row.niveau_etude.includes('6')) year = 6;
            else if (row.niveau_etude.includes('7')) year = 7;

            if (data[year]) data[year].students = row.count;
        });

        // Map Stages
        stages.forEach(row => {
            if (row.annee_requise && data[row.annee_requise]) {
                data[row.annee_requise].stages = row.count;
            }
        });

        const response = {
            labels: Object.values(data).map(d => d.label),
            students: Object.values(data).map(d => d.students),
            stages: Object.values(data).map(d => d.stages)
        };

        res.json(response);
    } catch (error) {
        console.error('Error fetching supply/demand stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
