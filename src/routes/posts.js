const express = require("express");
const router = express.Router();
const db = require("../config/firebase");
const { v4: uuidv4 } = require('uuid');

/**
 * @openapi
 * components:
 *   schemas:
 *     Post:
 *       type: object
 *       required:
 *         - title
 *         - body
 *       properties:
 *         title:
 *           type: string
 *         body:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 */
/**
 * @openapi
 * /posts:
 *   get:
 *     summary: Get all posts
 *     tags:
 *       - Posts
 *     responses:
 *       200:
 *         description: List of posts
 */
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('posts').orderBy('createdAt', 'desc').get();
    const posts = [];
    snapshot.forEach(doc => posts.push({ id: doc.id, ...doc.data() }));
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

/**
 * @openapi
 * /posts/{id}:
 *   get:
 *     summary: Get a post by id
 *     tags:
 *       - Posts
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: A single post
 *       404:
 *         description: Not found
 */
router.get('/:id', async (req, res) => {
  try {
    const doc = await db.collection('posts').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'not found' });
    res.json({ id: doc.id, ...doc.data() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});


/**
 * @openapi
 * /posts:
 *   post:
 *     summary: Create a new post
 *     tags:
 *       - Posts
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Post'
 *     responses:
 *       201:
 *         description: Created
 */
router.post('/', async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title || !body) return res.status(400).json({ error: 'title and body are required' });
    // You can let Firestore create an id or define your own
    const docRef = db.collection('posts').doc();
    const post = {
      title,
      body,
      createdAt: new Date().toISOString(),
    };
    await docRef.set(post);
    return res.status(201).json({ ...post });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

/**
 * @openapi
 * /posts/{id}:
 *   put:
 *     summary: Replace a post (or create)
 *     tags:
 *       - Posts
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Post'
 *     responses:
 *       200:
 *         description: Updated
 */
router.put('/:id', async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title || !body) return res.status(400).json({ error: 'title and body are required'});
    const docRef = db.collection('posts').doc(req.params.id);
    const post = { title, body, updatedAt: new Date().toISOString() };
    await docRef.set(post, { merge: true });
    res.json({ id: req.params.id, ...post });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

/**
 * @openapi
 * /posts/{id}:
 *   delete:
 *     summary: Delete a post
 *     tags:
 *       - Posts
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *     responses:
 *       204:
 *         description: Deleted
 */
router.delete('/:id', async (req, res) => {
  try {
    await db.collection('posts').doc(req.params.id).delete();
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

module.exports = router;
