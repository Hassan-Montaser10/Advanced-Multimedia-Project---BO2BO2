# بؤبؤ — React + Tailwind (v4) + Python Backend

## تشغيل المشروع

### 1) تشغيل الباك إند (Python API)
```bash
cd Backend
python server.py   # يعمل على http://127.0.0.1:8000
```

### 2) تشغيل الفرونت إند (React + Vite)
```bash
npm install
npm run dev        # localhost:3000 (متصل تلقائيًا بالباك إند عبر /api/v1)
npm run build
npm run lint
```

## الهيكل
```
Backend/
├── analyzer.py               ربط منطق المقارنة الموجود في النوتبوكس مع الـ API
├── server.py                 سيرفر HTTP (/api/v1/reference, /api/v1/analyze, /api/v1/outputs/...)
├── requirements.txt          مكتبات البايثون المطلوبة
├── Notebooks/                ملفات التحليل والتمثيل البياني
└── Outputs/                  المراجع والمخرجات المحفوظة
src/
├── main.jsx                  BrowserRouter > StrictMode > App
├── App.jsx                   Routes + Layout
├── App.css / index.css       (index.css: tailwind + @theme) (App.css: body + keyframes)
├── Components/
│   ├── Layout/Layout.jsx     Splash + Navbar + Outlet
│   ├── Components.jsx        Button
│   ├── Card.jsx              Card + CardHeader
│   ├── Navbar.jsx · Splash.jsx · Snackbar.jsx
├── Pages/Home/
│   ├── Home.jsx              الصفحة (بتستخدم useAnalyze)
│   └── HomeComponents.jsx    UploadCard, ReferenceEyeCard, ReferenceChartCard, UserDistributionCard
├── Hooks/UseAnalyze.jsx      حالة الرفع/التحليل/التحميل وجلب المرجع
├── utils/
│   ├── api.jsx               axios instance (/api/v1/)
│   ├── analyze.jsx           الاتصال بـ /reference و /analyze في الباك إند
│   └── config.jsx            الثوابت، الألوان، والمرجع الاحتياطي
└── assets/{images,icons,references}
```

## فين أغيّر إيه
| عايزة تغيّري | الملف |
|---|---|
| مدة الـ splash / الأنيميشن / حد الحجم والصيغ / نصوص وألوان الحالات / صور المرجع الاحتياطية | `src/utils/config.jsx` |
| منطق التحليل والربط في الباك إند | `Backend/analyzer.py` + `Backend/server.py` |
| اتصال الفرونت إند بالباك إند | `src/utils/analyze.jsx` + `src/utils/api.jsx` + `vite.config.js` |
| أنيميشن زرار التحليل | `AnalyzeButton` في `Pages/Home/HomeComponents.jsx` |
