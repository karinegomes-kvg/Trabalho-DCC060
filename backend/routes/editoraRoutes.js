const express = require('express');
const router = express.Router();
const db = require('../database');
router.get('/', async (req, res) => {
    const { rows } = await db.query('SELECT * FROM editora ORDER BY nome_fantasia');
    res.json(rows);
});
module.exports = router;