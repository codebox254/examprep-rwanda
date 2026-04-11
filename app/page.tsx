'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics', 'Biology'];

const UNITS: Record<string, string[]> = {
  Physics: [
    'Unit 1: Oscillations and Waves',
    'Unit 2: Electromagnetism',
    'Unit 3: Modern Physics',
    'Unit 4: Electronics',
  ],
  Chemistry: [
    'Unit 1: Organic Chemistry',
    'Unit 2: Chemical Equilibrium',
    'Unit 3: Electrochemistry',
    'Unit 4: Industrial Chemistry',
  ],
  Mathematics: [
    'Unit 1: Algebra and Polynomials',
    'Unit 2: Calculus',
    'Unit 3: Probability and Statistics',
    'Unit 4: Vectors and Complex Numbers',
  ],
  Biology: [
    'Unit 1: Cell Biology and Biochemistry',
    'Unit 2: Genetics and Molecular Biology',
    'Unit 3: Physiology and Homeostasis',
    'Unit 4: Ecology and Environment',
    'Unit 5: Evolution and Classification',
  ],
};

const DIFFICULTIES = ['Mixed', 'Easy', 'Medium', 'Hard'];

export default function Home() {
  const router = useRouter();
  const [subject, setSubject] = useState('Physics');
  const [unit, setUnit] = useState(UNITS['Physics'][0]);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [mcqCount, setMcqCount] = useState(15);
  const [tfCount, setTfCount] = useState(10);
  const [fillCount, setFillCount] = useState(10);
  const [openCount, setOpenCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleSubjectChange(s: string) {
    setSubject(s);
    setUnit(UNITS[s][0]);
  }

  async function handleGenerate() {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, unit, difficulty, mcqCount, tfCount, fillCount, openCount }),
      });
      if (!res.ok) throw new Error('Generation failed. Please try again.');
      const data = await res.json();
      sessionStorage.setItem('assessment', JSON.stringify(data));
      router.push('/assessment');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f0f4f0] dark:bg-[#0a0f0a] flex flex-col items-center justify-center px-4 py-16">

      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium px-3 py-1 rounded-full mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"></span>
          Rwanda CBC Curriculum · NESA Standard
        </div>
        <h1 className="text-5xl font-bold text-green-700 dark:text-green-400 tracking-tight mb-3">
          ExamPrep Rwanda
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-lg">
          Senior 6 PCM · AI-Generated Practice Assessments
        </p>
      </div>

      {/* Card */}
      <div className="w-full max-w-2xl bg-white dark:bg-[#111811] rounded-3xl border border-gray-200 dark:border-green-900/40 p-8 shadow-sm">

        {/* Subject */}
        <div className="mb-6">
          <label className="block text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Subject</label>
          <div className="flex gap-2">
            {SUBJECTS.map((s) => (
              <button
                key={s}
                onClick={() => handleSubjectChange(s)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  subject === s
                    ? 'bg-green-600 text-white border-green-600 shadow-sm'
                    : 'bg-transparent text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-green-400 hover:text-green-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Unit */}
        <div className="mb-6">
          <label className="block text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Unit</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full bg-gray-50 dark:bg-[#0d140d] border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            {UNITS[subject].map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>

        {/* Difficulty */}
        <div className="mb-6">
          <label className="block text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Difficulty</label>
          <div className="flex gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-all ${
                  difficulty === d
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-transparent text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-green-400 hover:text-green-600'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Question Counts */}
        <div className="mb-8">
          <label className="block text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Question Counts</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Multiple Choice', value: mcqCount, set: setMcqCount, min: 5, max: 30 },
              { label: 'True / False', value: tfCount, set: setTfCount, min: 5, max: 20 },
              { label: 'Fill in the Blanks', value: fillCount, set: setFillCount, min: 5, max: 20 },
              { label: 'Open-Ended', value: openCount, set: setOpenCount, min: 5, max: 20 },
            ].map(({ label, value, set, min, max }) => (
              <div key={label} className="bg-gray-50 dark:bg-[#0d140d] rounded-xl p-3 border border-gray-100 dark:border-gray-800">
                <div className="text-xs text-gray-400 dark:text-gray-500 mb-1">{label}</div>
                <div className="flex items-center gap-2">
                  <button onClick={() => set(Math.max(min, value - 5))} className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 hover:border-green-500 hover:text-green-600 text-lg leading-none flex items-center justify-center">−</button>
                  <span className="flex-1 text-center text-lg font-semibold text-gray-800 dark:text-gray-200">{value}</span>
                  <button onClick={() => set(Math.min(max, value + 5))} className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 hover:border-green-500 hover:text-green-600 text-lg leading-none flex items-center justify-center">+</button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-600 mt-2 text-center">Matching (2 sets × 10) and Bonus (10) are always included.</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full py-4 rounded-2xl bg-green-600 hover:bg-green-700 active:scale-[0.98] text-white font-semibold text-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Generating your assessment…
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
              Generate Assessment
            </>
          )}
        </button>
      </div>

      {/* Footer */}
      <p className="mt-8 text-xs text-gray-400 dark:text-gray-600">
        Powered by Google Gemini · Built for Rwanda S6 PCM students
      </p>
    </main>
  );
}