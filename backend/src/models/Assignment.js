const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate: { type: Date, required: true },
  maxMarks: { type: Number, default: 100 },
  attachments: [{ url: String, name: String, type: String }],
  submissions: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    fileUrl: String,
    submittedAt: Date,
    grade: Number,
    feedback: String,
  }],
  status: { type: String, enum: ['active', 'closed', 'draft'], default: 'active' },
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);

