import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  Copy,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { HOSPITALS, SAME_DAY_PROVINCES } from '../data/operationsData';

type Brand = 'PMF' | 'UB';
type DeliveryType = 'MOTO' | 'INTER_EXPRESS' | 'CARGO' | 'PICKUP';
type PaymentMethod = 'TRANSFER' | 'CREDIT_CARD';
type ReceiptOption = 'ไม่รับใบเสร็จ' | 'แนบใบเสร็จพร้อมสินค้า' | 'ใบเสร็จอิเล็กทรอนิกส์ (อีเมล)';
type ChannelSource = 'LineOA' | 'IG' | 'FB';

interface OrderDraft {
  id: string;
  savedAt: string;
  brand: Brand;
  channel: ChannelSource;
  setName: string;
  basePrice: number;
  swapNote: string;
  swapDiff: number;
  applyFiftyRule: boolean;
  addBirdNestQty: number; // 200 THB per 2-bottle promo
  addHbdSign: boolean; // +100
  addClearBallQty: number; // +100 per ball
  addSpecialBow: boolean; // +150
  isFirstTimeMember: boolean;
  manualDiscount: number;
  deliveryType: DeliveryType;
  distanceKm: number;
  isUrgent2HrUb: boolean;
  isUbNearInterExpress: boolean;
  receiveDate: string; // YYYY-MM-DD for Inter Express
  paymentMethod: PaymentMethod;
  selectedHospitalId: string;
  senderNamePhone: string;
  receiverNamePhone: string;
  address: string;
  buildingRoom: string;
  deliveryDateTime: string;
  bowLarge: string;
  bowSmall: string;
  cardMessage: string;
  receiptOption: ReceiptOption;
  receiptEmail: string;
  receiptTaxInfo: string;
}

interface OrderBuilderProps {
  onCopySuccess: (label: string) => void;
}

const DRAFTS_STORAGE_KEY = 'fruitops_order_drafts_v1';

const createDefaultDraft = (): OrderDraft => ({
  id: '',
  savedAt: '',
  brand: 'PMF',
  channel: 'LineOA',
  setName: 'กระเช้าผลไม้ 1 ชุด',
  basePrice: 1990,
  swapNote: '',
  swapDiff: 0,
  applyFiftyRule: true,
  addBirdNestQty: 0,
  addHbdSign: false,
  addClearBallQty: 0,
  addSpecialBow: false,
  isFirstTimeMember: false,
  manualDiscount: 0,
  deliveryType: 'MOTO',
  distanceKm: 12,
  isUrgent2HrUb: false,
  isUbNearInterExpress: false,
  receiveDate: '',
  paymentMethod: 'TRANSFER',
  selectedHospitalId: '',
  senderNamePhone: '',
  receiverNamePhone: '',
  address: '',
  buildingRoom: '',
  deliveryDateTime: '',
  bowLarge: '',
  bowSmall: '',
  cardMessage: '',
  receiptOption: 'ไม่รับใบเสร็จ',
  receiptEmail: '',
  receiptTaxInfo: '',
});

