import { generateQuestion, evaluateCareerRAG } from "../services/groqService.js";

const MAX_QUESTIONS = 5;

export const getQuestion = async (req, res) => {
  try {
    const { previousAnswers } = req.body;

    // If already answered 5, stop and move to evaluation
    if (previousAnswers && previousAnswers.length >= MAX_QUESTIONS) {
      return res.json({
        done: true,
        message: "You have answered all questions. Now generating career options...",
      });
    }

    const question = await generateQuestion(previousAnswers || []);
    res.json(question); // generateQuestion already returns {done: false, question, options} or career card
  } catch (error) {
    console.error("❌ Error in getQuestion:", error);
    res.status(500).json({ error: "Failed to generate question" });
  }
};

export const evaluateTask = async (req, res) => {
  try {
    const { answers, taskAnswer } = req.body;

    if (!answers || answers.length < MAX_QUESTIONS) {
      return res.status(400).json({
        error: `Please answer at least ${MAX_QUESTIONS} questions before evaluation.`,
      });
    }

    const result = await evaluateCareerRAG(answers, taskAnswer);
    res.json(result); // returns full career card including badge and profile
  } catch (error) {
    console.error("❌ Error in evaluateTask:", error);
    res.status(500).json({ error: "Failed to evaluate task" });
  }
};
