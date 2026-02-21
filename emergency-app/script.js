// ============================================================
// script.js — Emergency Assistance App (v2)
// ============================================================

let appData = null;

// ============================================================
// SERVICE WORKER
// ============================================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
            .then(r => console.log('✅ SW registered, scope:', r.scope))
            .catch(e => console.error('❌ SW failed:', e));
    });
}

// ============================================================
// FALLBACK DATA — used when fetch fails (e.g. file:// protocol)
// ============================================================
const FALLBACK_DATA = {
    firstAid: [
        {
            id: "cuts", title: "Cuts", icon: "🩹", color: "#e74c3c",
            steps: ["Wash your hands before touching the cut.", "Rinse the cut under clean running water for a few minutes.", "Gently clean around the wound with mild soap.", "Apply gentle pressure with a clean cloth to stop bleeding.", "Apply an antibiotic ointment if available.", "Cover the cut with a sterile bandage.", "Change the bandage daily or when wet/dirty.", "Watch for signs of infection: redness, swelling, pus."],
            warning: "Seek medical help if the cut is deep, won't stop bleeding, or shows signs of infection."
        },
        {
            id: "burns", title: "Burns", icon: "🔥", color: "#e67e22",
            steps: ["Remove from heat immediately.", "Cool under cool (not ice cold) running water for 10+ minutes.", "Do NOT use ice, butter, or toothpaste.", "Remove jewellery near the burn (unless stuck).", "Cover loosely with a clean dry bandage.", "Do NOT pop any blisters.", "Take pain relief if needed.", "Keep the person warm."],
            warning: "Call emergency for large burns, burns on face/hands, or white/charred skin."
        },
        {
            id: "fainting", title: "Fainting", icon: "😵", color: "#9b59b6",
            steps: ["Lay the person on their back.", "Elevate their legs 12 inches above heart level.", "Loosen any tight clothing.", "Ensure fresh air — open windows.", "Check breathing is normal.", "Do NOT give food or water until fully awake.", "Stay with the person.", "Once recovered, help them sit up slowly."],
            warning: "Call ambulance if the person doesn't regain consciousness within 1–2 minutes."
        },
        {
            id: "bleeding", title: "Bleeding", icon: "🩸", color: "#c0392b",
            steps: ["Use gloves or a barrier if available.", "Apply firm pressure with a clean cloth.", "Elevate the injured area above the heart.", "Do NOT remove the cloth — add more on top if soaked.", "Hold pressure for 10–15 minutes.", "Secure bandage once bleeding slows.", "Keep the person calm and still.", "Watch for shock: pale skin, rapid breathing, confusion."],
            warning: "Call emergency services immediately for severe or uncontrolled bleeding."
        },
        {
            id: "choking", title: "Choking", icon: "🫁", color: "#16a085",
            steps: ["Ask 'Are you choking?' — if they can cough, encourage it.", "If they can't breathe, call 108 immediately.", "Stand behind and lean them forward.", "Give 5 firm back blows between shoulder blades.", "If back blows fail, do 5 abdominal thrusts.", "Place fist above navel, below chest.", "Pull sharply inward and upward 5 times.", "Alternate 5 back blows and 5 thrusts until cleared."],
            warning: "For infants under 1, use back blows and chest thrusts only. Always seek medical help after choking."
        },
        {
            id: "fractures", title: "Fractures", icon: "🦴", color: "#2980b9",
            steps: ["Keep the person still and calm.", "Do NOT try to straighten the limb.", "Immobilize above and below the fracture with a splint.", "Use boards, sticks, or newspaper padded with cloth.", "Apply ice wrapped in cloth to reduce swelling.", "Elevate the limb if possible.", "Watch for shock and keep warm.", "Get medical help immediately."],
            warning: "Call 108 if bone is visible or neck/spine fracture suspected — do NOT move the person."
        }
    ],
    contacts: [
        { name: "Ambulance", number: "108", icon: "🚑", color: "#e74c3c", desc: "Medical emergency" },
        { name: "Police", number: "100", icon: "🚔", color: "#2c3e50", desc: "Law enforcement" },
        { name: "Fire Brigade", number: "101", icon: "🚒", color: "#e67e22", desc: "Fire emergency" },
        { name: "Disaster", number: "108", icon: "🆘", color: "#8e44ad", desc: "National disaster helpline" },
        { name: "Women Helpline", number: "1091", icon: "👩", color: "#c0392b", desc: "Women in distress" },
        { name: "Child Helpline", number: "1098", icon: "👶", color: "#27ae60", desc: "Child emergency" }
    ],
    safetyTips: [
        {
            id: "flood", title: "Flood Safety", icon: "🌊", color: "#2980b9",
            tips: ["Move to higher ground immediately.", "Never walk or drive through flood water.", "Keep emergency supplies in a waterproof bag.", "Turn off utilities if instructed.", "Avoid contact with floodwater — it may be contaminated.", "Follow evacuation orders.", "Document damage before cleaning up.", "Watch for weakened roads and bridges."]
        },
        {
            id: "fire", title: "Fire Safety", icon: "🔥", color: "#e74c3c",
            tips: ["Get out immediately — do NOT stop for belongings.", "Crawl low under smoke.", "Feel door before opening — if hot, do not open.", "Close doors behind you.", "Use stairs — NEVER elevators.", "Meet at family meeting point outside.", "Call 101 only from outside.", "If clothes catch fire: Stop, Drop, Roll."]
        },
        {
            id: "earthquake", title: "Earthquake Safety", icon: "🌍", color: "#8e44ad",
            tips: ["DROP to hands and knees.", "COVER head under a sturdy table.", "HOLD ON until shaking stops.", "Stay away from windows and exterior walls.", "If outdoors, move away from buildings.", "After shaking, check for injuries.", "Expect aftershocks.", "Do NOT use open flames — possible gas leaks."]
        },
        {
            id: "storm", title: "Storm Safety", icon: "⛈️", color: "#16a085",
            tips: ["Stay indoors during a storm.", "Unplug electronic devices.", "Do NOT use corded phone during lightning.", "Seek shelter in a sturdy building.", "Avoid tall trees and open fields.", "Crouch low if caught outside.", "Avoid metal objects outdoors.", "Monitor weather alerts."]
        }
    ],
    assistant: {
        keywords: {
            "cut": { response: "🩹 Rinse with water, apply pressure, cover with bandage. Seek help if deep or won't stop bleeding." },
            "bleeding": { response: "🩸 Apply firm pressure with clean cloth and elevate. Hold 10–15 min. Call 108 if severe." },
            "burn": { response: "🔥 Cool under running water 10 min. No ice/butter. Cover with bandage. Call 108 for serious burns." },
            "faint": { response: "😵 Lay them down, elevate legs, loosen clothing, fresh air. Call 108 if unresponsive." },
            "choke": { response: "🫁 Encourage coughing. If can't breathe: 5 back blows, then 5 abdominal thrusts. Call 108!" },
            "fracture": { response: "🦴 Don't move the limb. Splint it, apply wrapped ice, get medical help." },
            "broken": { response: "🦴 Keep limb still, ice (wrapped), get medical help. Call 108 if serious." },
            "fire": { response: "🔥 Get out immediately! Close doors. Call Fire Brigade: 101." },
            "flood": { response: "🌊 Move to higher ground now! Avoid floodwater. Call 108." },
            "earthquake": { response: "🌍 DROP, COVER, HOLD ON. Stay away from windows. Expect aftershocks." },
            "heart": { response: "❤️ Call 108! Sit them comfortably, loosen clothing. Start CPR if consciousness lost." },
            "chest": { response: "❤️ Chest pain — call 108 right away! Rest and loosen clothing." },
            "poison": { response: "☠️ Call 108 immediately! Do NOT make them vomit without professional advice." },
            "hello": { response: "👋 Hello! I'm Nurse AI. Tell me your emergency." },
            "hi": { response: "👋 Hi! Describe your emergency and I'll help." },
            "help": { response: "🆘 Tell me your emergency! For life threats, call 108 immediately." },
            "sos": { response: "🆘 Ambulance: 108 | Police: 100 | Fire: 101. What's your emergency?" }
        },
        defaultResponse: "❓ Describe your emergency differently (e.g. 'cut', 'burn', 'choking'). For life threats, call 108!"
    }
};