const formatThaiShortDate = (isoDate: string) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const beYear = (y + 543).toString().slice(-2);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${beYear}`;
};

const subtractDaysIso = (isoDate: string, days: number) => {
  if (!isoDate) return '';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  date.setDate(date.getDate() - days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function OrderBuilder({ onCopySuccess }: OrderBuilderProps) {
  const [draft, setDraft] = useState<OrderDraft>(createDefaultDraft);
  const [outputTab, setOutputTab] = useState<'ASK' | 'SUMMARY' | 'WON' | 'OP'>('SUMMARY');
  const [copiedTab, setCopiedTab] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<OrderDraft[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const selectedHospital = useMemo(
    () => HOSPITALS.find((h) => h.id === draft.selectedHospitalId) || null,
    [draft.selectedHospitalId]
  );

  useEffect(() => {
    if (selectedHospital) {
      setDraft((prev) => ({
        ...prev,
        address: `${selectedHospital.name} (${selectedHospital.address})`,
      }));
    }
  }, [selectedHospital]);

  const effectiveSwapDiff = useMemo(() => {
    if (draft.applyFiftyRule && Math.abs(draft.swapDiff) <= 50) return 0;
    return draft.swapDiff;
  }, [draft.applyFiftyRule, draft.swapDiff]);

  const addOnTotal = useMemo(() => {
    return (
      draft.addBirdNestQty * 200 +
      (draft.addHbdSign ? 100 : 0) +
      draft.addClearBallQty * 100 +
      (draft.addSpecialBow ? 150 : 0)
    );
  }, [draft.addBirdNestQty, draft.addHbdSign, draft.addClearBallQty, draft.addSpecialBow]);

  const merchandiseSubtotal = Math.max(0, draft.basePrice + effectiveSwapDiff + addOnTotal);

  const memberDiscount = useMemo(() => {
    if (!draft.isFirstTimeMember) return 0;
    if (draft.brand === 'PMF') {
      if (merchandiseSubtotal >= 2000) return 150;
      if (merchandiseSubtotal >= 1500) return 100;
      if (merchandiseSubtotal >= 1000) return 50;
      return 0;
    }
    // UB rule: minimum 1,290 -> 100 THB off
    return merchandiseSubtotal >= 1290 ? 100 : 0;
  }, [draft.brand, draft.isFirstTimeMember, merchandiseSubtotal]);

  const shippingFee = useMemo(() => {
    if (draft.deliveryType === 'PICKUP') return 0;
    if (draft.deliveryType === 'CARGO') return 450;
    if (draft.deliveryType === 'INTER_EXPRESS') {
      if (draft.brand === 'UB' && draft.isUbNearInterExpress) return 200;
      return 450;
    }
    // MOTO delivery
    const km = Math.max(0, draft.distanceKm);
    if (draft.brand === 'PMF') {
      if (km <= 10) return merchandiseSubtotal >= 1500 ? 0 : 59;
      if (km <= 25) return merchandiseSubtotal >= 4000 ? 0 : 159;
      const extraKmFee = (km - 25) * 10;
      return merchandiseSubtotal >= 4000 ? extraKmFee : 159 + extraKmFee;
    }
    // UB Moto
    let baseUb = 0;
    if (km <= 30) baseUb = 0;
    else if (km <= 40) baseUb = 200;
    else baseUb = 400; // 40.1 - 60 km same-day
    return baseUb + (draft.isUrgent2HrUb ? 200 : 0);
  }, [
    draft.brand,
    draft.deliveryType,
    draft.distanceKm,
    draft.isUbNearInterExpress,
    draft.isUrgent2HrUb,
    merchandiseSubtotal,
  ]);

  const creditCardFee = useMemo(() => {
    if (draft.brand === 'UB' && draft.paymentMethod === 'CREDIT_CARD') {
      const afterDisc = Math.max(0, merchandiseSubtotal - memberDiscount - draft.manualDiscount);
      return Number((afterDisc * 0.03).toFixed(2));
    }
    return 0;
  }, [draft.brand, draft.manualDiscount, draft.paymentMethod, memberDiscount, merchandiseSubtotal]);

  const grandTotal = Math.max(
    0,
    merchandiseSubtotal - memberDiscount - draft.manualDiscount + shippingFee + creditCardFee
  );

  const interExpressShipDate = useMemo(
    () => subtractDaysIso(draft.receiveDate, 3),
    [draft.receiveDate]
  );

  const resolvedDeliveryTimeText = useMemo(() => {
    if (draft.deliveryType === 'INTER_EXPRESS' && draft.receiveDate) {
      return `จัดส่งสินค้าวันที่ ${formatThaiShortDate(interExpressShipDate)} ถึงปลายทางไม่เกินวันที่ ${formatThaiShortDate(draft.receiveDate)} (ขนส่งอินเตอร์เอกซ์เพรส)`;
    }
    return draft.deliveryDateTime || '[ระบุวัน-เวลา]';
  }, [draft.deliveryDateTime, draft.deliveryType, draft.receiveDate, interExpressShipDate]);

  const askInfoMessage = useMemo(() => {
    const fullAddress = [draft.address, draft.buildingRoom].filter(Boolean).join(' ').trim();
    const bowDesc = [
      draft.bowLarge ? `เส้นใหญ่: ${draft.bowLarge}` : '',
      draft.bowSmall ? `เส้นเล็ก: ${draft.bowSmall}` : '',
    ]
      .filter(Boolean)
      .join(' / ');
    const receiptLine =
      draft.receiptOption === 'ใบเสร็จอิเล็กทรอนิกส์ (อีเมล)'
        ? `${draft.receiptOption}${draft.receiptEmail ? ` (${draft.receiptEmail})` : ''}`
        : draft.receiptOption;

    return [
      draft.brand === 'PMF'
        ? 'รบกวนขอรายละเอียดในการส่งสินค้าเพิ่มเติมค่ะ'
        : 'แอดมินรบกวนขอรายละเอียดสำหรับการจัดส่งเพิ่มเติมนิดนึงนะคะ 😊',
      `1. ชื่อ-เบอร์โทร ผู้สั่งสินค้า : ${draft.senderNamePhone || '(รบกวนแจ้งเพิ่มเติม)'}`,
      `2. ชื่อ-เบอร์โทร ผู้รับสินค้า : ${draft.receiverNamePhone || '(รบกวนแจ้งเพิ่มเติม)'}`,
      `3. ที่อยู่ที่ให้จัดส่ง : ${fullAddress || '(รบกวนแจ้งที่อยู่ / ชื่อรพ. / ตึก / เลขห้อง)'}`,
      `4. วันเวลาในการจัดส่ง : ${resolvedDeliveryTimeText}`,
      `5. สีโบว์ที่ต้องการ : ${bowDesc || '(แจ้งสีโบว์เส้นใหญ่ / เส้นเล็ก)'}`,
      `6. ข้อความการ์ดอวยพร (ฟรี) : ${draft.cardMessage || '(แจ้งข้อความหรือรับการ์ดเปล่า)'}`,
      `7. ต้องการใบเสร็จรับเงินหรือไม่ : ${receiptLine}`,
      '',
      'หมายเหตุ: กรุณาตรวจสอบข้อมูลใบเสร็จให้ถูกต้องก่อนนะคะ หากบันทึกเข้าระบบแล้วจะไม่สามารถแก้ไขได้ค่ะ ใบเสร็จอิเล็กทรอนิกส์จัดส่งทางอีเมลภายใน 3-7 วันค่ะ',
    ].join('\n');
  }, [draft, resolvedDeliveryTimeText]);

  const summaryPaymentMessage = useMemo(() => {
    const itemChanges: string[] = [];
    if (draft.swapNote) itemChanges.push(draft.swapNote);
    if (draft.addBirdNestQty > 0) itemChanges.push(`เพิ่มรังนก ${draft.addBirdNestQty * 2} ขวด`);
    if (draft.addHbdSign) itemChanges.push('เพิ่มป้ายปัก HBD');
    if (draft.addClearBallQty > 0) itemChanges.push(`เพิ่มบอลใส ${draft.addClearBallQty} ลูก`);
    if (draft.addSpecialBow) itemChanges.push('โบว์พิเศษ');

    const itemLine =
      itemChanges.length > 0
        ? `${draft.setName} = ${merchandiseSubtotal.toLocaleString()} บาท (${draft.basePrice.toLocaleString()} / ${itemChanges.join(', ')})`
        : `${draft.setName} = ${merchandiseSubtotal.toLocaleString()} บาท`;

    const lines = [
      'ทางร้านขอสรุปยอดนะคะ',
      itemLine,
      `ค่าจัดส่ง = ${shippingFee === 0 ? '0 บาท (ฟรี)' : `${shippingFee.toLocaleString()} บาท`}`,
    ];

    if (memberDiscount > 0) {
      lines.push(`ส่วนลดสมาชิกครั้งแรก = -${memberDiscount.toLocaleString()} บาท`);
    }
    if (draft.manualDiscount > 0) {
      lines.push(`ส่วนลดเพิ่มเติม = -${draft.manualDiscount.toLocaleString()} บาท`);
    }
    if (creditCardFee > 0) {
      lines.push(`ค่าธรรมเนียมบัตรเครดิต 3% = ${creditCardFee.toLocaleString()} บาท`);
    }

    lines.push(`ยอดรวมทั้งหมด = ${grandTotal.toLocaleString()} บาท`);
    lines.push('');

    if (draft.brand === 'PMF') {
      lines.push('วิธีการชำระเงิน : โอนชำระเข้าบัญชีบริษัท');
      lines.push('ธนาคารกสิกรไทย · บจก.พรีเมี่ยมฟรุ๊ตคอร์ปอเรชั่น');
      lines.push('011-8-19-118-8');
    } else if (draft.paymentMethod === 'CREDIT_CARD') {
      lines.push('ชำระผ่านลิงก์บัตรเครดิต (ค่าธรรมเนียม 3%):');
      lines.push(`https://pay.sn/theneedpay/${grandTotal}/ลูกค้า`);
    } else {
      lines.push('วิธีการชำระเงิน : โอนชำระเข้าบัญชีบริษัท');
      lines.push('ธนาคารกรุงเทพ · บจก.เดอะ นีด เนอเชอรัล');
      lines.push('137-4-04033-3');
    }

    lines.push('');
    lines.push('ลูกค้าสามารถคอนเฟิร์มออเดอร์โดยส่งหลักฐานการชำระให้ทางร้านได้เลยนะคะ การจัดส่งจะคอนเฟิร์มคิวทันทีหลังได้รับหลักฐานการชำระค่ะ ขอบพระคุณมากค่ะ');
    return lines.join('\n');
  }, [
    creditCardFee,
    draft.addBirdNestQty,
    draft.addClearBallQty,
    draft.addHbdSign,
    draft.addSpecialBow,
    draft.basePrice,
    draft.brand,
    draft.manualDiscount,
    draft.paymentMethod,
    draft.setName,
    draft.swapNote,
    grandTotal,
    memberDiscount,
    merchandiseSubtotal,
    shippingFee,
  ]);

  const wonCareMessage = useMemo(() => {
    const keepRule =
      draft.brand === 'UB'
        ? 'เมื่อรับสินค้า ควรเก็บในตู้เย็นที่อุณหภูมิ 1-5 องศาเซลเซียส ไม่เกิน 1-2 วันค่ะ'
        : 'เมื่อรับสินค้า ควรเก็บสินค้าในตู้เย็นที่อุณหภูมิ 1-5 องศาเซลเซียส และห้ามวางในอุณหภูมิห้องแอร์นานเกิน 3-4 ชั่วโมง เพื่อรักษาคุณภาพของสินค้าค่ะ';

    return [
      'ทางร้านได้รับยอดเรียบร้อยค่ะ ขอบคุณมากค่ะ 🙏',
      '',
      `หมายเหตุ: ${keepRule}`,
      '',
      'หากลูกค้าเป็นสมาชิกทางร้านสามารถส่ง QR Code เมมเบอร์ให้ทางร้านเพื่อรับพ้อยท์ได้เลยนะคะ (จะไม่สามารถรับแต้มย้อนหลังได้ค่ะ)',
    ].join('\n');
  }, [draft.brand]);

  const opDispatchMessage = useMemo(() => {
    const colorGuide =
      draft.channel === 'FB' ? 'เทสีฟ้า (FB)' : 'เทสีชมพู (LineOA/IG)';
    const ubPrefix = draft.brand === 'UB' ? 'ใส่ UB หน้าชื่อลูกค้า · ' : '';
    const fullAddress = [draft.address, draft.buildingRoom].filter(Boolean).join(' ');

    return [
      `Operation คะ มีออเดอร์เข้า 1 ออเดอร์นะคะ [${draft.brand} · ${ubPrefix}${colorGuide}]`,
      `• สินค้า: ${draft.setName}${draft.swapNote ? ` (${draft.swapNote})` : ''}`,
      `• ผู้สั่ง: ${draft.senderNamePhone || '-'}`,
      `• ผู้รับ: ${draft.receiverNamePhone || '-'}`,
      `• สถานที่: ${fullAddress || '-'}`,
      `• วันเวลาส่ง: ${resolvedDeliveryTimeText}`,
      `• สีโบว์: เส้นใหญ่ ${draft.bowLarge || '-'} / เส้นเล็ก ${draft.bowSmall || '-'}`,
      `• การ์ด: ${draft.cardMessage || 'ไม่ระบุ'}`,
      `• ใบเสร็จ: ${draft.receiptOption}${draft.receiptEmail ? ` (${draft.receiptEmail})` : ''}${draft.receiptTaxInfo ? ` | ${draft.receiptTaxInfo}` : ''}`,
      `• ยอดชำระ: ${grandTotal.toLocaleString()} บาท (ค่าส่ง ${shippingFee.toLocaleString()} บาท)`,
    ].join('\n');
  }, [draft, grandTotal, resolvedDeliveryTimeText, shippingFee]);

  const activeMessage = useMemo(() => {
    if (outputTab === 'ASK') return askInfoMessage;
    if (outputTab === 'SUMMARY') return summaryPaymentMessage;
    if (outputTab === 'WON') return wonCareMessage;
    return opDispatchMessage;
  }, [askInfoMessage, opDispatchMessage, outputTab, summaryPaymentMessage, wonCareMessage]);

  const handleCopyOutput = async (tabKey: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedTab(tabKey);
    onCopySuccess(label);
    window.setTimeout(() => {
      setCopiedTab((prev) => (prev === tabKey ? null : prev));
    }, 1800);
  };

  const handleSaveDraft = () => {
    const newItem: OrderDraft = {
      ...draft,
      id: draft.id || `ORD-${Date.now().toString().slice(-5)}`,
      savedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
    };
    const next = [newItem, ...savedDrafts.filter((d) => d.id !== newItem.id)].slice(0, 8);
    setSavedDrafts(next);
    setDraft(newItem);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onCopySuccess('บันทึกร่างออเดอร์ไว้ในเครื่องแล้ว');
  };

  const handleDeleteDraft = (id: string) => {
    const next = savedDrafts.filter((d) => d.id !== id);
    setSavedDrafts(next);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const updateField = <K extends keyof OrderDraft>(key: K, value: OrderDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const checklistCompleted = [
    Boolean(draft.senderNamePhone.trim()),
    Boolean(draft.receiverNamePhone.trim()),
    Boolean(draft.address.trim()),
    Boolean(draft.deliveryDateTime.trim() || (draft.deliveryType === 'INTER_EXPRESS' && draft.receiveDate)),
    Boolean(draft.bowLarge.trim() || draft.bowSmall.trim()),
    Boolean(draft.cardMessage.trim()),
    Boolean(draft.receiptOption),
  ];
  const completedCount = checklistCompleted.filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Saved Drafts Quick Strip */}
      {savedDrafts.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <BookmarkCheck className="w-4 h-4 text-emerald-700" />
            <span className="font-medium text-slate-900">ร่างออเดอร์ที่บันทึกไว้:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedDrafts.map((item) => (
              <div
                key={item.id}
                className="inline-flex items-center bg-slate-100 rounded-lg overflow-hidden text-xs"
              >
                <button
                  type="button"
                  onClick={() => setDraft(item)}
                  className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-200 transition-colors"
                >
                  {item.brand} · {item.senderNamePhone || item.setName} ({item.savedAt})
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteDraft(item.id)}
                  aria-label="ลบร่างออเดอร์"
                  className="px-1.5 py-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form: Calculator & 7-Item Checklist */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Brand & Pricing */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  1. เลือกแบรนด์และคำนวณราคาสินค้า
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  คำนวณค่าส่ง ส่วนลดสมาชิก และเลขบัญชีอัตโนมัติตามแบรนด์
                </p>
              </div>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'PMF', label: 'Premium Fruit' },
                    { id: 'UB', label: 'UncleBen' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => updateField('brand', b.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      draft.brand === b.id
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  ชื่อเซต / รายการสินค้า
                </span>
                <input
                  type="text"
                  value={draft.setName}
                  onChange={(e) => updateField('setName', e.target.value)}
                  placeholder="เช่น กระเช้าผลไม้ 1 ชุด / ปิ่นโต Size M"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  ราคาตั้งต้นเซต (บาท)
                </span>
                <input
                  type="number"
                  min={0}
                  value={draft.basePrice}
                  onChange={(e) => updateField('basePrice', Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  สลับเปลี่ยนผลไม้ (ถ้ามี)
                </span>
                <input
                  type="text"
                  value={draft.swapNote}
                  onChange={(e) => updateField('swapNote', e.target.value)}
                  placeholder="เช่น เปลี่ยนส้มเป็นอโวคาโด 1 ลูก"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <div>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    ส่วนต่างเปลี่ยนผลไม้ (บาท)
                  </span>
                  <input
                    type="number"
                    value={draft.swapDiff}
                    onChange={(e) => updateField('swapDiff', Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </label>
                <label className="inline-flex items-center gap-2 mt-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.applyFiftyRule}
                    onChange={(e) => updateField('applyFiftyRule', e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  ใช้เกณฑ์ส่วนต่างไม่เกิน +/- 50 บาท คงราคาเดิม
                </label>
              </div>
            </div>

            {/* Add-ons & Discounts */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs font-medium text-slate-700">สินค้าเสริมและโปรโมชัน</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-700">แลกซื้อรังนก 2 ขวด (+200 ฿)</span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField('addBirdNestQty', Math.max(0, draft.addBirdNestQty - 1))
                      }
                      className="w-6 h-6 rounded bg-white border border-slate-200 font-medium hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="font-mono-num w-4 text-center">{draft.addBirdNestQty}</span>
                    <button
                      type="button"
                      onClick={() => updateField('addBirdNestQty', draft.addBirdNestQty + 1)}
                      className="w-6 h-6 rounded bg-white border border-slate-200 font-medium hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-700">บอลใสตกแต่ง (+100 ฿/ลูก)</span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField('addClearBallQty', Math.max(0, draft.addClearBallQty - 1))
                      }
                      className="w-6 h-6 rounded bg-white border border-slate-200 font-medium hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="font-mono-num w-4 text-center">{draft.addClearBallQty}</span>
                    <button
                      type="button"
                      onClick={() => updateField('addClearBallQty', draft.addClearBallQty + 1)}
                      className="w-6 h-6 rounded bg-white border border-slate-200 font-medium hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-2.5 bg-slate-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.addHbdSign}
                    onChange={(e) => updateField('addHbdSign', e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span className="text-slate-700">ป้ายปัก HBD / ป้ายกลม (+100 ฿)</span>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 bg-slate-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.addSpecialBow}
                    onChange={(e) => updateField('addSpecialBow', e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span className="text-slate-700">โบว์พิเศษ (+150 ฿)</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2.5 p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isFirstTimeMember}
                    onChange={(e) => updateField('isFirstTimeMember', e.target.checked)}
                    className="rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span className="text-emerald-950 font-medium">
                    ส่วนลดสมาชิกครั้งแรก{' '}
                    {memberDiscount > 0 ? `(ลด ${memberDiscount} ฿)` : '(ยังไม่ถึงยอดขั้นต่ำ)'}
                  </span>
                </label>

                <label className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-lg text-xs">
                  <span className="text-slate-700 whitespace-nowrap">ส่วนลดอื่นๆ (บาท)</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.manualDiscount}
                    onChange={(e) => updateField('manualDiscount', Number(e.target.value) || 0)}
                    className="w-24 px-2 py-1 text-right font-mono-num bg-white border border-slate-200 rounded"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Section 2: Delivery Calculator */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
              2. คำนวณค่าจัดส่งและช่องทางชำระเงิน
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'MOTO', label: 'มอเตอร์ไซค์ (ในวัน)' },
                  { id: 'INTER_EXPRESS', label: 'รถเย็น Inter Express' },
                  { id: 'CARGO', label: 'เครื่องบิน Cargo' },
                  { id: 'PICKUP', label: 'รับหน้าร้าน' },
                ] as const
              ).map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => updateField('deliveryType', method.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-center ${
                    draft.deliveryType === method.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>

            {draft.deliveryType === 'MOTO' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    ระยะทางจากจรัญฯ 59 (กิโลเมตร)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={150}
                    value={draft.distanceKm}
                    onChange={(e) => updateField('distanceKm', Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </label>

                <div className="flex flex-col justify-end text-xs text-slate-600 space-y-1">
                  {draft.brand === 'UB' && (
                    <label className="inline-flex items-center gap-2 cursor-pointer py-2">
                      <input
                        type="checkbox"
                        checked={draft.isUrgent2HrUb}
                        onChange={(e) => updateField('isUrgent2HrUb', e.target.checked)}
                        className="rounded border-slate-300 text-emerald-700"
                      />
                      <span>ส่งด่วน UB ภายใน 2 ชม. (+200 บาท)</span>
                    </label>
                  )}
                  <p className="text-slate-500">
                    ค่าจัดส่งที่คำนวณได้:{' '}
                    <strong className="text-slate-900 font-mono-num">
                      {shippingFee.toLocaleString()} บาท
                    </strong>
                  </p>
                  {draft.distanceKm > 60 && (
                    <p className="text-amber-700">
                      ระยะทางเกิน 60 กม. กรุณาเช็กส่งรถยนต์ Lalamove หรือรถเย็นกับ OP
                    </p>
                  )}
                </div>
              </div>
            )}

            {draft.deliveryType === 'INTER_EXPRESS' && (
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700 mb-1">
                      วันที่ลูกค้าต้องการรับสินค้า (คำนวณถอยหลัง 3 วันให้)
                    </span>
                    <input
                      type="date"
                      value={draft.receiveDate}
                      onChange={(e) => updateField('receiveDate', e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </label>
                  <div className="flex flex-col justify-center text-xs">
                    <span className="text-slate-500">วันส่งออกจากร้าน (T-3 วัน):</span>
                    <strong className="text-sm text-emerald-800 font-mono-num mt-0.5">
                      {interExpressShipDate
                        ? `${formatThaiShortDate(interExpressShipDate)} (ถึงไม่เกิน ${formatThaiShortDate(draft.receiveDate)})`
                        : 'กรุณาเลือกวันที่รับสินค้า'}
                    </strong>
                  </div>
                </div>
                {draft.brand === 'UB' && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isUbNearInterExpress}
                      onChange={(e) => updateField('isUbNearInterExpress', e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>UB ระยะ 40.1+ กม. โซนปริมณฑล (ค่าส่ง 200 บาท แทน 450 บาท)</span>
                  </label>
                )}
                <p className="text-xs text-amber-700">
                  ข้อควรระวัง: หากในเซตมีดอกไฮเดรนเยีย ควรแจ้งลูกค้าเปลี่ยนเป็นกุหลาบแดงก่อนส่งต่างจังหวัด
                </p>
              </div>
            )}

            {draft.deliveryType === 'CARGO' && (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3">
                ค่าขนส่งเครื่องบิน 450 บาท/ชิ้น · ต้องเช็กเที่ยวบินกับ Cargo ก่อน และลูกค้าต้องไปรับสินค้าที่สนามบินปลายทางด้วยตนเอง
              </p>
            )}

            {draft.deliveryType === 'PICKUP' && (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3">
                รับหน้าร้านซอยจรัญสนิทวงศ์ 59 (เวลา 08.00 - 18.00 น.) · เมื่อมาถึงแจ้งเลขที่บิลและโทร 091-890-8188
              </p>
            )}

            {/* Payment Method & Same-Day Province Hint */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">วิธีชำระเงิน:</span>
                <button
                  type="button"
                  onClick={() => updateField('paymentMethod', 'TRANSFER')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                    draft.paymentMethod === 'TRANSFER'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  โอนบัญชีบริษัท
                </button>
                <button
                  type="button"
                  onClick={() => updateField('paymentMethod', 'CREDIT_CARD')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                    draft.paymentMethod === 'CREDIT_CARD'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  บัตรเครดิต {draft.brand === 'UB' ? '(+3%)' : '(0%)'}
                </button>
              </div>

              <details className="text-xs text-slate-500">
                <summary className="cursor-pointer hover:text-slate-800">
                  ดู 20 จังหวัดที่ส่งรถยนต์ภายในวันได้
                </summary>
                <p className="mt-1.5 text-slate-600 max-w-md leading-relaxed">
                  {SAME_DAY_PROVINCES.join(' · ')} (ส่งโลเคชั่นให้ OP เช็กค่าส่งในกลุ่มเขียว)
                </p>
              </details>
            </div>
          </section>

          {/* Section 3: 7-Item Order Details & Hospital Auto-Check */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  3. เก็บข้อมูลจัดส่ง 7 รายการ (Checklist)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  กรอกข้อมูลที่ลูกค้าแจ้งแล้ว ระบบจะนำไปใส่ในสรุปข้อความให้ทันทีโดยไม่ถามซ้ำ
                </p>
              </div>
              <span className="text-xs font-mono-num font-semibold text-emerald-800">
                ครบแล้ว {completedCount}/7 ข้อ
              </span>
            </div>

            {/* Quick Hospital Selector */}
            <div className="space-y-2">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  ตัวช่วยส่งโรงพยาบาล (เลือกเพื่อกรอกที่อยู่และเช็กกฎทันที)
                </span>
                <select
                  value={draft.selectedHospitalId}
                  onChange={(e) => updateField('selectedHospitalId', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                >
                  <option value="">-- ไม่ใช่โรงพยาบาล / กรอกที่อยู่เอง --</option>
                  {HOSPITALS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.policyType})
                    </option>
                  ))}
                </select>
              </label>

              {selectedHospital && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-950 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    เงื่อนไข {selectedHospital.name}: {selectedHospital.policyType}
                  </p>
                  <p>{selectedHospital.note}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  1. ชื่อ-เบอร์โทร ผู้สั่งสินค้า
                </span>
                <input
                  type="text"
                  value={draft.senderNamePhone}
                  onChange={(e) => updateField('senderNamePhone', e.target.value)}
                  placeholder="เช่น คุณกล้วย 082-561-xxxx"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  2. ชื่อ-เบอร์โทร ผู้รับสินค้า
                </span>
                <input
                  type="text"
                  value={draft.receiverNamePhone}
                  onChange={(e) => updateField('receiverNamePhone', e.target.value)}
                  placeholder="เช่น คุณนุ๊ก 062-989-xxxx"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  3. ที่อยู่จัดส่ง
                </span>
                <input
                  type="text"
                  value={draft.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="ระบุที่อยู่เต็ม หรือชื่อโรงพยาบาล"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  อาคาร / ชั้น / ห้อง / ชื่อผู้ป่วย
                </span>
                <input
                  type="text"
                  value={draft.buildingRoom}
                  onChange={(e) => updateField('buildingRoom', e.target.value)}
                  placeholder="เช่น อาคาร A ชั้น 12 ห้อง 1210"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  4. วันและเวลาจัดส่ง
                </span>
                <input
                  type="text"
                  value={draft.deliveryDateTime}
                  onChange={(e) => updateField('deliveryDateTime', e.target.value)}
                  placeholder="เช่น วันนี้ 13.00 น."
                  disabled={draft.deliveryType === 'INTER_EXPRESS' && Boolean(draft.receiveDate)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600 disabled:opacity-60"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  5. สีโบว์ (เส้นใหญ่)
                </span>
                <input
                  type="text"
                  value={draft.bowLarge}
                  onChange={(e) => updateField('bowLarge', e.target.value)}
                  placeholder="เช่น สีน้ำเงิน / ตามรูป"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  สีโบว์ (เส้นเล็ก)
                </span>
                <input
                  type="text"
                  value={draft.bowSmall}
                  onChange={(e) => updateField('bowSmall', e.target.value)}
                  placeholder="เช่น สีขาว"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  6. ข้อความในการ์ดอวยพร (ฟรี)
                </span>
                <textarea
                  rows={2}
                  value={draft.cardMessage}
                  onChange={(e) => updateField('cardMessage', e.target.value)}
                  placeholder="เช่น หายไวๆ นะคะ จากพี่กล้วย (หรือพิมพ์ 'รับการ์ดเปล่า')"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  7. ใบเสร็จรับเงิน
                </span>
                <select
                  value={draft.receiptOption}
                  onChange={(e) => updateField('receiptOption', e.target.value as ReceiptOption)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="ไม่รับใบเสร็จ">ไม่รับใบเสร็จ</option>
                  <option value="แนบใบเสร็จพร้อมสินค้า">แนบใบเสร็จพร้อมสินค้า</option>
                  <option value="ใบเสร็จอิเล็กทรอนิกส์ (อีเมล)">ใบเสร็จอิเล็กทรอนิกส์ (อีเมล)</option>
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  ช่องทางแชท (สำหรับลงสีในตาราง OP)
                </span>
                <select
                  value={draft.channel}
                  onChange={(e) => updateField('channel', e.target.value as ChannelSource)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="LineOA">LineOA (เทสีชมพู)</option>
                  <option value="IG">Instagram (เทสีชมพู)</option>
                  <option value="FB">Facebook (เทสีฟ้า)</option>
                </select>
              </label>

              {draft.receiptOption !== 'ไม่รับใบเสร็จ' && (
                <>
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700 mb-1">
                      อีเมลรับใบเสร็จ
                    </span>
                    <input
                      type="email"
                      value={draft.receiptEmail}
                      onChange={(e) => updateField('receiptEmail', e.target.value)}
                      placeholder="name@company.com"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700 mb-1">
                      ชื่อบริษัท / เลขผู้เสียภาษีสำหรับออกบิล
                    </span>
                    <input
                      type="text"
                      value={draft.receiptTaxInfo}
                      onChange={(e) => updateField('receiptTaxInfo', e.target.value)}
                      placeholder="ชื่อนิติบุคคล ที่อยู่ และเลขทะเบียน"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </label>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Right Sticky Panel: Live Summary & 1-Click Copy Messages */}
        <aside className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-500">ยอดสุทธิพร้อมแจ้งลูกค้า</p>
                <p className="text-2xl font-bold font-mono-num text-slate-900">
                  {grandTotal.toLocaleString()} <span className="text-sm font-normal text-slate-500">บาท</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  บันทึกร่าง
                </button>
                <button
                  type="button"
                  onClick={() => setDraft(createDefaultDraft())}
                  aria-label="ล้างข้อมูลทั้งหมด"
                  className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Compact Price Breakdown Table */}
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <dt>ค่าสินค้าและส่วนเพิ่ม</dt>
                <dd className="font-mono-num text-slate-900">{merchandiseSubtotal.toLocaleString()} ฿</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>ค่าจัดส่ง</dt>
                <dd className="font-mono-num text-slate-900">{shippingFee.toLocaleString()} ฿</dd>
              </div>
              {memberDiscount + draft.manualDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>ส่วนลดรวม</dt>
                  <dd className="font-mono-num">
                    -{(memberDiscount + draft.manualDiscount).toLocaleString()} ฿
                  </dd>
                </div>
              )}
              {creditCardFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <dt>ค่าธรรมเนียมบัตรเครดิต 3%</dt>
                  <dd className="font-mono-num text-slate-900">{creditCardFee.toLocaleString()} ฿</dd>
                </div>
              )}
            </dl>

            {/* Message Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ASK', label: '1. ขอข้อมูล 7 ข้อ' },
                  { id: 'SUMMARY', label: '2. สรุปยอด+บัญชี' },
                  { id: 'WON', label: '3. รับยอด+เก็บรักษา' },
                  { id: 'OP', label: '4. แจ้งทีม OP' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOutputTab(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    outputTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Generated Copy Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-800 whitespace-pre-line leading-relaxed max-h-80 overflow-y-auto">
              {activeMessage}
            </div>

            <button
              type="button"
              onClick={() =>
                handleCopyOutput(
                  outputTab,
                  activeMessage,
                  `คัดลอกข้อความ "${outputTab === 'ASK' ? 'ขอข้อมูล 7 ข้อ' : outputTab === 'SUMMARY' ? 'สรุปยอดและบัญชี' : outputTab === 'WON' ? 'ยืนยันรับยอด' : 'แจ้งทีม OP'}" แล้ว`
                )
              }
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                copiedTab === outputTab
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              {copiedTab === outputTab ? (
                <>
                  <Check className="w-4 h-4" />
                  คัดลอกเรียบร้อย
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  คัดลอกข้อความนี้ไปวางในแชท
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
