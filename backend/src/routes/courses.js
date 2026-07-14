const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const { protect, requireRole } = require('../middleware/auth');

// GET /api/courses - get all accessible courses
router.get('/', protect, async (req, res) => {
  let courses;
  if (req.user.role === 'faculty') {
    courses = await Course.find({ faculty: req.user._id }).populate('faculty', 'name avatar').lean();
  } else {
    courses = await Course.find({ students: req.user._id }).populate('faculty', 'name avatar').lean();
  }
  res.json({ success: true, courses });
});

// GET /api/courses/public - browse public courses
router.get('/public', protect, async (req, res) => {
  const courses = await Course.find({ isPublic: true }).populate('faculty', 'name avatar').lean();
  res.json({ success: true, courses });
});

// POST /api/courses - create (faculty only)
router.post('/', protect, requireRole('faculty', 'admin'), async (req, res) => {
  const course = await Course.create({ ...req.body, faculty: req.user._id });
  res.status(201).json({ success: true, course });
});

// GET /api/courses/:id
router.get('/:id', protect, async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('faculty', 'name avatar email')
    .populate('students', 'name avatar email');
  if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
  res.json({ success: true, course });
});

// PATCH /api/courses/:id
router.patch('/:id', protect, requireRole('faculty', 'admin'), async (req, res) => {
  const course = await Course.findOneAndUpdate(
    { _id: req.params.id, faculty: req.user._id },
    req.body,
    { new: true }
  );
  if (!course) return res.status(404).json({ success: false, message: 'Course not found or unauthorized' });
  res.json({ success: true, course });
});

// DELETE /api/courses/:id
router.delete('/:id', protect, requireRole('faculty', 'admin'), async (req, res) => {
  await Course.findOneAndDelete({ _id: req.params.id, faculty: req.user._id });
  res.json({ success: true, message: 'Course deleted' });
});

// POST /api/courses/:id/enroll
router.post('/:id/enroll', protect, requireRole('student'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
  if (course.students.includes(req.user._id)) {
    return res.status(400).json({ success: false, message: 'Already enrolled' });
  }
  course.students.push(req.user._id);
  await course.save();
  await require('../models/User').findByIdAndUpdate(req.user._id, { $addToSet: { enrolledCourses: course._id } });
  res.json({ success: true, message: 'Enrolled successfully', course });
});

// POST /api/courses/:id/unenroll
router.post('/:id/unenroll', protect, requireRole('student'), async (req, res) => {
  await Course.findByIdAndUpdate(req.params.id, { $pull: { students: req.user._id } });
  await require('../models/User').findByIdAndUpdate(req.user._id, { $pull: { enrolledCourses: req.params.id } });
  res.json({ success: true, message: 'Unenrolled successfully' });
});

module.exports = router;
