# Frontend - Real-Time Audio Transcriber

Circular audio equalizer with real-time transcription display.

## Features

- Real-time circular frequency visualizer
- Microphone input via Web Audio API
- Live transcription display
- Responsive design (mobile + desktop)

## Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Serve the files using any HTTP server:

   **Python 3:**
   ```bash
   python -m http.server 3000
   ```

   **Node.js:**
   ```bash
   npx http-server -p 3000
   ```

3. Open browser:
   Navigate to `http://localhost:3000`

4. Grant microphone permissions when prompted

## Usage

1. Click "Start Recording" to begin audio visualization
2. Click "Start Transcription" to enable live transcription
3. Speak into your microphone
4. Watch real-time transcription appear

## Requirements

- Modern browser with Web Audio API support
- Microphone access permission
- Backend server running on port 8080

