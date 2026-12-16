import { Microscope } from 'lucide-react';
import { IDLE_STATUS, LEVELS } from '../utils/config.jsx';

const STATUS = { idle: IDLE_STATUS, ...LEVELS };

export default function Snackbar({ level = 'idle' }) {
  const activeLevel = STATUS[level] ? level : 'idle';

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-14 items-center gap-3 overflow-hidden rounded-2xl px-5 py-2.5 text-white shadow-sm"
    >
      {Object.entries(STATUS).map(([key, s]) => (
        <span
          key={key}
          aria-hidden="true"
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `linear-gradient(to right, ${s.gradient.join(', ')})`,
            opacity: key === activeLevel ? 1 : 0,
          }}
        />
      ))}
      <Microscope size={22} className="relative shrink-0" />
      <p key={activeLevel} className="relative flex-1 text-[16px] font-semibold animate-[fade-in_.4s_ease]">
        {STATUS[activeLevel].message}
      </p>
    </div>
  );
}