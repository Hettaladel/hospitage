const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Send message
router.post('/', async (req, res) => {
    try {
        const { id_expediteur, id_destinataire, contenu } = req.body;

        if (!id_expediteur || !id_destinataire || !contenu) {
            return res.status(400).json({ message: 'Données manquantes' });
        }

        const [result] = await pool.query(
            'INSERT INTO messages (id_expediteur, id_destinataire, contenu) VALUES (?, ?, ?)',
            [id_expediteur, id_destinataire, contenu]
        );

        res.status(201).json({
            message: 'Message envoyé',
            id_message: result.insertId
        });
    } catch (error) {
        console.error('Erreur /messages POST:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Get conversation with specific user
router.get('/conversation/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { currentUserId } = req.query;

        if (!currentUserId) {
            return res.status(400).json({ message: 'currentUserId requis' });
        }

        const [messages] = await pool.query(
            `SELECT m.*, 
              u1.nom as nom_expediteur, u1.prenom as prenom_expediteur,
              u2.nom as nom_destinataire, u2.prenom as prenom_destinataire
       FROM messages m
       JOIN utilisateurs u1 ON m.id_expediteur = u1.id_utilisateur
       JOIN utilisateurs u2 ON m.id_destinataire = u2.id_utilisateur
       WHERE ((m.id_expediteur = ? AND m.id_destinataire = ?)
          OR (m.id_expediteur = ? AND m.id_destinataire = ?))
          AND m.is_deleted = FALSE
       ORDER BY m.date_envoi ASC`,
            [currentUserId, userId, userId, currentUserId]
        );

        res.json(messages);
    } catch (error) {
        console.error('Erreur /messages/conversation/:userId GET:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Get all conversations for a user
router.get('/conversations/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const [conversations] = await pool.query(
            `SELECT DISTINCT
        CASE 
          WHEN m.id_expediteur = ? THEN m.id_destinataire
          ELSE m.id_expediteur
        END as other_user_id,
        u.nom, u.prenom, u.role,
        (SELECT COUNT(*) FROM messages 
         WHERE id_destinataire = ? AND id_expediteur = other_user_id AND lu = FALSE AND is_deleted = FALSE) as unread_count,
        (SELECT contenu FROM messages m2 
         WHERE (m2.id_expediteur = ? AND m2.id_destinataire = other_user_id)
            OR (m2.id_expediteur = other_user_id AND m2.id_destinataire = ?)
         ORDER BY m2.date_envoi DESC LIMIT 1) as last_message,
        (SELECT date_envoi FROM messages m2 
         WHERE (m2.id_expediteur = ? AND m2.id_destinataire = other_user_id)
            OR (m2.id_expediteur = other_user_id AND m2.id_destinataire = ?)
         ORDER BY m2.date_envoi DESC LIMIT 1) as last_message_date
       FROM messages m
       JOIN utilisateurs u ON u.id_utilisateur = CASE 
         WHEN m.id_expediteur = ? THEN m.id_destinataire
         ELSE m.id_expediteur
       END
       WHERE m.id_expediteur = ? OR m.id_destinataire = ?
       GROUP BY other_user_id, u.nom, u.prenom, u.role
       ORDER BY last_message_date DESC`,
            [userId, userId, userId, userId, userId, userId, userId, userId, userId]
        );

        res.json(conversations);
    } catch (error) {
        console.error('Erreur /messages/conversations/:userId GET:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Get unread message count
router.get('/unread-count/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const [result] = await pool.query(
            'SELECT COUNT(*) as count FROM messages WHERE id_destinataire = ? AND lu = FALSE',
            [userId]
        );

        res.json({ count: result[0].count });
    } catch (error) {
        console.error('Erreur /messages/unread-count/:userId GET:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Mark message as read
router.put('/:id/mark-read', async (req, res) => {
    try {
        const { id } = req.params;

        await pool.query(
            'UPDATE messages SET lu = TRUE WHERE id_message = ?',
            [id]
        );

        res.json({ message: 'Message marqué comme lu' });
    } catch (error) {
        console.error('Erreur /messages/:id/mark-read PUT:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }
});

// Mark all messages from a user as read
router.put('/mark-read-from/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { currentUserId } = req.query;

        await pool.query(
            'UPDATE messages SET lu = TRUE WHERE id_expediteur = ? AND id_destinataire = ?',
            [userId, currentUserId]
        );

        res.json({ message: 'Messages marqués comme lus' });
    } catch (error) {
        console.error('Erreur /messages/mark-read-from/:userId PUT:', error);
        res.status(500).json({ message: error.message || 'Erreur serveur' });
    }

});

// Soft delete message
router.put('/:id/delete', async (req, res) => {
    try {
        const { id } = req.params;
        const { currentUserId } = req.body; // or req.user.id if using auth middleware, but we'll stick to body/query consistency

        // Verify ownership
        const [msg] = await pool.query('SELECT id_expediteur FROM messages WHERE id_message = ?', [id]);
        if (msg.length === 0) return res.status(404).json({ message: 'Message non trouvé' });

        // Strictly speaking, only sender should delete? Or both? User said "delete messages if they like".
        // Usually soft delete means "delete for me" or "delete for everyone".
        // Let's assume "Delete for everyone" if sender, or "hide" if receiver? 
        // For simplicity: Sender can "Delete for everyone". Receiver can't delete sender's message?
        // Let's allow Sender to delete. 
        if (msg[0].id_expediteur != currentUserId) {
            return res.status(403).json({ message: 'Non autorisé' });
        }

        await pool.query('UPDATE messages SET is_deleted = TRUE WHERE id_message = ?', [id]);
        res.json({ message: 'Message supprimé' });
    } catch (error) {
        console.error('Erreur delete message:', error);
        res.status(500).json({ message: 'Erreur serveur' });
    }
});

// React to message
router.put('/:id/react', async (req, res) => {
    try {
        const { id } = req.params;
        const { reaction } = req.body; // '❤️', '👍', or null

        await pool.query('UPDATE messages SET reaction = ? WHERE id_message = ?', [reaction, id]);
        res.json({ message: 'Réaction mise à jour', reaction });
    } catch (error) {
        console.error('Erreur reaction message:', error);
        res.status(500).json({ message: 'Erreur serveur' });
    }
});

module.exports = router;
