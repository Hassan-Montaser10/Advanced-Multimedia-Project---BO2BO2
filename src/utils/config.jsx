import ref171 from '../assets/references/171.jpg';

/* ---------- توقيتات ---------- */
export const SPLASH_DURATION_MS = 5000;

/* ---------- قيود الرفع ---------- */
export const MAX_FILE_MB = 10;
export const ACCEPTED_TYPES = ['image/png', 'image/jpeg'];

/* ---------- حالات السناك بار ---------- */
export const IDLE_STATUS = {
  gradient: ['#ffffff', '#0485c7'],
  message: 'لسه مفيش فحص ارفع صورة عينك ونبدأ',
};

export const LEVELS = {
  normal:   { label: 'سليم (Normal)',          color: '#16a34a', gradient: ['#089244', '#43b227'], message: 'المؤشرات طبيعية استمر في قاعدة 20-20-20' },
  mild:     { label: 'إجهاد خفيف (Mild)',      color: '#ca8a04', gradient: ['#e8cd13', '#e79007'], message: 'إجهاد خفيف خد راحة دقيقتين وقلل السطوع' },
  elevated: { label: 'إجهاد مرتفع (Elevated)', color: '#ea580c', gradient: ['#e97907', '#fc430d'], message: 'إجهاد مرتفع أرح عينيك وابتعد عن الشاشة' },
  urgent:   { label: 'يتطلب مراجعة (Urgent)',  color: '#dc2626', gradient: ['#e71d1a', '#cb0614'], message: 'اشتباه قلل الشاشات فورًا ويُفضّل مراجعة طبيب' },
};

/* ---------- بيانات المرجع والمخططات (احتياطي عند توقف السيرفر) ---------- */
export const REFERENCE = {
  eyeImage: ref171,
  chartImage: null,
  distribution: { normal: 75.5, mild: 23.8, elevated: 0.7, urgent: 0 },
};