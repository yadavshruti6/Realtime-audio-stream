# Complete Setup Guide

This guide provides detailed instructions for setting up and running the Real-Time Audio Transcriber application.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Backend Setup](#backend-setup)
3. [Frontend Setup](#frontend-setup)
4. [Running the Application](#running-the-application)
5. [Troubleshooting](#troubleshooting)
6. [Architecture Decisions](#architecture-decisions)

---

## Prerequisites

### Required Software

1. **Java Development Kit (JDK) 17 or higher**
   - Download from: https://adoptium.net/
   - Verify installation:
     ```bash
     java -version
     ```
   - Should show version 17 or higher

2. **Apache Maven 3.6 or higher**
   - Download from: https://maven.apache.org/download.cgi
   - Verify installation:
     ```bash
     mvn -version
     ```
   - Should show version 3.6 or higher

3. **Python 3.x OR Node.js** (for serving frontend)
   - Python: Usually pre-installed on Mac/Linux
   - Node.js: Download from https://nodejs.org/
   - Verify:
     ```bash
     python --version
     # OR
     node --version
     ```

4. **Google Gemini API Key**
   - Sign up at: https://ai.google.dev/
   - Create a new API key
   - Keep it secure - you'll need it for backend configuration

5. **Modern Web Browser**
   - Chrome, Firefox, Edge, or Safari (latest versions)
   - Must support:
     - Web Audio API
     - WebSocket API
     - MediaStream API (microphone access)

---

## Backend Setup

### Step 1: Navigate to Backend Directory

```bash
cd backend
```

### Step 2: Configure Gemini API Key

**Option A: Set the GEMINI_API_KEY environment variable (Recommended for development)**

1. The backend reads the key from the `GEMINI_API_KEY` environment variable — see `backend/src/main/resources/application.yml`, which uses `${GEMINI_API_KEY:YOUR_API_KEY_HERE}`. Do not paste a real key into the config file:
   ```bash
   export GEMINI_API_KEY=your-actual-api-key-here   # Linux/macOS
   setx GEMINI_API_KEY "your-actual-api-key-here"   # Windows (new terminal needed)
   ```

**Option B: Use Environment Variable (Recommended for production)**

**Windows PowerShell:**
```powershell
$env:GEMINI_API_KEY="your-actual-api-key-here"
```

**Windows CMD:**
```cmd
set GEMINI_API_KEY=your-actual-api-key-here
```

**Linux/Mac:**
```bash
export GEMINI_API_KEY=your-actual-api-key-here
```

### Step 3: Build the Project

```bash
mvn clean install
```

This will:
- Download all Maven dependencies
- Compile Java source files
- Run tests (if any)
- Package the application

**Expected output:**
```
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------
```

### Step 4: Run the Backend

```bash
mvn spring-boot:run
```

**Expected output:**
```
  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
( ( )\___ | '_ | '_| | '_ \/ _` | \ \ \ \
 \\/  ___)| |_)| | | | | || (_| |  ) ) ) )
  '  |____| .__|_| |_|_| |_\__, | / / / /
 =========|_|==============|___/=/_/_/_/
 :: Spring Boot ::        (v3.2.0)

... (various Spring Boot startup messages)

Started AudioTranscriberApplication in X.XXX seconds
```

**Backend is now running on:** `http://localhost:8080`
**WebSocket endpoint:** `ws://localhost:8080/ws/transcribe`

**Keep this terminal window open** - the backend must remain running.

---

## Frontend Setup

### Step 1: Open a New Terminal

Keep the backend running in the first terminal, open a new terminal window.

### Step 2: Navigate to Frontend Directory

```bash
cd frontend
```

### Step 3: Start HTTP Server

Choose one of the following options:

**Option 1: Python 3 (Recommended)**
```bash
python -m http.server 3000
```

**Option 2: Python 2**
```bash
python -m SimpleHTTPServer 3000
```

**Option 3: Node.js (http-server)**
```bash
npx http-server -p 3000
```

