import ytdl from '@distube/ytdl-core';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { IVideoSource, SourceType, SourceConfig, Comment } from '../types';

/**
 * Handles YouTube videos and live streams
 */
export class YouTubeSource implements IVideoSource {
  readonly type = SourceType.YOUTUBE_VIDEO;
  private apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.YOUTUBE_API_KEY;
  }

  /**
   * Download YouTube video
   */
  async prepare(config: SourceConfig, outputPath: string): Promise<string> {
    if (!config.url && !config.videoId) {
      throw new Error('YouTube URL or video ID required');
    }

    const videoUrl = config.url || `https://www.youtube.com/watch?v=${config.videoId}`;

    console.log(`Downloading YouTube video: ${videoUrl}`);

    return new Promise((resolve, reject) => {
      const outputFile = path.join(outputPath, 'video.mp4');

      // Ensure output directory exists
      if (!fs.existsSync(outputPath)) {
        fs.mkdirSync(outputPath, { recursive: true });
      }

      const stream = ytdl(videoUrl, {
        quality: 'highestvideo',
        filter: 'audioandvideo',
      });

      const writeStream = fs.createWriteStream(outputFile);

      stream.pipe(writeStream);

      stream.on('progress', (_, downloaded, total) => {
        const percent = (downloaded / total) * 100;
        if (percent % 10 < 1) {
          console.log(`Download progress: ${percent.toFixed(1)}%`);
        }
      });

      writeStream.on('finish', () => {
        console.log('Download complete');
        resolve(outputFile);
      });

      stream.on('error', (error) => {
        console.error('Download error:', error);
        reject(error);
      });

      writeStream.on('error', (error) => {
        console.error('Write error:', error);
        reject(error);
      });
    });
  }

  /**
   * Get video metadata
   */
  async getMetadata(config: SourceConfig): Promise<{
    duration: number;
    title?: string;
    author?: string;
  }> {
    if (!config.url && !config.videoId) {
      throw new Error('YouTube URL or video ID required');
    }

    const videoUrl = config.url || `https://www.youtube.com/watch?v=${config.videoId}`;

    try {
      const info = await ytdl.getInfo(videoUrl);

      return {
        duration: parseInt(info.videoDetails.lengthSeconds),
        title: info.videoDetails.title,
        author: info.videoDetails.author.name,
      };
    } catch (error) {
      console.error('Error fetching YouTube metadata:', error);
      throw error;
    }
  }

  /**
   * Get comments using YouTube Data API
   */
  async getComments(config: SourceConfig): Promise<Comment[]> {
    if (!this.apiKey) {
      console.warn('YouTube API key not provided, skipping comment retrieval');
      return [];
    }

    const videoId = this.extractVideoId(config.url || config.videoId || '');
    if (!videoId) {
      throw new Error('Invalid YouTube video ID or URL');
    }

    try {
      const comments: Comment[] = [];
      let pageToken: string | undefined;
      let pageCount = 0;
      const maxPages = 10; // Limit to prevent excessive API calls

      do {
        const response = await axios.get(
          'https://www.googleapis.com/youtube/v3/commentThreads',
          {
            params: {
              part: 'snippet',
              videoId: videoId,
              maxResults: 100,
              order: 'time',
              pageToken,
              key: this.apiKey,
            },
          }
        );

        if (response.data.items) {
          for (const item of response.data.items) {
            const snippet = item.snippet.topLevelComment.snippet;
            comments.push({
              timestamp: 0, // YouTube comments don't have timestamps, will be distributed
              text: snippet.textDisplay,
              author: snippet.authorDisplayName,
              platform: 'youtube',
            });
          }
        }

        pageToken = response.data.nextPageToken;
        pageCount++;
      } while (pageToken && pageCount < maxPages);

      console.log(`Retrieved ${comments.length} YouTube comments`);

      // Distribute comments across video duration
      // This is an approximation since YouTube comments don't have timestamps
      const metadata = await this.getMetadata(config);
      return this.distributeComments(comments, metadata.duration);
    } catch (error) {
      console.error('Error fetching YouTube comments:', error);
      return [];
    }
  }

  /**
   * Extract video ID from URL or return ID as-is
   */
  private extractVideoId(urlOrId: string): string | null {
    // If it's already just an ID
    if (urlOrId.match(/^[a-zA-Z0-9_-]{11}$/)) {
      return urlOrId;
    }

    // Extract from various YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
    ];

    for (const pattern of patterns) {
      const match = urlOrId.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return null;
  }

  /**
   * Distribute comments across video duration
   * Since YouTube comments don't have timestamps, we distribute them evenly
   */
  private distributeComments(comments: Comment[], duration: number): Comment[] {
    if (comments.length === 0) {
      return [];
    }

    return comments.map((comment, index) => ({
      ...comment,
      timestamp: (index / comments.length) * duration,
    }));
  }
}
