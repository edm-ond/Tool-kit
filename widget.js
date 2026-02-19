class ChatApp {
    constructor() {
        this.chatInput = document.getElementById('chatInput');
        this.sendButton = document.getElementById('sendButton');
        this.chatbox = document.getElementById('chatbox');
        this.fileInput = document.getElementById('fileInput');
        this.chatHistory = document.getElementById('chatHistory');
        this.newChatBtn = document.getElementById('newChatBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.clearChatsBtn = document.getElementById('clearChatsBtn');
        this.attachFileBtn = document.getElementById('attachFileBtn');
        this.micBtn = document.getElementById('micBtn');
        this.themeToggle = document.getElementById('themeToggle');

        this.chatSessions = [];
        this.activeSessionId = null;
        this.isStreaming = false;
        this.isRecording = false;
        this.recognition = null;
        this.synth = window.speechSynthesis;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadChatHistory();
        this.loadTheme();
        this.autoResizeTextarea();
        this.initSpeechRecognition();
    }

    initSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';

            this.recognition.onstart = () => {
                this.isRecording = true;
                if (this.micBtn) this.micBtn.classList.add('active-recording');
            };

            this.recognition.onend = () => {
                this.isRecording = false;
                if (this.micBtn) this.micBtn.classList.remove('active-recording');
            };

            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                if (this.chatInput) {
                    this.chatInput.value += transcript;
                    this.autoResizeTextarea();
                }
            };

            this.recognition.onerror = () => {
                this.isRecording = false;
                if (this.micBtn) this.micBtn.classList.remove('active-recording');
            };
        } else if (this.micBtn) {
            this.micBtn.style.display = 'none';
        }
    }

    toggleVoiceInput() {
        if (!this.recognition) return;
        if (this.isRecording) {
            this.recognition.stop();
        } else {
            this.recognition.start();
        }
    }

    setupEventListeners() {
        if (this.sendButton) this.sendButton.addEventListener('click', () => this.sendMessage());

        if (this.chatInput) {
            this.chatInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
            this.chatInput.addEventListener('input', () => this.autoResizeTextarea());
        }

        if (this.newChatBtn) this.newChatBtn.addEventListener('click', () => this.createNewSession());
        if (this.clearChatsBtn) this.clearChatsBtn.addEventListener('click', () => this.clearAllChats());
        if (this.attachFileBtn) this.attachFileBtn.addEventListener('click', () => this.fileInput.click());
        if (this.micBtn) this.micBtn.addEventListener('click', () => this.toggleVoiceInput());

        if (this.chatbox) {
            this.chatbox.addEventListener('click', (e) => this.handleActionClick(e));
        }

        // Only target the close button inside the settings modal or with a specific purpose
        document.querySelectorAll('#settingsModal .close-modal').forEach(btn => {
            btn.onclick = () => {
                const modal = document.getElementById('settingsModal');
                if (modal) modal.style.display = 'none';
            };
        });

        if (this.settingsBtn) {
            this.settingsBtn.onclick = () => document.getElementById('settingsModal').style.display = 'flex';
        }

        if (this.themeToggle) {
            this.themeToggle.addEventListener('change', (e) => {
                this.setTheme(e.target.checked);
            });
        }
    }

    handleActionClick(e) {
        const btn = e.target.closest('.action-btn');
        if (!btn) return;

        const action = btn.dataset.action;
        const msgId = btn.dataset.id;

        switch (action) {
            case 'copy':
                this.copyToClipboard(msgId, btn);
                break;
            case 'tts':
                this.readAloud(btn, msgId);
                break;
            case 'like':
                this.toggleReaction(btn, 'like');
                break;
            case 'dislike':
                this.toggleReaction(btn, 'dislike');
                break;
            case 'regenerate':
                this.sendMessage(true);
                break;
        }
    }

    setTheme(isDark) {
        // Disabled - platform uses light theme only
        // Don't apply dark-theme class to body
        localStorage.setItem('chatTheme', 'light'); // Always save as light
    }

    loadTheme() {
        // Disabled - platform uses light theme only
        // Always use light theme
        if (this.themeToggle) this.themeToggle.checked = false;
    }


    autoResizeTextarea() {
        if (!this.chatInput) return;
        this.chatInput.style.height = 'auto';
        this.chatInput.style.height = Math.min(this.chatInput.scrollHeight, 200) + 'px';
    }

    createNewSession() {
        const id = Date.now().toString();
        const session = { id, title: 'New Conversation', messages: [] };
        this.chatSessions.push(session);
        this.activeSessionId = id;
        this.renderChat();
        this.updateHistoryUI();
        this.saveChatHistory();
    }

    async sendMessage(regenerate = false) {
        let text;
        const session = this.chatSessions.find(s => s.id === this.activeSessionId);
        if (!session) return;

        if (regenerate) {
            const userMessages = session.messages.filter(m => m.role === 'user');
            if (userMessages.length === 0) return;
            text = userMessages[userMessages.length - 1].content;
            if (session.messages[session.messages.length - 1].role === 'assistant') {
                session.messages.pop();
            }
        } else {
            text = this.chatInput.value.trim();
            if (!text || this.isStreaming) return;
            this.chatInput.value = '';
            this.autoResizeTextarea();
            this.addMessageToSession('user', text);
        }

        this.renderChat();
        this.isStreaming = true;
        this.showTypingIndicator();

        try {
            const response = await fetch('https://backend.buildpicoapps.com/aero/run/llm-api?pk=v1-Z0FBQUFBQm5HUEtMSjJkakVjcF9IQ0M0VFhRQ0FmSnNDSHNYTlJSblE0UXo1Q3RBcjFPcl9YYy1OZUhteDZWekxHdWRLM1M1alNZTkJMWEhNOWd4S1NPSDBTWC12M0U2UGc9PQ==', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: text })
            });

            const data = await response.json();
            this.removeTypingIndicator();

            if (data.status === 'success') {
                await this.typeEffect('assistant', data.text);
            } else {
                this.addMessageToSession('assistant', 'Sorry, I encountered an error.');
                this.renderChat();
            }
        } catch (e) {
            this.removeTypingIndicator();
            this.addMessageToSession('assistant', 'Connection error. Please try again.');
            this.renderChat();
        } finally {
            this.isStreaming = false;
            this.saveChatHistory();
        }
    }

    addMessageToSession(role, content) {
        const session = this.chatSessions.find(s => s.id === this.activeSessionId);
        if (session) {
            const id = 'msg-' + Date.now() + Math.random().toString(36).substr(2, 5);
            session.messages.push({ role, content, id });
            if (session.messages.length === 1) {
                session.title = content.substring(0, 24) + (content.length > 24 ? '...' : '');
                this.updateHistoryUI();
            }
        }
    }

    parseMarkdown(text) {
        let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
            const codeId = 'code-' + Math.random().toString(36).substr(2, 9);
            return `<div class="code-block-container">
                <div class="code-header">
                    <span>${lang || 'text'}</span>
                    <button class="copy-code-btn" onclick="chatApp.copyCode('${codeId}')">
                        <i class="far fa-copy"></i> Copy code
                    </button>
                </div>
                <pre><code id="${codeId}" class="language-${lang || 'text'}">${code.trim()}</code></pre>
            </div>`;
        });
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        html = html.replace(/\n/g, '<br>');
        return html;
    }

    getActionButtonsHtml(id) {
        return `
            <div class="message-actions-row">
                <button class="action-btn" data-action="tts" data-id="${id}" title="Read Aloud">
                    <i class="fas fa-volume-up"></i>
                </button>
                <button class="action-btn" data-action="copy" data-id="${id}" title="Copy">
                    <i class="far fa-copy"></i>
                </button>
                <button class="action-btn" data-action="like" data-id="${id}" title="Like">
                    <i class="far fa-thumbs-up"></i>
                </button>
                <button class="action-btn" data-action="dislike" data-id="${id}" title="Dislike">
                    <i class="far fa-thumbs-down"></i>
                </button>
                <button class="action-btn" data-action="regenerate" data-id="${id}" title="Regenerate">
                    <i class="fas fa-sync-alt"></i>
                </button>
            </div>
        `;
    }

    renderChat() {
        const session = this.chatSessions.find(s => s.id === this.activeSessionId);
        if (!session) return;

        this.chatbox.innerHTML = '';
        if (session.messages.length === 0) {
            this.chatbox.innerHTML = `<div class="welcome-screen"><h1 class="welcome-title">Hi, I'm Sunnie!</h1><p class="welcome-subtitle">Your personal mental health ally.</p></div>`;
            return;
        }

        session.messages.forEach(msg => {
            const group = this.createMessageElement(msg.role, msg.content, msg.id);
            this.chatbox.appendChild(group);
        });

        if (window.hljs) {
            document.querySelectorAll('pre code').forEach(hljs.highlightElement);
        }
        this.chatbox.scrollTop = this.chatbox.scrollHeight;
    }

    createMessageElement(role, content, id) {
        const group = document.createElement('div');
        group.className = `message-group ${role}`;
        let actionsHtml = (role === 'assistant') ? this.getActionButtonsHtml(id) : '';
        group.innerHTML = `
            <div class="message-wrapper">
                <div class="message-content" id="content-${id}">${this.parseMarkdown(content)}</div>
                ${actionsHtml}
            </div>
        `;
        return group;
    }

    async copyToClipboard(id, btn) {
        const text = this.getMessageContentById(id);
        try {
            await navigator.clipboard.writeText(text);
            const icon = btn.querySelector('i');
            const originalClass = icon.className;
            icon.className = 'fas fa-check';
            setTimeout(() => icon.className = originalClass, 2000);
        } catch (err) { console.error(err); }
    }

    copyCode(codeId) {
        const code = document.getElementById(codeId).textContent;
        navigator.clipboard.writeText(code);
    }

    getMessageContentById(id) {
        const session = this.chatSessions.find(s => s.id === this.activeSessionId);
        if (!session) return '';
        const msg = session.messages.find(m => m.id === id);
        return msg ? msg.content : '';
    }

    readAloud(btn, id) {
        if (this.synth.speaking) {
            this.synth.cancel();
            btn.classList.remove('active');
            return;
        }
        const text = this.getMessageContentById(id);
        const utter = new SpeechSynthesisUtterance(text);
        utter.onend = () => btn.classList.remove('active');
        btn.classList.add('active');
        this.synth.speak(utter);
    }

    toggleReaction(btn, type) {
        btn.classList.toggle('active');
        const icon = btn.querySelector('i');
        const parent = btn.closest('.message-actions-row');

        if (type === 'like') {
            icon.className = btn.classList.contains('active') ? 'fas fa-thumbs-up' : 'far fa-thumbs-up';
            const dislikeBtn = parent.querySelector('[data-action="dislike"]');
            if (dislikeBtn.classList.contains('active')) {
                dislikeBtn.classList.remove('active');
                dislikeBtn.querySelector('i').className = 'far fa-thumbs-down';
            }
        } else {
            icon.className = btn.classList.contains('active') ? 'fas fa-thumbs-down' : 'far fa-thumbs-down';
            const likeBtn = parent.querySelector('[data-action="like"]');
            if (likeBtn.classList.contains('active')) {
                likeBtn.classList.remove('active');
                likeBtn.querySelector('i').className = 'far fa-thumbs-up';
            }
        }
    }

    async typeEffect(role, content) {
        const tempId = 'temp-' + Date.now();
        const group = document.createElement('div');
        group.className = `message-group ${role}`;

        const wrapper = document.createElement('div');
        wrapper.className = 'message-wrapper';

        const bubble = document.createElement('div');
        bubble.className = 'message-content';
        bubble.id = `content-${tempId}`;

        wrapper.appendChild(bubble);
        group.appendChild(wrapper);
        this.chatbox.appendChild(group);

        const characters = Array.from(content);
        let currentRaw = '';
        for (let i = 0; i < characters.length; i++) {
            currentRaw += characters[i];
            bubble.textContent = currentRaw;
            this.chatbox.scrollTop = this.chatbox.scrollHeight;
            await new Promise(r => setTimeout(r, characters[i] === ' ' ? 20 : 10));
        }

        // Finalize with real ID and markdown
        const realId = 'msg-' + Date.now() + Math.random().toString(36).substr(2, 5);
        bubble.id = `content-${realId}`;
        bubble.innerHTML = this.parseMarkdown(content);

        if (role === 'assistant') {
            const actions = document.createElement('div');
            actions.innerHTML = this.getActionButtonsHtml(realId);
            wrapper.appendChild(actions.firstElementChild);
        }

        this.addMessageWithId(role, content, realId);
        if (window.hljs) {
            document.querySelectorAll('pre code').forEach(hljs.highlightElement);
        }
    }

    addMessageWithId(role, content, id) {
        const session = this.chatSessions.find(s => s.id === this.activeSessionId);
        if (session) {
            session.messages.push({ role, content, id });
            if (session.messages.length === 1) {
                session.title = content.substring(0, 24) + (content.length > 24 ? '...' : '');
                this.updateHistoryUI();
            }
        }
    }

    showTypingIndicator() {
        const indicator = document.createElement('div');
        indicator.id = 'typing-indicator';
        indicator.className = 'message-group assistant';
        indicator.innerHTML = `
            <div class="message-wrapper">
                <div class="message-content">
                    <div class="typing-indicator">
                        <div class="dot"></div><div class="dot"></div><div class="dot"></div>
                    </div>
                </div>
            </div>
        `;
        this.chatbox.appendChild(indicator);
        this.chatbox.scrollTop = this.chatbox.scrollHeight;
    }

    removeTypingIndicator() {
        const ind = document.getElementById('typing-indicator');
        if (ind) ind.remove();
    }

    updateHistoryUI() {
        if (!this.chatHistory) return;
        this.chatHistory.innerHTML = '';
        [...this.chatSessions].reverse().forEach(s => {
            const item = document.createElement('div');
            item.className = `chat-history-item ${s.id === this.activeSessionId ? 'active' : ''}`;
            item.textContent = s.title;
            item.onclick = () => {
                this.activeSessionId = s.id;
                this.renderChat();
                this.updateHistoryUI();
            };
            this.chatHistory.appendChild(item);
        });
    }

    saveChatHistory() {
        localStorage.setItem('minimalChatHistory', JSON.stringify(this.chatSessions));
    }

    loadChatHistory() {
        const data = localStorage.getItem('minimalChatHistory');
        if (data) {
            try {
                this.chatSessions = JSON.parse(data);
                if (this.chatSessions.length > 0) {
                    this.activeSessionId = this.chatSessions[this.chatSessions.length - 1].id;
                    this.renderChat();
                    this.updateHistoryUI();
                } else {
                    this.createNewSession();
                }
            } catch (e) {
                this.createNewSession();
            }
        } else {
            this.createNewSession();
        }
    }

    clearAllChats() {
        this.chatSessions = [];
        this.activeSessionId = null;
        this.saveChatHistory();
        this.createNewSession();
    }
    async askAI(prompt) {
        if (!prompt) return;

        // Open widget if closed
        const widget = document.getElementById('aiChatWidget');
        if (widget && !widget.classList.contains('open')) {
            toggleAI();
        }

        // Add user message to session
        this.addMessageToSession('user', prompt);
        this.renderChat();

        // Trigger AI response
        this.isStreaming = true;
        this.showTypingIndicator();

        try {
            const response = await fetch('https://backend.buildpicoapps.com/aero/run/llm-api?pk=v1-Z0FBQUFBQm5HUEtMSjJkakVjcF9IQ0M0VFhRQ0FmSnNDSHNYTlJSblE0UXo1Q3RBcjFPcl9YYy1OZUhteDZWekxHdWRLM1M1alNZTkJMWEhNOWd4S1NPSDBTWC12M0U2UGc9PQ==', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: prompt })
            });

            const data = await response.json();
            this.removeTypingIndicator();

            if (data.status === 'success') {
                await this.typeEffect('assistant', data.text);
            } else {
                this.addMessageToSession('assistant', 'Sorry, I encountered an error.');
                this.renderChat();
            }
        } catch (e) {
            this.removeTypingIndicator();
            this.addMessageToSession('assistant', 'Connection error. Please try again.');
            this.renderChat();
        } finally {
            this.isStreaming = false;
            this.saveChatHistory();
        }
    }
}

window.chatApp = new ChatApp();
document.addEventListener('DOMContentLoaded', () => { });

// Toggle AI Widget Function
function toggleAI() {
    const widget = document.getElementById('aiChatWidget');
    if (widget) {
        widget.classList.toggle('open');
        widget.classList.toggle('active'); // Harmonize with script.js
    }
}

// Sidebar Toggle Functions for global reliability
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sidebar.classList.toggle('collapsed');

    // Save state if appProfile and dbOps are available (from script.js)
    if (window.appProfile) {
        window.appProfile.sidebarCollapsed = sidebar.classList.contains('collapsed');
        if (window.dbOps && window.dbOps.saveProfile) {
            window.dbOps.saveProfile(window.appProfile);
        }
    }
}

function toggleMenu() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sidebar.classList.toggle('menu-open');
}

// Make functions globally available
window.toggleSidebar = toggleSidebar;
window.toggleMenu = toggleMenu;
window.toggleAI = toggleAI;

