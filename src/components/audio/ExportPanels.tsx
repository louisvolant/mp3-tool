// src/components/audio/ExportPanels.tsx

import React from 'react';

interface ExportPanelsProps {
  isProcessing: boolean;
  progress: number | null;
  onSave: () => void;
  onCancel: () => void;
}

export const ExportPanels: React.FC<ExportPanelsProps> = ({
  isProcessing,
  progress,
  onSave,
  onCancel,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <button
          onClick={onSave}
          disabled={isProcessing}
          className={`px-4 py-2 bg-purple-600 text-white rounded flex items-center justify-center gap-2 ${
            isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {isProcessing ? (
            <>
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              {progress != null ? `Encoding... ${progress}%` : 'Processing...'}
            </>
          ) : (
            'Save Modified MP3'
          )}
        </button>

        {isProcessing && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-600 cursor-pointer transition-colors"
          >
            Cancel
          </button>
        )}
      </div>

      {isProcessing && progress != null && (
        <div
          className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-purple-600 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default ExportPanels;
