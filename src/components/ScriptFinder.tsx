import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BrandScope,
  CHAT_SCRIPTS,
  ChatScript,
  SCRIPT_CATEGORIES,
  ScriptCategory,
} from '../data/scriptsData';

interface ScriptFinderProps {
  brandFilter: BrandScope;
  onBrandFilterChange: (brand: BrandScope) => void;
  onCopySuccess: (label: string) => void;
}

const FAVORITES_KEY = 'fruitops_favorite_scripts_v1';
const CUSTOM_SCRIPTS_KEY = 'fruitops_custom_scripts_v1';

export default function ScriptFinder({
  brandFilter,
  onBrandFilterChange,
  onCopySuccess,
}: ScriptFinderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [varValues, setVarValues] = useState<Record<string, Record<string, string>>>({});
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ScriptCategory>('ทักทาย & สอบถาม');
  const [newBrand, setNewBrand] = useState<BrandScope>('ALL');
  const [newText, setNewText] = useState('');

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? JSON.parse(raw) : ['SC-002', 'SC-PMF-FORM', 'QA-086', 'SC-WON'];
    } catch {
      return ['SC-002', 'SC-PMF-FORM', 'QA-086', 'SC-WON'];
    }
  });

  const [customScripts, setCustomScripts] = useState<ChatScript[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SCRIPTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const allScripts = useMemo(() => [...customScripts, ...CHAT_SCRIPTS], [customScripts]);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleAddCustomScript = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newText.trim()) return;
    const item: ChatScript = {
      id: `CUSTOM-${Date.now().toString().slice(-4)}`,
      title: newTitle.trim(),
      category: newCategory,
      situation: 'สคริปต์ที่บันทึกเพิ่มเองโดยทีมงาน',
      brand: newBrand,
      text: newText.trim(),
    };
    const next = [item, ...customScripts];
    setCustomScripts(next);
    try {
      localStorage.setItem(CUSTOM_SCRIPTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setNewTitle('');
    setNewText('');
    setShowAddForm(false);
    onCopySuccess('บันทึกสคริปต์ใหม่เรียบร้อย');
  };

  const deleteCustomScript = (id: string) => {
    const next = customScripts.filter((item) => item.id !== id);
    setCustomScripts(next);
    try {
      localStorage.setItem(CUSTOM_SCRIPTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const resolveScriptText = (script: ChatScript) => {
    if (!script.variables || script.variables.length === 0) return script.text;
    let output = script.text;
    const values = varValues[script.id] || {};
    script.variables.forEach((variable) => {
      const val = values[variable.key]?.trim();
      output = output.replace(
        `{{${variable.key}}}`,
        val || `[${variable.label}]`
      );
    });
    return output;
  };

  const handleCopy = async (script: ChatScript) => {
    const textToCopy = resolveScriptText(script);
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(script.id);
    onCopySuccess(`คัดลอก "${script.title}" แล้ว`);
    window.setTimeout(() => {
      setCopiedId((current) => (current === script.id ? null : current));
    }, 1800);
  };

  const filteredScripts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allScripts.filter((script) => {
      if (onlyFavorites && !favoriteIds.includes(script.id)) return false;
      if (brandFilter !== 'ALL' && script.brand !== 'ALL' && script.brand !== brandFilter) {
        return false;
      }
      if (selectedCategory !== 'ALL' && script.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        script.title.toLowerCase().includes(q) ||
        script.situation.toLowerCase().includes(q) ||
        script.text.toLowerCase().includes(q) ||
        script.category.toLowerCase().includes(q) ||
        script.id.toLowerCase().includes(q)
      );
    });
  }, [allScripts, brandFilter, favoriteIds, onlyFavorites, searchQuery, selectedCategory]);

  const brandLabel = (brand: BrandScope) => {
    if (brand === 'PMF') return 'Premium Fruit (PMF)';
    if (brand === 'UB') return 'UncleBen (UB)';
    return 'ใช้ได้ทั้ง PMF & UB';
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาคำตอบ เช่น รังนก, ใบกำกับภาษี, ฝนตก, ศิริราช, บัตรเครดิต, เงียบ..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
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
            {/* Brand Segmented Control */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ALL', label: 'ทุกแบรนด์' },
                  { id: 'PMF', label: 'PMF' },
                  { id: 'UB', label: 'UncleBen' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onBrandFilterChange(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    brandFilter === item.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                onlyFavorites
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
              ปักหมุด ({favoriteIds.length})
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มสคริปต์ส่วนตัว
            </button>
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
            ทุกหมวด ({allScripts.length})
          </button>
          {SCRIPT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === category
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Optional Add Custom Script Drawer */}
        {showAddForm && (
          <form
            onSubmit={handleAddCustomScript}
            className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="ชื่อสถานการณ์ เช่น แจ้งโปรปีใหม่ 2569"
              required
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ScriptCategory)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-emerald-600"
            >
              {SCRIPT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value as BrandScope)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-emerald-600"
            >
              <option value="ALL">ใช้ได้ทั้ง PMF & UB</option>
              <option value="PMF">เฉพาะ Premium Fruit (PMF)</option>
              <option value="UB">เฉพาะ UncleBen (UB)</option>
            </select>
            <textarea
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="พิมพ์ข้อความสคริปต์ที่ต้องการบันทึกไว้ใช้งานด่วน..."
              rows={3}
              required
              className="md:col-span-3 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
            />
            <div className="md:col-span-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
              >
                บันทึกสคริปต์
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          พบสคริปต์ที่ตรงเงื่อนไข <strong className="text-slate-800 tabular-nums">{filteredScripts.length}</strong> รายการ
        </span>
        <span>กดปุ่ม "คัดลอกข้อความ" เพื่อนำไปวางในแชทได้ทันที</span>
      </div>

      {/* Empty State */}
      {filteredScripts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">
            ไม่พบสคริปต์ที่ตรงกับคำค้นหาหรือตัวกรองนี้
          </p>
          <p className="text-xs text-slate-500">
            ลองเปลี่ยนคำค้นหา หรือล้างตัวกรองเพื่อดูสคริปต์ทั้งหมด
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
              setOnlyFavorites(false);
              onBrandFilterChange('ALL');
            }}
            className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredScripts.map((script) => {
            const isFav = favoriteIds.includes(script.id);
            const isCopied = copiedId === script.id;
            const isCustom = script.id.startsWith('CUSTOM-');
            const renderedText = resolveScriptText(script);

            return (
              <article
                key={script.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  {/* Top Metadata Line (Zero-Pill Rule) */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono-num text-slate-700 font-medium">{script.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{brandLabel(script.brand)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{script.category}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {script.title}
                      </h3>
                      <p className="text-xs text-slate-500">{script.situation}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(script.id)}
                        aria-label={isFav ? 'นำออกจากรายการโปรด' : 'ปักหมุดสคริปต์'}
                        className="p-2 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-50 transition-colors"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            isFav ? 'fill-amber-500 text-amber-500' : ''
                          }`}
                        />
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomScript(script.id)}
                          aria-label="ลบสคริปต์ส่วนตัว"
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Variable Quick Fill Inputs if script has placeholders */}
                  {script.variables && script.variables.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {script.variables.map((variable) => (
                        <label key={variable.key} className="block">
                          <span className="block text-xs text-slate-500 mb-1">
                            {variable.label}
                          </span>
                          <input
                            type="text"
                            value={varValues[script.id]?.[variable.key] || ''}
                            onChange={(e) =>
                              setVarValues((prev) => ({
                                ...prev,
                                [script.id]: {
                                  ...(prev[script.id] || {}),
                                  [variable.key]: e.target.value,
                                },
                              }))
                            }
                            placeholder={variable.placeholder}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-emerald-600"
                          />
                        </label>
                      ))}
                    </div>
                  )}

                  {/* Script Text Body */}
                  <div className="bg-slate-50 rounded-lg p-3.5 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {renderedText}
                  </div>
                </div>

                {/* Bottom Actions & Caution Note */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-500 space-y-1">
                    {script.requiresOpsCheck && (
                      <p className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        เช็กราคา/สต็อก/คิว OP ล่าสุดก่อนยืนยันลูกค้า
                      </p>
                    )}
                    {script.note && <p className="text-slate-500">{script.note}</p>}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(script)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isCopied
                        ? 'bg-emerald-100 text-emerald-800'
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
                        คัดลอกข้อความ
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
