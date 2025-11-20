#!/usr/bin/env node

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { HighlightReelGenerator } from './services';
import { HighlightConfig, SourceType } from './types';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('highlight-reel')
  .description('Automated highlight reel generator for videos and streams')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate highlights from a video source')
  .option('-i, --input <url|path>', 'Input video URL or file path')
  .option('-t, --type <type>', 'Source type: youtube, twitch, or local', 'youtube')
  .option('-o, --output <path>', 'Output directory', './outputs')
  .option('-f, --format <format>', 'Output format: mp4, webm, json, or compilation', 'mp4')
  .option('-c, --config <path>', 'Configuration file path (JSON)')
  .option('--comments', 'Enable comment velocity analysis', false)
  .option('--audio', 'Enable audio volume analysis', true)
  .option('--motion', 'Enable motion detection', true)
  .option('--comment-weight <weight>', 'Comment velocity weight (0-1)', '0.4')
  .option('--audio-weight <weight>', 'Audio volume weight (0-1)', '0.4')
  .option('--motion-weight <weight>', 'Motion detection weight (0-1)', '0.2')
  .option('--max-highlights <count>', 'Maximum number of highlights', '10')
  .option('--min-duration <seconds>', 'Minimum highlight duration', '5')
  .option('--max-duration <seconds>', 'Maximum highlight duration', '30')
  .option('--min-score <score>', 'Minimum highlight score (0-1)', '0.3')
  .option('--metadata', 'Include metadata JSON file', false)
  .action(async (options) => {
    try {
      let config: HighlightConfig;

      // Load from config file if provided
      if (options.config) {
        const configPath = path.resolve(options.config);
        if (!fs.existsSync(configPath)) {
          console.error(`Config file not found: ${configPath}`);
          process.exit(1);
        }
        config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      } else {
        // Build config from CLI options
        if (!options.input) {
          console.error('Error: --input is required');
          process.exit(1);
        }

        const sourceType = parseSourceType(options.type);

        config = {
          source: {
            type: sourceType,
            ...(sourceType === SourceType.LOCAL_FILE
              ? { filePath: options.input }
              : { url: options.input }),
          },
          analyzers: {
            commentVelocity: {
              enabled: options.comments,
              weight: parseFloat(options.commentWeight),
              threshold: 0.3,
              windowSize: 30,
            },
            audioVolume: {
              enabled: options.audio,
              weight: parseFloat(options.audioWeight),
              threshold: 0.4,
              windowSize: 2,
            },
            motion: {
              enabled: options.motion,
              weight: parseFloat(options.motionWeight),
              threshold: 0.3,
              windowSize: 5,
            },
          },
          detection: {
            minHighlightDuration: parseInt(options.minDuration),
            maxHighlightDuration: parseInt(options.maxDuration),
            minScore: parseFloat(options.minScore),
            maxHighlights: parseInt(options.maxHighlights),
            mergeThreshold: 10,
          },
          output: {
            format: options.format as any,
            directory: options.output,
            includeMetadata: options.metadata,
          },
        };
      }

      // Display configuration
      console.log('\n=== Highlight Reel Generator ===\n');
      console.log('Configuration:');
      console.log(`  Source: ${config.source.type}`);
      console.log(`  Input: ${config.source.url || config.source.filePath}`);
      console.log(`  Output: ${config.output.directory}`);
      console.log(`  Format: ${config.output.format}`);
      console.log('\nAnalyzers:');
      if (config.analyzers.commentVelocity?.enabled) {
        console.log(
          `  ✓ Comment Velocity (weight: ${config.analyzers.commentVelocity.weight})`
        );
      }
      if (config.analyzers.audioVolume?.enabled) {
        console.log(`  ✓ Audio Volume (weight: ${config.analyzers.audioVolume.weight})`);
      }
      if (config.analyzers.motion?.enabled) {
        console.log(`  ✓ Motion Detection (weight: ${config.analyzers.motion.weight})`);
      }
      console.log('');

      // Generate highlights
      const generator = new HighlightReelGenerator();

      const result = await generator.generate(config, (progress) => {
        console.log(`[${progress.stage}] ${progress.message}`);
      });

      // Display results
      console.log('\n=== Results ===\n');
      console.log(`Source: ${result.sourceInfo.title || 'Unknown'}`);
      console.log(`Duration: ${formatDuration(result.sourceInfo.duration)}`);
      console.log(`Signals detected: ${result.signals.length}`);
      console.log(`Highlights found: ${result.highlights.length}`);
      console.log(`Processing time: ${(result.metadata.processingTime / 1000).toFixed(2)}s`);
      console.log('\nHighlights:');

      result.highlights.forEach((highlight, index) => {
        console.log(
          `  ${index + 1}. ${formatTime(highlight.startTime)} - ${formatTime(
            highlight.endTime
          )} (${highlight.duration.toFixed(1)}s) - ${highlight.reason} [score: ${highlight.score.toFixed(3)}]`
        );
      });

      console.log('\n✓ Complete!\n');
    } catch (error: any) {
      console.error('\n✗ Error:', error.message);
      if (process.env.DEBUG) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  });

program
  .command('config')
  .description('Generate a sample configuration file')
  .option('-o, --output <path>', 'Output file path', 'highlight-config.json')
  .action((options) => {
    const sampleConfig: HighlightConfig = {
      source: {
        type: SourceType.YOUTUBE_VIDEO,
        url: 'https://www.youtube.com/watch?v=VIDEO_ID',
      },
      analyzers: {
        commentVelocity: {
          enabled: true,
          weight: 0.4,
          threshold: 0.3,
          windowSize: 30,
        },
        audioVolume: {
          enabled: true,
          weight: 0.4,
          threshold: 0.4,
          windowSize: 2,
        },
        motion: {
          enabled: true,
          weight: 0.2,
          threshold: 0.3,
          windowSize: 5,
        },
      },
      detection: {
        minHighlightDuration: 5,
        maxHighlightDuration: 30,
        minScore: 0.3,
        maxHighlights: 10,
        mergeThreshold: 10,
      },
      output: {
        format: 'mp4',
        directory: './outputs',
        includeMetadata: true,
      },
    };

    fs.writeFileSync(options.output, JSON.stringify(sampleConfig, null, 2));
    console.log(`Sample configuration written to: ${options.output}`);
    console.log('\nEdit the file and run:');
    console.log(`  highlight-reel generate --config ${options.output}`);
  });

program.parse();

/**
 * Parse source type from string
 */
function parseSourceType(type: string): SourceType {
  const normalized = type.toLowerCase();

  if (normalized.includes('youtube') || normalized === 'yt') {
    return SourceType.YOUTUBE_VIDEO;
  }
  if (normalized.includes('twitch')) {
    return SourceType.TWITCH_VOD;
  }
  if (normalized.includes('local') || normalized === 'file') {
    return SourceType.LOCAL_FILE;
  }

  throw new Error(`Unknown source type: ${type}. Use: youtube, twitch, or local`);
}

/**
 * Format duration in seconds to HH:MM:SS
 */
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format time in seconds to MM:SS
 */
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
