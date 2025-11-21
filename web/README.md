# Highlight Reel Generator - Web App

A browser-based video highlight detector that runs entirely client-side using FFmpeg.wasm.

## Features

- **Multiple Source Types**: Support for YouTube, Twitch, and local video files
- **In-Browser Processing**: All video analysis runs in your browser using FFmpeg.wasm
- **Motion Detection**: Detects high-activity scenes automatically
- **Visual Timeline**: See detected highlights on an interactive timeline
- **Download Clips**: Extract and download individual highlight clips

## Live Demo

Visit: https://[username].github.io/highlight-reel/

## Local Development

```bash
cd web
npm install
npm run dev
```

## Building for Production

```bash
npm run build
```

## How It Works

1. **Upload or Load Video**: Select a local video file or provide a direct video URL
2. **Configure Settings**: Adjust detection weights and thresholds
3. **Analyze**: The app analyzes motion patterns and scene changes
4. **Preview**: Click highlights to preview them in the player
5. **Download**: Export individual clips or all highlights

## Technical Details

- Built with React + TypeScript + Vite
- Uses FFmpeg.wasm for video processing in the browser
- Motion detection via canvas pixel difference analysis
- No server required - everything runs client-side

## Browser Requirements

- Modern browser with SharedArrayBuffer support
- Chrome, Firefox, or Edge recommended
- Safari has limited support due to WASM threading restrictions

## Limitations

- YouTube/Twitch URLs cannot be loaded directly due to CORS restrictions
- Large videos may be slow to process
- Audio analysis requires the video file (not URL)

## Deployment

The app automatically deploys to GitHub Pages on push to main branch.
