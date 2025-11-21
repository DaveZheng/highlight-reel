# Highlight Reel Generator

Automatically generate highlight reels from YouTube videos, Twitch streams, and local video files using AI-powered analysis of comments, audio volume, and motion.

## Features

- **Multiple Input Sources**
  - YouTube videos and live streams
  - Twitch VODs and streams
  - Local video files (MP4, WebM, MKV, etc.)

- **Intelligent Analysis**
  - **Comment Velocity**: Detects spikes in comment activity indicating exciting moments
  - **Audio Volume**: Identifies loud moments that often signal hype or intense action
  - **Motion Detection**: Recognizes high-activity scenes with significant movement

- **Flexible Configuration**
  - Combine analyzers with custom weights
  - Adjust thresholds and detection parameters
  - Configure output format and quality

- **Multiple Output Formats**
  - Individual highlight clips
  - Combined compilation video
  - JSON metadata with timestamps and scores

## Installation

### Prerequisites

- **Node.js** (v16 or higher)
- **FFmpeg** (required for video processing)
  ```bash
  # macOS
  brew install ffmpeg

  # Ubuntu/Debian
  sudo apt-get install ffmpeg

  # Windows
  # Download from https://ffmpeg.org/download.html
  ```

- **Streamlink** (optional, for Twitch downloads)
  ```bash
  # macOS
  brew install streamlink

  # Ubuntu/Debian
  sudo apt-get install streamlink

  # Windows
  pip install streamlink
  ```

### Install Package

```bash
# Clone repository
git clone https://github.com/yourusername/highlight-reel.git
cd highlight-reel

# Install dependencies
npm install

# Build
npm run build

# Optional: Link for global CLI usage
npm link
```

## Quick Start

### 1. Set Up Environment Variables

Copy `.env.example` to `.env` and add your API keys:

```bash
cp .env.example .env
```

Edit `.env`:
```
YOUTUBE_API_KEY=your_youtube_api_key_here
TWITCH_CLIENT_ID=your_twitch_client_id_here
TWITCH_CLIENT_SECRET=your_twitch_client_secret_here
```

**Note**: API keys are optional but required for comment analysis on YouTube.

### 2. Generate Highlights

#### From YouTube Video

```bash
highlight-reel generate \
  --input "https://www.youtube.com/watch?v=VIDEO_ID" \
  --type youtube \
  --audio \
  --motion \
  --output ./outputs
```

#### From Local Video File

```bash
highlight-reel generate \
  --input /path/to/video.mp4 \
  --type local \
  --audio \
  --motion \
  --format compilation
```

#### Using Configuration File

```bash
# Generate sample config
highlight-reel config -o my-config.json

# Edit my-config.json, then run:
highlight-reel generate --config my-config.json
```

## Usage

### CLI Options

```
highlight-reel generate [options]

Options:
  -i, --input <url|path>           Input video URL or file path
  -t, --type <type>                Source type: youtube, twitch, or local (default: "youtube")
  -o, --output <path>              Output directory (default: "./outputs")
  -f, --format <format>            Output format: mp4, webm, json, or compilation (default: "mp4")
  -c, --config <path>              Configuration file path (JSON)
  --comments                       Enable comment velocity analysis
  --audio                          Enable audio volume analysis (default: true)
  --motion                         Enable motion detection (default: true)
  --comment-weight <weight>        Comment velocity weight 0-1 (default: "0.4")
  --audio-weight <weight>          Audio volume weight 0-1 (default: "0.4")
  --motion-weight <weight>         Motion detection weight 0-1 (default: "0.2")
  --max-highlights <count>         Maximum number of highlights (default: "10")
  --min-duration <seconds>         Minimum highlight duration (default: "5")
  --max-duration <seconds>         Maximum highlight duration (default: "30")
  --min-score <score>              Minimum highlight score 0-1 (default: "0.3")
  --metadata                       Include metadata JSON file
  -h, --help                       Display help
```

### Configuration File Format

See `examples/` directory for sample configurations.

```json
{
  "source": {
    "type": "youtube_video",
    "url": "https://www.youtube.com/watch?v=VIDEO_ID"
  },
  "analyzers": {
    "commentVelocity": {
      "enabled": true,
      "weight": 0.4,
      "threshold": 0.3,
      "windowSize": 30
    },
    "audioVolume": {
      "enabled": true,
      "weight": 0.4,
      "threshold": 0.4,
      "windowSize": 2
    },
    "motion": {
      "enabled": true,
      "weight": 0.2,
      "threshold": 0.3,
      "windowSize": 5
    }
  },
  "detection": {
    "minHighlightDuration": 5,
    "maxHighlightDuration": 30,
    "minScore": 0.3,
    "maxHighlights": 10,
    "mergeThreshold": 10
  },
  "output": {
    "format": "mp4",
    "directory": "./outputs",
    "includeMetadata": true
  }
}
```

## Analyzers

### Comment Velocity Analyzer

Analyzes comment frequency over time to detect spikes that indicate exciting moments.

**Best for**: YouTube videos with active comment sections, live streams

