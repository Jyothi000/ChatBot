/********************************
   PROFESSIONAL CHAT APPLICATION
   Enhanced with Modern Features
********************************/

// =========================
// ELEMENT REFERENCES & STATE
// =========================
const chatBox = document.getElementById("chatBox");
const input = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const micBtn = document.getElementById("micBtn");
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const themeToggle = document.getElementById("themeToggle");

// Application State
let isTyping = false;
let isVoiceEnabled = false;
let conversationHistory = [];
let messageCount = 0;

// =========================
// INITIALIZATION
// =========================
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    setupVoiceRecognition();
    loadConversationHistory();
    addWelcomeMessage();
    updateStats();
    setupAutoResize();
    setupKeyboardShortcuts();
}

// =========================
// EVENT LISTENERS
// =========================
function setupEventListeners() {
    // Message input events
    input.addEventListener("keydown", handleKeyPress);
    input.addEventListener("input", handleInputChange);
    
    // Button events
    sendBtn.addEventListener("click", sendMessage);
    micBtn.addEventListener("click", toggleVoiceMode);
    
    // Mobile menu
    if (menuToggle) {
        menuToggle.addEventListener("click", toggleSidebar);
    }
    
    // Theme toggle
    if (themeToggle) {
        themeToggle.addEventListener("click", toggleTheme);
    }
    
    // Navigation items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', handleNavigation);
    });
    
    // Window events
    window.addEventListener('resize', handleResize);
    window.addEventListener('beforeunload', saveConversationHistory);
}

// =========================
// MESSAGE HANDLING
// =========================
function handleKeyPress(e) {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

function handleInputChange() {
    // Auto-resize textarea
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    
    // Update send button state
    sendBtn.disabled = !input.value.trim();
}

function sendMessage() {
    const message = input.value.trim();
    
    if (!message || isTyping) return;
    
    // Add user message
    addMessage(message, "user");
    conversationHistory.push({ type: 'user', text: message, timestamp: new Date() });
    
    // Clear input
    input.value = '';
    input.style.height = 'auto';
    sendBtn.disabled = true;
    
    // Show typing indicator
    const typingIndicator = showTypingIndicator();
    
    // Send to backend
    sendToBackend(message, typingIndicator);
    
    // Update message count
    messageCount++;
    updateStats();
}

function sendToBackend(message, typingIndicator) {
    isTyping = true;
    
    fetch("http://localhost:5005/webhooks/rest/webhook", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            sender: "user",
            message: message,
        }),
    })
    .then(handleResponse)
    .then(data => processBotResponse(data, typingIndicator))
    .catch(error => handleError(error, typingIndicator))
    .finally(() => {
        isTyping = false;
    });
}

function handleResponse(response) {
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
}

function processBotResponse(data, typingIndicator) {
    // Remove typing indicator
    typingIndicator.remove();
    
    if (!data || data.length === 0) {
        addMessage("I didn't understand that. Could you please rephrase your question?", "bot");
        return;
    }
    
    // Process each response
    data.forEach((response, index) => {
        setTimeout(() => {
            if (response.text) {
                addMessage(response.text, "bot");
                conversationHistory.push({ 
                    type: 'bot', 
                    text: response.text, 
                    timestamp: new Date() 
                });
            }
            
            // Handle other response types (images, buttons, etc.)
            if (response.image) {
                addImageMessage(response.image);
            }
            
            if (response.buttons) {
                addButtonMessage(response.buttons);
            }
        }, index * 500); // Stagger multiple responses
    });
    
    // Save conversation
    saveConversationHistory();
}

function handleError(error, typingIndicator) {
    console.error('Chat error:', error);
    typingIndicator.remove();
    
    let errorMessage = "Sorry, I'm having trouble connecting. Please try again.";
    
    if (error.message.includes('Failed to fetch')) {
        errorMessage = "Network error. Please check your connection and try again.";
    } else if (error.message.includes('500')) {
        errorMessage = "Server error. Please try again in a moment.";
    }
    
    addMessage(errorMessage, "bot");
    showNotification(errorMessage, 'error');
}