// ============================================================
// INIT — load data, build UI
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    fetch('./data.json')
        .then(r => r.json())
        .then(data => {
            appData = data;
            buildFirstAid(data.firstAid);
            buildContacts(data.contacts);
            buildSafetyTips(data.safetyTips);
            addWelcomeMessage();
        })
        .catch(err => {
            console.warn('data.json fetch failed, using fallback data:', err);
            // Use embedded fallback so app works even via file:// protocol
            appData = FALLBACK_DATA;
            buildFirstAid(FALLBACK_DATA.firstAid);
            buildContacts(FALLBACK_DATA.contacts);
            buildSafetyTips(FALLBACK_DATA.safetyTips);
            addWelcomeMessage();
        });

    const chatInput = document.getElementById('chatInput');
    chatInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendMessage(); });

    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSettings(); });

    updateOfflineBadge();
    window.addEventListener('online', updateOfflineBadge);
    window.addEventListener('offline', updateOfflineBadge);

    loadSettings();
});


// ============================================================
// UTILITIES
// ============================================================
function updateOfflineBadge() {
    const badge = document.getElementById('offlineBadge');
    if (navigator.onLine) {
        badge.textContent = '🌐 Online';
        badge.style.background = 'rgba(52,152,219,0.15)';
        badge.style.borderColor = 'rgba(52,152,219,0.35)';
        badge.style.color = '#3498db';
    } else {
        badge.textContent = '📵 Offline Mode';
        badge.style.background = 'rgba(46,204,113,0.15)';
        badge.style.borderColor = 'rgba(46,204,113,0.3)';
        badge.style.color = '#2ecc71';
    }
}

