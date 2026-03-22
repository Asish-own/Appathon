const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

async function callGroq(messages, jsonMode = false, maxTokens = 2000) {
  const body = {
    model: 'llama-3.1-8b-instant',
    messages,
    temperature: 0.7,
    max_tokens: maxTokens
  };
  if (jsonMode) body.response_format = { type: 'json_object' };
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!data.choices || !data.choices[0]) throw new Error(data.error?.message || 'Groq API error');
  return data.choices[0].message.content;
}

function safeParseJSON(text) {
  try { return JSON.parse(text); } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) try { return JSON.parse(m[0]); } catch {}
    throw new Error('Could not parse JSON from AI response');
  }
}

// ─── AI Roadmap ───────────────────────────────────────────────────────────────
router.post('/roadmap', async (req, res) => {
  try {
    const { goal, skills, time } = req.body;
    const prompt = `Create a structured roadmap to become a ${goal} for a user with skills: ${skills} and ${time || 2} hours/day available. Include a weekly breakdown with practical steps, resources, and milestones. Format it with clear Week headers and bullet points.`;
    const response = await callGroq([
      { role: 'system', content: 'You are an expert career coach. Provide detailed, actionable roadmaps.' },
      { role: 'user', content: prompt }
    ], false, 1500);
    res.json({ success: true, roadmap: response });
  } catch (err) {
    console.error('Roadmap error:', err.message);
    res.status(500).json({ error: 'Failed to generate roadmap: ' + err.message });
  }
});

