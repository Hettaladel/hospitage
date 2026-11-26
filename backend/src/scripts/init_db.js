
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function initDb() {
    const sqlPath = path.join(__dirname, '../../database.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Split statements by semicolon, ignoring empty lines
    const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    });

    console.log('Connected to MySQL');

    for (let statement of statements) {
        try {
            await connection.query(statement);
            console.log('Executed:', statement.substring(0, 50) + '...');
        } catch (err) {
            // Ignore "database exists" or "table exists" if IF NOT EXISTS usage, or handle errors
            console.error('Error executing statement:', err.message);
        }
    }

    console.log('Database initialization complete.');
    await connection.end();
}

initDb().catch(console.error);