function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('tab-' + tabName).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

function showToast(message, duration = 3000) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
}

function getTime() {
    const now = new Date();
    let h = now.getHours();
    const m = now.getMinutes().toString().padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
}

function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ============================================================
// SECTION 1: FIRST AID — Improved UI/UX
// ============================================================

// Severity mapping (for visual badge)
const severityMap = {
    cuts: { level: 'Moderate', color: '#e74c3c' },
    burns: { level: 'Serious', color: '#e67e22' },
    fainting: { level: 'Urgent', color: '#9b59b6' },
    bleeding: { level: 'Critical', color: '#c0392b' },
    choking: { level: 'Critical', color: '#16a085' },
    fractures: { level: 'Serious', color: '#2980b9' },
};

function buildFirstAid(firstAidData) {
    const grid = document.getElementById('firstAidGrid');
    grid.innerHTML = '';

    firstAidData.forEach((item, index) => {
        const severity = severityMap[item.id] || { level: 'Moderate', color: item.color };
        const card = document.createElement('button');
        card.className = 'aid-card';
        card.id = 'aid-btn-' + item.id;
        card.setAttribute('data-title', item.title.toLowerCase());
        card.style.setProperty('--card-accent', item.color);
        card.style.animationDelay = `${index * 60}ms`;

        card.innerHTML = `
          <div class="aid-card-top">
            <span class="aid-card-icon">${item.icon}</span>
            <span class="aid-severity-badge" style="background:${severity.color}22; color:${severity.color}; border-color:${severity.color}44">
              ${severity.level}
            </span>
          </div>
          <div class="aid-card-title">${item.title}</div>
          <div class="aid-card-meta">
            <span class="aid-steps-count">📋 ${item.steps.length} steps</span>
            <span class="aid-card-arrow">›</span>
          </div>
          <div class="aid-card-progress-bar" style="background:${item.color}33">
            <div class="aid-card-progress-fill" style="background:${item.color}; width:0%"></div>
          </div>
        `;

        card.addEventListener('click', () => showAidDetail(item));
        grid.appendChild(card);
    });
}

// Filter aid cards based on search input
function filterAid() {
    const query = document.getElementById('aidSearch').value.toLowerCase().trim();
    const cards = document.querySelectorAll('.aid-card');
    let visible = 0;

    cards.forEach(card => {
        const title = card.getAttribute('data-title') || '';
        const match = !query || title.includes(query);
        card.style.display = match ? '' : 'none';
        if (match) visible++;
    });

    const noResults = document.getElementById('aidNoResults');
    const term = document.getElementById('aidSearchTerm');
    if (visible === 0 && query) {
        term.textContent = query;
        noResults.style.display = 'flex';
    } else {
        noResults.style.display = 'none';
    }

    // Clear detail if active card is now hidden
    const detail = document.getElementById('aidDetail');
    detail.classList.remove('visible');
}

