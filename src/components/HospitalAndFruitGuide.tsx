import { useMemo, useState } from 'react';
import { Building2, Check, Copy, Search } from 'lucide-react';
import {
  CRATE_PRICES,
  FRUIT_CATALOG,
  HOSPITALS,
  HospitalRule,
  SIGNATURE_SETS,
} from '../data/operationsData';

interface HospitalAndFruitGuideProps {
  onCopySuccess: (label: string) => void;
}

export default function HospitalAndFruitGuide({
  onCopySuccess,
}: HospitalAndFruitGuideProps) {
  const [subView, setSubView] = useState<'HOSPITALS' | 'FRUITS'>('HOSPITALS');
  const [hospitalQuery, setHospitalQuery] = useState('');
  const [policyFilter, setPolicyFilter] = useState<string>('ALL');
  const [fruitQuery, setFruitQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredHospitals = useMemo(() => {
    const q = hospitalQuery.trim().toLowerCase();
    return HOSPITALS.filter((h) => {
      if (policyFilter !== 'ALL' && h.policyType !== policyFilter) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q) ||
        h.note.toLowerCase().includes(q)
      );
    });
  }, [hospitalQuery, policyFilter]);

  const filteredFruits = useMemo(() => {
    const q = fruitQuery.trim().toLowerCase();
    if (!q) return FRUIT_CATALOG;
    return FRUIT_CATALOG.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.origin.toLowerCase().includes(q) ||
        (f.note && f.note.toLowerCase().includes(q))
    );
  }, [fruitQuery]);

  const copyText = async (id: string, text: string, label: string) => {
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
    setCopiedId(id);
    onCopySuccess(label);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1800);
  };

  const policyTextColor = (policy: HospitalRule['policyType']) => {
    if (policy === 'ถึงห้องได้') return 'text-emerald-700';
    if (policy === 'ญาติลงมารับเอง') return 'text-red-700';
    if (policy === 'ตรวจเงื่อนไขอาคาร') return 'text-amber-700';
    return 'text-slate-700';
  };

  return (
    <div className="space-y-6">
      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView('HOSPITALS')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === 'HOSPITALS'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            กฎส่งโรงพยาบาล ({HOSPITALS.length} แห่ง)
          </button>
          <button
            type="button"
            onClick={() => setSubView('FRUITS')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === 'FRUITS'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            รายการผลไม้ · ยกลัง · เซตแนะนำ
          </button>
        </div>

        <p className="text-xs text-slate-500">
          ตรวจสอบข้อมูลสต็อกและนโยบายโรงพยาบาลกับ OP ทุกครั้งก่อนรับปากลูกค้า
        </p>
      </div>

      {subView === 'HOSPITALS' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={hospitalQuery}
                onChange={(e) => setHospitalQuery(e.target.value)}
                placeholder="ค้นหาชื่อโรงพยาบาล หรือเขตพื้นที่ เช่น ศิริราช, รามา, พญาไท..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(
                ['ALL', 'ถึงห้องได้', 'ฝากพยาบาล/จุดรับ', 'ญาติลงมารับเอง', 'ตรวจเงื่อนไขอาคาร'] as const
              ).map((policy) => (
                <button
                  key={policy}
                  type="button"
                  onClick={() => setPolicyFilter(policy)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    policyFilter === policy
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {policy === 'ALL' ? 'ทั้งหมด' : policy}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredHospitals.map((hospital) => (
              <article
                key={hospital.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className={`font-semibold ${policyTextColor(hospital.policyType)}`}>
                          {hospital.policyType}
                        </span>
                        {hospital.multiBuilding && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>มีหลายตึก</span>
                          </>
                        )}
                        {hospital.requiresPatientPhone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>ต้องขอเบอร์ผู้ป่วย/ญาติ</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 mt-1">
                        {hospital.name}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600">{hospital.address}</p>
                  <p className="text-xs font-medium text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
                    ข้อควรระวัง: {hospital.note}
                  </p>
                  <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-700 leading-relaxed">
                    {hospital.recommendedScript}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `${hospital.id}-addr`,
                        `${hospital.name} ${hospital.address}`,
                        `คัดลอกที่อยู่ ${hospital.name} แล้ว`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                  >
                    {copiedId === `${hospital.id}-addr` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    คัดลอกที่อยู่
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `${hospital.id}-script`,
                        hospital.recommendedScript,
                        `คัดลอกสคริปต์แจ้งลูกค้า (${hospital.name}) แล้ว`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors"
                  >
                    {copiedId === `${hospital.id}-script` ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    คัดลอกสคริปต์
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Fruit 250g Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  ราคาผลไม้ทานเอง / สำหรับสลับเปลี่ยนในเซต (อ้างอิงจากไฟล์)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  สูตรเปลี่ยนผลไม้: ลบราคาเดิม + บวกราคาใหม่ (หากส่วนต่างไม่เกิน +/- 50 บาท ให้คงราคาเซตเดิม)
                </p>
              </div>
              <input
                type="text"
                value={fruitQuery}
                onChange={(e) => setFruitQuery(e.target.value)}
                placeholder="ค้นหาชื่อผลไม้..."
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-2.5 px-4 font-medium">รายการผลไม้</th>
                    <th className="py-2.5 px-4 font-medium">แหล่งที่มา</th>
                    <th className="py-2.5 px-4 font-medium">หน่วย</th>
                    <th className="py-2.5 px-4 font-medium text-right">ราคา PMF</th>
                    <th className="py-2.5 px-4 font-medium text-right">ราคา UB</th>
                    <th className="py-2.5 px-4 font-medium">หมายเหตุ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredFruits.map((fruit) => (
                    <tr key={fruit.name} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 font-medium text-slate-900">{fruit.name}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{fruit.origin}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{fruit.unit}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-slate-900">
                        {fruit.pmfPrice !== null ? `${fruit.pmfPrice} ฿` : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-slate-900">
                        {fruit.ubPrice !== null ? `${fruit.ubPrice} ฿` : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-amber-700">{fruit.note || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Crate & Signature Sets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900">ราคาผลไม้ยกลัง (เกรดพรีเมียม)</h3>
              <div className="divide-y divide-slate-100">
                {CRATE_PRICES.map((crate) => (
                  <div
                    key={crate.name}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <span className="font-medium text-slate-900">{crate.name}</span>
                      <span className="text-xs text-slate-500 ml-2">({crate.spec})</span>
                    </div>
                    <span className="font-mono-num font-semibold text-slate-900">
                      {crate.price.toLocaleString()} ฿
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">โครงสร้างเซตมาตรฐาน</h3>
              <div className="space-y-4">
                {SIGNATURE_SETS.map((set) => (
                  <div key={set.name} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900 text-sm">{set.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>แบรนด์ {set.brand}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {set.contents.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
