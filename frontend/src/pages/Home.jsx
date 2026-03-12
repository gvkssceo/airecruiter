import { useState, useMemo } from 'react';
import ResumeUpload from '../components/ResumeUpload';
import JobDescription from '../components/JobDescription';
import AnalyzeButton from '../components/AnalyzeButton';
import ResultsDashboard from '../components/ResultsDashboard';
import { analyzeResumes } from '../services/api';

const RESULTS_PER_PAGE = 5;

const SCORING_CRITERIA = [
  { section: 'Skills', weight: 40 },
  { section: 'Experience', weight: 30 },
  { section: 'Projects', weight: 15 },
  { section: 'Education', weight: 10 },
  { section: 'Certifications', weight: 5 },
];

export default function Home() {
  const [files, setFiles] = useState([]);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedFilename, setExpandedFilename] = useState(null);
  const [jobFileName, setJobFileName] = useState('');
  const [scoreFilter, setScoreFilter] = useState(null); // null = all, 60, 70, 80, 90

  const canAnalyze = files.length > 0 && jobDescription.trim().length > 0;

  const filteredResults = useMemo(() => {
    if (!results.length) return [];
    if (scoreFilter == null) return results;
    const minScore = Number(scoreFilter);
    return results.filter((item) => (item.result?.ats_score ?? 0) >= minScore);
  }, [results, scoreFilter]);

  const totalPages = useMemo(
    () => (filteredResults.length ? Math.ceil(filteredResults.length / RESULTS_PER_PAGE) : 0),
    [filteredResults.length]
  );
  const paginatedResults = useMemo(() => {
    if (!filteredResults.length) return [];
    const start = (currentPage - 1) * RESULTS_PER_PAGE;
    return filteredResults.slice(start, start + RESULTS_PER_PAGE);
  }, [filteredResults, currentPage]);

  const handleAnalyze = async () => {
    if (!canAnalyze) return;
    setError('');
    setResults([]);
    setCurrentPage(1);
    setScoreFilter(null);
    setLoading(true);
    try {
      const data = await analyzeResumes(files, jobDescription.trim());
      setResults(data.results || []);
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        (Array.isArray(err.response?.data?.detail)
          ? err.response.data.detail.map((d) => d.msg).join(', ')
          : null) ||
        err.message ||
        'Analysis failed.';
      setError(typeof message === 'string' ? message : JSON.stringify(message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-4xl mx-auto px-4 pt-6 sm:pt-8 pb-8">
        <header className="text-center mb-6">
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight">
            AI Recruiter
          </h1>
          <p className="mt-2 text-slate-500 text-sm sm:text-base">
            ATS Resume Analyzer – Match resumes to the job description
          </p>
        </header>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xl mb-8">
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-800 mb-2">Scoring criteria (weighted)</h3>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-1.5 pr-4 font-medium text-slate-700">Section</th>
                  <th className="py-1.5 font-medium text-slate-700 text-right">Weight</th>
                </tr>
              </thead>
              <tbody>
                {SCORING_CRITERIA.map(({ section, weight }) => (
                  <tr key={section} className="border-b border-slate-100 last:border-0">
                    <td className="py-1.5 pr-4 text-slate-600">{section}</td>
                    <td className="py-1.5 text-slate-600 text-right">{weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <ResumeUpload
                files={files}
                onFilesChange={setFiles}
                disabled={loading}
              />
              <JobDescription
                value={jobDescription}
                onChange={setJobDescription}
                disabled={loading}
                onFileNameChange={setJobFileName}
              />
            </div>
            <AnalyzeButton
              onClick={handleAnalyze}
              loading={loading}
              disabled={!canAnalyze}
            />
          </div>
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}
        </div>

        {results.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xl">
            <h2 className="font-display font-semibold text-xl text-slate-900 mb-2">
              Analysis Results
            </h2>
            {jobFileName && (
              <p className="text-slate-500 text-sm mb-2">
                Job description file:{' '}
                <span className="text-slate-900 font-medium">{jobFileName}</span>
              </p>
            )}
            <p className="text-slate-500 text-sm mb-2">
              {results.length} resume{results.length !== 1 ? 's' : ''} analyzed
              {scoreFilter != null && (
                <span className="ml-1">
                  — showing {filteredResults.length} with score ≥ {scoreFilter}
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="text-sm font-medium text-slate-600">Filter by score:</span>
              {[null, 60, 70, 80, 90].map((threshold) => (
                <button
                  key={threshold ?? 'all'}
                  type="button"
                  onClick={() => {
                    setScoreFilter(threshold);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    scoreFilter === threshold
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {threshold == null ? 'All' : `${threshold}+`}
                </button>
              ))}
            </div>

            <div className="space-y-8">
              {paginatedResults.map((item) => {
                const score = item.result?.ats_score;
                const isExpanded = expandedFilename === item.filename;
                return (
                  <div
                    key={item.filename}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFilename((prev) =>
                          prev === item.filename ? null : item.filename
                        )
                      }
                      className="w-full flex items-center justify-between gap-3 text-left"
                    >
                      <h3
                        className="text-slate-900 font-medium truncate"
                        title={item.filename}
                      >
                        {item.filename}
                      </h3>
                      {typeof score === 'number' && (
                        <span className="shrink-0 inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
                          Score: {Math.round(score)}
                        </span>
                      )}
                    </button>
                    {isExpanded && (
                      <div className="mt-4">
                        <ResultsDashboard result={item.result} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="px-3 py-1.5 rounded-lg bg-primary-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-700"
                >
                  Previous
                </button>
                <span className="text-slate-500 text-sm px-2">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="px-3 py-1.5 rounded-lg bg-primary-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-700"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
