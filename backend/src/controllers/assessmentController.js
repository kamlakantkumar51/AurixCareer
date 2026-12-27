import prisma from '../config/db.js';

// Since questions and correct answers are stored on the frontend, we will trust the 
// score calculations sent by the frontend for this implementation, but we will store 
// the results in the database and log proctoring violations.
// In a fully robust system, the backend would contain the answer key.

export const startAssessment = async (req, res) => {
  try {
    const { assessmentId } = req.body;
    
    // Check if profile exists
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id }
    });

    if (!profile) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    res.json({
      message: 'Assessment session started',
      startedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Start Assessment Error:', error);
    res.status(500).json({ error: 'Failed to start assessment' });
  }
};

export const submitAssessment = async (req, res) => {
  try {
    const {
      assessmentId,
      score,
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      unanswered,
      percentage,
      timeTaken,
      startedAt,
      proctoringViolations,
      violationTypes,
      completionStatus
    } = req.body;

    // Get student profile ID
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id }
    });

    if (!profile) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    const result = await prisma.assessmentResult.create({
      data: {
        studentProfileId: profile.id,
        assessmentId,
        score: Number(score) || 0,
        totalQuestions: Number(totalQuestions) || 0,
        correctAnswers: Number(correctAnswers) || 0,
        incorrectAnswers: Number(incorrectAnswers) || 0,
        unanswered: Number(unanswered) || 0,
        percentage: Number(percentage) || 0,
        timeTaken: Number(timeTaken) || 0,
        startedAt: startedAt ? new Date(startedAt) : new Date(),
        proctoringViolations: Number(proctoringViolations) || 0,
        violationTypes: JSON.stringify(violationTypes || []),
        completionStatus: completionStatus || 'COMPLETED',
      },
    });

    res.json({
      success: true,
      message: 'Assessment submitted successfully',
      data: result,
    });

  } catch (error) {
    console.error('Submit Assessment Error:', error);
    res.status(500).json({ error: 'Failed to submit assessment' });
  }
};
