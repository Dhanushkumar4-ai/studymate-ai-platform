const mongoose = require('mongoose');

const flashcardSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  cards: [{
    front: { type: String, required: true },
    back: { type: String, required: true },
    topic: { type: String, default: '' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  }],
  isAIGenerated: { type: Boolean, default: true },
  mastery: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cardIndex: Number,
    status: { type: String, enum: ['new', 'learning', 'mastered'], default: 'new' },
    reviewCount: { type: Number, default: 0 },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Flashcard', flashcardSchema);
