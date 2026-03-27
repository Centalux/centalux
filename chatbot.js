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

Quy tắc đặc biệt: Trong quá trình trò chuyện, nếu bạn phát hiện người dùng cung cấp
Tên, Số điện thoại hoặc Email, bạn HÃY VỪA trả lời họ bình thường, VỪA chèn thêm
một đoạn mã JSON vào cuối cùng của câu trả lời theo đúng định dạng sau:
||LEAD_DATA: {"name": "...", "phone": "...", "email": "..."}||
Nếu thông tin nào chưa có, hãy để null.
TUYỆT ĐỐI KHÔNG giải thích hay đề cập đến đoạn mã này cho người dùng.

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
        
        let aiMessage = response.choices[0].message.content;
        aiMessage = processAIResponse(aiMessage, messageHistory);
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

// ============================================================
// HÀM BÓC TÁCH DỮ LIỆU LEAD TỪ CÂU TRẢ LỜI CỦA AI VÀ LƯU TRỮ
// ============================================================
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyMPmoqO8wdHzCX_F2YQfQz7XNjL4tX6n3UpC2XrF617rsBE5GBpnZEM8rrOsJOCBt_mQ/exec';
const AI_CHAT_SESSION_ID = 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

function processAIResponse(aiResponse, chatHistoryArray = []) {
    const dataPattern = /\|\|LEAD_DATA:\s*(\{.*?\})\s*\|\|/;
    let formattedHistory = "";

    if (chatHistoryArray && chatHistoryArray.length > 0) {
        formattedHistory = chatHistoryArray.map(msg => {
            let role = msg.role === 'user' ? 'Khách' : 'AI';
            let content = msg.content.replace(dataPattern, "").trim();
            return `${role}: ${content}`;
        }).join('\n\n');
    }

    if (aiResponse.includes("||LEAD_DATA:")) {
        const match = aiResponse.match(dataPattern);

        if (match && match[1]) {
            try {
                const leadData = JSON.parse(match[1]);
                console.log("✅ Dữ liệu khách hàng bóc được:", leadData);

                if (leadData.name || leadData.phone || leadData.email) {
                    sendLeadToGoogleSheets(leadData, formattedHistory);
                }
            } catch (error) {
                console.error("❌ Lỗi parse JSON từ AI:", error);
            }
        }
        aiResponse = aiResponse.replace(dataPattern, "").trim();
    }
    return aiResponse;
}

async function sendLeadToGoogleSheets(leadData, chatHistoryText) {
    try {
        await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: leadData.name || '',
                phone: leadData.phone || '',
                email: leadData.email || '',
                source: window.location.href,
                sessionId: AI_CHAT_SESSION_ID,
                chatHistory: chatHistoryText,
                timestamp: new Date().toLocaleString('vi-VN')
            })
        });
        console.log("📤 Đã đồng bộ dữ liệu vào Google Sheets!");
    } catch (err) {
        console.warn("⚠️ Không gửi được dữ liệu lead:", err);
    }
}

document.addEventListener("DOMContentLoaded", initChatbot);