**Option 4: VS Code Live Server**
- Install "Live Server" extension in VS Code
- Right-click on `index.html`
- Select "Open with Live Server"

**Expected output:**
```
Serving HTTP on 0.0.0.0 port 3000 (http://0.0.0.0:3000/) ...
```

**Frontend is now running on:** `http://localhost:3000`

---

## Running the Application

### Step 1: Open Browser

Navigate to: `http://localhost:3000`

### Step 2: Grant Microphone Permission

- Browser will prompt: "Allow [site] to use your microphone?"
- Click **"Allow"** or **"Allow access"**
- This is required for audio input

**If permission is denied:**
- Chrome: Click the lock icon in address bar → Site settings → Microphone → Allow
- Firefox: Click the lock icon → Permissions → Microphone → Allow
- Safari: Safari → Preferences → Websites → Microphone → Allow

### Step 3: Start Recording

1. Click the **"Start Recording"** button
2. The circular equalizer should start visualizing audio frequencies
3. Volume indicator will show current audio level
4. Speak, sing, or play music to see the visualization react

### Step 4: Enable Transcription

1. Click the **"Start Transcription"** button
2. Speak clearly into your microphone
3. Watch real-time transcription appear:
   - **Blue text** = Partial transcription (still processing)
   - **Black text** = Final transcription (confirmed)

### Step 5: Stop

- Click **"Stop Transcription"** to stop transcription only
- Click **"Stop Recording"** to stop everything

---

## Troubleshooting

### Backend Issues

**Problem: Port 8080 already in use**
```
Error: Port 8080 is already in use
```
**Solution:**
- Find and stop the process using port 8080:
  ```bash
  # Windows
  netstat -ano | findstr :8080
  taskkill /PID <PID> /F
  
  # Linux/Mac
  lsof -ti:8080 | xargs kill
  ```
- Or change port in `application.yml`:
  ```yaml
  server:
    port: 8081
  ```

**Problem: Maven build fails**
```
[ERROR] Failed to execute goal ...
```
**Solution:**
- Check internet connection (Maven needs to download dependencies)
- Verify Java version: `java -version` (must be 17+)
- Try: `mvn clean install -U` (force update dependencies)

**Problem: Gemini API errors**
```
Error calling Gemini API: 401 Unauthorized
```
**Solution:**
- Verify the `GEMINI_API_KEY` environment variable is set correctly (the backend reads it via `${GEMINI_API_KEY}` in `backend/src/main/resources/application.yml`)
- Check API key is active at https://ai.google.dev/
- Ensure API key has proper permissions

**Problem: WebSocket connection fails**
```
WebSocket connection error
```
**Solution:**
- Ensure backend is running on port 8080
- Check firewall isn't blocking WebSocket connections
- Verify CORS settings in `WebSocketConfig.java`

### Frontend Issues

**Problem: Microphone not working**
```
Microphone access denied
```
**Solution:**
- Check browser permissions (see Step 2 above)
- Ensure microphone is connected and working
- Try a different browser
- Check system microphone permissions (Windows Settings → Privacy → Microphone)

**Problem: Circular equalizer not animating**
```
No visualization appears
```
**Solution:**
- Ensure microphone permission is granted
- Check browser console for errors (F12 → Console)
- Verify Web Audio API is supported (modern browsers only)
- Try speaking louder or closer to microphone

**Problem: No transcription appearing**
```
Transcription area stays empty
```
**Solution:**
- Verify backend is running
- Check WebSocket connection (browser console)
- Verify Gemini API key is configured correctly
- Check backend logs for errors
- Ensure you're speaking clearly and loudly enough

**Problem: CORS errors**
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution:**
- Backend includes CORS configuration for localhost:3000
- If using a different port, update `CorsConfig.java`
- Ensure frontend is served from `http://localhost:3000`

### General Issues

**Problem: High CPU usage**
- This is normal during active recording/transcription
- Close other applications if needed
- Reduce browser tabs

**Problem: Audio lag or delay**
- Check system audio drivers are up to date
- Close other audio applications
- Reduce browser extensions

