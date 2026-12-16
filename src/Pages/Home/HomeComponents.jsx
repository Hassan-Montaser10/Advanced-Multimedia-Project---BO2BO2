import { useRef, useState } from "react";
import { Camera, Download, Image as ImageIcon, PieChart, Upload, X } from "lucide-react";
import Card, { CardHeader } from "../../Components/Card.jsx";
import { Button } from "../../Components/Components.jsx";
import {
  ACCEPTED_TYPES,
  LEVELS,
  MAX_FILE_MB,
  REFERENCE,
} from "../../utils/config.jsx";

const ZONE_BTN =
  "inline-flex h-[46px] w-[164px] items-center justify-center gap-2 rounded-lg bg-[#e2e8f0] text-[14px] text-slate-600 transition-colors enabled:hover:bg-[#d3dce8] disabled:cursor-not-allowed disabled:opacity-60";

function AnalyzeButton({ phase, hasFile, onAnalyze, onDownload }) {
  const base =
    "relative mt-4 flex h-[52px] w-full items-center justify-center overflow-hidden rounded-2xl text-[16px] transition-colors";

  if (phase === "done") {
    return (

      <Button
        onClick={onDownload}
        css={`${base} gap-2 bg-[#006194] font-medium text-white hover:bg-[#00537e]`}
        content={<><Download size={18} /> تحميل النتيجة</>}
      />
    );
  }

  if (phase === "analyzing") {
    return (
      <button
        type="button"
        disabled
        aria-busy="true"
        aria-label="جاري التحليل"
        style={{
          backgroundImage:
            "linear-gradient(to left, #006194 calc(var(--p) - 12%), #e2e8f0 var(--p))",
          animation: "btn-sweep 0.9s ease-in-out forwards",
        }}
        className={`${base} cursor-not-allowed bg-[#e2e8f0] font-medium text-white`}
      />
    );
  }

  return (
    <button
      type="button"
      disabled={!hasFile}
      onClick={onAnalyze}
      className={`${base} bg-[#e2e8f0] font-semibold ${
        hasFile ? "text-[#334155] hover:bg-[#d3dce8]" : "cursor-not-allowed text-slate-600"
      }`}
    >
      تحليل الصورة
    </button>
  );
}

export function UploadCard({ preview, error, phase, capturing = false, onSelect, onClear, onAnalyze, onDownload, onOpenCamera }) {
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const busy = phase === "analyzing" || capturing;

  const handleFiles = (files) => files?.[0] && onSelect(files[0]);

  return (
    <Card>
      <CardHeader title="صورة عين المستخدم" subtitle="ارفع صورة واضحة للعين أو التقطها بالكاميرا" />

      <div
        onDragOver={(e) => { e.preventDefault(); if (!busy) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!busy) handleFiles(e.dataTransfer.files); }}
        className={`mt-4 flex h-[322px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-4 text-center transition-colors ${
          drag ? "border-[#0485c7] bg-[#e7f2ff]" : "border-slate-200 bg-[#f2f4f6]"
        }`}
      >
        {preview ? (
          <div className="relative min-h-0 w-full flex-1">
            <img src={preview} alt="صورة العين المرفوعة" className="h-full w-full rounded-lg object-contain" />
            <button
              type="button"
              onClick={onClear}
              disabled={busy}
              aria-label="إزالة الصورة"
              className="absolute end-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-600 shadow hover:bg-white disabled:opacity-50"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="grid h-12 w-12 place-items-center rounded-full bg-[#e7f2ff] text-[#0485c7]">
              <Upload size={20} />
            </div>
            <p className="text-[13px] leading-relaxed text-slate-600">
              اختر صورة قريبة للعين بإضاءة واضحة، أو استخدم الكاميرا المباشرة.
            </p>
          </>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <Button
            css={ZONE_BTN}
            disabled={busy}
            onClick={() => input.current?.click()}
            content={<><ImageIcon size={18} /> ارفع صورة</>}
          />
          <Button
            css={ZONE_BTN}
            disabled={busy || !onOpenCamera}
            onClick={onOpenCamera}
            content={<><Camera size={18} /> {capturing ? "الكاميرا مفتوحة..." : "التقط بالكاميرا"}</>}
          />
        </div>

        {capturing && (
          <p className="text-[12px] font-medium text-[#0485c7]">
            نافذة الكاميرا مفتوحة: اضغط C للالتقاط ثم S للحفظ (أو R للإعادة / Q للإلغاء).
          </p>
        )}
        <p className="text-[12.5px] text-slate-500">PNG أو JPG، حتى {MAX_FILE_MB} ميجابايت</p>
        {error && <p role="alert" className="text-[12.5px] font-medium text-red-600">{error}</p>}
      </div>

      <AnalyzeButton phase={phase} hasFile={!!preview} onAnalyze={onAnalyze} onDownload={onDownload} />

      <input
        ref={input}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="hidden"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }}
      />
    </Card>
  );
}

