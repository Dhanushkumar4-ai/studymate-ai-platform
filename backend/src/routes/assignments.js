const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const { protect, requireRole } = require('../middleware/auth');

router.get('/:courseId', protect, async (req, res) => {
  const assignments = await Assignment.find({ course: req.params.courseId }).populate('createdBy', 'name').sort('-createdAt');
  res.json({ success: true, assignments });
});

router.post('/', protect, requireRole('faculty', 'admin'), async (req, res) => {
  const assignment = await Assignment.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ success: true, assignment });
});

router.patch('/:id', protect, requireRole('faculty', 'admin'), async (req, res) => {
  const assignment = await Assignment.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, assignment });
});

router.delete('/:id', protect, requireRole('faculty', 'admin'), async (req, res) => {
  await Assignment.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Assignment deleted' });
});

module.exports = router;