// ─── Basic MCQ ────────────────────────────────────────────────────────────────
router.post('/generate-mcq', async (req, res) => {
  try {
    const { skill, previousQuestions } = req.body;
    const avoid = previousQuestions ? `Avoid: ${previousQuestions.substring(0, 200)}` : '';
    const prompt = `Generate 5 multiple choice questions for "${skill}". ${avoid}
Return ONLY this JSON (no extra text):
{"questions":[{"question":"Q?","options":["A","B","C","D"],"correct":"A"},{"question":"Q?","options":["A","B","C","D"],"correct":"B"},{"question":"Q?","options":["A","B","C","D"],"correct":"C"},{"question":"Q?","options":["A","B","C","D"],"correct":"D"},{"question":"Q?","options":["A","B","C","D"],"correct":"A"}]}`;
    const response = await callGroq([
      { role: 'system', content: 'You are a technical assessment expert. Return valid JSON only.' },
      { role: 'user', content: prompt }
    ], true, 1200);
    const parsed = safeParseJSON(response);
    res.json({ success: true, questions: parsed.questions || [] });
  } catch (err) {
    console.error('MCQ error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── Advanced MCQ (3 MCQ + coding + scenario) ────────────────────────────────
router.post('/generate-advanced-mcq', async (req, res) => {
  try {
    const { skill, level } = req.body;
    const lvl = level || 'Intermediate';

    // Step 1: get MCQ
    const mcqPrompt = `Generate exactly 3 MCQ for "${skill}" at ${lvl} level.
Return ONLY valid JSON: {"mcq":[{"question":"Q1?","options":["A","B","C","D"],"correct":"A","type":"mcq"},{"question":"Q2?","options":["A","B","C","D"],"correct":"B","type":"mcq"},{"question":"Q3?","options":["A","B","C","D"],"correct":"C","type":"mcq"}]}`;
    const mcqRes = await callGroq([
      { role: 'system', content: 'Return valid compact JSON only.' },
      { role: 'user', content: mcqPrompt }
    ], true, 800);
    const mcqData = safeParseJSON(mcqRes);

    // Step 2: get coding + scenario
    const csPrompt = `For skill "${skill}" at ${lvl} level, generate one coding question and one scenario question.
Return ONLY valid JSON:
{"coding":{"question":"Write a function that...","starter":"function solution() {}","expectedOutput":"expected result","hints":["hint1"],"type":"coding"},"scenario":{"question":"You are working on X and...","options":["Option A","Option B","Option C","Option D"],"correct":"Option A","explanation":"Why A is best","type":"scenario"}}`;
    const csRes = await callGroq([
      { role: 'system', content: 'Return valid compact JSON only.' },
      { role: 'user', content: csPrompt }
    ], true, 800);
    const csData = safeParseJSON(csRes);

    res.json({
      success: true,
      data: {
        mcq: mcqData.mcq || [],
        coding: csData.coding,
        scenario: csData.scenario
      }
    });
  } catch (err) {
    console.error('Advanced MCQ error:', err.message);
    // Fallback: return basic MCQ structure
    res.status(500).json({ error: err.message });
  }
});

// ─── Evaluate Code ────────────────────────────────────────────────────────────
router.post('/evaluate-code', async (req, res) => {
  try {
    const { skill, question, code, expectedOutput } = req.body;
    if (!code || code.trim().length < 5) {
      return res.json({ success: true, result: { score: 0, correct: false, feedback: 'No code submitted.', improvements: ['Write actual code to solve the problem.'] } });
    }
    const prompt = `Evaluate this ${skill} code.
Question: ${question}
Expected: ${expectedOutput}
Code: ${code.substring(0, 500)}
Return JSON: {"score":75,"correct":false,"feedback":"feedback","improvements":["imp1"]}`;
    const response = await callGroq([
      { role: 'system', content: 'You evaluate code. Return valid JSON only.' },
      { role: 'user', content: prompt }
    ], true, 400);
    const parsed = safeParseJSON(response);
    res.json({ success: true, result: parsed });
  } catch (err) {
    console.error('Code eval error:', err.message);
    res.json({ success: true, result: { score: 50, correct: false, feedback: 'Could not auto-evaluate. Manual review needed.', improvements: [] } });
  }
});

// ─── Mock Interview ───────────────────────────────────────────────────────────
router.post('/mock-interview', async (req, res) => {
  try {
    const { skill, level, answers } = req.body;
    const lvl = level || 'Mid-level';

    if (!answers) {
      // Generate 5 questions
      const prompt = `Generate 5 technical interview questions for a ${lvl} ${skill} developer.
Return ONLY valid JSON:
{"questions":[{"id":1,"question":"Explain X","type":"conceptual","time":90},{"id":2,"question":"How would you Y","type":"practical","time":120},{"id":3,"question":"Given Z scenario","type":"scenario","time":90},{"id":4,"question":"Walk me through","type":"conceptual","time":90},{"id":5,"question":"Debug this","type":"practical","time":120}]}`;
      const response = await callGroq([
        { role: 'system', content: 'You are a technical interviewer. Return valid JSON only.' },
        { role: 'user', content: prompt }
      ], true, 700);
      const parsed = safeParseJSON(response);
      return res.json({ success: true, questions: parsed.questions || [] });
    }

    // Evaluate answers — simplified for performance
    const answered = answers.filter(a => a.answer && a.answer.trim().length > 0);
    const score = answered.length === 0 ? 0 : Math.round(40 + (answered.length / answers.length) * 45);

    const evalPrompt = `Evaluate these ${skill} interview answers (be concise):
${answers.slice(0, 3).map((a, i) => `Q${i+1}: ${a.question}\nAnswer: ${(a.answer || '(none)').substring(0, 150)}`).join('\n\n')}
Return JSON: {"overallScore":${score},"feedback":"2-sentence feedback","evaluations":[{"questionId":1,"score":70,"feedback":"brief","ideal":"ideal answer"},{"questionId":2,"score":65,"feedback":"brief","ideal":"ideal answer"},{"questionId":3,"score":60,"feedback":"brief","ideal":"ideal answer"}],"strengths":["s1","s2"],"improvements":["i1","i2"]}`;

    const evalRes = await callGroq([
      { role: 'system', content: 'You evaluate interviews concisely. Return valid JSON only.' },
      { role: 'user', content: evalPrompt }
    ], true, 800);
    const evalData = safeParseJSON(evalRes);
    // Ensure evaluations cover all questions
    while ((evalData.evaluations || []).length < answers.length) {
      const idx = (evalData.evaluations || []).length + 1;
      evalData.evaluations = (evalData.evaluations || []);
      evalData.evaluations.push({ questionId: idx, score: answered[idx-1]? 60 : 0, feedback: answered[idx-1]? 'Answer provided.' : 'No answer given.', ideal: 'Provide a clear, structured answer.' });
    }
    res.json({ success: true, evaluation: evalData });
  } catch (err) {
    console.error('Interview error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── AI Chat ──────────────────────────────────────────────────────────────────
router.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    const messages = [
      { role: 'system', content: 'You are a career assistant for tech skills. Keep responses concise and practical. No ** or ## formatting.' },
      ...(history || []).slice(-6),
      { role: 'user', content: message }
    ];
    const response = await callGroq(messages, false, 600);
    const cleaned = response.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/#{1,6}\s/g, '').trim();
    res.json({ success: true, response: cleaned });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