// =========================
// MESSAGE DISPLAY
// =========================
function addMessage(text, type) {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${type}`;
    
    const messageContent = document.createElement("div");
    messageContent.className = "message-content";
    messageContent.textContent = text;
    
    const messageTime = document.createElement("div");
    messageTime.className = "message-time";
    messageTime.textContent = formatTime(new Date());
    
    messageDiv.appendChild(messageContent);
    messageDiv.appendChild(messageTime);
    
    chatBox.appendChild(messageDiv);
    scrollToBottom();
    
    // Add animation
    messageDiv.style.opacity = '0';
    messageDiv.style.transform = 'translateY(10px)';
    setTimeout(() => {
        messageDiv.style.transition = 'all 0.3s ease';
        messageDiv.style.opacity = '1';
        messageDiv.style.transform = 'translateY(0)';
    }, 10);
}

function showTypingIndicator() {
    const typingDiv = document.createElement("div");
    typingDiv.className = "message-typing";
    
    const typingContent = document.createElement("div");
    typingContent.className = "typing-indicator";
    
    for (let i = 0; i < 3; i++) {
        const dot = document.createElement("div");
        dot.className = "typing-dot";
        typingContent.appendChild(dot);
    }
    
    typingDiv.appendChild(typingContent);
    chatBox.appendChild(typingDiv);
    scrollToBottom();
    
    return typingDiv;
}

function addImageMessage(imageUrl) {
    const messageDiv = document.createElement("div");
    messageDiv.className = "message bot";
    
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "Anatomy visualization";
    img.style.maxWidth = "100%";
    img.style.borderRadius = "8px";
    img.style.marginTop = "8px";
    
    messageDiv.appendChild(img);
    chatBox.appendChild(messageDiv);
    scrollToBottom();
}

function addButtonMessage(buttons) {
    const messageDiv = document.createElement("div");
    messageDiv.className = "message bot";
    
    const buttonContainer = document.createElement("div");
    buttonContainer.style.display = "flex";
    buttonContainer.style.flexWrap = "wrap";
    buttonContainer.style.gap = "8px";
    buttonContainer.style.marginTop = "8px";
    
    buttons.forEach(buttonText => {
        const button = document.createElement("button");
        button.textContent = buttonText;
        button.className = "suggestion-chip";
        button.onclick = () => useSuggestion(buttonText);
        buttonContainer.appendChild(button);
    });
    
    messageDiv.appendChild(buttonContainer);
    chatBox.appendChild(messageDiv);
    scrollToBottom();
}

function addWelcomeMessage() {
    const welcomeMessages = [
        "Hello! I'm MediBot, your professional anatomy assistant.",
        "I can help you understand human anatomy, medical procedures, and provide 3D visualizations.",
        "What would you like to explore today?"
    ];
    
    welcomeMessages.forEach((message, index) => {
        setTimeout(() => {
            addMessage(message, "bot");
        }, index * 1000);
    });
}

// =========================
// VOICE FEATURES
// =========================
function setupVoiceRecognition() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        console.log('Speech recognition not supported');
        micBtn.style.display = 'none';
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    
    recognition.onstart = () => {
        micBtn.innerHTML = '<i class="fas fa-stop"></i>';
        micBtn.style.color = '#ef4444';
        showNotification('Listening...', 'info');
    };
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        input.value = transcript;
        input.dispatchEvent(new Event('input'));
        sendMessage();
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        micBtn.style.color = '';
        
        let errorMessage = 'Voice recognition failed';
        if (event.error === 'no-speech') {
            errorMessage = 'No speech detected';
        } else if (event.error === 'audio-capture') {
            errorMessage = 'Microphone not available';
        }
        
        showNotification(errorMessage, 'error');
    };
    
    recognition.onend = () => {
        micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        micBtn.style.color = '';
    };
    
    window.speechRecognition = recognition;
}

function toggleVoiceMode() {
    if (!window.speechRecognition) return;
    
    if (isVoiceEnabled) {
        window.speechRecognition.stop();
        isVoiceEnabled = false;
    } else {
        window.speechRecognition.start();
        isVoiceEnabled = true;
    }
}

// =========================
// UTILITY FUNCTIONS
// =========================
function formatTime(date) {
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function scrollToBottom() {
    chatBox.scrollTo({
        top: chatBox.scrollHeight,
        behavior: "smooth"
    });
}

function setupAutoResize() {
    input.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K for search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.querySelector('.search-bar input')?.focus();
        }
        
        // Ctrl/Cmd + / for help
        if ((e.ctrlKey || e.metaKey) && e.key === '/') {
            e.preventDefault();
            loadSampleQuestions();
        }
        
        // Escape to close sidebar on mobile
        if (e.key === 'Escape' && window.innerWidth <= 768) {
            sidebar.classList.remove('open');
        }
    });
}

// =========================
// UI INTERACTIONS
// =========================
function toggleSidebar() {
    sidebar.classList.toggle('open');
}

function toggleTheme() {
    document.body.classList.toggle('light-theme');
    const icon = themeToggle.querySelector('i');
    icon.className = document.body.classList.contains('light-theme') ? 
        'fas fa-sun' : 'fas fa-moon';
}

function handleNavigation(e) {
    e.preventDefault();
    const page = e.currentTarget.dataset.page;
    
    // Update active state
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    e.currentTarget.classList.add('active');
    
    // Update breadcrumb
    const breadcrumb = document.querySelector('.breadcrumb span:first-child');
    if (breadcrumb) {
        breadcrumb.textContent = page.charAt(0).toUpperCase() + page.slice(1);
    }
    
    // Handle page navigation (you can expand this)
    showNotification(`Navigating to ${page}`, 'info');
}

function useSuggestion(suggestion) {
    input.value = suggestion;
    input.dispatchEvent(new Event('input'));
    input.focus();
}

function startNewChat() {
    if (conversationHistory.length > 2) {
        if (confirm('Start a new conversation? Current chat will be saved.')) {
            saveConversationHistory();
            clearChat();
            addWelcomeMessage();
        }
    } else {
        clearChat();
        addWelcomeMessage();
    }
}

function loadSampleQuestions() {
    const sampleQuestions = [
        "Show me the structure of the human heart",
        "How does the respiratory system work?",
        "Explain the functions of the brain",
        "What are the major bones in the human body?",
        "How does blood circulation work?"
    ];
    
    const questionIndex = Math.floor(Math.random() * sampleQuestions.length);
    useSuggestion(sampleQuestions[questionIndex]);
}

function clearChat() {
    chatBox.innerHTML = '';
    conversationHistory = [];
    messageCount = 0;
    updateStats();
}

function exportChat() {
    if (conversationHistory.length === 0) {
        showNotification('No conversation to export', 'warning');
        return;
    }
    
    const chatText = conversationHistory.map(msg => 
        `[${msg.timestamp.toLocaleString()}] ${msg.type.toUpperCase()}: ${msg.text}`
    ).join('\n\n');
    
    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medibot-chat-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    showNotification('Chat exported successfully', 'success');
}

// =========================
// STORAGE & PERSISTENCE
// =========================
function saveConversationHistory() {
    try {
        localStorage.setItem('medibot-conversation', JSON.stringify(conversationHistory));
        localStorage.setItem('medibot-message-count', messageCount.toString());
    } catch (error) {
        console.error('Failed to save conversation:', error);
    }
}

function loadConversationHistory() {
    try {
        const saved = localStorage.getItem('medibot-conversation');
        const savedCount = localStorage.getItem('medibot-message-count');
        
        if (saved) {
            conversationHistory = JSON.parse(saved);
            conversationHistory.forEach(msg => {
                addMessage(msg.text, msg.type);
            });
        }
        
        if (savedCount) {
            messageCount = parseInt(savedCount);
            updateStats();
        }
    } catch (error) {
        console.error('Failed to load conversation:', error);
    }
}

// =========================
// STATS & NOTIFICATIONS
// =========================
function updateStats() {
    // Update conversation count
    const conversationElement = document.querySelector('.stat-number');
    if (conversationElement) {
        conversationElement.textContent = messageCount.toString();
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Style the notification
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '12px 20px',
        borderRadius: '8px',
        color: 'white',
        fontSize: '14px',
        fontWeight: '500',
        zIndex: '10000',
        opacity: '0',
        transform: 'translateX(100%)',
        transition: 'all 0.3s ease'
    });
    
    // Set background color based on type
    const colors = {
        info: '#3b82f6',
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444'
    };
    notification.style.background = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 10);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// =========================
// RESPONSIVE HANDLING
// =========================
function handleResize() {
    if (window.innerWidth > 768) {
        sidebar.classList.remove('open');
    }
}

// =========================
// GLOBAL FUNCTIONS (for HTML onclick handlers)
// =========================
window.sendMessage = sendMessage;
window.useSuggestion = useSuggestion;
window.startNewChat = startNewChat;
window.loadSampleQuestions = loadSampleQuestions;
window.clearChat = clearChat;
window.exportChat = exportChat;
window.toggleVoiceMode = toggleVoiceMode;