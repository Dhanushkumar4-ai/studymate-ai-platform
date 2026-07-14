const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const { protect, requireRole } = require('../middleware/auth');

router.get('/:courseId', protect, async (req, res) => {
  const announcements = await Announcement.find({ course: req.params.courseId }).populate('createdBy', 'name avatar').sort('-createdAt');
  res.json({ success: true, announcements });
});

router.post('/', protect, requireRole('faculty', 'admin'), async (req, res) => {
  const announcement = await Announcement.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ success: true, announcement });
});

router.patch('/:id/read', protect, async (req, res) => {
  await Announcement.findByIdAndUpdate(req.params.id, { $addToSet: { readBy: req.user._id } });
  res.json({ success: true });
});

router.delete('/:id', protect, requireRole('faculty', 'admin'), async (req, res) => {
  await Announcement.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Announcement deleted' });
});

module.exports = router;
