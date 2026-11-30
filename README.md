# Real-Time Audio Transcriber

Full-stack application featuring a circular audio equalizer frontend and real-time streaming transcription backend.

## Project Structure

```
realtimeaudiotranscriber/
├── frontend/          # Circular audio equalizer UI
├── backend/           # Spring Boot transcription service
└── README.md          # This file
```

## Quick Start

### Backend

```bash
cd backend
mvn spring-boot:run
```

### Frontend

```bash
cd frontend
python -m http.server 3000
```

Open `http://localhost:3000` in your browser.

## Features

- Real-time circular audio equalizer
- Web Audio API frequency analysis
- Live transcription via Gemini API
- WebSocket bidirectional communication
- Responsive design

## Requirements

- Java 17+
- Maven 3.6+
- Python 3.x or Node.js
- Google Gemini API key

## Documentation

- [Frontend README](frontend/README.md)
- [Backend README](backend/README.md)

---
## Author

Built by **Shruti Yadav** — B.Tech ECE, IIIT Kota (Class of 2027). [GitHub](https://github.com/yadavshruti6) · [LinkedIn](https://www.linkedin.com/in/shruti-yadav-57108a2a3/)


