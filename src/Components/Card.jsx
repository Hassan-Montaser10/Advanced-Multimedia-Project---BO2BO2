export default function Card({ children, className = '' }) {
  return (
    <section className={`flex flex-col rounded-[20px] border border-[#dfe7ee] bg-white p-6 ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, aside }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="text-[17px] font-semibold leading-snug text-[#0f1f33]">{title}</h2>
        <p className="mt-0.5 text-[12.5px] text-slate-500">{subtitle}</p>
      </div>
      {aside}
    </div>
  );
}