// routes/user.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

/**
 * @openapi
 * /me:
 *   get:
 *     summary: Get current user (requires Bearer token)
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user
 *       401:
 *         description: Unauthorized
 */
router.get('/me', authenticateToken, (req, res) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ error: 'Invalid token payload' });
    const row = db.prepare('SELECT id, email, name, createdAt FROM users WHERE id = ?').get(userId);
    if (!row) return res.status(404).json({ error: 'User not found' });
    return res.json(row);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal error' });
  }
});

/**
 * @swagger
 * /profile:
 *   put:
 *     summary: Update logged-in user's profile
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               password:
 *                 type: string
 *                 example: newpassword123
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.put("/profile", authenticateToken, (req, res) => {
  const { name, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  let hashedPassword = user.password;
  if (password) {
    hashedPassword = bcrypt.hashSync(password, 10);
  }

  db.prepare("UPDATE users SET name = ?, password = ? WHERE id = ?").run(name || user.name, hashedPassword, req.user.id);
  res.json({ message: "Profile updated" });
});

/**
 * @swagger
 * /profile:
 *   delete:
 *     summary: Delete logged-in user's account
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Account deleted
 */
router.delete("/profile", authenticateToken, (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  db.prepare("DELETE FROM users WHERE id = ?").run(req.user.id);
  res.json({ message: "Account deleted" });
});


module.exports = router;
