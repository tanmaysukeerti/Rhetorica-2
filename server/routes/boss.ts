import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import { requireAuth } from '../middleware/requireAuth.ts';

export const bossRouter = Router();

bossRouter.use(requireAuth);

interface JudgeVerdict {
  score: number;    // 0-100
  feedback: string; // short coaching line
  win: boolean;     // score >= passing threshold
}

const PASSING_SCORE = 55;

bossRouter.post('/judge', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // No key configured -> tell the client to use its multiple-choice fallback.
    res.status(503).json({ available: false });
    return;
  }

  const claim = req.body?.claim;
  const argument = req.body?.argument;

  if (typeof claim !== 'string' || typeof argument !== 'string') {
    res.status(400).json({ error: 'Claim and argument must be text.' });
    return;
  }

  if (!argument.trim() || claim.length > 2_000 || argument.length > 4_000) {
    res.status(400).json({ error: 'Argument is empty or exceeds the allowed length.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      'You are a friendly but fair debate judge scoring a beginner student\'s rebuttal.',
      `The boss argued this flawed claim: "${claim}"`,
      `The student\'s rebuttal is: "${argument}"`,
      '',
      'The claim is flawed because it says magnitude alone wins, ignoring probability and timeframe when weighing impacts.',
      'Score how well the rebuttal challenges the claim, on a 0-100 scale. Reward any reasonable attempt that pushes back on the "size is all that matters" logic; be encouraging to beginners.',
      'Respond with ONLY a compact JSON object, no markdown, in exactly this shape:',
      '{"score": <0-100 integer>, "feedback": "<one short encouraging sentence>"}',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const raw = (response.text ?? '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(raw) as { score: number; feedback: string };
    const score = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));

    const verdict: JudgeVerdict = {
      score,
      feedback: String(parsed.feedback || '').slice(0, 300),
      win: score >= PASSING_SCORE,
    };
    res.json({ available: true, ...verdict });
  } catch (error) {
    console.error('Boss judge error:', error);
    // Any failure -> client falls back to the multiple-choice finisher.
    res.status(502).json({ available: false });
  }
});