**Configuration**:
- `weight`: Importance of this analyzer (0-1)
- `windowSize`: Time window in seconds for grouping comments (default: 30)
- `threshold`: Minimum normalized velocity to consider (0-1)

### Audio Volume Analyzer

Detects loud moments in the audio track that often correlate with hype or intense action.

**Best for**: Commentated videos, gaming streams, sports

**Configuration**:
- `weight`: Importance of this analyzer (0-1)
- `windowSize`: Analysis window in seconds (default: 2)
- `threshold`: Minimum normalized volume to consider (0-1)

### Motion Detector

Identifies scene changes and high-motion segments using video analysis.

**Best for**: Action-heavy content, gameplay, sports

**Configuration**:
- `weight`: Importance of this analyzer (0-1)
- `windowSize`: Time window for aggregating motion signals (default: 5)
- `threshold`: Minimum motion intensity to consider (0-1)

## Programmatic Usage

You can also use the highlight reel generator as a library:

```typescript
import { HighlightReelGenerator, SourceType } from 'highlight-reel';

const generator = new HighlightReelGenerator();

const config = {
  source: {
    type: SourceType.YOUTUBE_VIDEO,
    url: 'https://www.youtube.com/watch?v=VIDEO_ID',
  },
  analyzers: {
    audioVolume: {
      enabled: true,
      weight: 0.6,
      threshold: 0.4,
    },
    motion: {
      enabled: true,
      weight: 0.4,
      threshold: 0.3,
    },
  },
  detection: {
    minHighlightDuration: 5,
    maxHighlightDuration: 30,
    minScore: 0.3,
    maxHighlights: 10,
  },
  output: {
    format: 'mp4',
    directory: './outputs',
  },
};

const result = await generator.generate(config, (progress) => {
  console.log(`[${progress.stage}] ${progress.message}`);
});

console.log(`Generated ${result.highlights.length} highlights`);
```

## How It Works

1. **Video Preparation**: Downloads or prepares the video source
2. **Metadata Collection**: Gathers video information and comments (if available)
3. **Analysis**: Runs enabled analyzers to generate signals
   - Comment velocity analysis
   - Audio volume detection
   - Motion/scene change detection
4. **Highlight Detection**: Combines signals using weighted scoring
5. **Export**: Generates output files (clips or compilation)

### Signal Combination

Each analyzer produces signals with:
- `value`: Normalized intensity (0-1)
- `confidence`: How confident the analyzer is (0-1)
- `timestamp`: When in the video this signal occurs

Signals are combined using: `score = value × confidence × weight`

The detection engine finds peaks in the combined scores and creates highlights around them.

## Examples

### Gaming Stream Highlights

Focus on audio and motion, ignore comments:

```bash
highlight-reel generate \
  --input "https://www.youtube.com/watch?v=GAMING_VIDEO" \
  --audio --audio-weight 0.6 \
  --motion --motion-weight 0.4 \
  --format compilation \
  --max-highlights 8
```

### YouTube Video with Active Comments

Balance all three analyzers:

```bash
highlight-reel generate \
  --input "https://www.youtube.com/watch?v=POPULAR_VIDEO" \
  --comments --comment-weight 0.4 \
  --audio --audio-weight 0.3 \
  --motion --motion-weight 0.3 \
  --max-highlights 10
```

### Local Sports Video

Audio-focused with some motion:

```bash
highlight-reel generate \
  --input /path/to/game.mp4 \
  --type local \
  --audio --audio-weight 0.7 \
  --motion --motion-weight 0.3 \
  --min-duration 10 \
  --max-duration 45
```

## Troubleshooting

### FFmpeg Not Found

Make sure FFmpeg is installed and in your PATH:

```bash
ffmpeg -version
```

### YouTube Download Fails

This can happen with age-restricted or private videos. Make sure:
- Video is publicly accessible
- URL is correct
- You're not rate-limited

### No Comments Retrieved

Comment analysis requires a YouTube API key. Set `YOUTUBE_API_KEY` in your `.env` file.

Get an API key: https://console.cloud.google.com/apis/credentials

### Twitch Downloads Fail

Twitch downloads require streamlink. Install it:

```bash
# macOS
brew install streamlink

# Ubuntu/Debian
sudo apt-get install streamlink
```

## Development

### Build

```bash
npm run build
```

### Run Tests

```bash
npm test
```

### Lint and Format

```bash
npm run lint
npm run format
```

### Development Mode

```bash
npm run dev -- generate --input /path/to/video.mp4 --type local
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Built with [FFmpeg](https://ffmpeg.org/)
- YouTube integration via [@distube/ytdl-core](https://github.com/distubejs/ytdl-core)
- CLI powered by [Commander.js](https://github.com/tj/commander.js)

## Roadmap

- [ ] Real-time stream processing
- [ ] Additional analyzers (face detection, object recognition)
- [ ] Web UI for configuration and preview
- [ ] Cloud deployment options
- [ ] More video sources (Facebook, Instagram, etc.)
- [ ] Machine learning-based highlight detection
- [ ] Custom transition effects for compilations
