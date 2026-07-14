const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  code: { type: String, trim: true },
  description: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  color: { type: String, default: '#6366f1' },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  tags: [String],
  isPublic: { type: Boolean, default: false },
  semester: { type: String, default: '' },
  department: { type: String, default: '' },
}, { timestamps: true, toJSON: { virtuals: true } });

courseSchema.virtual('studentCount').get(function () {
  return this.students.length;
});

module.exports = mongoose.model('Course', courseSchema);
