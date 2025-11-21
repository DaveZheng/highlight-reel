import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { IVideoSource, SourceType, SourceConfig, Comment } from '../types';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Handles Twitch streams and VODs
 * Note: This uses streamlink for downloading. Requires streamlink to be installed.
 */
export class TwitchSource implements IVideoSource {
  readonly type = SourceType.TWITCH_VOD;
  private clientId?: string;
  private clientSecret?: string;
  private accessToken?: string;

  constructor(clientId?: string, clientSecret?: string) {
    this.clientId = clientId || process.env.TWITCH_CLIENT_ID;
    this.clientSecret = clientSecret || process.env.TWITCH_CLIENT_SECRET;
  }

  /**
   * Download Twitch VOD
   */
  async prepare(config: SourceConfig, outputPath: string): Promise<string> {
    if (!config.url) {
      throw new Error('Twitch URL required');
    }

    console.log(`Downloading Twitch VOD: ${config.url}`);

    // Ensure output directory exists
    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
    }

    const outputFile = path.join(outputPath, 'video.mp4');

    try {
      // Check if streamlink is available
      await execAsync('streamlink --version');

      // Download using streamlink
      console.log('Using streamlink to download...');
      await execAsync(`streamlink ${config.url} best -o "${outputFile}"`);

      console.log('Download complete');
      return outputFile;
    } catch (error) {
      // Fallback: provide instructions
      console.error('Error downloading Twitch VOD:', error);
      console.log('\nTo download Twitch VODs, please install streamlink:');
      console.log('  https://streamlink.github.io/install.html');
      console.log('\nOr download manually and use as local file.');
      throw new Error('Streamlink not available. Please install streamlink to download Twitch VODs.');
    }
  }

  /**
   * Get video metadata
   */
  async getMetadata(config: SourceConfig): Promise<{
    duration: number;
    title?: string;
    author?: string;
  }> {
    if (!config.url) {
      throw new Error('Twitch URL required');
    }

    const videoId = this.extractVideoId(config.url);
    if (!videoId) {
      throw new Error('Invalid Twitch URL');
    }

    await this.authenticate();

    try {
      const response = await axios.get(`https://api.twitch.tv/helix/videos`, {
        params: { id: videoId },
        headers: {
          'Client-ID': this.clientId!,
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.data.data || response.data.data.length === 0) {
        throw new Error('Video not found');
      }

      const video = response.data.data[0];

      return {
        duration: this.parseDuration(video.duration),
        title: video.title,
        author: video.user_name,
      };
    } catch (error) {
      console.error('Error fetching Twitch metadata:', error);
      throw error;
    }
  }

  /**
   * Get comments (Twitch chat replay)
   * Note: This would require additional tools like twitch-chat-downloader
   */
  async getComments(config: SourceConfig): Promise<Comment[]> {
    console.warn(
      'Twitch chat replay requires additional tools like twitch-chat-downloader'
    );
    console.log('For now, returning empty comments. Install twitch-chat-downloader for full functionality.');

    // TODO: Integrate with twitch-chat-downloader or similar tool
    // const videoId = this.extractVideoId(config.url || '');
    // Download chat logs and parse them

    return [];
  }

  /**
   * Authenticate with Twitch API
   */
  private async authenticate(): Promise<void> {
    if (this.accessToken) {
      return; // Already authenticated
    }

    if (!this.clientId || !this.clientSecret) {
      throw new Error('Twitch Client ID and Secret required. Set TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET environment variables.');
    }

    try {
      const response = await axios.post('https://id.twitch.tv/oauth2/token', null, {
        params: {
          client_id: this.clientId,
          client_secret: this.clientSecret,
          grant_type: 'client_credentials',
        },
      });

      this.accessToken = response.data.access_token;
    } catch (error) {
      console.error('Error authenticating with Twitch:', error);
      throw error;
    }
  }

  /**
   * Extract video ID from Twitch URL
   */
  private extractVideoId(url: string): string | null {
    const match = url.match(/twitch\.tv\/videos\/(\d+)/);
    return match ? match[1] : null;
  }

  /**
   * Parse Twitch duration format (e.g., "1h23m45s" to seconds)
   */
  private parseDuration(duration: string): number {
    const hours = duration.match(/(\d+)h/);
    const minutes = duration.match(/(\d+)m/);
    const seconds = duration.match(/(\d+)s/);

    let total = 0;
    if (hours) total += parseInt(hours[1]) * 3600;
    if (minutes) total += parseInt(minutes[1]) * 60;
    if (seconds) total += parseInt(seconds[1]);

    return total;
  }
}
