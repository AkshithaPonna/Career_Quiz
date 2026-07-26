// For generating quiz questions (up to 5 answers)
export const quizPrompt = (previousAnswers) => {
  return `
You are generating dynamic career quiz questions.

User's answers so far: ${JSON.stringify(previousAnswers)}

Rules:
- If answers < 5:
   * Ask ONLY 1 multiple-choice question
   * Keep it simple, fun, and clear
   * Options must be 3–4 choices
   * Response MUST be JSON ONLY:

{
  "done": false,
  "question": "string",
  "options": ["A", "B", "C", "D"]
}

- If answers = 5:
   * Do NOT ask another question
   * Instead, suggest the BEST career match
   * Response MUST be JSON ONLY:

{
  "done": true,
  "career": "best match",
  "badge": "🏅 career name Badge",
  "profile": {
    "feedback": "short, positive, and personalized feedback",
    "improvement": "1-2 simple improvement tips",
    "futureSelfCard": "fun and inspiring description of user as this career",
    "skills": ["skill1", "skill2", "skill3"] 
  }
}
  `;
};
export const taskPrompt = (career, taskAnswer) => {
  return `
You are evaluating a career simulation task.

Career: ${career}
User's Task Answer: ${taskAnswer}

Rules:
- Give short, encouraging, and professional feedback
- Suggest 1–2 improvement tips
- Provide a "Future Self Card" = fun description of them as ${career}

Response MUST be JSON ONLY:

{
  "feedback": "short, positive, and professional feedback",
  "improvement": "1-2 practical improvement tips",
  "futureSelfCard": "fun and inspiring future self description"
}
  `;
};

// For generating career recommendation after 5 questions
export const careerPrompt = (answers) => {
  return `
Based on these answers: ${JSON.stringify(answers)}

Task:
- Suggest the BEST career option for the student
- Include:
   * Main career
   * Badge
   * Profile (feedback, improvement tips, futureSelfCard, skills)

Response MUST be JSON ONLY:

{
  "career": "best match",
  "badge": "🏅 career name Badge",
  "profile": {
    "feedback": "short, positive, and personalized feedback",
    "improvement": "1-2 simple improvement tips",
    "futureSelfCard": "fun and inspiring description of user as this career",
    "skills": ["skill1", "skill2", "skill3"]
  }
}
  `;
};
