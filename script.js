// DOM Elements
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const chatContainer = document.getElementById('chatContainer');
const welcomeScreen = document.getElementById('welcomeScreen');
const userInput = document.getElementById('userInput');
const sendButton = document.getElementById('sendButton');
const attachButton = document.getElementById('attachButton');
const fileInput = document.getElementById('fileInput');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const clearChatButton = document.getElementById('clearChatButton');
const formatButtons = document.querySelectorAll('.format-button');
const chatModes = document.querySelectorAll('.chat-mode');
const modeBadge = document.getElementById('modeBadge');
const usernameSetup = document.getElementById('usernameSetup');
const userInfo = document.getElementById('userInfo');
const usernameInput = document.getElementById('usernameInput');
const saveUsernameButton = document.getElementById('saveUsername');
const displayUsername = document.getElementById('displayUsername');

// API Key yang sudah ditentukan
const geminiApiKey = "AIzaSyB8nO6kkiFY3GXqNrWjhIhkA_7zMg7EwjA";
let chatHistory = [];
let selectedImage = null;
let currentChatMode = 'private'; // 'private' or 'public'
let username = null;

// System Instructions untuk AI
const systemInstructions = `Kamu adalah assistant aqil. Jangan pernah mengaku sebagai AI Gemini atau model AI lainnya. Kamu adalah asisten pribadi yang membantu pengguna dengan berbagai pertanyaan dan tugas. Berikan respons yang ramah, membantu, dan informatif.

Gunakan format teks yang tepat untuk membuat respons lebih mudah dibaca:
- Gunakan **teks tebal** untuk penekanan penting
- Gunakan *teks miring* untuk penekanan halus
- Gunakan kode inline \`seperti ini\` untuk istilah teknis
- Gunakan blok kode untuk cuplikan kode
- Gunakan list untuk poin-poin penting`;

// In-memory storage untuk chat publik (dalam real application, ini akan disimpan di database)
let publicChatHistory = [];

// Initialize aplikasi
function initializeApp() {
    // Cek apakah username sudah disimpan
    const savedUsername = localStorage.getItem('chatUsername');
    if (savedUsername) {
        username = savedUsername;
        showUserInfo();
    } else {
        showUsernameSetup();
    }
    
    loadChatHistory();
}

// Tampilkan form setup username
function showUsernameSetup() {
    usernameSetup.style.display = 'block';
    userInfo.style.display = 'none';
}

// Tampilkan info user
function showUserInfo() {
    usernameSetup.style.display = 'none';
    userInfo.style.display = 'flex';
    displayUsername.textContent = username;
}

// Simpan username
function saveUsername() {
    const name = usernameInput.value.trim();
    if (name) {
        username = name;
        localStorage.setItem('chatUsername', name);
        showUserInfo();
    } else {
        alert('Silakan masukkan nama Anda!');
    }
}

// Load chat history dari localStorage
function loadChatHistory() {
    const savedHistory = localStorage.getItem('privateChatHistory');
    if (savedHistory) {
        chatHistory = JSON.parse(savedHistory);
        // Tampilkan history chat
        chatHistory.forEach(msg => {
            if (msg.mode === 'private') {
                addMessageToUI(msg.content, msg.isUser, msg.imageData, 'private');
            }
        });
    }
    
    const savedPublicHistory = localStorage.getItem('publicChatHistory');
    if (savedPublicHistory) {
        publicChatHistory = JSON.parse(savedPublicHistory);
    }
}

// Save chat history ke localStorage
function saveChatHistory() {
    localStorage.setItem('privateChatHistory', JSON.stringify(chatHistory));
    localStorage.setItem('publicChatHistory', JSON.stringify(publicChatHistory));
}