export function ReferenceEyeCard({ reference = REFERENCE }) {
  return (
    <Card>
      <CardHeader
        title="العين المرجعية السليمة"
        subtitle="صورة مرجعية قياسية من مجموعة البيانات"
        aside={
          <span className="shrink-0 whitespace-nowrap rounded-full border border-[#b9ebcb] bg-[#e9f9ef] px-3 py-0.5 text-[11.5px] font-medium text-[#15803d]">
            مرجع سليم
          </span>
        }
      />
      <img
        src={reference.eyeImage}
        alt="صورة العين المرجعية السليمة"
        className="mt-4 aspect-[4/3] w-full rounded-xl border border-slate-200 object-cover"
      />
      <p className="mt-4 text-[13px] leading-relaxed text-slate-600">
        تُمثل الحالة الطبيعية لبياض العين وصفاء الأوعية الدموية في مجموعة البيانات المعتمدة للمقارنة البصرية.
      </p>
    </Card>
  );
}

export function DonutChart({ distribution, size = 130, thickness = 34 }) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="مخطط دائري لتوزيع الفئات" className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f6" strokeWidth={thickness} />
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {Object.entries(LEVELS).map(([key, l]) => {
          const len = ((distribution?.[key] ?? 0) / 100) * c;
          if (len <= 0) return null;
          const el = (
            <circle
              key={key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={l.color}
              strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-acc}
            />
          );
          acc += len;
          return el;
        })}
      </g>
    </svg>
  );
}

function Legend({ distribution }) {
  return (
    <ul className="w-[240px] list-none space-y-2.5 text-[13px] text-slate-600">
      {Object.entries(LEVELS).map(([key, l]) => (
        <li key={key} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: l.color }} />
          <span>{l.label}</span>
          <span dir="ltr" className="ms-auto font-mono text-[12.5px] text-slate-500">
            {(distribution?.[key] ?? 0).toFixed(1)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function ChartSlot({ src, distribution, alt }) {
  if (src) return <img src={src} alt={alt} className="max-h-[205px] w-full object-contain" />;
  return (
    <div className="flex items-center justify-center gap-10">
      <DonutChart distribution={distribution} />
      <Legend distribution={distribution} />
    </div>
  );
}

export function ReferenceChartCard({ reference = REFERENCE }) {
  return (
    <Card className="min-h-[346px]">
      <CardHeader title="المخطط المرجعي للعين السليمة" subtitle="خط الأساس للفئة السليمة في مجموعة البيانات" />
      <div className="mt-3 flex grow items-center justify-center pt-2">
        <ChartSlot src={reference.chartImage} distribution={reference.distribution} alt="المخطط المرجعي للعين السليمة" />
      </div>
    </Card>
  );
}

export function UserDistributionCard({ result }) {
  return (
    <Card className="min-h-[346px]">
      <CardHeader title="توزيع تصنيف عين المستخدم" subtitle="نسبة التطابق الفعلي مع فئات مجموعة البيانات" />
      <div className="mt-3 flex grow items-center justify-center pt-2">
        {result ? (
          <ChartSlot src={result.chartImageUrl} distribution={result.distribution} alt="توزيع تصنيف عين المستخدم" />
        ) : (
          <div className="flex flex-col items-center gap-5 text-center">
            <div className="grid h-[124px] w-[124px] place-items-center rounded-full border-[3px] border-dashed border-slate-200 text-slate-500">
              <PieChart size={28} />
            </div>
            <p className="text-[12.5px] text-slate-500">بانتظار تشغيل «تحليل الصورة» لعرض التوزيع الفعلي للفئات.</p>
          </div>
        )}
      </div>
    </Card>
  );
}