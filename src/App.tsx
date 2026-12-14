import { useCallback, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  Calculator,
  Check,
  ClipboardCheck,
  ListFilter,
  Menu,
  MessageSquareText,
  X,
} from 'lucide-react';
import HospitalAndFruitGuide from './components/HospitalAndFruitGuide';
import OrderBuilder from './components/OrderBuilder';
import PlaybookAndWorkflow from './components/PlaybookAndWorkflow';
import QaScorecard from './components/QaScorecard';
import ScriptFinder from './components/ScriptFinder';
import SituationalScripts from './components/SituationalScripts';
import { BrandScope } from './data/scriptsData';

type WorkspaceTab = 'SCRIPTS' | 'SITUATIONAL' | 'ORDER' | 'HOSPITAL_FRUIT' | 'WORKFLOW' | 'QA';

const NAV_ITEMS: {
  id: WorkspaceTab;
  label: string;
  subtitle: string;
  icon: typeof MessageSquareText;
}[] = [
  {
    id: 'SCRIPTS',
    label: 'สคริปต์ตอบแชท',
    subtitle: 'ค้นหาคำตอบมาตรฐาน กรอกตัวแปร และคัดลอกส่งในคลิกเดียว',
    icon: MessageSquareText,
  },
  {
    id: 'SITUATIONAL',
    label: 'สคริปต์ตามสถานการณ์',
    subtitle: 'ช่องเลือกสคริปต์ตามสถานการณ์ 36 หัวข้อ และคลัง SupAgent QA (SUP-001–119)',
    icon: ListFilter,
  },
  {
    id: 'ORDER',
    label: 'สรุปยอด & ค่าจัดส่ง',
    subtitle: 'คำนวณค่าส่ง ส่วนลดสมาชิก นับถอยหลัง Inter Express และสร้างบิล',
    icon: Calculator,
  },
  {
    id: 'HOSPITAL_FRUIT',
    label: 'โรงพยาบาล & ผลไม้',
    subtitle: 'เช็กเงื่อนไขส่งโรงพยาบาล 19 แห่ง ราคาผลไม้ และเกณฑ์สลับผลไม้',
    icon: Building2,
  },
  {
    id: 'WORKFLOW',
    label: 'ขั้นตอน & บทสนทนา',
    subtitle: 'Workflow 10 ขั้นตอน ข้อควรระวัง และตัวอย่างแชทฝึกอบรม',
    icon: BookOpen,
  },
  {
    id: 'QA',
    label: 'ประเมิน QA แอดมิน',
    subtitle: 'แบบประเมินคุณภาพแชท 100 คะแนน พร้อมสรุปแนวทางโค้ช',
    icon: ClipboardCheck,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('SCRIPTS');
  const [brandFilter, setBrandFilter] = useState<BrandScope>('ALL');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  const selectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              FruitOps Copilot
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="ปิดเมนู"
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="เมนูหลัก">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Reference Shop Contacts */}
        <div className="p-5 border-t border-slate-200 text-xs text-slate-600 space-y-2">
          <p className="font-semibold text-slate-900">ข้อมูลร้าน & ฝ่ายปฏิบัติการ</p>
          <div className="space-y-1 font-mono-num">
            <p>PMF: 091-890-8188</p>
            <p>UB: 092-664-4044</p>
            <p>OP: 095-374-8779</p>
          </div>
          <p className="text-slate-500 leading-relaxed">
            ซอยจรัญสนิทวงศ์ 59 · รับหน้าร้าน 08.00-18.00 น.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {currentNav.label}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab !== 'ORDER' ? (
              <button
                type="button"
                onClick={() => setActiveTab('ORDER')}
                className="px-4 py-2 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                สร้างสรุปออเดอร์
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('SCRIPTS')}
                className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                ค้นหาสคริปต์ตอบแชท
              </button>
            )}
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'SCRIPTS' && (
            <ScriptFinder
              brandFilter={brandFilter}
              onBrandFilterChange={setBrandFilter}
              onCopySuccess={showToast}
            />
          )}
          {activeTab === 'SITUATIONAL' && (
            <SituationalScripts onCopySuccess={showToast} />
          )}
          {activeTab === 'ORDER' && <OrderBuilder onCopySuccess={showToast} />}
          {activeTab === 'HOSPITAL_FRUIT' && (
            <HospitalAndFruitGuide onCopySuccess={showToast} />
          )}
          {activeTab === 'WORKFLOW' && (
            <PlaybookAndWorkflow onCopySuccess={showToast} />
          )}
          {activeTab === 'QA' && <QaScorecard onCopySuccess={showToast} />}
        </main>
      </div>

      {/* Subtle Copy Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
