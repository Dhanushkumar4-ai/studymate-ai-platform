const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const { protect } = require('../middleware/auth');

// GET /api/performance/:studentId
router.get('/:studentId', protect, async (req, res) => {
  const quizzes = await Quiz.find({ 'attempts.student': req.params.studentId })
    .select('title course attempts difficulty type createdAt')
    .populate('course', 'title subject color');

  const performanceData = quizzes.map(quiz => {
    const userAttempts = quiz.attempts.filter(a => a.student?.toString() === req.params.studentId);
    return {
      quizId: quiz._id,
      quizTitle: quiz.title,
      course: quiz.course,
      difficulty: quiz.difficulty,
      attempts: userAttempts.map(a => ({
        score: a.score,
        percentage: a.percentage,
        topicBreakdown: a.topicBreakdown,
        completedAt: a.completedAt,
        timeTaken: a.timeTaken,
      })),
      bestScore: userAttempts.length > 0 ? Math.max(...userAttempts.map(a => a.percentage)) : 0,
    };
  });

  // Aggregate weak/strong topics
  const topicScores = {};
  performanceData.forEach(p => {
    p.attempts.forEach(a => {
      if (a.topicBreakdown) {
        Object.entries(a.topicBreakdown).forEach(([topic, score]) => {
          if (!topicScores[topic]) topicScores[topic] = [];
          topicScores[topic].push(score);
        });
      }
    });
  });

  const topicAverages = Object.entries(topicScores).map(([topic, scores]) => ({
    topic,
    average: scores.reduce((a, b) => a + b, 0) / scores.length,
  })).sort((a, b) => a.average - b.average);

  res.json({
    success: true,
    performanceData,
    weakTopics: topicAverages.slice(0, 5),
    strongTopics: topicAverages.slice(-5).reverse(),
    totalQuizzes: quizzes.length,
    avgScore: performanceData.length
      ? performanceData.reduce((s, p) => s + p.bestScore, 0) / performanceData.length
      : 0,
  });
});

module.exports = router;
