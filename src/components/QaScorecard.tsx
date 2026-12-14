import { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { QA_CRITERIA } from '../data/operationsData';

interface QaScorecardProps {
  onCopySuccess: (label: string) => void;
}

const QA_STORAGE_KEY = 'fruitops_qa_eval_v1';

export default function QaScorecard({ onCopySuccess }: QaScorecardProps) {
  const [agentName, setAgentName] = useState('');
  const [caseRef, setCaseRef] = useState('');
  const [scores, setScores] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(QA_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return Object.fromEntries(QA_CRITERIA.map((c) => [c.id, c.maxScore]));
  });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const totalScore = useMemo(
    () => QA_CRITERIA.reduce((sum, item) => sum + (scores[item.id] ?? 0), 0),
    [scores]
  );

  const maxTotal = useMemo(
    () => QA_CRITERIA.reduce((sum, item) => sum + item.maxScore, 0),
    []
  );

  const updateScore = (id: string, value: number, max: number) => {
    const clamped = Math.max(0, Math.min(max, value));
    const next = { ...scores, [id]: clamped };
    setScores(next);
    try {
      localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const resetAll = () => {
    const full = Object.fromEntries(QA_CRITERIA.map((c) => [c.id, c.maxScore]));
    setScores(full);
    setNotes({});
    setAgentName('');
    setCaseRef('');
    try {
      localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(full));
    } catch {
      // ignore
    }
  };

  const copyReport = async () => {
    const deductions = QA_CRITERIA.filter((c) => (scores[c.id] ?? 0) < c.maxScore).map(
      (c) =>
        `- ${c.title}: ${scores[c.id] ?? 0}/${c.maxScore} คะแนน${notes[c.id] ? ` (${notes[c.id]})` : ` · แนวทาง: ${c.coachingTip}`}`
    );

    const text = [
      `สรุปผลประเมิน QA แอดมิน${agentName ? `: ${agentName}` : ''}${caseRef ? ` (เคส: ${caseRef})` : ''}`,
      `คะแนนรวม: ${totalScore}/${maxTotal} คะแนน`,
      deductions.length > 0
        ? `\nจุดที่ควรปรับปรุงเพิ่มเติม:\n${deductions.join('\n')}`
        : '\nผ่านเกณฑ์ครบทั้ง 10 หัวข้อ ยอดเยี่ยมค่ะ',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    onCopySuccess('คัดลอกสรุปผลประเมิน QA แล้ว');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อแอดมินผู้ตอบแชท
            </span>
            <input
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              placeholder="ระบุชื่อผู้รับการประเมิน"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              รหัสแชท / ชื่อลูกค้าอ้างอิง
            </span>
            <input
              type="text"
              value={caseRef}
              onChange={(e) => setCaseRef(e.target.value)}
              placeholder="เช่น LineOA คุณกล้วย 15/11"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
          <div>
            <p className="text-xs text-slate-500">คะแนนรวม</p>
            <p className="text-2xl font-bold font-mono-num text-slate-900">
              {totalScore} <span className="text-sm font-normal text-slate-500">/ {maxTotal}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={copyReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'คัดลอกแล้ว' : 'คัดลอกผลประเมิน'}
          </button>

          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            รีเซ็ตเต็ม 100
          </button>
        </div>
      </div>

      {/* Criteria Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <th className="py-3 px-4 font-medium">หัวข้อประเมิน</th>
                <th className="py-3 px-4 font-medium">เกณฑ์ผ่าน & แนวทางโค้ช</th>
                <th className="py-3 px-4 font-medium text-right">คะแนนที่ได้</th>
                <th className="py-3 px-4 font-medium">หมายเหตุโค้ช</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {QA_CRITERIA.map((item, idx) => {
                const currentScore = scores[item.id] ?? item.maxScore;
                const isDeducted = currentScore < item.maxScore;
                return (
                  <tr key={item.id} className="align-top hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">
                        {String(idx + 1).padStart(2, '0')}. {item.title}
                      </p>
                      <p className="text-slate-500 mt-0.5">เต็ม {item.maxScore} คะแนน</p>
                    </td>
                    <td className="py-3.5 px-4 space-y-1 max-w-md">
                      <p className="text-slate-800">{item.criteria}</p>
                      <p className="text-slate-500">
                        พบบ่อย: {item.commonMistake} · โค้ช: {item.coachingTip}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateScore(item.id, 0, item.maxScore)}
                          className={`px-2 py-1 rounded text-[11px] font-medium ${
                            currentScore === 0
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          0
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateScore(item.id, Math.floor(item.maxScore / 2), item.maxScore)
                          }
                          className="px-2 py-1 rounded text-[11px] font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
                        >
                          ครึ่ง
                        </button>
                        <button
                          type="button"
                          onClick={() => updateScore(item.id, item.maxScore, item.maxScore)}
                          className={`px-2 py-1 rounded text-[11px] font-medium ${
                            currentScore === item.maxScore
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          เต็ม
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={item.maxScore}
                          value={currentScore}
                          onChange={(e) =>
                            updateScore(item.id, Number(e.target.value) || 0, item.maxScore)
                          }
                          className={`w-14 px-2 py-1 text-right font-mono-num border rounded ${
                            isDeducted
                              ? 'border-amber-400 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-900'
                          }`}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <input
                        type="text"
                        value={notes[item.id] || ''}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="บันทึกเพิ่มเติม..."
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-emerald-600"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
