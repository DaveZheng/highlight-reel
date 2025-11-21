import { useState, useCallback, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export function useFFmpeg() {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const ffmpegRef = useRef<FFmpeg | null>(null);

  const load = useCallback(async () => {
    if (loaded || loading) return;

    setLoading(true);

    try {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;

      // Load FFmpeg core from CDN
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.4/dist/esm';

      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });

      setLoaded(true);
      console.log('FFmpeg loaded successfully');
    } catch (error) {
      console.error('Failed to load FFmpeg:', error);
      throw new Error('Failed to load FFmpeg. Please try refreshing the page.');
    } finally {
      setLoading(false);
    }
  }, [loaded, loading]);

  const extractClip = useCallback(
    async (
      file: File,
      startTime: number,
      endTime: number,
      onProgress?: (progress: number) => void
    ): Promise<Blob> => {
      const ffmpeg = ffmpegRef.current;
      if (!ffmpeg) {
        throw new Error('FFmpeg not loaded');
      }

      const inputName = 'input' + getExtension(file.name);
      const outputName = 'output.mp4';

      try {
        // Write input file
        onProgress?.(0.1);
        await ffmpeg.writeFile(inputName, await fetchFile(file));

        // Set up progress handler
        ffmpeg.on('progress', ({ progress }) => {
          onProgress?.(0.1 + progress * 0.8);
        });

        // Extract clip
        const duration = endTime - startTime;
        await ffmpeg.exec([
          '-ss', startTime.toString(),
          '-i', inputName,
          '-t', duration.toString(),
          '-c:v', 'libx264',
          '-preset', 'fast',
          '-c:a', 'aac',
          '-y',
          outputName,
        ]);

        // Read output file
        onProgress?.(0.95);
        const data = await ffmpeg.readFile(outputName);

        // Cleanup
        await ffmpeg.deleteFile(inputName);
        await ffmpeg.deleteFile(outputName);

        onProgress?.(1);

        return new Blob([data], { type: 'video/mp4' });
      } catch (error) {
        console.error('FFmpeg error:', error);
        throw new Error('Failed to extract clip');
      }
    },
    []
  );

  const getAudioData = useCallback(
    async (
      file: File,
      onProgress?: (progress: number) => void
    ): Promise<Float32Array> => {
      const ffmpeg = ffmpegRef.current;
      if (!ffmpeg) {
        throw new Error('FFmpeg not loaded');
      }

      const inputName = 'input' + getExtension(file.name);
      const outputName = 'audio.pcm';

      try {
        onProgress?.(0.1);
        await ffmpeg.writeFile(inputName, await fetchFile(file));

        // Extract raw audio at low sample rate for analysis
        await ffmpeg.exec([
          '-i', inputName,
          '-vn',
          '-ar', '8000', // Low sample rate for faster processing
          '-ac', '1', // Mono
          '-f', 's16le',
          '-y',
          outputName,
        ]);

        onProgress?.(0.8);
        const data = await ffmpeg.readFile(outputName);

        // Cleanup
        await ffmpeg.deleteFile(inputName);
        await ffmpeg.deleteFile(outputName);

        // Convert to Float32Array
        const int16Array = new Int16Array((data as Uint8Array).buffer);
        const float32Array = new Float32Array(int16Array.length);

        for (let i = 0; i < int16Array.length; i++) {
          float32Array[i] = int16Array[i] / 32768;
        }

        onProgress?.(1);

        return float32Array;
      } catch (error) {
        console.error('Failed to extract audio:', error);
        throw new Error('Failed to extract audio data');
      }
    },
    []
  );

  return {
    loaded,
    loading,
    load,
    extractClip,
    getAudioData,
  };
}

function getExtension(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  return ext ? `.${ext}` : '.mp4';
}
