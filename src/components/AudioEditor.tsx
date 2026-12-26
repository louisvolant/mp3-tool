// src/components/AudioEditor.tsx

import React, { useState, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { processAudio } from '../utils/audioProcessing';
import { bufferToWav } from '../utils/fileUtils';
import { encodeMp3InWorker } from '../utils/mp3Encoder';
import {
  EMPTY_ID3_TAGS,
  hasAnyId3Tag,
  readId3Tags,
  writeId3Tags,
  type Id3Tags,
  type Id3TextField,
} from '../utils/id3';
import { AudioControls } from './audio/AudioControls';
import { ExportPanels } from './audio/ExportPanels';
import { WaveformDisplay } from './audio/WaveformDisplay';
import { EffectPanels } from './audio/EffectPanels';
import { Id3TagsPanel } from './audio/Id3TagsPanel';

interface AudioEditorProps {
  theme: string;
}

const AudioEditor: React.FC<AudioEditorProps> = ({ theme }) => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [waveform, setWaveform] = useState<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0);
  const [bitrate, setBitrate] = useState('128');
  const [fadeInDuration, setFadeInDuration] = useState(0);
  const [fadeOutDuration, setFadeOutDuration] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [encodeProgress, setEncodeProgress] = useState<number | null>(null);
  const encodeAbortRef = useRef<AbortController | null>(null);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [showTimingMarkers, setShowTimingMarkers] = useState(false);
  const [isTrimmed, setIsTrimmed] = useState(false); // New state to track trim changes
  const [id3Tags, setId3Tags] = useState<Id3Tags>({ ...EMPTY_ID3_TAGS });
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const tagLoadIdRef = useRef(0);

  const handleId3Change = (field: Id3TextField, value: string) => {
    setId3Tags((prev) => ({ ...prev, [field]: value }));
  };

  const handleRemoveCover = () => {
    setId3Tags((prev) => ({ ...prev, cover: null }));
  };

  const handleClearAllTags = () => {
    setId3Tags({ ...EMPTY_ID3_TAGS });
  };


  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const clearRegionsRef = useRef<() => void>(() => {});

  const clearSelections = () => {
    clearRegionsRef.current();
    setIsTrimmed(false); // Reset trim status
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    const file = 'dataTransfer' in e ? e.dataTransfer.files[0] : e.target.files?.[0];
    if (file && file.type === 'audio/mpeg') {
      setAudioFile(file);
      const loadId = ++tagLoadIdRef.current;
      setId3Tags({ ...EMPTY_ID3_TAGS });
      setIsLoadingTags(true);
      readId3Tags(file)
        .then(({ tags }) => {
          if (tagLoadIdRef.current === loadId) {
            setId3Tags(tags);
          }
        })
        .finally(() => {
          if (tagLoadIdRef.current === loadId) {
            setIsLoadingTags(false);
          }
        });
    }
  };

  const cancelSave = () => {
    encodeAbortRef.current?.abort();
  };

  const saveFile = async () => {
    setIsProcessing(true);
    setEncodeProgress(0);
    const controller = new AbortController();
    encodeAbortRef.current = controller;

    try {
      if (!audioFile) throw new Error('No audio file');

      // Determine if effects should be applied
      const applyTrim = isTrimmed && startTime !== endTime;
      const applyFadeIn = fadeInDuration > 0;
      const applyFadeOut = fadeOutDuration > 0;
      const makeVolumeChange = volume !== 0;

      const processedBuffer = await processAudio(
        audioFile,
        applyTrim,
        makeVolumeChange,
        volume,
        applyFadeIn,
        fadeInDuration,
        applyFadeOut,
        fadeOutDuration,
        startTime,
        endTime
      );
      if (!processedBuffer) throw new Error('Processed buffer is null');
      if (controller.signal.aborted) return;

      const bitrateNum = parseInt(bitrate, 10);
      const encodedBuffer = await encodeMp3InWorker(processedBuffer, bitrateNum, {
        onProgress: setEncodeProgress,
        signal: controller.signal,
      });

      const finalBuffer = hasAnyId3Tag(id3Tags)
        ? writeId3Tags(encodedBuffer, id3Tags)
        : encodedBuffer;
      const blob = new Blob([finalBuffer], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${audioFile.name.split('.')[0]}_modified.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      console.log('MP3 file saved successfully');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        console.log('MP3 encoding cancelled');
      } else {
        console.error('Error saving MP3:', error);
      }
    } finally {
      if (encodeAbortRef.current === controller) {
        encodeAbortRef.current = null;
      }
      setIsProcessing(false);
      setEncodeProgress(null);
    }
  };

  const resetEditor = () => {
    encodeAbortRef.current?.abort();
    setAudioFile(null);
    setVolume(0);
    setFadeInDuration(0);
    setFadeOutDuration(0);
    setBitrate('128');
    setCurrentTime(0);
    setStartTime(0);
    setEndTime(0);
    setShowTimingMarkers(false);
    setIsTrimmed(false);
    tagLoadIdRef.current += 1;
    setId3Tags({ ...EMPTY_ID3_TAGS });
    setIsLoadingTags(false);
    waveform?.destroy();
    setWaveform(null);
    clearRegionsRef.current();
  };


  const handlePlayPause = () => {
    if (isPlaying) {
      waveform?.pause();
    } else {
      waveform?.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleStop = () => {
    if (waveform) {
      waveform.stop();
      setIsPlaying(false);
    }
  };

  // The editor shell grows with the viewport (see .editor-shell) so the
  // waveform and drag & drop areas stay large on wide screens.
  return (
    <div className="p-4 editor-shell mx-auto relative">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Audio Editor</h1>
        {audioFile && (
          <button onClick={resetEditor} className="px-3 py-1 bg-red-600 text-white rounded cursor-pointer">
            Reset
          </button>
        )}
      </div>

    {/* Drag & Drop Area */}
    {!audioFile && (
      <div
        className="border-2 border-dashed border-gray-300 dark:border-gray-600 p-12 mb-4 text-center rounded-2xl bg-gray-100/40 dark:bg-gray-800/20 hover:border-blue-500 dark:hover:border-blue-400 transition-all duration-300 group"
        onDrop={handleFileUpload}
        onDragOver={(e) => e.preventDefault()}
      >
        <input
          type="file"
          accept="audio/mpeg"
          onChange={handleFileUpload}
          className="hidden"
          id="audio-upload"
        />
        <label htmlFor="audio-upload" className="cursor-pointer block">
          <div className="space-y-2">
            {/* Using text-gray-900 for maximum readability in Light Mode */}
            <span className="text-xl font-bold text-gray-900 dark:text-gray-100 block group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              Drag & drop an MP3 file here
            </span>
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400 italic">
              or click to browse your computer
            </p>
          </div>
        </label>
      </div>
    )}

    {/* Display the audio file name if exists */}
    { audioFile && (
      <div className="text-center mb-2">{audioFile.name}</div>
    )}

    {/* Only render the WaveformDisplay if an audio file is present */}
    { audioFile && (
      <WaveformDisplay
        theme={theme}
        audioFile={audioFile}
        setWaveform={setWaveform}
        setDuration={setDuration}
        setShowTimingMarkers={setShowTimingMarkers}
        setStartTime={setStartTime}
        setEndTime={setEndTime}
        currentTime={currentTime}
        setCurrentTime={setCurrentTime}
        duration={duration}
        startTime={startTime}
        endTime={endTime}
        showTimingMarkers={showTimingMarkers}
        clearRegionsRef={clearRegionsRef}
        setIsTrimmed={setIsTrimmed}
      />
    )}

      {audioFile && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <AudioControls
              isPlaying={isPlaying}
              onPlayPause={handlePlayPause}
              onStop={handleStop}
            />
            <div className="flex gap-2 items-center">
              <button
                onClick={clearSelections}
                className="px-4 py-2 bg-gray-500 text-white rounded cursor-pointer"
              >
                Clear Selection
              </button>
              <button
                onClick={async () => {
                  if (Math.abs(startTime - endTime) > 0.001 && audioFile) {
                    const processedBuffer = await processAudio(
                      audioFile,
                      true,
                      false,
                      volume,
                      false,
                      fadeInDuration,
                      false,
                      fadeOutDuration,
                      startTime,
                      endTime
                    );
                    if (processedBuffer && waveform) {
                      const blob = new Blob([bufferToWav(processedBuffer)], {
                        type: 'audio/wav',
                      });
                      const url = URL.createObjectURL(blob);
                      waveform.load(url);
                    }
                  }
                }}
                className={`px-4 py-2 bg-blue-600 text-white rounded ${
                  Math.abs(startTime - endTime) <= 0.001 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
                disabled={Math.abs(startTime - endTime) <= 0.001}
              >
                Preview Trim
              </button>
              {startTime !== endTime && (
                <span className="text-sm">
                  Selection: {formatTime(startTime)} - {formatTime(endTime)}
                </span>
              )}
            </div>
          </div>
          {/* Fade/volume effects are applied at export time — no live preview to avoid
              blocking the UI or corrupting the waveform state */}
          <EffectPanels
            volume={volume}
            fadeInDuration={fadeInDuration}
            fadeOutDuration={fadeOutDuration}
            bitrate={bitrate}
            onVolumeChange={setVolume}
            onFadeInChange={setFadeInDuration}
            onFadeOutChange={setFadeOutDuration}
            onBitrateChange={setBitrate}
          />
          <Id3TagsPanel
            tags={id3Tags}
            isLoading={isLoadingTags}
            onChange={handleId3Change}
            onRemoveCover={handleRemoveCover}
            onClearAll={handleClearAllTags}
          />
          <ExportPanels
            isProcessing={isProcessing}
            progress={encodeProgress}
            onSave={saveFile}
            onCancel={cancelSave}
          />
        </div>
      )}
    </div>
  );
};

export default AudioEditor;