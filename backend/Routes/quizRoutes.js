import express from "express";
import { getQuestion, evaluateTask } from "../controllers/quizController.js";

const router = express.Router();

router.post("/question", getQuestion);
router.post("/evaluate", evaluateTask);

export default router;
