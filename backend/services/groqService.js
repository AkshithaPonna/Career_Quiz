import Groq from "groq-sdk";
import dotenv from "dotenv";
import { taskPrompt } from "../utils/promptTemplates.js";
import { retrieveRelevantEntries } from "../utils/vectorStore.js";

dotenv.config();
const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

// -------------------------
// Generate Quiz Question
// -------------------------
export const generateQuestion = async (previousAnswers) => {
  if (previousAnswers && previousAnswers.length >= 5) {
    return await evaluateCareerRAG(previousAnswers);
  }

  const questionPrompt = `
Generate 1 random career-quiz style question in STRICT JSON.
The question must help reveal user's *interests, values, strengths, or preferences*,
but it should NOT directly mention careers.

Format:
{
  "question": "string",
  "options": [
    "A) option text",
    "B) option text",
    "C) option text",
    "D) option text"
  ]
}

Rules:
- Vary question type each time (interests, hobbies, work-style, motivation, personality).
- Make options meaningful and distinct.
- Do not include explanations.
- Always return clean JSON only.
`;

  const response = await client.chat.completions.create({
    model: "llama-3.1-8b-instant",
    temperature: 0.9,
    messages: [
      { role: "system", content: "You are a career quiz generator." },
      { role: "user", content: questionPrompt },
    ],
  });

  try {
    let raw = response.choices[0].message.content.trim();
    raw = raw.replace(/json|/g, "").trim();
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON object found in response");

    const data = JSON.parse(match[0]);

    if (Array.isArray(data.options)) {
      const letters = ["A", "B", "C", "D"];
      data.options = data.options.map((opt, idx) => {
        if (typeof opt === "string") {
          if (/^[A-D]\)/.test(opt)) return opt;
          return `${letters[idx]}) ${opt}`;
        }
        if (typeof opt === "object" && opt.letter && opt.description) {
          return `${opt.letter}) ${opt.description}`;
        }
        return `${letters[idx]}) ${String(opt)}`;
      });
    } else {
      data.options = [];
    }

    return { done: false, ...data };
  } catch (e) {
    console.error("Failed to parse question JSON:", e);
    return {
      done: false,
      question: "⚠ Error: Could not load question. Please try again.",
      options: ["A) Retry", "B) Retry", "C) Retry", "D) Retry"],
    };
  }
};

// -------------------------
// Evaluate Career with RAG
// -------------------------
export const evaluateCareerRAG = async (answers, taskAnswer = null) => {
  let relevantEntries = retrieveRelevantEntries(answers, 3);

  if (!Array.isArray(relevantEntries)) {
    if (relevantEntries) relevantEntries = [relevantEntries];
    else relevantEntries = [];
  }

  let contextText = relevantEntries
    .map((e, i) => {
      const career = e.career || "Unknown Career";
      const entryAnswers = Array.isArray(e.answers) ? e.answers.join(", ") : "No answers";
      const reason = e.reason || "No reason provided";
      return `${i + 1}. Career: ${career}, Answers: ${entryAnswers}, Reason: ${reason}`;
    })
    .join("\n");

  if (contextText.trim() === "") {
    contextText = "No relevant dataset entries found. Use general career knowledge.";
  }

  // -------------------------
  // Updated prompt with shortTermPlan
  // -------------------------
  const prompt = `
Based on these relevant entries:

${contextText}

User answers: ${answers.join(", ")}

Suggest the BEST career for the user.
Return ONLY this JSON:
{
  "career": "best match",
  "reason": "short reason",
  "skills": ["skill1", "skill2", "skill3", "skill4"],
  "shortTermPlan": ["step1", "step2", "step3"]
}
`;

  let careerData;
  try {
    const careerResponse = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    const raw = careerResponse.choices[0].message.content.trim();
    console.log("🔹 Career LLM raw output:", raw);

    let cleaned = raw.replace(/json|/g, "").trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON object found in response");

    careerData = JSON.parse(match[0]);

    if (!careerData.skills || !Array.isArray(careerData.skills)) {
      careerData.skills = ["Skills data not available"];
    }

    if (!careerData.shortTermPlan || !Array.isArray(careerData.shortTermPlan)) {
      careerData.shortTermPlan = [
        "Research the role and its daily responsibilities",
        "Take 1 beginner-friendly online course",
        "Create a small project or portfolio piece"
      ];
    }

    if (!careerData.career || careerData.career.toLowerCase() === "unknown") {
      careerData.career = "Software Engineer";
      careerData.reason = "Based on general career guidance.";
    }
  } catch (err) {
    console.error("Career evaluation error:", err);
    careerData = {
      career: "Software Engineer",
      reason: "Based on general career guidance.",
      skills: ["Problem-solving", "Coding", "Debugging", "Teamwork"],
      shortTermPlan: [
        "Learn programming basics",
        "Build small projects",
        "Practice coding challenges"
      ],
    };
  }

  // -------------------------
  // Profile feedback generation
  // -------------------------
  let profileData;
  try {
    const profileResponse = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: "You are evaluating a career simulation task. Output JSON only." },
        { role: "user", content: taskPrompt(careerData.career, taskAnswer || "No task answer yet") },
      ],
    });

    let raw = profileResponse.choices[0].message.content.trim();
    raw = raw.replace(/json|/g, "").trim();
    profileData = JSON.parse(raw);
  } catch {
    profileData = {
      feedback: "You're showing great curiosity towards this career path!",
      improvement: "Focus on practicing small, real-world tasks to build confidence.",
      futureSelfCard: `Future You: A renowned ${careerData.career}, inspiring others with your dedication and innovative ideas.`,
    };
  }

  // -------------------------
  // Final return
  // -------------------------
  return {
    done: true,
    career: careerData.career,
    reason: careerData.reason || "",
    skills: careerData.skills,
    shortTermPlan: careerData.shortTermPlan,
    badge: `${careerData.career} Badge`,
    profile: profileData,
  };
};
