import { NextRequest, NextResponse } from 'next/server';

// A single large generation can take a while; the default serverless limit is too short.
export const maxDuration = 60;

// Model name lives in an env var so a future retirement is a Vercel settings change, not a code change.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

function buildPrompt(
  subject: string, unit: string, difficulty: string,
  mcqCount: number, tfCount: number, fillCount: number, openCount: number
): string {
  return `You are a Rwanda Senior 6 ${subject} NESA examiner. Generate an assessment for "${unit}". Difficulty: ${difficulty}.

Return ONLY a raw JSON object. No markdown. No explanation. Just JSON.

Required sections:
- "meta": subject, unit, difficulty, totalMarks, suggestedTime
- "mcq": array of ${mcqCount} objects with: id, text, options(A/B/C/D), answer, explanation, bloomsLevel, difficulty
- "trueFalse": array of ${tfCount} objects with: id, text, answer(boolean), explanation
- "matching": array of 2 objects with: title, left(10 items), right(10 items shuffled), answers(object mapping numbers to letters)
- "fillBlank": array of ${fillCount} objects with: id, text(use ___ for blank), answer, hasWordBank(true for first 10, false after)
- "openEnded": array of ${openCount} objects with: id, text, marks(4-10), commandWord, modelAnswer, markingPoints(array)
- "bonus": array of 10 objects with: id, text, source, marks, modelAnswer

Keep explanations and model answers concise. Cover all topics in ${unit}. Half of trueFalse must be true, half false.`;
}

async function callGemini(prompt: string): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY ?? '',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 32768,
          responseMimeType: 'application/json',
        },
      }),
    }
  );
  if (!response.ok) {
    throw new Error(`Gemini error: ${response.status} (${GEMINI_MODEL}) ${(await response.text()).slice(0, 300)}`);
  }
  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

function parseJSON(raw: string) {
  const cleaned = raw
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in response');
  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function POST(req: NextRequest) {
  try {
    const { subject, unit, difficulty, mcqCount, tfCount, fillCount, openCount } = await req.json();

    if (!subject || !unit) {
      return NextResponse.json({ error: 'Subject and unit are required' }, { status: 400 });
    }

    const prompt = buildPrompt(subject, unit, difficulty, mcqCount, tfCount, fillCount, openCount);

    const raw = await callGemini(prompt);

    const parsed = parseJSON(raw);
    parsed._model = 'gemini';

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate assessment' },
      { status: 500 }
    );
  }
}