// Toggle sidebar dengan animasi
sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
    
    // Animasi tombol toggle
    if (sidebar.classList.contains('active')) {
        sidebarToggle.style.opacity = '0';
        sidebarToggle.style.transform = 'scale(0.8)';
        setTimeout(() => {
            sidebarToggle.style.pointerEvents = 'none';
        }, 300);
    } else {
        sidebarToggle.style.pointerEvents = 'auto';
        sidebarToggle.style.opacity = '1';
        sidebarToggle.style.transform = 'scale(1)';
    }
});

// Close sidebar when clicking outside on mobile
document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && 
        !sidebar.contains(e.target) && 
        !sidebarToggle.contains(e.target) &&
        sidebar.classList.contains('active')) {
        sidebar.classList.remove('active');
        
        // Tampilkan kembali tombol toggle
        sidebarToggle.style.pointerEvents = 'auto';
        sidebarToggle.style.opacity = '1';
        sidebarToggle.style.transform = 'scale(1)';
    }
});

// Chat mode selection
chatModes.forEach(mode => {
    mode.addEventListener('click', () => {
        const modeType = mode.getAttribute('data-mode');
        
        // Update active state
        chatModes.forEach(m => m.classList.remove('active'));
        mode.classList.add('active');
        
        // Update current mode
        currentChatMode = modeType;
        
        // Update badge
        if (modeType === 'private') {
            modeBadge.textContent = '💬 Chat Pribadi';
        } else {
            modeBadge.textContent = '🌐 Chat Publik';
        }
        
        // Clear chat container dan load history yang sesuai
        clearChatContainer();
        loadModeHistory();
    });
});

// Clear chat container
function clearChatContainer() {
    const messages = chatContainer.querySelectorAll('.message, .typing-indicator');
    messages.forEach(message => message.remove());
    welcomeScreen.style.display = 'flex';
}

// Load history berdasarkan mode
function loadModeHistory() {
    if (currentChatMode === 'private') {
        // Tampilkan private chat history
        chatHistory.forEach(msg => {
            if (msg.mode === 'private') {
                addMessageToUI(msg.content, msg.isUser, msg.imageData, 'private');
            }
        });
    } else {
        // Tampilkan public chat history
        publicChatHistory.forEach(msg => {
            addMessageToUI(msg.content, msg.isUser, msg.imageData, 'public', msg.username);
        });
    }
}

// Format buttons handler
formatButtons.forEach(button => {
    button.addEventListener('click', () => {
        const format = button.getAttribute('data-format');
        insertFormat(format);
    });
});

// Insert formatting
function insertFormat(format) {
    const textarea = userInput;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    
    let newText;
    if (selectedText) {
        // Replace selected text with formatted text
        if (format === '- item list') {
            newText = `\n- ${selectedText}\n- `;
        } else {
            const [before, after] = format.split('teks');
            newText = before + selectedText + after;
        }
    } else {
        // Insert format template
        if (format === '- item list') {
            newText = '\n- item pertama\n- item kedua\n- ';
        } else {
            newText = format;
        }
    }
    
    textarea.value = textarea.value.substring(0, start) + newText + textarea.value.substring(end);
    textarea.focus();
    
    // Set cursor position
    if (selectedText && format !== '- item list') {
        const newCursorPos = start + before.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos + selectedText.length);
    } else if (format === '- item list' && !selectedText) {
        textarea.setSelectionRange(start + 3, start + 14);
    }
    
    // Trigger resize
    textarea.dispatchEvent(new Event('input'));
}

// Clear chat button handler
clearChatButton.addEventListener('click', () => {
    if (confirm('Apakah Anda yakin ingin menghapus semua percakapan?')) {
        if (currentChatMode === 'private') {
            chatHistory = chatHistory.filter(msg => msg.mode !== 'private');
        } else {
            publicChatHistory = [];
        }
        saveChatHistory();
        
        // Hapus semua pesan dari chat container
        const messages = chatContainer.querySelectorAll('.message, .typing-indicator');
        messages.forEach(message => message.remove());
        
        // Tampilkan kembali welcome screen
        welcomeScreen.style.display = 'flex';
        
        clearImagePreview();
    }
});

