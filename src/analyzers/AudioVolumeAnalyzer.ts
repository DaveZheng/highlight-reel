import * as ffmpeg from 'fluent-ffmpeg';
import { IAnalyzer, SignalType, AnalyzerConfig, AnalysisSignal } from '../types';
import { promisify } from 'util';
import { exec } from 'child_process';

const execAsync = promisify(exec);

/**
 * Analyzes audio volume to detect loud/exciting moments
 * Higher volume often indicates hype moments, celebrations, or intense action
 */
export class AudioVolumeAnalyzer implements IAnalyzer {
  readonly type = SignalType.AUDIO_VOLUME;
  readonly name = 'Audio Volume Analyzer';

  /**
   * Analyze audio volume levels throughout the video
   */
  async analyze(
    videoPath: string,
    config: AnalyzerConfig,
    onProgress?: (progress: number) => void
  ): Promise<AnalysisSignal[]> {
    if (!config.enabled) {
      return [];
    }

    const windowSize = config.windowSize || 2; // 2 second windows by default

    try {
      // Use ffmpeg volumedetect and astats filters to analyze audio
      const volumeData = await this.extractVolumeData(videoPath, windowSize, onProgress);

      // Normalize and create signals
      const signals = this.createSignalsFromVolumeData(volumeData, config);

      console.log(`Audio Volume: Found ${signals.length} signals from audio analysis`);

      return signals;
    } catch (error) {
      console.error('Error analyzing audio volume:', error);
      throw error;
    }
  }

  /**
   * Validate analyzer configuration
   */
  validateConfig(config: AnalyzerConfig): boolean {
    if (!config.enabled) {
      return true;
    }

    if (config.weight < 0 || config.weight > 1) {
      throw new Error('Weight must be between 0 and 1');
    }

    if (config.windowSize && config.windowSize <= 0) {
      throw new Error('Window size must be positive');
    }

    if (config.threshold && (config.threshold < 0 || config.threshold > 1)) {
      throw new Error('Threshold must be between 0 and 1');
    }

    return true;
  }

  /**
   * Extract volume data from video using ffmpeg
   */
  private async extractVolumeData(
    videoPath: string,
    windowSize: number,
    onProgress?: (progress: number) => void
  ): Promise<Array<{ timestamp: number; volume: number; peak: number }>> {
    return new Promise((resolve, reject) => {
      const volumeData: Array<{ timestamp: number; volume: number; peak: number }> = [];
      let currentTime = 0;

      // Use ffmpeg to analyze audio in segments
      const command = ffmpeg(videoPath)
        .audioFilters([
          `asegment=timestamps=${this.generateTimestamps(windowSize)}`,
          'astats=metadata=1:reset=1',
        ])
        .format('null')
        .output('-');

      let stderr = '';

      command
        .on('stderr', (line: string) => {
          stderr += line + '\n';

          // Parse volume information from stderr
          // ffmpeg outputs stats like: [Parsed_astats_1 @ ...] lavfi.astats.Overall.RMS_level: -23.4
          const rmsMatch = line.match(/lavfi\.astats\.Overall\.RMS_level:\s*([-\d.]+)/);
          const peakMatch = line.match(/lavfi\.astats\.Overall\.Peak_level:\s*([-\d.]+)/);

          if (rmsMatch) {
            const rmsDb = parseFloat(rmsMatch[1]);
            const peakDb = peakMatch ? parseFloat(peakMatch[1]) : rmsDb;

            volumeData.push({
              timestamp: currentTime,
              volume: rmsDb,
              peak: peakDb,
            });

            currentTime += windowSize;

            if (onProgress) {
              // We don't know total duration here, so progress is estimated
              onProgress(Math.min(currentTime / 3600, 0.99)); // Assume max 1 hour
            }
          }
        })
        .on('end', () => {
          if (onProgress) {
            onProgress(1);
          }
          resolve(volumeData);
        })
        .on('error', (err: Error) => {
          console.error('FFmpeg stderr:', stderr);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Generate timestamp string for segmentation
   */
  private generateTimestamps(windowSize: number): string {
    // Generate timestamps for first 2 hours (adjust as needed)
    const timestamps: string[] = [];
    for (let i = windowSize; i < 7200; i += windowSize) {
      timestamps.push(i.toString());
    }
    return timestamps.join('|');
  }

  /**
   * Create signals from raw volume data
   */
  private createSignalsFromVolumeData(
    volumeData: Array<{ timestamp: number; volume: number; peak: number }>,
    config: AnalyzerConfig
  ): AnalysisSignal[] {
    if (volumeData.length === 0) {
      return [];
    }

    // Normalize volume levels (dB to 0-1 scale)
    // Typical range: -60 dB (quiet) to 0 dB (maximum)
    const minDb = -60;
    const maxDb = 0;

    const normalizedVolumes = volumeData.map((d) => ({
      timestamp: d.timestamp,
      normalizedVolume: Math.max(0, Math.min(1, (d.volume - minDb) / (maxDb - minDb))),
      normalizedPeak: Math.max(0, Math.min(1, (d.peak - minDb) / (maxDb - minDb))),
    }));

    // Calculate statistics
    const volumes = normalizedVolumes.map((v) => v.normalizedVolume);
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const stdDev = this.calculateStdDev(volumes, avgVolume);

    // Create signals for loud moments
    const threshold = config.threshold || 0.4;
    const signals: AnalysisSignal[] = [];

    normalizedVolumes.forEach((data) => {
      const zScore = stdDev > 0 ? (data.normalizedVolume - avgVolume) / stdDev : 0;
      const confidence = Math.min(Math.abs(zScore) / 2, 1); // 2 std devs = max confidence

      if (data.normalizedVolume >= threshold || confidence >= 0.5) {
        signals.push({
          type: SignalType.AUDIO_VOLUME,
          timestamp: data.timestamp,
          value: data.normalizedVolume,
          confidence,
          metadata: {
            peak: data.normalizedPeak.toFixed(3),
            zScore: zScore.toFixed(2),
            avgVolume: avgVolume.toFixed(3),
          },
        });
      }
    });

    return signals;
  }

  /**
   * Calculate standard deviation
   */
  private calculateStdDev(values: number[], mean: number): number {
    if (values.length === 0) return 0;

    const squaredDiffs = values.map((v) => Math.pow(v - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(variance);
  }
}
