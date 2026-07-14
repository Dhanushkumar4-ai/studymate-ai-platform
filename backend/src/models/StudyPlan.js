const mongoose = require('mongoose');

const studyPlanSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  examDate: { type: Date, required: true },
  dailyHours: { type: Number, required: true },
  weakTopics: [String],
  strongTopics: [String],
  schedule: [{
    date: Date,
    topic: String,
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
    duration: Number, // hours
    completed: { type: Boolean, default: false },
    notes: String,
  }],
  isAIGenerated: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('StudyPlan', studyPlanSchema);
