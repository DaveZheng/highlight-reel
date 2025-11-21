import * as ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';
import { Highlight, ExportOptions } from '../types';

/**
 * Exports highlight clips from source video
 */
export class VideoExporter {
  /**
   * Export highlights as individual clips or compilation
   */
  async export(options: ExportOptions): Promise<string[]> {
    const { inputPath, highlights, outputPath, format, includeTransitions } = options;

    if (highlights.length === 0) {
      throw new Error('No highlights to export');
    }

    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    if (format === 'json') {
      return this.exportJSON(highlights, outputPath);
    }

    if (format === 'compilation') {
      return this.exportCompilation(inputPath, highlights, outputPath, options);
    }

    // Export individual clips
    return this.exportIndividualClips(inputPath, highlights, outputDir, format);
  }

  /**
   * Export highlights as JSON metadata
   */
  private async exportJSON(highlights: Highlight[], outputPath: string): Promise<string[]> {
    const json = JSON.stringify(
      {
        highlights: highlights.map((h) => ({
          startTime: h.startTime,
          endTime: h.endTime,
          duration: h.duration,
          score: h.score,
          reason: h.reason,
        })),
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    );

    fs.writeFileSync(outputPath, json);
    console.log(`Exported highlights metadata to: ${outputPath}`);

    return [outputPath];
  }

  /**
   * Export individual highlight clips
   */
  private async exportIndividualClips(
    inputPath: string,
    highlights: Highlight[],
    outputDir: string,
    format: 'mp4' | 'webm'
  ): Promise<string[]> {
    const outputFiles: string[] = [];

    for (let i = 0; i < highlights.length; i++) {
      const highlight = highlights[i];
      const outputFile = path.join(
        outputDir,
        `highlight_${i + 1}_${highlight.startTime.toFixed(0)}s.${format}`
      );

      console.log(`Exporting highlight ${i + 1}/${highlights.length}...`);

      await this.extractClip(inputPath, highlight, outputFile);

      outputFiles.push(outputFile);
    }

    return outputFiles;
  }

  /**
   * Export all highlights as a single compilation video
   */
  private async exportCompilation(
    inputPath: string,
    highlights: Highlight[],
    outputPath: string,
    options: ExportOptions
  ): Promise<string[]> {
    console.log('Creating highlight compilation...');

    // Create temp directory for clips
    const tempDir = path.join(path.dirname(outputPath), '.temp_clips');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    try {
      // Extract individual clips
      const clipPaths: string[] = [];

      for (let i = 0; i < highlights.length; i++) {
        const highlight = highlights[i];
        const clipPath = path.join(tempDir, `clip_${i}.mp4`);

        await this.extractClip(inputPath, highlight, clipPath);
        clipPaths.push(clipPath);
      }

      // Concatenate clips
      await this.concatenateClips(clipPaths, outputPath, options.includeTransitions);

      console.log(`Compilation created: ${outputPath}`);

      return [outputPath];
    } finally {
      // Clean up temp files
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  }

  /**
   * Extract a single clip from video
   */
  private async extractClip(
    inputPath: string,
    highlight: Highlight,
    outputPath: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(highlight.startTime)
        .setDuration(highlight.duration)
        .output(outputPath)
        .videoCodec('libx264')
        .audioCodec('aac')
        .on('end', () => resolve())
        .on('error', (err) => {
          console.error('Error extracting clip:', err);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Concatenate multiple clips into one video
   */
  private async concatenateClips(
    clipPaths: string[],
    outputPath: string,
    includeTransitions?: boolean
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Create concat file list
      const concatFile = path.join(path.dirname(outputPath), 'concat_list.txt');
      const concatContent = clipPaths.map((p) => `file '${path.basename(p)}'`).join('\n');

      fs.writeFileSync(concatFile, concatContent);

      try {
        const command = ffmpeg()
          .input(concatFile)
          .inputOptions(['-f concat', '-safe 0'])
          .outputOptions(['-c copy'])
          .output(outputPath);

        // If transitions requested, re-encode with fade effects
        if (includeTransitions) {
          command.videoCodec('libx264').audioCodec('aac');
          // Note: Complex fade transitions between clips would require more sophisticated ffmpeg filter chains
        }

        command
          .on('end', () => {
            fs.unlinkSync(concatFile);
            resolve();
          })
          .on('error', (err) => {
            if (fs.existsSync(concatFile)) {
              fs.unlinkSync(concatFile);
            }
            console.error('Error concatenating clips:', err);
            reject(err);
          })
          .run();
      } catch (err) {
        if (fs.existsSync(concatFile)) {
          fs.unlinkSync(concatFile);
        }
        reject(err);
      }
    });
  }
}