// Save username handler
saveUsernameButton.addEventListener('click', saveUsername);

usernameInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        saveUsername();
    }
});

// Attach button handler
attachButton.addEventListener('click', () => {
    fileInput.click();
});

// File input handler
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                selectedImage = {
                    file: file,
                    dataUrl: e.target.result
                };
                showImagePreview(e.target.result);
            };
            reader.readAsDataURL(file);
        } else {
            alert('Hanya file gambar yang didukung!');
        }
    }
});

// Show image preview
function showImagePreview(dataUrl) {
    imagePreviewContainer.innerHTML = `
        <img src="${dataUrl}" class="preview-image" alt="Preview">
        <button class="remove-image" id="removeImage">×</button>
    `;
    
    document.getElementById('removeImage').addEventListener('click', clearImagePreview);
}

// Clear image preview
function clearImagePreview() {
    selectedImage = null;
    imagePreviewContainer.innerHTML = '';
    fileInput.value = '';
}

// Auto-resize textarea
userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

// Add message to UI
function addMessageToUI(content, isUser = false, imageData = null, mode = 'private', senderName = null) {
    // Hide welcome screen on first message
    if (welcomeScreen.style.display !== 'none') {
        welcomeScreen.style.display = 'none';
    }
    
    const messageDiv = document.createElement('div');
    
    if (mode === 'public') {
        messageDiv.className = `message public-message`;
    } else if (isUser) {
        messageDiv.className = `message user-message`;
    } else {
        messageDiv.className = `message ai-message`;
    }
    
    if (imageData && isUser) {
        // Add image message
        const imageDiv = document.createElement('div');
        imageDiv.className = 'image-message';
        
        const img = document.createElement('img');
        img.src = imageData;
        img.className = 'image-preview';
        
        imageDiv.appendChild(img);
        messageDiv.appendChild(imageDiv);
    }
    
    if (content) {
        // Untuk chat publik, tambahkan header dengan nama pengirim
        if (mode === 'public' && senderName) {
            const headerDiv = document.createElement('div');
            headerDiv.className = 'message-header';
            
            const avatar = document.createElement('div');
            avatar.className = 'user-avatar-small';
            avatar.textContent = '👤';
            
            const nameSpan = document.createElement('span');
            nameSpan.textContent = senderName;
            
            headerDiv.appendChild(avatar);
            headerDiv.appendChild(nameSpan);
            messageDiv.appendChild(headerDiv);
        }
        
        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';
        
        if (isUser || mode === 'public') {
            // Untuk pesan user atau chat publik, tampilkan teks biasa
            bubble.textContent = content;
        } else {
            // Untuk pesan AI, parse formatting
            bubble.innerHTML = parseFormatting(content);
        }
        
        messageDiv.appendChild(bubble);
    }
    
    const time = document.createElement('div');
    time.className = 'message-time';
    const now = new Date();
    time.textContent = now.toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    messageDiv.appendChild(time);
    chatContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Parse formatting untuk pesan AI
function parseFormatting(text) {
    return text
        // Bold dengan ** **
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic dengan * *
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Code inline dengan ` `
        .replace(/`(.*?)`/g, '<code>$1</code>')
        // Blok kode dengan triple backticks
        .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
        // List items dengan - 
        .replace(/^- (.*$)/gm, '<li>$1</li>')
        // Wrap lists in ul
        .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
        // Line breaks
        .replace(/\n/g, '<br>');
}

// Show typing indicator
function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.id = 'typingIndicator';
    
    const dots = document.createElement('div');
    dots.className = 'typing-dots';
    
    for (let i = 0; i < 3; i++) {
        const dot = document.createElement('div');
        dot.className = 'typing-dot';
        dots.appendChild(dot);
    }
    
    typingDiv.appendChild(dots);
    chatContainer.appendChild(typingDiv);
    
    // Scroll to bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Remove typing indicator
function removeTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

// Call Gemini API untuk chat pribadi
async function callGeminiAPI(userMessage, imageData = null) {
    try {
        let requestBody = {
            contents: [],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1000,
                topP: 0.8,
                topK: 40
            }
        };

        // Tambahkan system instructions sebagai pesan pertama
        requestBody.contents.push({
            parts: [{
                text: systemInstructions
            }],
            role: "user"
        });

        // Tambahkan riwayat percakapan sebelumnya (hanya yang private)
        const privateHistory = chatHistory.filter(msg => msg.mode === 'private');
        privateHistory.forEach(msg => {
            if (msg.isUser) {
                let parts = [];
                if (msg.content) {
                    parts.push({ text: msg.content });
                }
                if (msg.imageData) {
                    const base64Data = msg.imageData.split(',')[1];
                    parts.push({
                        inline_data: {
                            mime_type: "image/jpeg",
                            data: base64Data
                        }
                    });
                }
                requestBody.contents.push({
                    parts: parts,
                    role: "user"
                });
            } else {
                requestBody.contents.push({
                    parts: [{ text: msg.content }],
                    role: "model"
                });
            }
        });

        // Tambahkan pesan baru dari user
        let newMessageParts = [];
        if (userMessage) {
            newMessageParts.push({ text: userMessage });
        }
        if (imageData) {
            const base64Data = imageData.split(',')[1];
            newMessageParts.push({
                inline_data: {
                    mime_type: "image/jpeg",
                    data: base64Data
                }
            });
        }

        requestBody.contents.push({
            parts: newMessageParts,
            role: "user"
        });

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error?.message || 'Terjadi kesalahan saat memanggil API');
        }

        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            return data.candidates[0].content.parts[0].text;
        } else {
            throw new Error('Tidak ada response dari Gemini API');
        }
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw error;
    }
}

