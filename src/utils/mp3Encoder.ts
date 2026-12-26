interface WorkerRequest {
  left: Float32Array;
  right: Float32Array | null;
  numChannels: number;
  sampleRate: number;
  bitrate: number;
}

type WorkerResponse =
  | { type: 'progress'; progress: number }
  | { type: 'done'; buffer: ArrayBuffer }
  | { type: 'error'; message: string };

export interface EncodeMp3Options {
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

/**
 * Encode an AudioBuffer to an MP3 ArrayBuffer inside a dedicated Web Worker.
 * Supports progress reporting and cancellation via AbortSignal.
 */
export function encodeMp3InWorker(
  audioBuffer: AudioBuffer,
  bitrate: number,
  options: EncodeMp3Options = {}
): Promise<ArrayBuffer> {
  const { onProgress, signal } = options;

  if (signal?.aborted) {
    return Promise.reject(new DOMException('Encoding cancelled', 'AbortError'));
  }

  return new Promise<ArrayBuffer>((resolve, reject) => {
    const worker = new Worker(
      new URL('../workers/mp3Encoder.worker.ts', import.meta.url),
      { type: 'classic' }
    );

    const cleanup = () => {
      signal?.removeEventListener('abort', handleAbort);
      worker.terminate();
    };

    const handleAbort = () => {
      cleanup();
      reject(new DOMException('Encoding cancelled', 'AbortError'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.type === 'progress') {
        onProgress?.(message.progress);
      } else if (message.type === 'done') {
        cleanup();
        resolve(message.buffer);
      } else if (message.type === 'error') {
        cleanup();
        reject(new Error(message.message));
      }
    };

    worker.onerror = (event) => {
      cleanup();
      reject(new Error(event.message || 'MP3 encoder worker failed'));
    };

    const numChannels = audioBuffer.numberOfChannels;
    const left = audioBuffer.getChannelData(0).slice();
    const right = numChannels > 1 ? audioBuffer.getChannelData(1).slice() : null;

    const payload: WorkerRequest = {
      left,
      right,
      numChannels,
      sampleRate: audioBuffer.sampleRate,
      bitrate,
    };

    const transferables: Transferable[] = [left.buffer];
    if (right) {
      transferables.push(right.buffer);
    }

    worker.postMessage(payload, transferables);
  });
}
