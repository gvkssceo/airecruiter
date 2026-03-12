import { useCallback, useState } from 'react';

const ALLOWED_TYPES = ['text/plain', 'text/markdown'];
const ALLOWED_EXT = ['.txt', '.md'];

function getFileExtension(name) {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, 'UTF-8');
  });
}

export default function JobDescription({
  value,
  onChange,
  placeholder,
  disabled,
  onFileNameChange,
}) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(null);

  const validateFile = useCallback((f) => {
    if (!f) return null;
    const ext = getFileExtension(f.name);
    if (!ALLOWED_EXT.includes(ext)) {
      return 'Please upload a .txt or .md file.';
    }
    if (f.size > 2 * 1024 * 1024) {
      return 'File size must be under 2 MB.';
    }
    return null;
  }, []);

  const handleFile = useCallback(
    async (f) => {
      setError('');
      const err = validateFile(f);
      if (err) {
        setError(err);
        onChange('');
        setFileName('');
        setFileSize(null);
        onFileNameChange?.('');
        return;
      }
      try {
        const text = await readFileAsText(f);
        setFileName(f.name);
        setFileSize(f.size);
        onFileNameChange?.(f.name);
        onChange(text);
      } catch {
        setError('Could not read file.');
        onChange('');
        setFileName('');
        setFileSize(null);
        onFileNameChange?.('');
      }
    },
    [onChange, validateFile]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) handleFile(f);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = () => setDragActive(false);

  const onInputChange = (e) => {
    const f = e.target?.files?.[0];
    if (f) handleFile(f);
  };

  const removeFile = useCallback(() => {
    onChange('');
    setFileName('');
    setFileSize(null);
    onFileNameChange?.('');
    setError('');
  }, [onChange, onFileNameChange]);

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        Job Description (one file per analysis)
      </label>
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center transition-colors min-h-[160px] flex flex-col justify-center
          ${dragActive ? 'border-primary-500 bg-primary-500/10' : 'border-slate-300 hover:border-slate-400'}
          ${disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer'}
        `}
      >
        <input
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          onChange={onInputChange}
          disabled={disabled}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        {fileName || value?.trim() ? (
          <p className="text-slate-700 font-medium">
            {fileName || 'Job description loaded'}
            {fileName && (
              <span className="block text-sm text-slate-500 mt-1">
                Ready for analysis
              </span>
            )}
          </p>
        ) : (
          <p className="text-slate-500">
            Drag & drop one job description here, or <span className="text-primary-500">browse</span>
            <span className="block text-sm text-slate-500 mt-1">.txt or .md, max 2 MB — one file used for all resumes</span>
          </p>
        )}
      </div>

      {fileName && (
        <ul className="mt-3 space-y-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-100 p-2">
          <li className="flex items-center justify-between gap-2 text-sm text-slate-800 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
            <span className="truncate min-w-0" title={fileName}>
              {fileName}
            </span>
            <span className="text-slate-500 shrink-0">
              {fileSize != null ? `${(fileSize / 1024).toFixed(1)} KB` : ''}
            </span>
            {!disabled && (
              <button
                type="button"
                onClick={removeFile}
                className="shrink-0 text-rose-500 hover:text-rose-600 focus:outline-none"
                aria-label={`Remove ${fileName}`}
              >
                Remove
              </button>
            )}
          </li>
        </ul>
      )}
      {error && <p className="mt-2 text-sm text-rose-500">{error}</p>}
    </div>
  );
}
