const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

/**
 * @openapi
 * components:
 *   schemas:
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *           description: Plain text password (will be hashed server-side)
 *         name:
 *           type: string
 *     AuthResponse:
 *       type: object
 *       properties:
 *         token:
 *           type: string
 *         expiresIn:
 *           type: string
 */

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: Created user (without password)
 *       400:
 *         description: Bad request (validation)
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    // check existing
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) return res.status(400).json({ error: 'email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const createdAt = new Date().toISOString();

    const stmt = db.prepare('INSERT INTO users (email, password, name, createdAt) VALUES (?, ?, ?, ?)');
    const info = stmt.run(email, hashed, name || null, createdAt);

    const user = { id: info.lastInsertRowid, email, name: name || null, createdAt };
    return res.status(201).json(user);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
});

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Login and get JWT
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Returns JWT token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Unauthorized
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    const row = db.prepare('SELECT id, email, password, name, createdAt FROM users WHERE email = ?').get(email);
    if (!row) return res.status(401).json({ error: 'Invalid credentials' });
        
    const ok = await bcrypt.compare(password, row.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' }); 
    
    const payload = { id: row.id, email: row.email };
    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
    const refreshToken = jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });

    db.prepare('INSERT INTO refresh_tokens (user_id, token) VALUES (?, ?)').run(row.id, refreshToken);
    return res.json({ accessToken, refreshToken, expiresIn: '1h' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
});

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Get a new access token using refresh token
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     responses:
 *       200:
 *         description: New access token
 */
router.post("/refresh", (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ error: "Refresh token required" });

    const row = db.prepare('SELECT * FROM refresh_tokens WHERE token = ?').run(refreshToken);
    if(row === undefined) return res.status(403).json({ error: "Invalid refresh token" });

    jwt.verify(refreshToken, JWT_SECRET, (err, user) => {
        const payload = { id: user.id, email: user.email };
        if (err) return res.status(403).json({ error: "Invalid refresh token" });
        const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: "15m" });
        res.json({ accessToken });
      });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
});

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Log out and invalidate refresh token
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
router.post("/logout", (req, res) => {
  try {
    const { refreshToken } = req.body;
    const row = db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken);
    if (row.changes === 0) return res.status(404).json({ error: "Refresh token not found" });
    res.json({ message: "Logged out" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
});

module.exports = router;
