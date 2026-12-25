import React, { useEffect, useMemo, useState } from 'react';
import { hasAnyId3Tag, type Id3Tags, type Id3TextField } from '../../utils/id3';

interface Id3TagsPanelProps {
  tags: Id3Tags;
  isLoading: boolean;
  onChange: (field: Id3TextField, value: string) => void;
  onRemoveCover: () => void;
  onClearAll: () => void;
}

const inputClasses = `
  block w-full px-3 py-2 pr-8
  bg-white dark:bg-gray-800
  border border-gray-300 dark:border-gray-700
  rounded-md shadow-sm
  focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent
  text-sm transition-colors
`;

const labelClasses = 'text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase';

interface FieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

const ClearableInput: React.FC<FieldProps> = ({ id, label, value, placeholder, onChange }) => (
  <div className="space-y-2">
    <label htmlFor={id} className={labelClasses}>
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputClasses}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={`Clear ${label}`}
          title={`Clear ${label}`}
          className="absolute inset-y-0 right-0 px-2.5 flex items-center text-gray-400 hover:text-red-500 cursor-pointer transition-colors"
        >
          ×
        </button>
      )}
    </div>
  </div>
);

export const Id3TagsPanel: React.FC<Id3TagsPanelProps> = ({
  tags,
  isLoading,
  onChange,
  onRemoveCover,
  onClearAll,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const coverUrl = useMemo(() => {
    if (!tags.cover) return null;
    const blob = new Blob([new Uint8Array(tags.cover.data)], {
      type: tags.cover.format || 'image/jpeg',
    });
    return URL.createObjectURL(blob);
  }, [tags.cover]);

  useEffect(() => {
    if (!coverUrl) return;
    return () => {
      URL.revokeObjectURL(coverUrl);
    };
  }, [coverUrl]);

  const anyTagPresent = hasAnyId3Tag(tags);
  const summaryParts = [tags.artist.trim(), tags.title.trim()].filter(Boolean);
  const summary = summaryParts.join(' — ');

  return (
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-gray-100/70 dark:hover:bg-gray-800 transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            ID3 Tags
          </span>
          {isLoading ? (
            <span className="text-xs text-gray-500 dark:text-gray-400">Loading...</span>
          ) : anyTagPresent ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
              {summary || 'Metadata present'}
            </span>
          ) : (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              No ID3 tags found
            </span>
          )}
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
          {isOpen ? '▲ Hide' : '▼ Edit'}
        </span>
      </button>

      {isOpen && (
        <div className="px-6 pb-6 pt-2 space-y-5 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tags are applied when exporting. Clear individual fields or remove all metadata below.
            </p>
            <button
              type="button"
              onClick={onClearAll}
              disabled={!anyTagPresent}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0 transition-colors ${
                anyTagPresent ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
              }`}
            >
              Clear All Tags
            </button>
          </div>

          {coverUrl && (
            <div className="flex items-center gap-4 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <img
                src={coverUrl}
                alt="Embedded cover art"
                className="w-16 h-16 rounded object-cover border border-gray-200 dark:border-gray-700 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Embedded Cover Art
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Kept on export unless removed.
                </p>
              </div>
              <button
                type="button"
                onClick={onRemoveCover}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 cursor-pointer shrink-0 transition-colors"
              >
                Remove Cover
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ClearableInput
              id="id3-title"
              label="Title"
              value={tags.title}
              placeholder="Track title"
              onChange={(value) => onChange('title', value)}
            />
            <ClearableInput
              id="id3-artist"
              label="Artist"
              value={tags.artist}
              placeholder="Artist name"
              onChange={(value) => onChange('artist', value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <ClearableInput
              id="id3-album"
              label="Album"
              value={tags.album}
              placeholder="Album title"
              onChange={(value) => onChange('album', value)}
            />
            <ClearableInput
              id="id3-year"
              label="Year"
              value={tags.year}
              placeholder="e.g. 2026"
              onChange={(value) => onChange('year', value)}
            />
            <ClearableInput
              id="id3-track"
              label="Track"
              value={tags.track}
              placeholder="e.g. 1/10"
              onChange={(value) => onChange('track', value)}
            />
            <ClearableInput
              id="id3-genre"
              label="Genre"
              value={tags.genre}
              placeholder="e.g. Electronic"
              onChange={(value) => onChange('genre', value)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="id3-comment" className={labelClasses}>
              Comment
            </label>
            <div className="relative">
              <textarea
                id="id3-comment"
                rows={2}
                value={tags.comment}
                placeholder="Optional comment"
                onChange={(e) => onChange('comment', e.target.value)}
                className={inputClasses}
              />
              {tags.comment && (
                <button
                  type="button"
                  onClick={() => onChange('comment', '')}
                  aria-label="Clear Comment"
                  title="Clear Comment"
                  className="absolute top-2 right-0 px-2.5 flex items-center text-gray-400 hover:text-red-500 cursor-pointer transition-colors"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Id3TagsPanel;
