const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'txt', 'image', 'assignment', 'question_paper', 'notes', 'other'],
    required: true,
  },
  cloudinaryUrl: { type: String, required: true },
  cloudinaryPublicId: { type: String },
  fileSize: { type: Number, default: 0 },
  pages: { type: Number, default: 0 },
  isVectorized: { type: Boolean, default: false },
  vectorCollectionId: { type: String, default: '' },
  chapter: { type: String, default: '' },
  tags: [String],
  downloadCount: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Material', materialSchema);