// Show the detailed first-aid steps for a chosen condition
function showAidDetail(item) {
    const detail = document.getElementById('aidDetail');

    // Remove active from all cards
    document.querySelectorAll('.aid-card').forEach(c => {
        c.classList.remove('active');
        // reset progress bar
        const fill = c.querySelector('.aid-card-progress-fill');
        if (fill) fill.style.width = '0%';
    });

    // Mark active card + animate progress bar to 100%
    const activeCard = document.getElementById('aid-btn-' + item.id);
    if (activeCard) {
        activeCard.classList.add('active');
        const fill = activeCard.querySelector('.aid-card-progress-fill');
        if (fill) {
            setTimeout(() => { fill.style.width = '100%'; }, 80);
        }
    }

    // Build numbered steps with checkboxes
    const stepsHTML = item.steps.map((step, i) => `
      <li class="aid-step-item" id="step-${item.id}-${i}">
        <button class="step-check-btn" onclick="toggleStep('${item.id}', ${i})" aria-label="Mark step done">
          <span class="step-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="step-check-icon">✓</span>
        </button>
        <span class="step-text">${step}</span>
      </li>
    `).join('');

    detail.innerHTML = `
      <div class="aid-detail-header" style="background: linear-gradient(135deg, ${item.color}15, transparent);">
        <span class="aid-detail-icon">${item.icon}</span>
        <div class="aid-detail-heading">
          <div class="aid-detail-title">${item.title} — First Aid Steps</div>
          <div class="aid-detail-meta">${item.steps.length} Steps · Tap each step to mark done</div>
        </div>
        <button class="aid-close-btn" onclick="closeAidDetail()" aria-label="Close">✕</button>
      </div>
      <div class="aid-steps-progress">
        <div class="aid-steps-progress-bar">
          <div id="stepsProgressBar-${item.id}"></div>
        </div>
        <span class="aid-steps-progress-text" id="stepsProgressText-${item.id}">0 / ${item.steps.length} done</span>
      </div>
      <ol class="aid-steps" id="stepsList-${item.id}">
        ${stepsHTML}
      </ol>
      <div class="aid-warning">
        <span>⚠️</span>
        <span>${item.warning}</span>
      </div>
      <div class="aid-actions-row">
        <button class="aid-action-btn" onclick="callNumber('108', 'Ambulance')" style="background:#e74c3c">🚑 Call Ambulance (108)</button>
        <button class="aid-action-btn aid-action-outline" onclick="resetSteps('${item.id}', ${item.steps.length})">↺ Reset Steps</button>
      </div>
    `;

    detail.classList.add('visible');
    detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Track completed steps
const completedSteps = {};

function toggleStep(itemId, stepIndex) {
    if (!completedSteps[itemId]) completedSteps[itemId] = new Set();
    const set = completedSteps[itemId];
    const stepEl = document.getElementById(`step-${itemId}-${stepIndex}`);

    if (set.has(stepIndex)) {
        set.delete(stepIndex);
        stepEl.classList.remove('done');
    } else {
        set.add(stepIndex);
        stepEl.classList.add('done');
    }
    updateStepsProgress(itemId);
}

function updateStepsProgress(itemId) {
    const done = completedSteps[itemId] ? completedSteps[itemId].size : 0;
    const total = document.querySelectorAll(`[id^="step-${itemId}-"]`).length;
    const bar = document.getElementById(`stepsProgressBar-${itemId}`);
    const text = document.getElementById(`stepsProgressText-${itemId}`);
    if (bar) bar.style.width = `${(done / total) * 100}%`;
    if (text) {
        text.textContent = `${done} / ${total} done`;
        if (done === total) text.style.color = '#2ecc71';
        else text.style.color = '';
    }
}

function resetSteps(itemId, total) {
    completedSteps[itemId] = new Set();
    for (let i = 0; i < total; i++) {
        const el = document.getElementById(`step-${itemId}-${i}`);
        if (el) el.classList.remove('done');
    }
    updateStepsProgress(itemId);
}

function closeAidDetail() {
    const detail = document.getElementById('aidDetail');
    detail.classList.remove('visible');
    document.querySelectorAll('.aid-card').forEach(c => {
        c.classList.remove('active');
        const fill = c.querySelector('.aid-card-progress-fill');
        if (fill) fill.style.width = '0%';
    });
}

// ============================================================
// SECTION 2: CONTACTS
// ============================================================
function buildContacts(contactsData) {
    const grid = document.getElementById('contactsGrid');
    const quickRow = document.getElementById('quickCallRow');

    contactsData.slice(0, 3).forEach(contact => {
        const btn = document.createElement('button');
        btn.className = 'quick-call-btn';
        btn.style.background = contact.color;
        btn.style.color = 'white';
        btn.innerHTML = `${contact.icon} Call ${contact.name} · ${contact.number}`;
        btn.addEventListener('click', () => callNumber(contact.number, contact.name));
        quickRow.appendChild(btn);
    });

    contactsData.forEach(contact => {
        const card = document.createElement('div');
        card.className = 'contact-card';
        card.innerHTML = `
          <div class="contact-icon-wrap" style="background: ${contact.color}22;">
            <span>${contact.icon}</span>
          </div>
          <div class="contact-info">
            <div class="contact-name">${contact.name}</div>
            <div class="contact-desc">${contact.desc}</div>
            <div class="contact-number-badge" style="background: ${contact.color}22; color: ${contact.color};">
              ${contact.number}
            </div>
            <div class="contact-actions">
              <button class="call-btn" style="background: ${contact.color}; color:white;"
                onclick="callNumber('${contact.number}', '${contact.name}')">
                📞 Call Now
              </button>
            </div>
          </div>
        `;
        grid.appendChild(card);
    });
}

function callNumber(number, name) {
    showToast(`📞 Calling ${name}: ${number}…`);
    window.location.href = `tel:${number}`;
}

// ============================================================
// SECTION 3: NURSE AI ASSISTANT
// ============================================================
function addWelcomeMessage() {
    addBotMessage(`👩‍⚕️ <strong>Hi, I'm Nurse AI!</strong><br><br>I'm your personal emergency nurse available <strong>completely offline</strong>. Describe your situation and I'll guide you step by step. Try things like:<br>• "I got a cut"<br>• "Someone fainted"<br>• "There's a fire"<br><br>⚠️ For life-threatening emergencies, always <strong>call 108 immediately!</strong>`);

    const nurse = document.getElementById('nurseIllustration');
    if (nurse) {
        nurse.style.transition = 'transform 0.5s ease';
        setTimeout(() => { nurse.style.transform = 'rotate(-6deg) scale(1.05)'; }, 400);
        setTimeout(() => { nurse.style.transform = 'rotate(4deg) scale(1.05)'; }, 800);
        setTimeout(() => { nurse.style.transform = 'rotate(0deg) scale(1)'; nurse.style.transition = ''; }, 1200);
    }
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;

    addUserMessage(text);
    input.value = '';

    showTypingIndicator();
    setTimeout(() => {
        removeTypingIndicator();
        const response = getAssistantResponse(text);
        addBotMessage(response);
    }, 800);
}

function sendSuggestion(text) {
    document.getElementById('chatInput').value = text;
    sendMessage();
}

function addUserMessage(text) {
    const messages = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'chat-message user';
    div.innerHTML = `
      <div class="message-bubble">${escapeHTML(text)}</div>
      <div class="message-time">${getTime()}</div>
    `;
    messages.appendChild(div);
    scrollToBottom();
}

function addBotMessage(text) {
    const messages = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'chat-message bot';
    div.innerHTML = `
      <div class="message-bubble">${text}</div>
      <div class="message-time">${getTime()}</div>
    `;
    messages.appendChild(div);
    scrollToBottom();
}

function showTypingIndicator() {
    const messages = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'chat-message bot typing-indicator';
    div.id = 'typingIndicator';
    div.innerHTML = `
      <div class="message-bubble">
        <div class="dot"></div><div class="dot"></div><div class="dot"></div>
      </div>
    `;
    messages.appendChild(div);
    scrollToBottom();
}

function removeTypingIndicator() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
}

