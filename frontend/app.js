class AudioTranscriber {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.dataArray = null;
        this.bufferLength = 0;
        
        this.stream = null;
        
        this.canvas = document.getElementById('equalizerCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.animationFrameId = null;
        
        this.ws = null;
        this.isRecording = false;
        this.isTranscribing = false;
        
        this.audioProcessor = null;
        this.sampleRate = 16000;
        
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.transcribeBtn = document.getElementById('transcribeBtn');
        this.statusEl = document.getElementById('status');
        this.volumeEl = document.getElementById('volume');
        this.transcriptionEl = document.getElementById('transcription');
        this.errorEl = document.getElementById('error');
        
        this.setupCanvas();
        this.setupEventListeners();
    }
    
    setupCanvas() {
        const resizeCanvas = () => {
            const container = this.canvas.parentElement;
            const size = Math.min(container.clientWidth, container.clientHeight);
            this.canvas.width = size;
            this.canvas.height = size;
        };
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }
    
    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.startRecording());
        this.stopBtn.addEventListener('click', () => this.stopRecording());
        this.transcribeBtn.addEventListener('click', () => this.toggleTranscription());
    }
    
    async startRecording() {
        try {
            this.hideError();
            
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    sampleRate: this.sampleRate,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
                sampleRate: this.sampleRate
            });
            
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;
            this.analyser.smoothingTimeConstant = 0.8;
            
            this.bufferLength = this.analyser.frequencyBinCount;
            this.dataArray = new Uint8Array(this.bufferLength);
            
            this.microphone = this.audioContext.createMediaStreamSource(this.stream);
            
            this.microphone.connect(this.analyser);
            
            this.setupAudioProcessor();
            
            this.startVisualization();
            
            this.isRecording = true;
            this.startBtn.disabled = true;
            this.stopBtn.disabled = false;
            this.transcribeBtn.disabled = false;
            this.statusEl.textContent = 'Recording';
            this.statusEl.style.color = '#e74c3c';
            
        } catch (error) {
            this.showError(`Microphone access denied: ${error.message}`);
            console.error('Error accessing microphone:', error);
        }
    }
    
    setupAudioProcessor() {
        const bufferSize = 4096;
        
        this.audioProcessor = this.audioContext.createScriptProcessor(bufferSize, 1, 1);
        
        this.audioProcessor.onaudioprocess = (event) => {
            if (!this.isRecording) return;
            
            const inputData = event.inputBuffer.getChannelData(0);
            
            if (this.isTranscribing && this.ws && this.ws.readyState === WebSocket.OPEN) {
                const int16Array = this.floatTo16BitPCM(inputData);
                
                this.ws.send(int16Array.buffer);
            }
        };
        
        this.microphone.connect(this.audioProcessor);
        this.audioProcessor.connect(this.audioContext.destination);
    }
    
    floatTo16BitPCM(float32Array) {
        const int16Array = new Int16Array(float32Array.length);
        for (let i = 0; i < float32Array.length; i++) {
            const s = Math.max(-1, Math.min(1, float32Array[i]));
            int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        return int16Array;
    }
    
    startVisualization() {
        const draw = () => {
            if (!this.isRecording) return;
            
            this.animationFrameId = requestAnimationFrame(draw);
            this.drawCircularEqualizer();
        };
        
        draw();
    }
    
    drawCircularEqualizer() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2 - 40;
        
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.analyser.getByteFrequencyData(this.dataArray);
        
        let sum = 0;
        for (let i = 0; i < this.bufferLength; i++) {
            sum += this.dataArray[i];
        }
        const averageVolume = (sum / this.bufferLength / 255) * 100;
        this.volumeEl.textContent = `Volume: ${Math.round(averageVolume)}%`;
        
        const numBars = 64;
        const angleStep = (Math.PI * 2) / numBars;
        
        const bandSize = Math.floor(this.bufferLength / numBars);
        
        for (let i = 0; i < numBars; i++) {
            let bandSum = 0;
            const startIdx = i * bandSize;
            const endIdx = Math.min(startIdx + bandSize, this.bufferLength);
            
            for (let j = startIdx; j < endIdx; j++) {
                bandSum += this.dataArray[j];
            }
            
            const amplitude = bandSum / (endIdx - startIdx) / 255;
            
            const angle = i * angleStep - Math.PI / 2;
            
            const barWidth = 3;
            const minBarLength = 10;
            const maxBarLength = radius * 0.6;
            const barLength = minBarLength + (amplitude * maxBarLength);
            
            const startRadius = radius * 0.3;
            const endRadius = startRadius + barLength;
            
            const x1 = centerX + Math.cos(angle) * startRadius;
            const y1 = centerY + Math.sin(angle) * startRadius;
            const x2 = centerX + Math.cos(angle) * endRadius;
            const y2 = centerY + Math.sin(angle) * endRadius;
            
            const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
            const hue = (amplitude * 120 + 180) % 360;
            gradient.addColorStop(0, `hsla(${hue}, 70%, 60%, 0.8)`);
            gradient.addColorStop(1, `hsla(${hue}, 90%, 50%, 1)`);
            
            ctx.strokeStyle = gradient;
            ctx.lineWidth = barWidth;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.25, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(102, 126, 234, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.3, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    stopRecording() {
        this.isRecording = false;
        
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        
        if (this.audioProcessor) {
            this.audioProcessor.disconnect();
            this.audioProcessor = null;
        }
        
        if (this.microphone) {
            this.microphone.disconnect();
            this.microphone = null;
        }
        
        if (this.analyser) {
            this.analyser.disconnect();
            this.analyser = null;
        }
        
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        
        if (this.audioContext) {
            this.audioContext.close().catch(console.error);
            this.audioContext = null;
        }
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.startBtn.disabled = false;
        this.stopBtn.disabled = true;
        this.transcribeBtn.disabled = true;
        this.isTranscribing = false;
        this.statusEl.textContent = 'Ready';
        this.statusEl.style.color = '#667eea';
        this.volumeEl.textContent = 'Volume: 0%';
        this.transcriptionEl.innerHTML = '<p class="placeholder">Transcription will appear here...</p>';
    }
    
    toggleTranscription() {
        if (this.isTranscribing) {
            this.stopTranscription();
        } else {
            this.startTranscription();
        }
    }
    
    startTranscription() {
        if (!this.isRecording) {
            this.showError('Please start recording first');
            return;
        }
        
        try {
            const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            // WebSocket endpoint is configurable so the frontend works when the
            // backend is not on localhost:8080 (e.g. a deployed backend).
            // Priority: 1) `?ws=<full ws/wss URL>` query param
            //          2) `window.TRANSCRIBER_WS_URL` global (set in index.html
            //             or a config script before app.js loads)
            //          3) default: same-protocol localhost:8080 (unchanged
            //             local-dev behaviour).
            const wsParam = new URLSearchParams(window.location.search).get('ws');
            const wsUrl = wsParam
                || window.TRANSCRIBER_WS_URL
                || `${wsProtocol}//localhost:8080/ws/transcribe`;
            
            this.ws = new WebSocket(wsUrl);
            
            this.ws.onopen = () => {
                console.log('WebSocket connected');
                this.isTranscribing = true;
                this.transcribeBtn.textContent = 'Stop Transcription';
                this.transcribeBtn.classList.remove('btn-success');
                this.transcribeBtn.classList.add('btn-secondary');
                this.statusEl.textContent = 'Recording & Transcribing';
                this.hideError();
            };
            
            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    
                    if (data.type === 'partial') {
                        this.displayPartialTranscription(data.text);
                    } else if (data.type === 'final') {
                        this.displayFinalTranscription(data.text);
                    } else if (data.type === 'error') {
                        this.showError(`Transcription error: ${data.message}`);
                    }
                } catch (error) {
                    console.error('Error parsing WebSocket message:', error);
                }
            };
            
            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.showError('Connection error. Please ensure backend is running.');
            };
            
            this.ws.onclose = () => {
                console.log('WebSocket disconnected');
                if (this.isTranscribing) {
                    setTimeout(() => {
                        if (this.isRecording && !this.ws) {
                            this.startTranscription();
                        }
                    }, 2000);
                }
            };
            
        } catch (error) {
            this.showError(`Failed to start transcription: ${error.message}`);
            console.error('Error starting transcription:', error);
        }
    }
    
    stopTranscription() {
        this.isTranscribing = false;
        
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        
        this.transcribeBtn.textContent = 'Start Transcription';
        this.transcribeBtn.classList.remove('btn-secondary');
        this.transcribeBtn.classList.add('btn-success');
        
        if (this.isRecording) {
            this.statusEl.textContent = 'Recording';
        }
    }
    
    displayPartialTranscription(text) {
        const existingPartial = this.transcriptionEl.querySelector('.partial');
        if (existingPartial) {
            existingPartial.remove();
        }
        
        if (text && text.trim()) {
            const p = document.createElement('p');
            p.className = 'partial';
            p.textContent = text;
            this.transcriptionEl.appendChild(p);
            
            this.transcriptionEl.scrollTop = this.transcriptionEl.scrollHeight;
        }
    }
    
    displayFinalTranscription(text) {
        const existingPartial = this.transcriptionEl.querySelector('.partial');
        if (existingPartial) {
            existingPartial.remove();
        }
        
        if (text && text.trim()) {
            const p = document.createElement('p');
            p.className = 'final';
            p.textContent = text;
            this.transcriptionEl.appendChild(p);
            
            this.transcriptionEl.scrollTop = this.transcriptionEl.scrollHeight;
        }
    }
    
    showError(message) {
        this.errorEl.textContent = message;
        this.errorEl.style.display = 'block';
    }
    
    hideError() {
        this.errorEl.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new AudioTranscriber();
});
