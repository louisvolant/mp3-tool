// Classic Web Worker that loads the local lamejs bundle and encodes PCM samples
// to MP3 off the main thread so the UI stays responsive on large files.
// Keep this file free of `import`/`export` statements so Vite dev serves it as
// a pure classic worker script without emitting `export {}`.

interface LamejsConstructor {
  new (channels: number, sampleRate: number, bitrate: number): {
    encodeBuffer: (left: Int16Array, right?: Int16Array) => Int8Array;
    flush: () => Int8Array;
  };
}

interface EncoderWorkerRequest {
  left: Float32Array;
  right: Float32Array | null;
  numChannels: number;
  sampleRate: number;
  bitrate: number;
}

type EncoderWorkerResponse =
  | { type: 'progress'; progress: number }
  | { type: 'done'; buffer: ArrayBuffer }
  | { type: 'error'; message: string };

interface EncoderWorkerScope {
  importScripts: (...urls: string[]) => void;
  postMessage: (message: EncoderWorkerResponse, transfer?: Transferable[]) => void;
  onmessage: ((event: MessageEvent<EncoderWorkerRequest>) => void) | null;
  lamejs?: {
    Mp3Encoder: LamejsConstructor;
  };
}

const workerScope = self as unknown as EncoderWorkerScope;

workerScope.importScripts('/lame.min.js');

workerScope.onmessage = (event: MessageEvent<EncoderWorkerRequest>) => {
  try {
    const { left, right, numChannels, sampleRate, bitrate } = event.data;

    if (!workerScope.lamejs?.Mp3Encoder) {
      throw new Error('Mp3Encoder not available in worker');
    }

    const sampleCount = left.length;
    const intSamplesLeft = new Int16Array(sampleCount);
    const sourceRight = numChannels > 1 && right ? right : left;
    const intSamplesRight = numChannels > 1 ? new Int16Array(sampleCount) : intSamplesLeft;

    for (let i = 0; i < sampleCount; i++) {
      intSamplesLeft[i] = Math.max(-32768, Math.min(32767, Math.round(left[i] * 32767)));
      if (numChannels > 1) {
        intSamplesRight[i] = Math.max(-32768, Math.min(32767, Math.round(sourceRight[i] * 32767)));
      }
    }

    const mp3Encoder = new workerScope.lamejs.Mp3Encoder(numChannels, sampleRate, bitrate);
    const chunks: Uint8Array[] = [];
    const blockSize = 1152;
    const totalChunks = Math.ceil(sampleCount / blockSize);
    let lastReportedPercent = -1;

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * blockSize;
      const leftChunk = intSamplesLeft.subarray(start, start + blockSize);
      const mp3buf =
        numChannels === 1
          ? mp3Encoder.encodeBuffer(leftChunk)
          : mp3Encoder.encodeBuffer(leftChunk, intSamplesRight.subarray(start, start + blockSize));

      if (mp3buf.byteLength > 0) {
        chunks.push(new Uint8Array(mp3buf.buffer, mp3buf.byteOffset, mp3buf.byteLength));
      }

      const percent = Math.floor(((chunkIndex + 1) / totalChunks) * 100);
      if (percent > lastReportedPercent) {
        lastReportedPercent = percent;
        workerScope.postMessage({ type: 'progress', progress: percent });
      }
    }

    const ending = mp3Encoder.flush();
    if (ending.byteLength > 0) {
      chunks.push(new Uint8Array(ending.buffer, ending.byteOffset, ending.byteLength));
    }

    let totalLength = 0;
    for (const chunk of chunks) {
      totalLength += chunk.byteLength;
    }

    const merged = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    workerScope.postMessage({ type: 'done', buffer: merged.buffer }, [merged.buffer]);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown encoding error';
    workerScope.postMessage({ type: 'error', message });
  }
};
