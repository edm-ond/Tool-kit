import { dbOps } from './firebase-manager.js';

class ChatApp {
    constructor() {
        this.chatbox = document.getElementById('chatbox');
        this.chatInput = document.getElementById('chatInput');
        this.sendButton = document.getElementById('sendButton');
        this.widget = document.getElementById('aiChatWidget');
        this.persona = window.appProfile?.aiPersona || 'Empathetic Guide';
        this.init();
    }

    init() {
        if (this.sendButton) {
            this.sendButton.onclick = () => this.sendMessage();
        }
        if (this.chatInput) {
            this.chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessage();
            });
        }

        // Auto-welcome message if empty
        if (this.chatbox && this.chatbox.children.length === 0) {
            setTimeout(() => {
                this.appendMessage('bot', "Hey there! I'm Sunnie, your personal mental health ally. Everything feeling okay today, or just need a friendly ear to listen?");
            }, 800);
        }
    }

    async sendMessage() {
        const text = this.chatInput.value.trim();
        if (!text) return;

        this.appendMessage('user', text);
        this.chatInput.value = '';

        // Show typing indicator
        const typingId = this.showTyping();

        try {
            // Save to Firebase if possible
            const userId = dbOps.getUid();
            await dbOps.add(`users/${userId}/chat`, {
                text,
                sender: 'user',
                timestamp: Date.now()
            });

            // Simulate/Generate AI Response
            setTimeout(async () => {
                this.hideTyping(typingId);
                const response = this.generateAIResponse(text);
                this.appendMessage('bot', response);

                await dbOps.add(`users/${userId}/chat`, {
                    text: response,
                    sender: 'bot',
                    timestamp: Date.now()
                });
            }, 1000);

        } catch (error) {
            console.error("Chat Error:", error);
            this.hideTyping(typingId);
            this.appendMessage('bot', "I'm having a little trouble connecting right now, but I'm still here to listen.");
        }
    }

    appendMessage(sender, text) {
        if (!this.chatbox) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;
        msgDiv.innerHTML = `<div class="msg-content">${text}</div>`;
        this.chatbox.appendChild(msgDiv);
        this.chatbox.scrollTop = this.chatbox.scrollHeight;
    }

    showTyping() {
        if (!this.chatbox) return;
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message typing';
        typingDiv.id = 'typing-' + Date.now();
        typingDiv.innerHTML = '<div class="msg-content">...</div>';
        this.chatbox.appendChild(typingDiv);
        this.chatbox.scrollTop = this.chatbox.scrollHeight;
        return typingDiv.id;
    }

    hideTyping(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    generateAIResponse(text) {
        const lower = text.toLowerCase();

        if (lower.includes('stress') || lower.includes('anxious') || lower.includes('overwhelmed')) {
            return "I hear you. Everything feels like a lot sometimes, doesn't it? Honestly, the Breathing Tool helps me clear my head when things get racing. Want to give it a quick try?";
        }

        if (lower.includes('sad') || lower.includes('depressed') || lower.includes('unhappy') || lower.includes('lonely')) {
            return "I'm really sorry you're going through this right now. Please know you don't have to carry it all alone. Sometimes just getting it out in the Journal helps—I'm here to listen if you want to share more here, too.";
        }

        if (lower.includes('help') || lower.includes('what can you do') || lower.includes('features')) {
            return "I'm here to vibe check with you, guide you through some relaxation exercises, or just listen while you vent. Whatever you need to feel a bit more like yourself today.";
        }

        if (lower.includes('game') || lower.includes('bored')) {
            return "A little distraction can be a total lifesaver. Maybe check out Zen Flow? It's super chill and helps me hit the reset button.";
        }

        if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
            return "Hey! I'm so glad you dropped by. How's your day been going so far?";
        }

        return "I appreciate you sharing that with me. I'm right here if you want to talk more about it or if there's anything else on your mind.";
    }
}

// Global functions for script.js
export function initAIEventListeners() {
    console.log("Initializing AI Event Listeners...");

    window.toggleAI = () => {
        const widget = document.getElementById('aiChatWidget');
        if (widget) {
            widget.classList.toggle('active');
        }
    };

    // Auto-init ChatApp if elements are present
    if (document.getElementById('chatbox')) {
        window.chatApp = new ChatApp();
    }
}

export function loadAiPersona() {
    const persona = window.appProfile?.aiPersona || 'Empathetic Guide';
    console.log(`AI Persona loaded: ${persona}`);
}

export async function saveAiPersona(persona) {
    if (window.appProfile) {
        window.appProfile.aiPersona = persona;
        await dbOps.saveProfile(window.appProfile);
        console.log(`AI Persona saved: ${persona}`);
    }
}

// Expose to window for HTML onclicks
window.saveAiPersona = saveAiPersona;

// Expose to window for script.js (even if loaded as module)
window.initAIEventListeners = initAIEventListeners;
window.loadAiPersona = loadAiPersona;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    initAIEventListeners();
    loadAiPersona();
});
