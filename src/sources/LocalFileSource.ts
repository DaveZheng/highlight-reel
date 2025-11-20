import * as fs from 'fs';
import * as path from 'path';
import * as ffmpeg from 'fluent-ffmpeg';
import { IVideoSource, SourceType, SourceConfig, Comment } from '../types';

/**
 * Handles local video files (MP4, WebM, MKV, etc.)
 */
export class LocalFileSource implements IVideoSource {
  readonly type = SourceType.LOCAL_FILE;

  /**
   * Prepare local file (copy or return path)
   */
  async prepare(config: SourceConfig, outputPath: string): Promise<string> {
    if (!config.filePath) {
      throw new Error('File path required for local file source');
    }

    const inputPath = path.resolve(config.filePath);

    // Check if file exists
    if (!fs.existsSync(inputPath)) {
      throw new Error(`File not found: ${inputPath}`);
    }

    // For local files, we can just return the original path
    // No need to copy unless specifically requested
    console.log(`Using local file: ${inputPath}`);

    return inputPath;
  }

  /**
   * Get video metadata using ffprobe
   */
  async getMetadata(config: SourceConfig): Promise<{
    duration: number;
    title?: string;
    author?: string;
  }> {
    if (!config.filePath) {
      throw new Error('File path required');
    }

    const filePath = path.resolve(config.filePath);

    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          console.error('Error reading file metadata:', err);
          reject(err);
          return;
        }

        const duration = metadata.format.duration || 0;
        const title = metadata.format.tags?.title || path.basename(filePath);
        const author = metadata.format.tags?.artist || metadata.format.tags?.author;

        resolve({
          duration,
          title,
          author,
        });
      });
    });
  }

  /**
   * Get comments (not available for local files)
   */
  async getComments(config: SourceConfig): Promise<Comment[]> {
    // Local files don't have comments unless provided separately
    // Could be extended to read from a separate JSON file
    console.log('Comments not available for local files');
    return [];
  }

  /**
   * Check if a file is a supported video format
   */
  static isSupportedFormat(filePath: string): boolean {
    const supportedExtensions = [
      '.mp4',
      '.webm',
      '.mkv',
      '.avi',
      '.mov',
      '.flv',
      '.wmv',
      '.m4v',
    ];

    const ext = path.extname(filePath).toLowerCase();
    return supportedExtensions.includes(ext);
  }
}
