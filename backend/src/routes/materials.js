const express = require('express');
const router = express.Router();
const axios = require('axios');
const Material = require('../models/Material');
const { protect, requireRole } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

// POST /api/materials/upload
router.post('/upload', protect, requireRole('faculty', 'admin'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  const { title, courseId, type, description, chapter, tags } = req.body;
  const material = await Material.create({
    title: title || req.file.originalname,
    description,
    course: courseId,
    uploadedBy: req.user._id,
    type: type || 'other',
    cloudinaryUrl: req.file.path,
    cloudinaryPublicId: req.file.filename,
    fileSize: req.file.size || 0,
    chapter,
    tags: tags ? JSON.parse(tags) : [],
  });

  // Trigger AI ingestion in background
  try {
    await axios.post(`${process.env.AI_SERVICE_URL}/ai/ingest`, {
      materialId: material._id.toString(),
      courseId,
      fileUrl: req.file.path,
      fileType: type || 'other',
      title: material.title,
    });
    material.isVectorized = true;
    await material.save();
  } catch (e) {
    console.error('AI ingestion failed (non-blocking):', e.message);
  }

  res.status(201).json({ success: true, material });
});

// GET /api/materials/:courseId
router.get('/:courseId', protect, async (req, res) => {
  const { type } = req.query;
  const filter = { course: req.params.courseId };
  if (type) filter.type = type;
  const materials = await Material.find(filter).populate('uploadedBy', 'name').sort('-createdAt');
  res.json({ success: true, materials });
});

// GET /api/materials/single/:id
router.get('/single/:id', protect, async (req, res) => {
  const material = await Material.findById(req.params.id).populate('uploadedBy', 'name');
  if (!material) return res.status(404).json({ success: false, message: 'Material not found' });
  material.downloadCount += 1;
  await material.save();
  res.json({ success: true, material });
});

// DELETE /api/materials/delete/:id
router.delete('/delete/:id', protect, requireRole('faculty', 'admin'), async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) return res.status(404).json({ success: false, message: 'Material not found' });
  // Delete from Cloudinary
  const { cloudinary } = require('../config/cloudinary');
  if (material.cloudinaryPublicId) {
    await cloudinary.uploader.destroy(material.cloudinaryPublicId, { resource_type: 'raw' });
  }
  await material.deleteOne();
  res.json({ success: true, message: 'Material deleted' });
});

module.exports = router;
