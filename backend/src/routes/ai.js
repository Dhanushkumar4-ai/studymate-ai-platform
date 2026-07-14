const express = require('express');
const router = express.Router();
const axios = require('axios');
const Quiz = require('../models/Quiz');
const Flashcard = require('../models/Flashcard');
const StudyPlan = require('../models/StudyPlan');
const { protect } = require('../middleware/auth');

const AI = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// POST /api/ai/chat — RAG Q&A
router.post('/chat', protect, async (req, res) => {
  const { question, courseId, materialId, conversationHistory } = req.body;
  const response = await axios.post(`${AI}/ai/chat`, {
    question, courseId, materialId,
    userId: req.user._id.toString(),
    conversationHistory: conversationHistory || [],
  });
  res.json({ success: true, ...response.data });
});

// POST /api/ai/summarize
router.post('/summarize', protect, async (req, res) => {
  const { materialId, courseId, mode } = req.body; // mode: chapter|bullet|revision|exam
  const response = await axios.post(`${AI}/ai/summarize`, { materialId, courseId, mode });
  res.json({ success: true, ...response.data });
});

// POST /api/ai/quiz/generate
router.post('/quiz/generate', protect, async (req, res) => {
  const { courseId, materialId, type, difficulty, count, topic } = req.body;
  const response = await axios.post(`${AI}/ai/quiz/generate`, { courseId, materialId, type, difficulty, count, topic });
  const quiz = await Quiz.create({
    title: `AI Quiz - ${topic || 'General'} (${difficulty})`,
    course: courseId,
    material: materialId,
    createdBy: req.user._id,
    questions: response.data.questions,
    difficulty,
    type: type || 'mixed',
    isAIGenerated: true,
    totalPoints: response.data.questions?.length || 0,
  });
  res.status(201).json({ success: true, quiz });
});

// POST /api/ai/quiz/submit
router.post('/quiz/submit', protect, async (req, res) => {
  const { quizId, answers, timeTaken } = req.body;
  const quiz = await Quiz.findById(quizId);
  if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

  // Score calculation
  let score = 0;
  const topicBreakdown = {};
  const results = quiz.questions.map((q, i) => {
    const userAns = answers[i];
    const isCorrect = JSON.stringify(userAns) === JSON.stringify(q.correctAnswer);
    if (isCorrect) score += q.points || 1;
    const topic = q.topic || 'General';
    if (!topicBreakdown[topic]) topicBreakdown[topic] = { correct: 0, total: 0 };
    topicBreakdown[topic].total++;
    if (isCorrect) topicBreakdown[topic].correct++;
    return { questionId: q._id, isCorrect, correctAnswer: q.correctAnswer, explanation: q.explanation };
  });

  const total = quiz.questions.reduce((s, q) => s + (q.points || 1), 0);
  const percentage = Math.round((score / total) * 100);

  quiz.attempts.push({
    student: req.user._id,
    answers,
    score,
    percentage,
    topicBreakdown: Object.fromEntries(Object.entries(topicBreakdown).map(([k, v]) => [k, Math.round((v.correct / v.total) * 100)])),
    completedAt: new Date(),
    timeTaken,
  });
  await quiz.save();

  res.json({ success: true, score, total, percentage, results, topicBreakdown });
});

// POST /api/ai/flashcards/generate
router.post('/flashcards/generate', protect, async (req, res) => {
  const { courseId, materialId, count } = req.body;
  const response = await axios.post(`${AI}/ai/flashcards`, { courseId, materialId, count });
  const deck = await Flashcard.create({
    course: courseId,
    material: materialId,
    createdBy: req.user._id,
    title: `AI Flashcards`,
    cards: response.data.cards,
    isAIGenerated: true,
  });
  res.status(201).json({ success: true, deck });
});

// GET /api/ai/flashcards/:courseId
router.get('/flashcards/:courseId', protect, async (req, res) => {
  const decks = await Flashcard.find({ course: req.params.courseId }).populate('material', 'title');
  res.json({ success: true, decks });
});

// POST /api/ai/study-plan
router.post('/study-plan', protect, async (req, res) => {
  const { courseId, examDate, dailyHours, weakTopics } = req.body;
  const response = await axios.post(`${AI}/ai/study-plan`, { courseId, examDate, dailyHours, weakTopics, studentId: req.user._id.toString() });
  const plan = await StudyPlan.create({
    student: req.user._id,
    course: courseId,
    examDate,
    dailyHours,
    weakTopics,
    schedule: response.data.schedule,
    isAIGenerated: true,
  });
  res.status(201).json({ success: true, plan });
});

// GET /api/ai/study-plan/:courseId
router.get('/study-plan/:courseId', protect, async (req, res) => {
  const plan = await StudyPlan.findOne({ student: req.user._id, course: req.params.courseId }).sort('-createdAt');
  res.json({ success: true, plan });
});

// POST /api/ai/code-assist
router.post('/code-assist', protect, async (req, res) => {
  const { code, question, courseId, action } = req.body; // action: explain|debug|practice|hint
  const response = await axios.post(`${AI}/ai/code-assist`, { code, question, courseId, action });
  res.json({ success: true, ...response.data });
});

module.exports = router;
