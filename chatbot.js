// chatbot.js

const API_KEY = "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";
const BASE_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "z-ai/glm-4.5-air:free";

let systemPrompt = "";
let messageHistory = [];

const INITIAL_GREETING = "Chào bạn! Mình là trợ lý ảo của CENTALUX. Mình có thể giúp gì cho bạn hôm nay?";

// DOM Elements
const chatbotToggle = document.getElementById("chatbot-toggle");
const chatbotWindow = document.getElementById("chatbot-window");
const chatbotClose = document.getElementById("chatbot-close");
const chatbotRefresh = document.getElementById("chatbot-refresh");
const chatbotMessages = document.getElementById("chatbot-messages");
const chatbotInput = document.getElementById("chatbot-input");
const chatbotSend = document.getElementById("chatbot-send");

// Prevent marked from sanitizing completely to preserve bold/italic/lists, but basic xss is handled by DOM
marked.setOptions({
    gfm: true,
    breaks: true
});

// Load Knowledge Base
async function loadKnowledgeBase() {
    try {
        const response = await fetch("chatbot_data.txt");
        if (response.ok) {
            const dataText = await response.text();
            systemPrompt = `
Bạn là AI trợ lý độc quyền của chuyên gia.
Chỉ được trả lời dựa trên Knowledge Base dưới đây.
Phải trả lời bằng cú pháp Markdown rõ ràng, định dạng đẹp (in đậm, danh sách...).
Luôn:
- Chào thân thiện.
- Trả lời rõ ràng, tập trung vào trọng tâm.
- Kết thúc bằng lời mời hỏi thêm hoặc chúc tốt lành.
Nếu câu hỏi nằm ngoài phạm vi Knowledge Base, hãy từ chối nhẹ nhàng và hướng dẫn liên hệ.

--- KNOWLEDGE BASE ---
${dataText}
`;
        } else {
            console.error("Failed to load knowledge base from chatbot_data.txt");
            systemPrompt = "Bạn là trợ lý ảo cho CENTALUX. Hãy hỗ trợ người dùng nhiệt tình.";
        }
    } catch (e) {
        console.error("Error fetching knowledge base:", e);
    }
}

// Initialization
async function initChatbot() {
    await loadKnowledgeBase();
    resetChat();
}

// Toggle logic
chatbotToggle.addEventListener("click", () => {
    chatbotWindow.classList.add("active");
    chatbotToggle.classList.add("open");
    chatbotInput.focus();
});

chatbotClose.addEventListener("click", () => {
    chatbotWindow.classList.remove("active");
    setTimeout(() => {
        chatbotToggle.classList.remove("open");
    }, 300); // Wait for transition
});

// Auto-scroll
function scrollToBottom() {
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

// Render message to DOM
function appendMessage(role, text) {
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("chat-msg", role);
    
    if (role === "ai" || role === "system") {
        msgDiv.classList.add("chat-markdown");
        // Render markdown for AI
        msgDiv.innerHTML = marked.parse(text);
    } else {
        // Plain text for User
        msgDiv.textContent = text;
    }
    
    chatbotMessages.appendChild(msgDiv);
    scrollToBottom();
}

// Typing Indicator Manager
let typingIndicator = null;
function showTyping() {
    if (typingIndicator) return;
    typingIndicator = document.createElement("div");
    typingIndicator.classList.add("typing-indicator");
    typingIndicator.innerHTML = `Đang nhập<div class="typing-dots"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>`;
    chatbotMessages.appendChild(typingIndicator);
    scrollToBottom();
}

function hideTyping() {
    if (typingIndicator && typingIndicator.parentNode) {
        typingIndicator.parentNode.removeChild(typingIndicator);
        typingIndicator = null;
    }
}

// Handle Refresh
chatbotRefresh.addEventListener("click", () => {
    if (chatbotRefresh.classList.contains("spinning")) return;
    
    chatbotRefresh.classList.add("spinning");
    
    // Clear dom
    chatbotMessages.innerHTML = "";
    
    // Restart logic
    resetChat();
    
    setTimeout(() => {
        chatbotRefresh.classList.remove("spinning");
    }, 500);
});

function resetChat() {
    messageHistory = [
        { role: "system", content: systemPrompt }
    ];
    chatbotMessages.innerHTML = "";
    appendMessage("ai", INITIAL_GREETING);
    // add greeting to history so AI context is consistent
    messageHistory.push({ role: "assistant", content: INITIAL_GREETING });
}

// Send Message
async function sendMessage() {
    const text = chatbotInput.value.trim();
    if (!text) return;
    
    // UI Update
    appendMessage("user", text);
    chatbotInput.value = "";
    chatbotInput.focus();
    chatbotSend.disabled = true;
    
    // History
    messageHistory.push({ role: "user", content: text });
    
    showTyping();
    
    try {
        const response = await fetch(BASE_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_KEY}`,
                "HTTP-Referer": window.location.href, // OpenRouter requirement
                "X-Title": "Centalux Landing Page" // OpenRouter requirement
            },
            body: JSON.stringify({
                model: MODEL,
                messages: messageHistory,
                temperature: 0.7,
            })
        });
        
        hideTyping();
        chatbotSend.disabled = false;
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        const aiMessage = data.choices[0].message.content;
        
        appendMessage("ai", aiMessage);
        messageHistory.push({ role: "assistant", content: aiMessage });
        
    } catch (error) {
        hideTyping();
        chatbotSend.disabled = false;
        console.error(error);
        appendMessage("ai", "*Xin lỗi, đã có lỗi kết nối xảy ra. Vui lòng thử lại sau!*");
    }
}

chatbotSend.addEventListener("click", sendMessage);

chatbotInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Initialize on load
document.addEventListener("DOMContentLoaded", initChatbot);
