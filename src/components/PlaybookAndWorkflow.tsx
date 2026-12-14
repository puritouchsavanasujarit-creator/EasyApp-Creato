import { useState } from 'react';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import {
  QA_GUARDRAILS,
  SAMPLE_DIALOGUES,
  WORKFLOW_STEPS,
} from '../data/operationsData';

interface PlaybookAndWorkflowProps {
  onCopySuccess: (label: string) => void;
}

export default function PlaybookAndWorkflow({
  onCopySuccess,
}: PlaybookAndWorkflowProps) {
  const [selectedDialogueId, setSelectedDialogueId] = useState(SAMPLE_DIALOGUES[0].id);
  const [copiedTurnKey, setCopiedTurnKey] = useState<string | null>(null);

  const activeDialogue =
    SAMPLE_DIALOGUES.find((d) => d.id === selectedDialogueId) || SAMPLE_DIALOGUES[0];

  const handleCopyText = async (key: string, text: string) => {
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
    setCopiedTurnKey(key);
    onCopySuccess('คัดลอกตัวอย่างคำตอบแล้ว');
    window.setTimeout(() => {
      setCopiedTurnKey((cur) => (cur === key ? null : cur));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* Top Guardrails */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <h2 className="text-base font-semibold text-slate-900">
            ข้อควรระวังสำคัญ: 7 จุดที่ต้องตรวจล่าสุดก่อนยืนยันลูกค้า
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {QA_GUARDRAILS.map((item) => (
            <div key={item.title} className="bg-slate-50 rounded-lg p-3.5 space-y-1">
              <h3 className="text-xs font-semibold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.check}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10-Step Workflow Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            ขั้นตอนการทำงานมาตรฐาน 10 ขั้นตอน (Chat Agent Workflow)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            แนวทางปฏิบัติตั้งแต่รับแชททักทาย ค้นหาความต้องการ ปิดการขาย จนถึงบริการหลังการขาย
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <th className="py-2.5 px-4 font-medium whitespace-nowrap">ขั้นตอน</th>
                <th className="py-2.5 px-4 font-medium">เป้าหมาย</th>
                <th className="py-2.5 px-4 font-medium">สิ่งที่ต้องทำ</th>
                <th className="py-2.5 px-4 font-medium">ข้อควรระวัง</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {WORKFLOW_STEPS.map((row) => (
                <tr key={row.step} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                    {row.step}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{row.goal}</td>
                  <td className="py-3 px-4 text-slate-700 leading-relaxed">{row.actions}</td>
                  <td className="py-3 px-4 text-amber-800 leading-relaxed">{row.caution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sample Conversations Viewer */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            ตัวอย่างบทสนทนาฝึกอบรม (สถานการณ์จริง)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            เลือกสถานการณ์เพื่อดูลำดับการถาม-ตอบที่สุภาพ ครบถ้วน และไม่รับปากเกินข้อมูลจริง
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1.5">
            {SAMPLE_DIALOGUES.map((dialogue) => (
              <button
                key={dialogue.id}
                type="button"
                onClick={() => setSelectedDialogueId(dialogue.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs transition-colors ${
                  dialogue.id === activeDialogue.id
                    ? 'bg-emerald-700 text-white font-medium'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {dialogue.title}
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">{activeDialogue.title}</h3>
              <span className="text-xs text-slate-500">{activeDialogue.category}</span>
            </div>

            <div className="space-y-3">
              {activeDialogue.turns.map((turn, idx) => {
                const isAgent = turn.speaker === 'Agent';
                const key = `${activeDialogue.id}-${idx}`;
                return (
                  <div
                    key={key}
                    className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-xs text-slate-500 mb-1">
                      {isAgent ? 'แอดมิน (Agent)' : 'ลูกค้า'}
                    </span>
                    <div
                      className={`max-w-xl rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                        isAgent
                          ? 'bg-emerald-700 text-white'
                          : 'bg-white border border-slate-200 text-slate-800'
                      }`}
                    >
                      <p>{turn.text}</p>
                      {isAgent && (
                        <div className="mt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleCopyText(key, turn.text)}
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-100 hover:text-white"
                          >
                            {copiedTurnKey === key ? (
                              <>
                                <Check className="w-3 h-3" />
                                คัดลอกแล้ว
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                คัดลอกประโยคนี้
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
