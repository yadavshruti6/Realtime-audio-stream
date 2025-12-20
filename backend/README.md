# Backend - Real-Time Audio Transcriber

Spring Boot backend for real-time audio streaming and transcription.

## Prerequisites

- Java 17 or higher
- Maven 3.6+
- Google Gemini API key

## Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Configure Gemini API key in `src/main/resources/application.yml`:
   ```yaml
   gemini:
     api:
       key: YOUR_API_KEY_HERE
   ```

3. Build the project:
   ```bash
   mvn clean install
   ```

4. Run the backend:
   ```bash
   mvn spring-boot:run
   ```

## Server Configuration

- **Port:** 8080
- **WebSocket Endpoint:** `ws://localhost:8080/ws/transcribe`

## API Configuration

Get your Gemini API key from: https://ai.google.dev/

Set it in `application.yml` or as environment variable:
```bash
export GEMINI_API_KEY=your-api-key-here
```

