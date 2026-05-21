require('dotenv').config();
const express = require('express');
const mysql   = require('mysql2/promise');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Pool MySQL ───────────────────────────────────────────────
const pool = mysql.createPool({
  host    : process.env.DB_HOST     || 'localhost',
  port    : process.env.DB_PORT     || 3306,
  user    : process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'paws_and_mates_mvp',
  waitForConnections: true,
  connectionLimit   : 10,
  charset : 'utf8mb4'
});

// ─── ROUTES API ───────────────────────────────────────────────

// Santé
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Paws & Mates API', version: '1.0.0' });
});

// Catégories
app.get('/api/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM provider_categories ORDER BY name');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Prestataires avec filtres
app.get('/api/providers', async (req, res) => {
  try {
    const {
      country,
      city,
      category,
      is_premium,
      page = 1,
      limit = 20,
      search
    } = req.query;

    let sql = `
      SELECT
        p.id, p.name, p.email, p.phone, p.website,
        p.description, p.is_premium, p.rating_avg, p.review_count,
        pc.name  AS category_name,
        pc.slug  AS category_slug,
        l.address, l.city, l.country, l.postal_code,
        ST_X(l.coordinates) AS lon,
        ST_Y(l.coordinates) AS lat
      FROM providers p
      JOIN provider_categories pc ON p.category_id = pc.id
      JOIN locations l ON p.id = l.provider_id
      WHERE 1=1
    `;
    const params = [];

    if (country)    { sql += ' AND l.country = ?';       params.push(country); }
    if (city)       { sql += ' AND l.city LIKE ?';       params.push(`%${city}%`); }
    if (category)   { sql += ' AND pc.slug = ?';         params.push(category); }
    if (is_premium) { sql += ' AND p.is_premium = 1'; }
    if (search)     {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY p.is_premium DESC, p.rating_avg DESC';

    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [rows] = await pool.query(sql, params);
    res.json({ count: rows.length, page: parseInt(page), data: rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Un prestataire par ID
app.get('/api/providers/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, pc.name AS category_name, pc.slug AS category_slug,
             l.address, l.city, l.country, l.postal_code,
             ST_X(l.coordinates) AS lon, ST_Y(l.coordinates) AS lat
      FROM providers p
      JOIN provider_categories pc ON p.category_id = pc.id
      JOIN locations l ON p.id = l.provider_id
      WHERE p.id = ?
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Stats générales
app.get('/api/stats', async (req, res) => {
  try {
    const [[totals]] = await pool.query(`
      SELECT
        COUNT(DISTINCT p.id)   AS total_providers,
        COUNT(DISTINCT l.city) AS total_cities,
        SUM(p.is_premium)      AS premium_count
      FROM providers p JOIN locations l ON p.id = l.provider_id
    `);
    const [byCountry] = await pool.query(`
      SELECT l.country, COUNT(*) AS nb
      FROM providers p JOIN locations l ON p.id = l.provider_id
      GROUP BY l.country ORDER BY nb DESC
    `);
    const [byCategory] = await pool.query(`
      SELECT pc.name, pc.slug, COUNT(*) AS nb
      FROM providers p JOIN provider_categories pc ON p.category_id = pc.id
      GROUP BY pc.id ORDER BY nb DESC
    `);
    res.json({ totals, by_country: byCountry, by_category: byCategory });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Enregistrer un lead (clic téléphone, site web...)
app.post('/api/leads', async (req, res) => {
  try {
    const { provider_id, lead_type, user_identifier } = req.body;
    if (!provider_id || !lead_type) {
      return res.status(400).json({ error: 'provider_id et lead_type requis' });
    }
    await pool.query(
      'INSERT INTO leads (provider_id, lead_type, user_identifier) VALUES (?, ?, ?)',
      [provider_id, lead_type, user_identifier || null]
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Toutes les routes non-API → frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Paws & Mates API running on port ${PORT}`);
});
