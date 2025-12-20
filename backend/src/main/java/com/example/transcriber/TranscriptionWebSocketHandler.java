package com.example.transcriber;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.BinaryWebSocketHandler;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class TranscriptionWebSocketHandler extends BinaryWebSocketHandler {

    private static final Logger logger = LoggerFactory.getLogger(TranscriptionWebSocketHandler.class);
    
    private final GeminiTranscriptionService transcriptionService;
    private final ConcurrentHashMap<String, TranscriptionSession> activeSessions = new ConcurrentHashMap<>();

    public TranscriptionWebSocketHandler(GeminiTranscriptionService transcriptionService) {
        this.transcriptionService = transcriptionService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        logger.info("WebSocket connection established: {}", session.getId());
        
        TranscriptionSession transcriptionSession = new TranscriptionSession(session);
        activeSessions.put(session.getId(), transcriptionSession);
        
        transcriptionService.initializeSession(
            session.getId(),
            (partialText, isFinal) -> {
                try {
                    sendTranscription(session, partialText, isFinal);
                } catch (IOException e) {
                    logger.error("Error sending transcription", e);
                }
            },
            (error) -> {
                logger.error("Transcription error", error);
                try {
                    sendError(session, error.getMessage());
                } catch (IOException e) {
                    logger.error("Error sending error message", e);
                }
            }
        );
    }

    @Override
    protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) throws Exception {
        TranscriptionSession transcriptionSession = activeSessions.get(session.getId());
        if (transcriptionSession == null) {
            logger.warn("No active session found for: {}", session.getId());
            return;
        }

        if (transcriptionSession.isClosed()) {
            return;
        }

        ByteBuffer buffer = message.getPayload();
        byte[] audioData = new byte[buffer.remaining()];
        buffer.get(audioData);

        transcriptionService.sendAudioChunk(session.getId(), audioData);
        
        logger.debug("Received audio chunk: {} bytes from session: {}", audioData.length, session.getId());
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        logger.error("WebSocket transport error for session: {}", session.getId(), exception);
        cleanupSession(session.getId());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        logger.info("WebSocket connection closed: {} with status: {}", session.getId(), status);
        cleanupSession(session.getId());
    }

    private void sendTranscription(WebSocketSession session, String text, boolean isFinal) throws IOException {
        if (session.isOpen()) {
            String message = String.format(
                "{\"type\":\"%s\",\"text\":\"%s\"}",
                isFinal ? "final" : "partial",
                escapeJson(text)
            );
            session.sendMessage(new TextMessage(message));
        }
    }

    private void sendError(WebSocketSession session, String errorMessage) throws IOException {
        if (session.isOpen()) {
            String message = String.format(
                "{\"type\":\"error\",\"message\":\"%s\"}",
                escapeJson(errorMessage)
            );
            session.sendMessage(new TextMessage(message));
        }
    }

    private String escapeJson(String text) {
        return text.replace("\\", "\\\\")
                   .replace("\"", "\\\"")
                   .replace("\n", "\\n")
                   .replace("\r", "\\r")
                   .replace("\t", "\\t");
    }

    private void cleanupSession(String sessionId) {
        TranscriptionSession session = activeSessions.remove(sessionId);
        if (session != null) {
            session.close();
        }
        transcriptionService.closeSession(sessionId);
    }

    private static class TranscriptionSession {
        private final WebSocketSession webSocketSession;
        private volatile boolean closed = false;

        public TranscriptionSession(WebSocketSession webSocketSession) {
            this.webSocketSession = webSocketSession;
        }

        public boolean isClosed() {
            return closed;
        }

        public void close() {
            closed = true;
        }
    }
}
