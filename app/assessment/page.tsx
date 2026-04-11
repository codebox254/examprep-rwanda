'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';

interface MCQ {
  id: number; text: string;
  options: { A: string; B: string; C: string; D: string };
  answer: string; explanation: string; bloomsLevel: string; difficulty: string;
}
interface TrueFalse { id: number; text: string; answer: boolean; explanation: string; }
interface MatchingSet { title: string; left: string[]; right: string[]; answers: Record<string, string>; }
interface FillBlank { id: number; text: string; answer: string; hasWordBank: boolean; }
interface OpenEnded { id: number; text: string; marks: number; commandWord: string; modelAnswer: string; markingPoints: string[]; }
interface Bonus { id: number; text: string; source: string; marks: number; modelAnswer: string; }
interface Assessment {
  meta: { subject: string; unit: string; difficulty: string; totalMarks: number; suggestedTime: string };
  mcq: MCQ[]; trueFalse: TrueFalse[]; matching: MatchingSet[];
  fillBlank: FillBlank[]; openEnded: OpenEnded[]; bonus: Bonus[];
  _model: string;
}

export default function AssessmentPage() {
  const router = useRouter();
  const [data, setData] = useState<Assessment | null>(null);
  const [showAnswers, setShowAnswers] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem('assessment');
    if (!stored) { router.push('/'); return; }
    setData(JSON.parse(stored));
  }, [router]);

  async function handleDownloadPDF() {
    if (!data) return;
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  
  const pageW = 210;
  const margin = 15;
  const contentW = pageW - margin * 2;
  let y = 20;

  function checkPage(needed = 10) {
    if (y + needed > 280) { doc.addPage(); y = 20; }
  }

  function writeText(text: string, size: number, style: 'normal'|'bold', color: [number,number,number], indent = 0, maxW?: number) {
    doc.setFontSize(size);
    doc.setFont('helvetica', style);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxW || (contentW - indent));
    checkPage(lines.length * (size * 0.4 + 1));
    doc.text(lines, margin + indent, y);
    y += lines.length * (size * 0.4 + 1) + 1;
  }

  // Header
  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('ExamPrep Rwanda', margin, 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${data.meta.subject} — ${data.meta.unit}`, margin, 19);
  doc.text(`Difficulty: ${data.meta.difficulty} | Time: ${data.meta.suggestedTime} | Total: ${data.meta.totalMarks} marks`, margin, 25);
  y = 35;

  // Section 1: MCQ
  writeText('SECTION 1: MULTIPLE CHOICE QUESTIONS', 11, 'bold', [22, 163, 74]);
  writeText(`Answer all ${data.mcq.length} questions. Each question carries 1 mark.`, 8, 'normal', [100, 100, 100]);
  y += 3;
  data.mcq.forEach((q, i) => {
    checkPage(20);
    writeText(`${i + 1}. ${q.text}`, 9, 'normal', [30, 30, 30]);
    (['A','B','C','D'] as const).forEach(opt => {
      writeText(`${opt}. ${q.options[opt]}`, 9, 'normal', [60, 60, 60], 6);
    });
    y += 2;
  });

  // Section 2: True or False
  y += 3;
  writeText('SECTION 2: TRUE OR FALSE', 11, 'bold', [22, 163, 74]);
  writeText(`State whether each statement is True or False. Each carries 1 mark.`, 8, 'normal', [100, 100, 100]);
  y += 3;
  data.trueFalse.forEach((q, i) => {
    checkPage(10);
    writeText(`${i + 1}. ${q.text}   [ True / False ]`, 9, 'normal', [30, 30, 30]);
    y += 1;
  });

  // Section 3: Matching
  y += 3;
  writeText('SECTION 3: MATCHING QUESTIONS', 11, 'bold', [22, 163, 74]);
  y += 2;
  data.matching.forEach((set, si) => {
    checkPage(15);
    writeText(`Set ${si + 1}: ${set.title}`, 9, 'bold', [50, 50, 50]);
    y += 1;
    const colW = contentW / 2 - 5;
    set.left.forEach((item, idx) => {
      checkPage(8);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 30, 30);
      doc.text(`${idx + 1}. ${item}`, margin, y, { maxWidth: colW });
      doc.text(`${String.fromCharCode(65 + idx)}. ${set.right[idx]}`, margin + colW + 10, y, { maxWidth: colW });
      y += 6;
    });
    y += 3;
  });

  // Section 4: Fill in the Blanks
  y += 3;
  writeText('SECTION 4: FILL IN THE BLANKS', 11, 'bold', [22, 163, 74]);
  const wordBankItems = data.fillBlank.filter(q => q.hasWordBank).map(q => q.answer);
  if (wordBankItems.length > 0) {
    writeText(`Word Bank: ${wordBankItems.sort(() => Math.random() - 0.5).join('  |  ')}`, 8, 'normal', [80, 80, 80]);
  }
  y += 2;
  data.fillBlank.forEach((q, i) => {
    checkPage(8);
    writeText(`${i + 1}. ${q.text}`, 9, 'normal', [30, 30, 30]);
    y += 1;
  });

  // Section 5: Open-Ended
  y += 3;
  writeText('SECTION 5: OPEN-ENDED QUESTIONS', 11, 'bold', [22, 163, 74]);
  y += 2;
  data.openEnded.forEach((q, i) => {
    checkPage(20);
    writeText(`${i + 1}. [${q.marks} marks] ${q.text}`, 9, 'normal', [30, 30, 30]);
    y += 10;
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, margin + contentW, y);
    y += 5;
    doc.line(margin, y, margin + contentW, y);
    y += 8;
  });

  // Section 6: Bonus
  y += 3;
  writeText('BONUS QUESTIONS', 11, 'bold', [180, 120, 0]);
  writeText('Inspired by Cambridge IGCSE, A-Level and IB past papers', 8, 'normal', [100, 100, 100]);
  y += 2;
  data.bonus.forEach((q, i) => {
    checkPage(15);
    writeText(`${i + 1}. [${q.marks} marks] ${q.text}`, 9, 'normal', [30, 30, 30]);
    writeText(`Source: ${q.source}`, 7, 'normal', [130, 130, 130], 4);
    y += 6;
  });

  // ANSWER KEY PAGE
  doc.addPage();
  y = 20;

  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, 210, 20, 'F');
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('ANSWER KEY & MARKING SCHEME', margin, 13);
  y = 30;

  // MCQ Answers
  writeText('Section 1: Multiple Choice Answers', 11, 'bold', [22, 163, 74]);
  y += 2;
  const mcqPerRow = 5;
  for (let i = 0; i < data.mcq.length; i += mcqPerRow) {
    checkPage(8);
    const rowItems = data.mcq.slice(i, i + mcqPerRow);
    const rowText = rowItems.map((q, idx) => `${i + idx + 1}. ${q.answer}`).join('     ');
    writeText(rowText, 9, 'normal', [30, 30, 30]);
  }
  y += 4;

  // True/False Answers
  writeText('Section 2: True or False Answers', 11, 'bold', [22, 163, 74]);
  y += 2;
  for (let i = 0; i < data.trueFalse.length; i += mcqPerRow) {
    checkPage(8);
    const rowItems = data.trueFalse.slice(i, i + mcqPerRow);
    const rowText = rowItems.map((q, idx) => `${i + idx + 1}. ${q.answer ? 'True' : 'False'}`).join('     ');
    writeText(rowText, 9, 'normal', [30, 30, 30]);
  }
  y += 4;

  // Matching Answers
  writeText('Section 3: Matching Answers', 11, 'bold', [22, 163, 74]);
  y += 2;
  data.matching.forEach((set, si) => {
    checkPage(10);
    writeText(`Set ${si + 1}: ${set.title}`, 9, 'bold', [50, 50, 50]);
    const answerText = Object.entries(set.answers).map(([k, v]) => `${k}→${v}`).join('   ');
    writeText(answerText, 9, 'normal', [30, 30, 30]);
    y += 2;
  });
  y += 4;

  // Fill in the Blanks Answers
  writeText('Section 4: Fill in the Blanks Answers', 11, 'bold', [22, 163, 74]);
  y += 2;
  for (let i = 0; i < data.fillBlank.length; i += mcqPerRow) {
    checkPage(8);
    const rowItems = data.fillBlank.slice(i, i + mcqPerRow);
    const rowText = rowItems.map((q, idx) => `${i + idx + 1}. ${q.answer}`).join('     ');
    writeText(rowText, 9, 'normal', [30, 30, 30]);
  }
  y += 4;

  // Open-Ended Model Answers
  writeText('Section 5: Open-Ended Model Answers', 11, 'bold', [22, 163, 74]);
  y += 2;
  data.openEnded.forEach((q, i) => {
    checkPage(20);
    writeText(`${i + 1}. [${q.marks} marks] ${q.text}`, 9, 'bold', [30, 30, 30]);
    writeText(`Model Answer: ${q.modelAnswer}`, 8, 'normal', [50, 50, 50], 4);
    if (q.markingPoints?.length > 0) {
      writeText('Marking Points:', 8, 'bold', [80, 80, 80], 4);
      q.markingPoints.forEach((pt, pi) => {
        writeText(`• ${pt}`, 8, 'normal', [80, 80, 80], 8);
      });
    }
    y += 3;
  });
  y += 4;

  // Bonus Answers
  writeText('Bonus Questions: Model Answers', 11, 'bold', [180, 120, 0]);
  y += 2;
  data.bonus.forEach((q, i) => {
    checkPage(15);
    writeText(`${i + 1}. [${q.marks} marks] ${q.text}`, 9, 'bold', [30, 30, 30]);
    writeText(`Answer: ${q.modelAnswer}`, 8, 'normal', [80, 80, 80], 4);
    y += 2;
  });

  doc.save(`ExamPrep-${data.meta.subject}-${data.meta.unit.replace(/[^a-z0-9]/gi, '-')}.pdf`);
}

  if (!data) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f0f4f0] dark:bg-[#0a0f0a]">
      <div className="text-green-600 text-lg">Loading assessment...</div>
    </div>
  );

  const wordBank = data.fillBlank.filter(q => q.hasWordBank).map(q => q.answer).sort(() => Math.random() - 0.5);

  return (
    <div className="min-h-screen bg-[#f0f4f0] dark:bg-[#0a0f0a] py-10 px-4">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="bg-white dark:bg-[#111811] rounded-3xl border border-gray-200 dark:border-green-900/40 p-8 mb-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <div className="text-xs font-semibold text-green-600 uppercase tracking-widest mb-1">{data.meta.subject}</div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-1">{data.meta.unit}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">Difficulty: {data.meta.difficulty} · Time: {data.meta.suggestedTime} · Total: {data.meta.totalMarks} marks</p>
              <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Generated by {data._model === 'gemini' ? 'Google Gemini' : 'Groq Llama'}</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <button onClick={() => setShowAnswers(!showAnswers)}
                className={`px-5 py-2.5 rounded-xl text-sm font-medium border transition-all ${showAnswers ? 'bg-green-600 text-white border-green-600' : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-green-500'}`}>
                {showAnswers ? 'Hide Answer Key' : 'Show Answer Key'}
              </button>
              <button onClick={handleDownloadPDF}
  className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-green-500 transition-all flex items-center gap-2">
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
  Download PDF
</button>
              <button onClick={() => router.push('/')}
                className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-green-500 transition-all">
                New Assessment
              </button>
            </div>
          </div>
        </div>

        {/* Section 1: MCQ */}
        <Section title="Section 1: Multiple Choice Questions" marks={`${data.mcq.length} marks`} color="green">
          {data.mcq.map((q, i) => (
            <div key={q.id} className="mb-6">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">
                <span className="text-green-600 font-bold mr-2">{i + 1}.</span>{q.text}
              </p>
              <div className="grid grid-cols-1 gap-1 ml-5">
                {(['A','B','C','D'] as const).map(opt => (
                  <div key={opt} className={`text-sm px-3 py-1.5 rounded-lg ${showAnswers && opt === q.answer ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 font-medium' : 'text-gray-600 dark:text-gray-400'}`}>
                    <span className="font-medium mr-2">{opt}.</span>{q.options[opt]}
                  </div>
                ))}
              </div>
              {showAnswers && (
                <div className="ml-5 mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">Answer: {q.answer} · {q.bloomsLevel} · {q.difficulty}</p>
                  <p className="text-xs text-blue-600 dark:text-blue-300">{q.explanation}</p>
                </div>
              )}
            </div>
          ))}
        </Section>

        {/* Section 2: True or False */}
        <Section title="Section 2: True or False" marks={`${data.trueFalse.length} marks`} color="green">
          {data.trueFalse.map((q, i) => (
            <div key={q.id} className="mb-4">
              <p className="text-sm text-gray-800 dark:text-gray-200">
                <span className="text-green-600 font-bold mr-2">{i + 1}.</span>{q.text}
                <span className="ml-3 text-xs text-gray-400">[True / False]</span>
              </p>
              {showAnswers && (
                <div className="ml-5 mt-1 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-xs font-semibold text-green-700 dark:text-green-400">Answer: {q.answer ? 'True' : 'False'}</p>
                  <p className="text-xs text-green-600 dark:text-green-300">{q.explanation}</p>
                </div>
              )}
            </div>
          ))}
        </Section>

        {/* Section 3: Matching */}
        <Section title="Section 3: Matching Questions" marks="20 marks" color="green">
          {data.matching.map((set, si) => (
            <div key={si} className="mb-8">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">{set.title}</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Column A</p>
                  {set.left.map((item, idx) => (
                    <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 py-1.5 border-b border-gray-100 dark:border-gray-800">
                      <span className="font-medium text-green-600 mr-2">{idx + 1}.</span>{item}
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Column B</p>
                  {set.right.map((item, idx) => (
                    <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 py-1.5 border-b border-gray-100 dark:border-gray-800">
                      <span className="font-medium text-purple-600 mr-2">{String.fromCharCode(65 + idx)}.</span>{item}
                    </div>
                  ))}
                </div>
              </div>
              {showAnswers && (
                <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1">Answers:</p>
                  <p className="text-xs text-green-600 dark:text-green-300">{Object.entries(set.answers).map(([k, v]) => `${k}→${v}`).join(', ')}</p>
                </div>
              )}
            </div>
          ))}
        </Section>

        {/* Section 4: Fill in the Blanks */}
        <Section title="Section 4: Fill in the Blanks" marks={`${data.fillBlank.length} marks`} color="green">
          {wordBank.length > 0 && (
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Word Bank (Questions 1–10)</p>
              <div className="flex flex-wrap gap-2">
                {wordBank.map((w, i) => <span key={i} className="text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1 rounded-lg text-gray-700 dark:text-gray-300">{w}</span>)}
              </div>
            </div>
          )}
          {data.fillBlank.map((q, i) => (
            <div key={q.id} className="mb-3">
              <p className="text-sm text-gray-800 dark:text-gray-200">
                <span className="text-green-600 font-bold mr-2">{i + 1}.</span>
                {q.text.replace('___', showAnswers ? `[${q.answer}]` : '___________')}
                {!q.hasWordBank && i >= 10 && <span className="ml-2 text-xs text-gray-400">(no word bank)</span>}
              </p>
            </div>
          ))}
        </Section>

        {/* Section 5: Open-Ended */}
        <Section title="Section 5: Open-Ended Questions" marks={`${data.openEnded.reduce((s, q) => s + q.marks, 0)} marks`} color="green">
          {data.openEnded.map((q, i) => (
            <div key={q.id} className="mb-8 pb-6 border-b border-gray-100 dark:border-gray-800 last:border-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  <span className="text-green-600 font-bold mr-2">{i + 1}.</span>{q.text}
                </p>
                <span className="text-xs bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-2 py-1 rounded-full whitespace-nowrap">{q.marks} marks</span>
              </div>
              <div className="ml-5 h-24 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg"></div>
              {showAnswers && (
                <div className="ml-5 mt-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">Model Answer ({q.marks} marks):</p>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mb-3 leading-relaxed">{q.modelAnswer}</p>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">Marking Points:</p>
                  <ul className="list-disc list-inside space-y-1">
                    {q.markingPoints.map((pt, pi) => <li key={pi} className="text-xs text-blue-600 dark:text-blue-300">{pt}</li>)}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </Section>

        {/* Section 6: Bonus */}
        <Section title="Bonus Questions" marks={`${data.bonus.reduce((s, q) => s + q.marks, 0)} marks`} color="amber">
          <p className="text-xs text-gray-400 mb-4">Inspired by Cambridge IGCSE, A-Level, and IB past papers</p>
          {data.bonus.map((q, i) => (
            <div key={q.id} className="mb-6 pb-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <p className="text-sm text-gray-800 dark:text-gray-200">
                  <span className="text-amber-600 font-bold mr-2">{i + 1}.</span>{q.text}
                </p>
                <span className="text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 px-2 py-1 rounded-full whitespace-nowrap">{q.marks} marks</span>
              </div>
              <p className="text-xs text-gray-400 ml-5 mb-2">Source: {q.source}</p>
              <div className="ml-5 h-16 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg"></div>
              {showAnswers && (
                <div className="ml-5 mt-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">Model Answer:</p>
                  <p className="text-xs text-amber-600 dark:text-amber-300">{q.modelAnswer}</p>
                </div>
              )}
            </div>
          ))}
        </Section>

        {/* Bottom nav */}
        <div className="flex gap-3 mt-6 justify-center">
          <button onClick={() => setShowAnswers(!showAnswers)}
            className="px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-medium transition-all">
            {showAnswers ? 'Hide Answer Key' : 'Show Answer Key'}
          </button>
          <button onClick={() => router.push('/')}
            className="px-6 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-medium hover:border-green-500 transition-all">
            Generate Another
          </button>
        </div>

      </div>
    </div>
  );
}

function Section({ title, marks, color, children }: { title: string; marks: string; color: string; children: React.ReactNode }) {
  const accent = color === 'amber' ? 'text-amber-600 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20' : 'text-green-600 border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20';
  return (
    <div className="bg-white dark:bg-[#111811] rounded-3xl border border-gray-200 dark:border-green-900/40 p-8 mb-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className={`text-lg font-bold ${color === 'amber' ? 'text-amber-600' : 'text-green-700 dark:text-green-400'}`}>{title}</h2>
        <span className={`text-xs font-medium px-3 py-1 rounded-full border ${accent}`}>{marks}</span>
      </div>
      {children}
    </div>
  );
}