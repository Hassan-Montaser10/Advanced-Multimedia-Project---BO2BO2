import { useEffect } from 'react';
import splashLogo from '../assets/images/splash-logo.png'; // الدايرة البيضا + اللوجو بس (PNG شفاف الأركان أو SVG)
import { SPLASH_DURATION_MS } from '../utils/config.jsx';

/* الخلفية كلها CSS (gradient + إضاءة + حلقات)، فبتملا أي مقاس شاشة من غير صورة.
   كل المقاسات مأخوذة من فريم التصميم 1280×1024:
   - h(px): للمواضع الرأسية، نسبة من ارتفاع الشاشة.
   - u(px): للأحجام، بتتناسب مع الأصغر من ارتفاع/عرض الشاشة عشان مفيش حاجة تطلع بره. */
const h = (px) => `${(px / 1024) * 100}cqh`;
const u = (px) => `min(${(px / 1024) * 100}cqh, ${(px / 1280) * 100}cqw)`;

// TODO(check): ألوان الـ gradient اتسحبت من عينات في splash.png (من فوق لتحت)، والإضاءة حوالين الدايرة تقديرية.
const BACKGROUND =
  'linear-gradient(180deg, #031c32 0%, #042742 20%, #063556 45%, #043e64 60%, #044c76 75%, #025989 90%, #006093 100%)';
const GLOW =
  'radial-gradient(closest-side, rgba(50,170,220,.45) 27%, rgba(50,170,220,.30) 32%, rgba(50,170,220,.19) 48%, rgba(50,170,220,.15) 60%, rgba(50,170,220,.08) 71%, rgba(50,170,220,.02) 95%, rgba(50,170,220,0) 100%)';

// TODO(check): قطر الدايرة 216 ومركزها على ارتفاع 330، والحلقات أقطارها 282 / 370 / 460 وشفافيتها تقدير من الصورة.
const LOGO_Y = 330;
const LOGO_SIZE = 216;
const RINGS = [
  { d: 282, o: 0.28 },
  { d: 370, o: 0.18 },
  { d: 460, o: 0.1 },
];

// TODO(check): ألوان النقط (أخضر/أصفر/أحمر) تقريبية من الصورة، مش hex مؤكد.
const PILLS = [
  { t: 'صوّر عينك', c: '#4ade80' },
  { t: 'حلّل الصورة', c: '#fbbf24' },
  { t: 'اعرف النتيجة', c: '#f87171' },
];

const centered = 'absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center';
const at = (y) => ({ top: h(y) });
const middle = (y, d) => ({ top: h(y), width: u(d), height: u(d) });

export default function Splash({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, SPLASH_DURATION_MS);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" style={{ background: BACKGROUND }}>
      <div className="absolute inset-0 text-white [container-type:size]">
        {/* الإضاءة ورا الدايرة */}
        <div className={`${centered} rounded-full`} style={{ ...middle(LOGO_Y, 840), background: GLOW }} aria-hidden="true" />

        {/* الحلقات */}
        {RINGS.map((r) => (
          <div
            key={r.d}
            className={`${centered} rounded-full border`}
            style={{ ...middle(LOGO_Y, r.d), borderColor: `rgba(255,255,255,${r.o})` }}
            aria-hidden="true"
          />
        ))}

        {/* الدايرة البيضا + اللوجو */}
        <img
          src={splashLogo}
          alt=""
          draggable="false"
          className={`${centered} select-none rounded-full`}
          style={{ ...middle(LOGO_Y, LOGO_SIZE), boxShadow: `0 0 ${u(60)} rgba(120,200,240,.45)` }}
        />

        {/* TODO(check): font-size 64 للعنوان و21 للـ tagline تقديرية، ولون الـ tagline #d4ecfa تقدير من الصورة. */}
        <h1 className={`${centered} font-bold`} style={{ ...at(620), fontSize: u(64) }}>بؤبؤ</h1>
        <p className={centered} style={{ ...at(675), fontSize: u(21), color: '#d4ecfa' }}>
          قارن صورة عينك بالمرجع السليم واعرف مستوى الإجهاد
        </p>

        <ul className={`${centered} flex list-none`} style={{ ...at(743), gap: u(12) }}>
          {PILLS.map((p) => (
            <li
              key={p.t}
              className="flex items-center rounded-full border border-white/25 bg-white/10 font-medium"
              style={{ height: u(38), padding: `0 ${u(19)}`, gap: u(8), fontSize: u(16.5) }}
            >
              <span className="rounded-full" style={{ width: u(9), height: u(9), background: p.c }} />
              {p.t}
            </li>
          ))}
        </ul>

        <div
          className={`${centered} overflow-hidden rounded-full bg-white/15`}
          style={{ ...at(841), width: u(320), height: u(6) }}
          role="progressbar"
          aria-label="جاري تجهيز أدوات الفحص"
        >
          <div
            className="h-full rounded-full"
            style={{
              // TODO(check): ألوان الـ loading band (#5ec8f2 → #3de0f5) وعرضه 320 وارتفاعه 6 تقدير من الصورة.
              background: 'linear-gradient(to left, #5ec8f2, #3de0f5)',
              animation: `splash-fill ${SPLASH_DURATION_MS}ms linear forwards`,
            }}
          />
        </div>
        <p className={centered} style={{ ...at(867), fontSize: u(15), color: '#d6ecf8' }}>جاري تجهيز أدوات الفحص…</p>

        {/* TODO(check): لون وحجم الـ disclaimer (14px، أبيض شفاف 65%) تقدير. */}
        <p className={centered} style={{ ...at(976), fontSize: u(14), color: 'rgba(207,233,247,.65)' }}>
          لا يغني هذا الفحص الأولي عن استشارة طبيب العيون المختص
        </p>
      </div>
    </div>
  );
}