function scrollToBottom() {
    const messages = document.getElementById('chatMessages');
    messages.scrollTop = messages.scrollHeight;
}

function getAssistantResponse(userMessage) {
    if (!appData) return '⚠️ Data not loaded. Please refresh the app.';
    const lowerMsg = userMessage.toLowerCase();
    const keywords = appData.assistant.keywords;
    for (const keyword in keywords) {
        if (lowerMsg.includes(keyword)) return keywords[keyword].response;
    }
    return appData.assistant.defaultResponse;
}

// ============================================================
// SECTION 4: SAFETY TIPS
// ============================================================
function buildSafetyTips(safetyData) {
    const grid = document.getElementById('safetyGrid');

    safetyData.forEach(scenario => {
        const card = document.createElement('div');
        card.className = 'safety-card';
        card.id = 'safety-' + scenario.id;
        card.style.setProperty('--card-color', scenario.color);

        const tipsHTML = scenario.tips.map(tip => `<li>${tip}</li>`).join('');

        card.innerHTML = `
          <div class="safety-card-header" style="border-bottom: 2px solid ${scenario.color}33;">
            <div class="safety-icon-wrap" style="background: ${scenario.color}22;">${scenario.icon}</div>
            <div>
              <div class="safety-card-title">${scenario.title}</div>
              <div class="safety-card-count">${scenario.tips.length} safety tips • Tap to expand</div>
            </div>
          </div>
          <div class="safety-tips-list"><ul>${tipsHTML}</ul></div>
        `;

        card.addEventListener('click', () => toggleSafetyCard(scenario.id));
        grid.appendChild(card);
    });
}