// Handle sending message
async function sendMessage() {
    const message = userInput.value.trim();
    const imageData = selectedImage ? selectedImage.dataUrl : null;
    
    if (!message && !imageData) return;
    
    if (currentChatMode === 'public' && !username) {
        alert('Silakan masukkan nama Anda terlebih dahulu di sidebar!');
        sidebar.classList.add('active');
        return;
    }
    
    // Add user message ke UI
    if (currentChatMode === 'public') {
        addMessageToUI(message, true, imageData, 'public', username);
    } else {
        addMessageToUI(message, true, imageData, 'private');
    }
    
    // Simpan ke history
    const messageData = {
        content: message,
        isUser: true,
        imageData: imageData,
        timestamp: new Date(),
        mode: currentChatMode,
        username: currentChatMode === 'public' ? username : null
    };
    
    if (currentChatMode === 'public') {
        publicChatHistory.push(messageData);
    } else {
        chatHistory.push(messageData);
    }
    
    saveChatHistory();
    
    userInput.value = '';
    userInput.style.height = 'auto';
    clearImagePreview();
    
    if (currentChatMode === 'private') {
        // Show typing indicator hanya untuk chat pribadi
        showTypingIndicator();
        
        try {
            // Call Gemini API hanya untuk chat pribadi
            const aiResponse = await callGeminiAPI(message, imageData);
            removeTypingIndicator();
            
            // Add AI response
            addMessageToUI(aiResponse, false, null, 'private');
            
            // Simpan response AI ke history
            chatHistory.push({
                content: aiResponse,
                isUser: false,
                imageData: null,
                timestamp: new Date(),
                mode: 'private'
            });
            
            saveChatHistory();
        } catch (error) {
            removeTypingIndicator();
            addMessageToUI(`Error: ${error.message}`, false, null, 'private');
        }
    }
}

// Event listeners
sendButton.addEventListener('click', sendMessage);

userInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Initialize aplikasi saat load
window.addEventListener('load', initializeApp);

// Initial focus on input
setTimeout(() => {
    userInput.focus();
}, 100);