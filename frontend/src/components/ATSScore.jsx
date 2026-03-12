/**
 * Circular ATS score display (0–100).
 * Uses SVG circle with stroke-dasharray for the ring.
 */
export default function ATSScore({ score }) {
  const clamped = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const getScoreColor = () => {
    if (clamped >= 70) return 'text-emerald-400';
    if (clamped >= 50) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getStrokeColor = () => {
    if (clamped >= 70) return 'stroke-emerald-500';
    if (clamped >= 50) return 'stroke-amber-500';
    return 'stroke-rose-500';
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center">
        <svg className="w-32 h-32 score-ring" viewBox="0 0 120 120">
          {/* Background ring */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-slate-700"
          />
          {/* Progress ring */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`${getStrokeColor()} transition-all duration-700`}
          />
        </svg>
        <span
          className={`absolute text-2xl font-bold font-display ${getScoreColor()}`}
        >
          {Math.round(clamped)}
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-400">ATS Score</p>
    </div>
  );
}
