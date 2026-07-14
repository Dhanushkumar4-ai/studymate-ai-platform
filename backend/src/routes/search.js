const express = require('express');
const router = express.Router();
const axios = require('axios');
const { protect } = require('../middleware/auth');

// GET /api/search?q=...&courseId=...
router.get('/', protect, async (req, res) => {
  const { q, courseId } = req.query;
  if (!q) return res.status(400).json({ success: false, message: 'Query required' });

  const response = await axios.post(`${process.env.AI_SERVICE_URL}/ai/semantic-search`, {
    query: q,
    courseId,
    userId: req.user._id.toString(),
  });
  res.json({ success: true, results: response.data.results });
});

module.exports = router;
