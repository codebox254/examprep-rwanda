import { NextRequest, NextResponse } from 'next/server';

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
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 32768,
        },
      }),
    }
  );
  if (!response.ok) throw new Error(`Gemini error: ${response.status}`);
  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

async function callGroq(prompt: string): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 8192,
    }),
  });
  if (!response.ok) throw new Error(`Groq error: ${response.status}`);
  const data = await response.json();
  return data.choices[0].message.content;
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

    let raw: string;
    let usedModel = 'gemini';

    try {
      raw = await callGemini(prompt);
    } catch (geminiError) {
      console.warn('Gemini failed, trying Groq...', geminiError);
      usedModel = 'groq';
      raw = await callGroq(prompt);
    }

    const parsed = parseJSON(raw);
    parsed._model = usedModel;

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate assessment' },
      { status: 500 }
    );
  }
}
