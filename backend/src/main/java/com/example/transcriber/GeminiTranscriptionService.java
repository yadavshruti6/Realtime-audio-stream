package com.example.transcriber;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;

@Service
public class GeminiTranscriptionService {

    private static final Logger logger = LoggerFactory.getLogger(GeminiTranscriptionService.class);
    
    @Value("${gemini.api.key}")
    private String apiKey;
    
    @Value("${gemini.api.url}")
    private String apiUrl;
    
    private final WebClient webClient;
    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, SessionCallbacks> activeSessions = new ConcurrentHashMap<>();

    public GeminiTranscriptionService() {
        this.webClient = WebClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
        this.objectMapper = new ObjectMapper();
    }

    public void initializeSession(
            String sessionId,
            TranscriptionCallback onTranscription,
            Consumer<Exception> onError) {
        
        activeSessions.put(sessionId, new SessionCallbacks(onTranscription, onError));
        logger.debug("Initialized transcription session: {}", sessionId);
    }

    public void sendAudioChunk(String sessionId, byte[] audioData) {
        SessionCallbacks callbacks = activeSessions.get(sessionId);
        if (callbacks == null) {
            logger.warn("No active session found for: {}", sessionId);
            return;
        }

        sendToGemini(audioData, callbacks.onTranscription, callbacks.onError);
    }

    public void closeSession(String sessionId) {
        activeSessions.remove(sessionId);
        logger.debug("Closed transcription session: {}", sessionId);
    }

    private void sendToGemini(
            byte[] audioData,
            TranscriptionCallback onTranscription,
            Consumer<Exception> onError) {
        
        try {
            String base64Audio = Base64.getEncoder().encodeToString(audioData);
            String requestBody = buildGeminiRequest(base64Audio);
            
            logger.debug("Sending audio chunk to Gemini API: {} bytes", audioData.length);
            
            Flux<String> responseFlux = webClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v1beta/models/gemini-1.5-flash:streamGenerateContent")
                            .queryParam("key", apiKey)
                            .build())
                    .body(BodyInserters.fromValue(requestBody))
                    .retrieve()
                    .bodyToFlux(String.class);
            
            responseFlux.subscribe(
                    response -> parseGeminiResponse(response, onTranscription),
                    error -> {
                        logger.error("Error calling Gemini API", error);
                        onError.accept(new Exception("Gemini API error: " + error.getMessage(), error));
                    },
                    () -> logger.debug("Gemini API stream completed")
            );
            
        } catch (Exception e) {
            logger.error("Error calling Gemini API", e);
            onError.accept(e);
        }
    }

    private String buildGeminiRequest(String base64Audio) {
        try {
            Map<String, Object> request = new HashMap<>();
            Map<String, Object> contents = new HashMap<>();
            Map<String, Object>[] parts = new Map[2];
            
            Map<String, Object> textPart = new HashMap<>();
            textPart.put("text", "Transcribe the following audio to text. Return only the transcribed text without any additional commentary.");
            parts[0] = textPart;
            
            Map<String, Object> audioPart = new HashMap<>();
            Map<String, Object> inlineData = new HashMap<>();
            inlineData.put("mime_type", "audio/pcm");
            inlineData.put("data", base64Audio);
            audioPart.put("inline_data", inlineData);
            parts[1] = audioPart;
            
            contents.put("parts", parts);
            request.put("contents", new Object[]{contents});
            
            return objectMapper.writeValueAsString(request);
            
        } catch (Exception e) {
            logger.error("Error building Gemini request", e);
            return String.format(
                "{\"contents\":[{\"parts\":[{\"text\":\"Transcribe this audio.\"},{\"inline_data\":{\"mime_type\":\"audio/pcm\",\"data\":\"%s\"}}]}]}",
                base64Audio
            );
        }
    }

    private void parseGeminiResponse(String response, TranscriptionCallback onTranscription) {
        try {
            if (response == null || response.isEmpty()) {
                return;
            }
            
            JsonNode rootNode = objectMapper.readTree(response);
            
            if (rootNode.isArray()) {
                for (JsonNode item : rootNode) {
                    extractTranscriptionFromNode(item, onTranscription);
                }
            } else {
                extractTranscriptionFromNode(rootNode, onTranscription);
            }
            
        } catch (Exception e) {
            logger.error("Error parsing Gemini response", e);
            String text = extractTextFromResponseSimple(response);
            if (text != null && !text.trim().isEmpty()) {
                onTranscription.onTranscription(text, false);
            }
        }
    }

    private void extractTranscriptionFromNode(JsonNode node, TranscriptionCallback onTranscription) {
        try {
            JsonNode candidates = node.path("candidates");
            if (candidates.isArray() && candidates.size() > 0) {
                JsonNode firstCandidate = candidates.get(0);
                JsonNode content = firstCandidate.path("content");
                JsonNode parts = content.path("parts");
                
                if (parts.isArray()) {
                    for (JsonNode part : parts) {
                        JsonNode textNode = part.path("text");
                        if (textNode.isTextual()) {
                            String text = textNode.asText();
                            if (text != null && !text.trim().isEmpty()) {
                                JsonNode finishReason = firstCandidate.path("finishReason");
                                boolean isFinal = finishReason.isTextual() && 
                                                !finishReason.asText().equals("STOP");
                                
                                onTranscription.onTranscription(text.trim(), isFinal);
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            logger.error("Error extracting transcription from node", e);
        }
    }

    private String extractTextFromResponseSimple(String response) {
        try {
            int textStart = response.indexOf("\"text\":\"");
            if (textStart == -1) {
                return null;
            }
            
            textStart += 8;
            int textEnd = response.indexOf("\"", textStart);
            if (textEnd == -1) {
                return null;
            }
            
            String text = response.substring(textStart, textEnd);
            return text.replace("\\n", "\n")
                      .replace("\\\"", "\"")
                      .replace("\\r", "\r")
                      .replace("\\t", "\t");
            
        } catch (Exception e) {
            logger.error("Error in simple text extraction", e);
            return null;
        }
    }

    @FunctionalInterface
    public interface TranscriptionCallback {
        void onTranscription(String text, boolean isFinal);
    }

    private static class SessionCallbacks {
        final TranscriptionCallback onTranscription;
        final Consumer<Exception> onError;

        SessionCallbacks(TranscriptionCallback onTranscription, Consumer<Exception> onError) {
            this.onTranscription = onTranscription;
            this.onError = onError;
        }
    }
}
