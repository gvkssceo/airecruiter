import { useCallback, useState } from 'react';

const ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const ALLOWED_EXT = ['.pdf', '.docx'];

function getFileExtension(name) {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
}

export default function ResumeUpload({ files = [], onFilesChange, disabled }) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  const validateFile = useCallback((f) => {
    if (!f) return null;
    const ext = getFileExtension(f.name);
    if (!ALLOWED_EXT.includes(ext)) {
      return 'Only PDF and DOCX files are allowed.';
    }
    if (f.size > 10 * 1024 * 1024) {
      return 'Each file must be under 10 MB.';
    }
    return null;
  }, []);

  const addFiles = useCallback(
    (newFiles) => {
      if (!newFiles?.length) return;
      setError('');
      const fileList = Array.from(newFiles);
      const valid = [];
      for (const f of fileList) {
        const err = validateFile(f);
        if (err) {
          setError(err);
          continue;
        }
        valid.push(f);
      }
      if (valid.length > 0) {
        onFilesChange([...files, ...valid]);
      }
    },
    [files, onFilesChange, validateFile]
  );

  const removeFile = useCallback(
    (index) => {
      const next = files.filter((_, i) => i !== index);
      onFilesChange(next);
      setError('');
    },
    [files, onFilesChange]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    addFiles(e.dataTransfer?.files);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = () => setDragActive(false);

  const onInputChange = (e) => {
    addFiles(e.target?.files);
    e.target.value = '';
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-slate-300 mb-2">
        Resumes (PDF or DOCX) – upload one or more
      </label>
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center transition-colors min-h-[160px] flex flex-col justify-center
          ${dragActive ? 'border-primary-500 bg-primary-500/10' : 'border-slate-600 hover:border-slate-500'}
          ${disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer'}
        `}
      >
        <input
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          multiple
          onChange={onInputChange}
          disabled={disabled}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <p className="text-slate-400">
          Drag & drop resumes here, or <span className="text-primary-400">browse</span>
        </p>
        {files.length > 0 && (
          <p className="text-slate-500 text-sm mt-1">
            {files.length} file{files.length !== 1 ? 's' : ''} selected
          </p>
        )}
      </div>

      {files.length > 0 && (
        <ul className="mt-3 space-y-2 max-h-48 overflow-y-auto rounded-lg border border-slate-600 bg-slate-800/30 p-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-2 text-sm text-slate-200 bg-slate-800/50 rounded-lg px-3 py-2"
            >
              <span className="truncate min-w-0" title={file.name}>
                {file.name}
              </span>
              <span className="text-slate-500 shrink-0">{(file.size / 1024).toFixed(1)} KB</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="shrink-0 text-rose-400 hover:text-rose-300 focus:outline-none"
                  aria-label={`Remove ${file.name}`}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
    </div>
  );
}
