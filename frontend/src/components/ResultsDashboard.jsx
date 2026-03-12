import ATSScore from './ATSScore';

const SECTION_WEIGHTS = [
  { key: 'skills', label: 'Skills', weight: 40 },
  { key: 'experience', label: 'Experience', weight: 30 },
  { key: 'projects', label: 'Projects', weight: 15 },
  { key: 'education', label: 'Education', weight: 10 },
  { key: 'certifications', label: 'Certifications', weight: 5 },
];

function ListCard({ title, items, variant = 'default' }) {
  const isPositive = variant === 'positive';
  const isNegative = variant === 'negative';
  const bg = isPositive
    ? 'bg-emerald-500/10 border-emerald-500/30'
    : isNegative
    ? 'bg-rose-500/10 border-rose-500/30'
    : 'bg-slate-100 border-slate-200';
  const dotClass = isPositive
    ? 'bg-emerald-500'
    : isNegative
    ? 'bg-rose-500'
    : 'bg-slate-500';
  const textClass = isPositive
    ? 'text-emerald-800'
    : isNegative
    ? 'text-rose-800'
    : 'text-slate-700';

  return (
    <div className={`rounded-xl border p-4 ${bg}`}>
      <h3 className="text-sm font-semibold text-slate-700 mb-3">{title}</h3>
      {items.length === 0 ? (
        <p className="text-slate-500 text-sm">None</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className={`flex items-center gap-2 text-sm ${textClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ResultsDashboard({ result }) {
  if (!result) return null;

  const {
    ats_score,
    section_scores,
    matching_skills,
    missing_skills,
    strengths,
    weaknesses,
    suggestions,
    missing_keywords,
  } = result;

  return (
    <div className="space-y-6">
      {/* Score highlight */}
      <div className="flex justify-center py-4">
        <ATSScore score={ats_score} />
      </div>

      {/* Weighted section breakdown */}
      {section_scores && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Score by criteria</h3>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-1.5 pr-4 font-medium text-slate-700">Section</th>
                <th className="py-1.5 pr-4 font-medium text-slate-700 text-right">Weight</th>
                <th className="py-1.5 font-medium text-slate-700 text-right">Score (0–100)</th>
              </tr>
            </thead>
            <tbody>
              {SECTION_WEIGHTS.map(({ key, label, weight }) => {
                const score = section_scores[key] ?? 0;
                return (
                  <tr key={key} className="border-b border-slate-100 last:border-0">
                    <td className="py-1.5 pr-4 text-slate-600">{label}</td>
                    <td className="py-1.5 pr-4 text-slate-600 text-right">{weight}</td>
                    <td className="py-1.5 text-slate-800 font-medium text-right">{score}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ListCard title="Matching Skills" items={matching_skills || []} variant="positive" />
        <ListCard title="Missing Skills" items={missing_skills || []} variant="negative" />
      </div>

      <ListCard title="Strengths" items={strengths || []} variant="positive" />
      <ListCard title="Weaknesses" items={weaknesses || []} variant="negative" />
      <ListCard title="Suggestions" items={suggestions || []} />
      <ListCard title="Missing Keywords" items={missing_keywords || []} variant="negative" />
    </div>
  );
}
