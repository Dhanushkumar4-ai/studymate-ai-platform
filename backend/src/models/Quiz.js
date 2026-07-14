const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  type: { type: String, enum: ['mcq', 'true_false', 'fill_blank', 'short_answer', 'coding'], required: true },
  question: { type: String, required: true },
  options: [String],
  correctAnswer: { type: mongoose.Schema.Types.Mixed },
  explanation: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  topic: { type: String, default: '' },
  points: { type: Number, default: 1 },
});

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [questionSchema],
  difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'mixed'], default: 'mixed' },
  type: { type: String, enum: ['mcq', 'true_false', 'fill_blank', 'short_answer', 'coding', 'mixed'], default: 'mixed' },
  timeLimit: { type: Number, default: 30 }, // minutes
  totalPoints: { type: Number, default: 0 },
  isAIGenerated: { type: Boolean, default: true },
  attempts: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    answers: [mongoose.Schema.Types.Mixed],
    score: Number,
    percentage: Number,
    topicBreakdown: mongoose.Schema.Types.Mixed,
    completedAt: { type: Date, default: Date.now },
    timeTaken: Number,
  }],
}, { timestamps: true });

module.exports = mongoose.model('Quiz', quizSchema);
