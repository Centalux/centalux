import OpenAI from "https://cdn.jsdelivr.net/npm/openai@4.28.0/+esm";

const API_KEY = "sk-4bd27113b7dc78d1-lh6jld-f4f9c69f";
const BASE_URL = "https://9router.vuhai.io.vn/v1";
const MODEL = "ces-chatbot-gpt-5.4";

const openai = new OpenAI({
    apiKey: API_KEY,
    baseURL: BASE_URL,
    dangerouslyAllowBrowser: true
});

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

// Setup marked.js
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
    }, 300);
});

// Auto-scroll
function scrollToBottom() {
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

// Render message
function appendMessage(role, text) {
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("chat-msg", role);
    
    if (role === "ai" || role === "system") {
        msgDiv.classList.add("chat-markdown");
        msgDiv.innerHTML = marked.parse(text);
    } else {
        msgDiv.textContent = text;
    }
    
    chatbotMessages.appendChild(msgDiv);
    scrollToBottom();
}

// Typing Indicator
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

// Refresh logic
chatbotRefresh.addEventListener("click", () => {
    if (chatbotRefresh.classList.contains("spinning")) return;
    chatbotRefresh.classList.add("spinning");
    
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
    messageHistory.push({ role: "assistant", content: INITIAL_GREETING });
}

// Send Message using OpenAI SDK
async function sendMessage() {
    const text = chatbotInput.value.trim();
    if (!text) return;
    
    appendMessage("user", text);
    chatbotInput.value = "";
    chatbotInput.focus();
    chatbotSend.disabled = true;
    
    messageHistory.push({ role: "user", content: text });
    showTyping();
    
    try {
        const response = await openai.chat.completions.create({
            model: MODEL,
            messages: messageHistory,
            temperature: 0.7,
        });
        
        hideTyping();
        chatbotSend.disabled = false;
        
        const aiMessage = response.choices[0].message.content;
        appendMessage("ai", aiMessage);
        messageHistory.push({ role: "assistant", content: aiMessage });
        
    } catch (error) {
        hideTyping();
        chatbotSend.disabled = false;
        console.error("OpenAI SDK Error:", error);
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

document.addEventListener("DOMContentLoaded", initChatbot);