function toggleSafetyCard(id) {
    const card = document.getElementById('safety-' + id);
    const isActive = card.classList.contains('active');
    document.querySelectorAll('.safety-card').forEach(c => c.classList.remove('active'));
    if (!isActive) {
        card.classList.add('active');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// ============================================================
// SETTINGS PANEL
// ============================================================
function openSettings() {
    document.getElementById('settingsPanel').classList.add('open');
    document.getElementById('settingsOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeSettings() {
    document.getElementById('settingsPanel').classList.remove('open');
    document.getElementById('settingsOverlay').classList.remove('open');
    document.body.style.overflow = '';
}

function toggleFaq(el) {
    el.classList.toggle('open');
}

function saveSettings() {
    const data = {
        name: document.getElementById('spName').value.trim(),
        email: document.getElementById('spEmail').value.trim(),
        phone: document.getElementById('spPhone').value.trim(),
        ecName: document.getElementById('spEcName').value.trim(),
        ecPhone: document.getElementById('spEcPhone').value.trim(),
        bloodGroup: document.getElementById('spBloodGroup').value,
        medical: document.getElementById('spMedical').value.trim(),
        vibration: document.getElementById('spVibration').checked,
        sound: document.getElementById('spSound').checked,
        autoGreet: document.getElementById('spAutoGreet').checked,
    };
    localStorage.setItem('emergencyAppSettings', JSON.stringify(data));

    // Update avatar name
    if (data.name) {
        document.getElementById('spAvatarName').textContent = data.name;
        // Initials avatar
        const initials = data.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
        document.getElementById('spAvatar').textContent = initials || '👤';
    }

    showToast('✅ Settings saved!');
    setTimeout(closeSettings, 800);
}

function loadSettings() {
    const raw = localStorage.getItem('emergencyAppSettings');
    if (!raw) return;
    try {
        const data = JSON.parse(raw);
        if (data.name) { document.getElementById('spName').value = data.name; document.getElementById('spAvatarName').textContent = data.name; }
        if (data.email) document.getElementById('spEmail').value = data.email;
        if (data.phone) document.getElementById('spPhone').value = data.phone;
        if (data.ecName) document.getElementById('spEcName').value = data.ecName;
        if (data.ecPhone) document.getElementById('spEcPhone').value = data.ecPhone;
        if (data.bloodGroup) document.getElementById('spBloodGroup').value = data.bloodGroup;
        if (data.medical) document.getElementById('spMedical').value = data.medical;
        if (data.vibration !== undefined) document.getElementById('spVibration').checked = data.vibration;
        if (data.sound !== undefined) document.getElementById('spSound').checked = data.sound;
        if (data.autoGreet !== undefined) document.getElementById('spAutoGreet').checked = data.autoGreet;
        if (data.name) {
            const initials = data.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
            document.getElementById('spAvatar').textContent = initials || '👤';
        }
    } catch (e) {
        console.warn('Failed to load settings:', e);
    }
}

function clearSettings() {
    if (!confirm('Clear all saved data?')) return;
    localStorage.removeItem('emergencyAppSettings');
    // Reset fields
    ['spName', 'spEmail', 'spPhone', 'spEcName', 'spEcPhone', 'spMedical'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('spBloodGroup').value = '';
    document.getElementById('spVibration').checked = true;
    document.getElementById('spSound').checked = true;
    document.getElementById('spAutoGreet').checked = true;
    document.getElementById('spAvatar').textContent = '👤';
    document.getElementById('spAvatarName').textContent = 'Your Name';
    showToast('🗑️ Data cleared.');
}