**Problem: Transcription accuracy is poor**
- Speak clearly and at moderate pace
- Reduce background noise
- Ensure microphone quality is good
- Check internet connection (API calls require internet)

---

## Architecture Decisions

### Why WebSocket?

**Chosen:** WebSocket for bidirectional real-time communication

**Reasons:**
- **Bidirectional:** Audio flows client → server, transcriptions flow server → client
- **Low Latency:** No HTTP overhead for each message
- **Persistent Connection:** Efficient for continuous streaming
- **Real-time:** Supports instant message delivery

**Alternatives Considered:**
- **SSE (Server-Sent Events):** Only server → client, not suitable for audio upload
- **HTTP Polling:** High latency, inefficient for real-time
- **WebFlux:** More complex, WebSocket is simpler for this use case

### Why Canvas?

**Chosen:** HTML5 Canvas for visualization

**Reasons:**
- **Performance:** Direct pixel manipulation, optimized for 60 FPS
- **Flexibility:** Full control over rendering
- **Low Memory:** Efficient for frequent redraws
- **Real-time:** No DOM manipulation overhead

**Alternatives Considered:**
- **SVG:** Higher memory usage, slower for frequent updates
- **CSS Animations:** Limited control, not suitable for data-driven visualization

### Why Gemini API?

**Chosen:** Google Gemini API for speech-to-text

**Reasons:**
- **Requirement:** Assignment specifically requested Gemini API
- **Advanced AI:** State-of-the-art transcription quality
- **Streaming Support:** Supports partial transcription responses

**Note:** For production, Google Cloud Speech-to-Text API might be more suitable for real-time streaming, but Gemini API meets the assignment requirements.

### Why Spring Boot?

**Chosen:** Spring Boot framework

**Reasons:**
- **Requirement:** Assignment specified Spring Boot
- **Mature Framework:** Well-established, extensive documentation
- **WebSocket Support:** Built-in WebSocket support
- **Reactive:** Supports non-blocking reactive streams
- **Production Ready:** Used in enterprise applications

---

## Performance Considerations

### Frontend Optimization

- **60 FPS Visualization:** Uses `requestAnimationFrame` for smooth animation
- **Efficient Audio Processing:** Minimal buffering, direct stream processing
- **Responsive Design:** Optimized for mobile and desktop

### Backend Optimization

- **Non-blocking I/O:** All operations are asynchronous
- **Efficient Buffering:** Small audio chunks, minimal memory usage
- **Connection Pooling:** Reuses HTTP connections for API calls
- **Error Recovery:** Automatic reconnection logic

### Network Optimization

- **Small Chunks:** Audio sent in 4KB chunks for low latency
- **Binary Protocol:** Efficient WebSocket binary messages
- **Compression:** Consider enabling WebSocket compression for production

---

## Security Considerations

### API Key Security

- **Never commit API keys to version control**
- Use environment variables in production
- Rotate API keys regularly
- Use least-privilege API key permissions

### WebSocket Security

- **CORS Configuration:** Restricted to localhost:3000
- **Origin Validation:** Backend validates WebSocket origins
- **Input Validation:** All audio data is validated before processing

### Production Recommendations

- Use HTTPS/WSS in production
- Implement authentication/authorization
- Rate limiting for API calls
- Monitoring and logging
- Error tracking (e.g., Sentry)

---

## Next Steps

### For Development

1. Add unit tests for backend services
2. Add integration tests for WebSocket handlers
3. Implement error recovery improvements
4. Add logging and monitoring

### For Production

1. Deploy backend to cloud (AWS, GCP, Azure)
2. Use CDN for frontend static files
3. Implement authentication
4. Add rate limiting
5. Set up monitoring and alerts
6. Configure SSL/TLS certificates

---

## Support

If you encounter issues not covered in this guide:

1. Check browser console (F12) for errors
2. Check backend logs for detailed error messages
3. Verify all prerequisites are installed correctly
4. Ensure API key is valid and has proper permissions
5. Check network connectivity (API calls require internet)

---

**Last Updated:** December 2024
