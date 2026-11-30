# Real-Time Audio Transcriber

Full-stack application featuring a circular audio equalizer frontend and real-time streaming transcription backend.

## Status

**Not running yet — blocked on a Gemini API key.** The code is in place (WebSocket streaming + equalizer UI), but the app needs a Google Gemini API key to transcribe anything, and the backend has not been compiled/verified end-to-end on a direct internet connection. There is no live deployment.

## What it does

- **Real-time circular audio equalizer** — Web Audio API frequency analysis, rendered as a circular visualizer
- **Live transcription via Gemini API** — audio is streamed to the backend and transcribed as it arrives
- **WebSocket bidirectional communication** — audio frames up, transcription results down
- Responsive design

## Project structure

```text
realtimeaudiotranscriber/
├── frontend/          # Circular audio equalizer UI
├── backend/           # Java backend transcription service
└── README.md          # This file
```

## Quick start

### Backend

```bash
cd backend
mvn spring-boot:run
```

The backend needs a Gemini API key — set it in the backend configuration (see `backend/README.md`) before starting, or transcription will fail.

### Frontend

```bash
cd frontend
python -m http.server 3000
```

Open `http://localhost:3000` in your browser.

The frontend connects to the backend WebSocket — the WebSocket URL is configurable in `frontend/app.js` (default `localhost:8080`).

## Tech stack

- **Backend:** Java 17+, Maven, WebSocket
- **Frontend:** HTML / CSS / JavaScript, Web Audio API
- **Transcription:** Google Gemini API (API key required)

## Requirements

- Java 17+
- Maven 3.6+
- Python 3.x or Node.js (to serve the frontend)
- Google Gemini API key

## Known limitations

- **Needs a Gemini API key to run** — transcription does not work without one.
- The backend build (`mvn compile`) has not been verified end-to-end on a direct internet connection.
- No test suite and no deployment.

## Documentation

- [Frontend README](frontend/README.md)
- [Backend README](backend/README.md)

---

## Author

Built by **Shruti Yadav** — B.Tech ECE, IIIT Kota (Class of 2027). [GitHub](https://github.com/yadavshruti6) · [LinkedIn](https://www.linkedin.com/in/shruti-yadav-57108a2a3/)
