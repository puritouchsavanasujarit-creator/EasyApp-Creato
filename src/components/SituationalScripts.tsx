import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  SITUATION_GROUPS,
  SITUATIONAL_QA_ITEMS,
  SUP_AGENT_CATEGORIES,
  SUP_AGENT_SCRIPTS,
} from '../data/situationalScriptsData';

interface SituationalScriptsProps {
  onCopySuccess: (label: string) => void;
}

type CatalogTab = 'ALL' | 'SITUATIONAL' | 'SUP_AGENT';
type StatusFilter = 'ALL' | 'ใช้เป็น Script กลางได้' | 'ตรวจสอบข้อมูลปัจจุบันก่อนใช้';

interface UnifiedSituationEntry {
  id: string;
  source: 'SITUATIONAL' | 'SUP_AGENT';
  category: string;
  title: string;
  subtitle: string;
  keywords: string[];
  script: string;
  usageStatus: 'ใช้เป็น Script กลางได้' | 'ตรวจสอบข้อมูลปัจจุบันก่อนใช้';
  usageNote?: string;
  metaLine: string;
}

export default function SituationalScripts({
  onCopySuccess,
}: SituationalScriptsProps) {
  const allEntries: UnifiedSituationEntry[] = useMemo(() => {
    const sitEntries: UnifiedSituationEntry[] = SITUATIONAL_QA_ITEMS.map((item) => ({
      id: item.id,
      source: 'SITUATIONAL',
      category: item.group,
      title: item.topic,
      subtitle: `ความต้องการลูกค้า: ${item.customerIntent}`,
      keywords: [item.topic, item.customerIntent, item.group],
      script: item.script,
      usageStatus: item.requiresCheck
        ? 'ตรวจสอบข้อมูลปัจจุบันก่อนใช้'
        : 'ใช้เป็น Script กลางได้',
      usageNote: item.requiresCheck
        ? 'ตรวจสอบราคา โปรโมชั่น เวลาจัดส่ง และสต็อกล่าสุดก่อนยืนยันลูกค้า'
        : 'ปรับคำเรียกและรายละเอียดให้เข้ากับบริบทลูกค้าก่อนส่ง',
      metaLine: `${item.id} · สถานการณ์ตอบแชท · ${item.group}`,
    }));

    const supEntries: UnifiedSituationEntry[] = SUP_AGENT_SCRIPTS.map((item) => ({
      id: item.id,
      source: 'SUP_AGENT',
      category: item.category,
      title: `${item.id} · ${item.category}`,
      subtitle: `คำค้น: ${item.keywords.join(', ')}`,
      keywords: item.keywords,
      script: item.script,
      usageStatus: item.usageStatus,
      usageNote: item.usageNote,
      metaLine: `${item.id} · ${item.category} · พบในไฟล์ ${item.dateFound}${
        item.variantCount > 1 ? ` (${item.variantCount} รูปแบบ)` : ''
      }`,
    }));

    return [...sitEntries, ...supEntries];
  }, []);

  const [selectedId, setSelectedId] = useState<string>(allEntries[0].id);
  const [composerText, setComposerText] = useState<string>(allEntries[0].script);
  const [composerCopied, setComposerCopied] = useState(false);

  const [catalogTab, setCatalogTab] = useState<CatalogTab>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  const activeEntry = useMemo(
    () => allEntries.find((e) => e.id === selectedId) || allEntries[0],
    [allEntries, selectedId]
  );

  const handleSelectEntry = (entry: UnifiedSituationEntry) => {
    setSelectedId(entry.id);
    setComposerText(entry.script);
  };

  const handleSelectById = (id: string) => {
    const found = allEntries.find((e) => e.id === id);
    if (found) {
      handleSelectEntry(found);
    }
  };

  const copyString = async (text: string, label: string, cardId?: string) => {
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
    onCopySuccess(label);
    if (cardId) {
      setCopiedCardId(cardId);
      window.setTimeout(() => {
        setCopiedCardId((cur) => (cur === cardId ? null : cur));
      }, 1800);
    } else {
      setComposerCopied(true);
      window.setTimeout(() => setComposerCopied(false), 1800);
    }
  };

  const availableCategories = useMemo(() => {
    if (catalogTab === 'SITUATIONAL') return SITUATION_GROUPS;
    if (catalogTab === 'SUP_AGENT') return SUP_AGENT_CATEGORIES;
    return [...SITUATION_GROUPS, ...SUP_AGENT_CATEGORIES.filter((c) => !SITUATION_GROUPS.includes(c as never))];
  }, [catalogTab]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (catalogTab !== 'ALL' && entry.source !== catalogTab) return false;
      if (selectedCategory !== 'ALL' && entry.category !== selectedCategory) return false;
      if (statusFilter !== 'ALL' && entry.usageStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.script.toLowerCase().includes(q) ||
        entry.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [allEntries, catalogTab, searchQuery, selectedCategory, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Top Situational Script Slot (ช่องสคริปต์ตามสถานการณ์พร้อมปรับแก้ไข) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ช่องสคริปต์ตามสถานการณ์ (เลือกสถานการณ์ ปรับคำ แล้วคัดลอกส่ง)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              รวมสถานการณ์หลัก 36 หัวข้อ และคลัง SupAgent QA Scripts (SUP-001 ถึง SUP-119) ครบทั้ง 155 รายการ
            </p>
          </div>

          <div className="w-full lg:w-96">
            <label className="block">
              <span className="sr-only">เลือกสถานการณ์ด่วน</span>
              <select
                value={selectedId}
                onChange={(e) => handleSelectById(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
              >
                <optgroup label="สถานการณ์ตอบแชทพบบ่อย (36 หัวข้อ)">
                  {allEntries
                    .filter((e) => e.source === 'SITUATIONAL')
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.id} — {e.title}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="SupAgent QA Scripts (SUP-001 ถึง SUP-119)">
                  {allEntries
                    .filter((e) => e.source === 'SUP_AGENT')
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.id} ({e.category}) — {e.script.slice(0, 42)}...
                      </option>
                    ))}
                </optgroup>
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Context Details */}
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs text-slate-500">{activeEntry.metaLine}</div>
            <h3 className="text-base font-semibold text-slate-900">{activeEntry.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{activeEntry.subtitle}</p>

            {activeEntry.usageStatus === 'ตรวจสอบข้อมูลปัจจุบันก่อนใช้' ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {activeEntry.usageStatus}
                </p>
                {activeEntry.usageNote && <p>{activeEntry.usageNote}</p>}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1">
                <p className="font-semibold text-emerald-800">{activeEntry.usageStatus}</p>
                {activeEntry.usageNote && <p>{activeEntry.usageNote}</p>}
              </div>
            )}
          </div>

          {/* Editable Script Box */}
          <div className="lg:col-span-7 space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                ข้อความสคริปต์ในช่อง (แก้ไขราคา/เวลา/ชื่อผลไม้ก่อนคัดลอกได้ทันที)
              </span>
              <textarea
                rows={5}
                value={composerText}
                onChange={(e) => setComposerText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600 leading-relaxed"
              />
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposerText(activeEntry.script)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                คืนค่าต้นฉบับ
              </button>

              <button
                type="button"
                onClick={() =>
                  copyString(composerText, `คัดลอกสคริปต์ ${activeEntry.id} แล้ว`)
                }
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
                  composerCopied
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                {composerCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    คัดลอกเรียบร้อย
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    คัดลอกสคริปต์จากช่องนี้
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาสถานการณ์, คำค้น, รหัส SUP-001, เกษียณ, คืนเงิน, ใบเสร็จ, เชอร์รี่..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Source Tabs */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ALL', label: `ทั้งหมด (${allEntries.length})` },
                  { id: 'SITUATIONAL', label: `สถานการณ์หลัก (${SITUATIONAL_QA_ITEMS.length})` },
                  { id: 'SUP_AGENT', label: `SupAgent QA (${SUP_AGENT_SCRIPTS.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCatalogTab(tab.id);
                    setSelectedCategory('ALL');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    catalogTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Usage Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="กรองตามสถานะการใช้"
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="ALL">ทุกสถานะการใช้งาน</option>
              <option value="ใช้เป็น Script กลางได้">ใช้เป็น Script กลางได้</option>
              <option value="ตรวจสอบข้อมูลปัจจุบันก่อนใช้">
                ต้องตรวจสอบข้อมูลปัจจุบันก่อนใช้
              </option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            ทุกหมวดหมู่
          </button>
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          แสดงผล <strong className="text-slate-900 tabular-nums">{filteredEntries.length}</strong>{' '}
          สถานการณ์
        </span>
        <span>กด "ดึงเข้าช่องสคริปต์" เพื่อแก้ไขข้อความ หรือกด "คัดลอกทันที"</span>
      </div>

      {/* Results Grid */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">ไม่พบสคริปต์ที่ตรงกับคำค้นหา</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCatalogTab('ALL');
              setSelectedCategory('ALL');
              setStatusFilter('ALL');
            }}
            className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => {
            const isSelected = entry.id === selectedId;
            const isCopied = copiedCardId === entry.id;
            return (
              <article
                key={entry.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isSelected ? 'border-emerald-600' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-slate-500 font-mono-num">{entry.metaLine}</div>
                  <h3 className="text-sm font-semibold text-slate-900">{entry.title}</h3>
                  <p className="text-xs text-slate-500">{entry.subtitle}</p>
                  <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {entry.script}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-xs">
                    {entry.usageStatus === 'ตรวจสอบข้อมูลปัจจุบันก่อนใช้' ? (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ตรวจสอบข้อมูลปัจจุบันก่อนใช้
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-medium">ใช้เป็น Script กลางได้</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectEntry(entry)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      ดึงเข้าช่องสคริปต์
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        copyString(entry.script, `คัดลอก ${entry.id} แล้ว`, entry.id)
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        isCopied
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-emerald-700 text-white hover:bg-emerald-800'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          คัดลอกทันที
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
