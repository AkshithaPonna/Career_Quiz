import fs from "fs";
import cosineSimilarity from "cosine-similarity";
import { pipeline } from "@xenova/transformers";
const dataset = JSON.parse(fs.readFileSync("dataset/career_quiz_dataset.json", "utf-8"));
let embedder;
const loadEmbedder = async () => {
  if (!embedder) {
    embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
  }
  return embedder;
};
const embedText = async (text) => {
  const extractor = await loadEmbedder();
  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
};
let vectorStore = []; 
let metadata = [];    

const initVectorStore = async () => {
  const extractor = await loadEmbedder();
  for (const entry of dataset) {
    const text = entry.answers.join(" ") + " " + entry.career + " " + entry.reason;
    const output = await extractor(text, { pooling: "mean", normalize: true });
    vectorStore.push(Array.from(output.data));
    metadata.push(entry);
  }
};
export const retrieveRelevantEntries = async (userAnswers, topN = 3) => {
  const query = await embedText(userAnswers.join(" "));
  const similarities = vectorStore.map((vec, idx) => ({
    score: cosineSimilarity(query, vec),
    entry: metadata[idx],
  }));

  similarities.sort((a, b) => b.score - a.score);
  return similarities.slice(0, topN).map((x) => x.entry);
};
await initVectorStore();
