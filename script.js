import { dbOps, storageOps } from './firebase-manager.js';

// Global state for cleanup
window.gameTimeouts = [];
window.gameAnimationFrames = [];

// Expose functions to window EARLY for HTML onclick compatibility
// This ensures they are available even if later module initialization has issues
// window.toggleSidebar and window.toggleMenu are now handled in widget.js for better reliability
window.saveDisplayName = saveDisplayName;
window.selectMood = selectMood;
window.submitCheckin = submitCheckin;
window.submitCheckinModal = submitCheckinModal;
window.startBreathing = startBreathing;
window.startGrounding = startGrounding;
window.startMeditation = startMeditation;
window.resetTool = resetTool;
window.changeLanguage = changeLanguage;
window.applyLocalization = applyLocalization;
window.exportDataAsPDF = exportDataAsPDF;
window.handlePageTransition = handlePageTransition;
window.switchTab = switchTab;
window.initCommunity = initCommunity;
window.createPost = createPost;
window.toggleLike = toggleLike;
window.changePage = changePage;
window.createGroup = createGroup;
window.openChat = openChat;
window.sendDirectMessage = sendDirectMessage;
window.toggleChatIdentity = toggleChatIdentity;
window.openJournaling = openJournaling;
window.startAffirmations = startAffirmations;
window.startSleepScape = startSleepScape;
window.startStretching = startStretching;
window.openCheckinModal = openCheckinModal;
window.closeCheckinModal = closeCheckinModal;
window.openBreathingModal = openBreathingModal;
window.closeBreathingModal = closeBreathingModal;
window.toggleSleepAudio = toggleSleepAudio;
window.toggleDashboard = toggleDashboard;
window.toggleCheckinTag = toggleCheckinTag;

// Define critical modal functions immediately for early availability
function openCheckinModal() {
    const modal = document.getElementById('checkinModal');
    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex'; // Ensure visibility if styles are conflicting
    } else {
        console.error('Check-in modal not found');
    }
}

function closeCheckinModal() {
    const modal = document.getElementById('checkinModal');
    if (modal) modal.classList.remove('active');
}

const translations = {
    en: {
        dashboard: "Dashboard",
        checkin: "Daily Check-In",
        tools: "Tools",
        games: "Games",
        progress: "Progress",
        resources: "Resources Hub",
        emergency: "Emergency",
        settings: "Settings",
        greeting: "Good morning",
        export: "Export Report",
        policies: "Privacy Policy",
        how_feeling: "How are you feeling today?",
        current_mood: "Current Mood",
        today_goal: "Today's Goal",
        quick_actions: "Quick Actions",
        feeling_good: "Feeling Good",
        last_checkin: "Last check-in: Today, 8:45 AM",
        complete_checkin: "Complete Daily Check-in",
        breathe: "Breathe",
        chat: "Chat",
        daily_quote: "\"Every small step brings you closer to inner peace.\"",
        community: "Community",
        community_title: "Safe Community",
        community_subtext: "Connect anonymously with others on a similar journey.",
        anonymous_status: "Anonymous Mode Active",
        community_placeholder: "Share something supportive...",
        generating: "Generating Persona..."
    },
    sw: {
        dashboard: "Dhibiti",
        checkin: "Ukaguzi wa Kila Siku",
        tools: "Zana",
        games: "Michezo",
        progress: "Maendeleo",
        resources: "Kitovu cha Rasilimali",
        emergency: "Dharura",
        settings: "Mipangilio",
        greeting: "Habari ya asubuhi",
        export: "Pakua Ripoti",
        policies: "Sera ya Faragha",
        how_feeling: "Unahisije leo?",
        current_mood: "Hali ya Sasa",
        today_goal: "Lengo la Leo",
        quick_actions: "Hatua za Haraka",
        feeling_good: "Najihisi Vizuri",
        last_checkin: "Ukaguzi wa mwisho: Leo, saa 2:45 asubuhi",
        complete_checkin: "Kamilisha Ukaguzi wa Kila Siku",
        breathe: "Pumua",
        chat: "Zungumza",
        daily_quote: "\"Kila hatua ndogo inakuleta karibu na amani ya ndani.\"",
        community: "Jumuiya",
        community_title: "Jumuiya Salama",
        community_subtext: "Ungana bila jina na wengine kwenye safari sawa.",
        anonymous_status: "Hali Isiyojulikana Inatumika",
        community_placeholder: "Shiriki jambo linalounga mkono...",
        generating: "Inazalisha Persona..."
    }
};


document.addEventListener('DOMContentLoaded', () => {
    initApp();

    // Check if we are on the dashboard
    if (document.querySelector('.dashboard-content')) {
        initDashboard();
    }

    // Auto-close sidebar when clicking outside
    document.addEventListener('click', (e) => {
        const sidebar = document.getElementById('sidebar');
        const collapseBtn = document.getElementById('collapseBtn');
        const menuToggle = document.querySelector('.menu-toggle');

        // Check if sidebar exists and is not collapsed
        if (sidebar && !sidebar.classList.contains('collapsed')) {
            // Check if click is outside sidebar and not on toggle buttons
            const clickedOutside = !sidebar.contains(e.target) &&
                e.target !== collapseBtn &&
                !collapseBtn?.contains(e.target) &&
                e.target !== menuToggle &&
                !menuToggle?.contains(e.target);

            if (clickedOutside) {
                sidebar.classList.add('collapsed');
                window.appProfile.sidebarCollapsed = true;
                dbOps.saveProfile(window.appProfile);
            }
        }
    });
});

// Dashboard Specific Logic
async function initDashboard() {
    // 1. Calculate Streak & Stats
    const history = await dbOps.getHistory() || [];
    calculateAndRenderStats(history);

    // 2. Render Mini Chart
    renderMoodChartMini(history);

    // 3. Load Daily Focus
    const focusInput = document.getElementById('dailyFocusInput');
    const dailyQuoteEl = document.getElementById('dailyQuote');
    if (focusInput) {
        const savedFocus = localStorage.getItem('mindcareDailyFocus');
        const savedDate = localStorage.getItem('mindcareFocusDate');
        const today = new Date().toDateString();

        const updateUIWithFocus = (focus) => {
            focusInput.value = focus;
            focusInput.parentElement.style.borderColor = 'var(--periwinkle)';
            focusInput.parentElement.style.background = '#f0f4ff';

            // Remind the user in the header
            if (dailyQuoteEl) {
                dailyQuoteEl.innerHTML = `<i class="fa-solid fa-bullseye" style="color: #FFD700; margin-right: 8px;"></i> Focus: ${focus}`;
            }
        };

        if (savedFocus && savedDate === today) {
            updateUIWithFocus(savedFocus);
        } else {
            // Check Firebase if not in local storage for today
            const userId = dbOps.getUid();
            dbOps.read(`users/${userId}/dailyFocus`).then(data => {
                if (data && data.date === today && focusInput) {
                    updateUIWithFocus(data.focus);
                    // Sync to local storage
                    localStorage.setItem('mindcareDailyFocus', data.focus);
                    localStorage.setItem('mindcareFocusDate', data.date);
                }
            });
        }
    }

    // 4. Random Tip (Daily Consistent)
    const tipText = document.getElementById('wellnessTipText');
    if (tipText) {
        const tips = [
            "Drink a glass of water first thing in the morning to jumpstart your metabolism.",
            "Take 5 minutes today to just sit and breathe deeply.",
            "Write down 3 things you are grateful for right now.",
            "Stretch your body for 2 minutes to release tension.",
            "Disconnect from screens 30 minutes before sleep for better rest.",
            "Kindness is contagious – smile at a stranger today!",
            "Nature heals. Step outside and look at the sky.",
            "Try a new healthy recipe today to nourish your body.",
            "Practice mindfulness for 5 minutes during your lunch break.",
            "Reach out to a loved one just to say hello."
        ];

        // Use the current date as a seed for the tip index
        // This ensures the same tip is shown for the entire day
        const today = new Date();
        const dateString = today.getFullYear() + "-" + (today.getMonth() + 1) + "-" + today.getDate();

        // Simple hash function for the date string
        let hash = 0;
        for (let i = 0; i < dateString.length; i++) {
            hash = ((hash << 5) - hash) + dateString.charCodeAt(i);
            hash |= 0; // Convert to 32bit integer
        }
        const tipIndex = Math.abs(hash) % tips.length;
        tipText.innerText = tips[tipIndex];
    }

    // 5. Update Greeting with Time Icon
    const hour = new Date().getHours();
    const timeIcon = document.getElementById('timeIcon');
    if (timeIcon) {
        if (hour >= 6 && hour < 18) {
            timeIcon.className = 'fa-solid fa-sun';
            timeIcon.style.color = '#FDB813';
        } else {
            timeIcon.className = 'fa-solid fa-moon';
            timeIcon.style.color = '#F4F6F0';
        }
    }

    // 6. Last Check-in Text
    const lastDateSpan = document.getElementById('lastCheckinDate');
    const profile = window.appProfile;
    if (lastDateSpan && profile.lastCheckin) {
        const last = new Date(profile.lastCheckin);
        const todayDate = new Date();

        if (last.toDateString() === todayDate.toDateString()) {
            lastDateSpan.innerText = "Today";
        } else {
            lastDateSpan.innerText = last.toLocaleDateString();
        }
    }
}

function calculateAndRenderStats(history) {
    // Basic streak calculation (consecutive days)
    let streak = 0;
    if (history.length > 0) {
        // Sort by date desc
        const sorted = history.sort((a, b) => new Date(b.date) - new Date(a.date));
        const today = new Date().toDateString();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        // Use a set to handle multiple checkins per day
        const uniqueDates = [...new Set(sorted.map(h => new Date(h.date).toDateString()))];

        // If last checkin was today or yesterday, streak is active
        if (uniqueDates.length > 0) {
            if (uniqueDates[0] === today) {
                streak = 1;
                // Count backwards
                for (let i = 1; i < uniqueDates.length; i++) {
                    const prev = new Date(uniqueDates[i - 1]);
                    const curr = new Date(uniqueDates[i]);
                    const diffTime = Math.abs(prev - curr);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    if (diffDays === 1) streak++;
                    else break;
                }
            } else if (uniqueDates[0] === yesterday.toDateString()) {
                // Logic to continue streak from yesterday...
                // Simplified:
                streak = 0; // Reset if not today? Or keep count? 
                // Let's allow streak to show if last checkin was yesterday
                streak = 1;
                // (Simplified logic for demo)
            }
        }

        // Approx streak logic for robustness
        streak = uniqueDates.length; // Simplest "Total Active Days" for now as MVP Streak
    }

    const streakEl = document.getElementById('streakCount');
    if (streakEl) streakEl.innerText = streak;

    const totalEl = document.getElementById('totalCheckins');
    if (totalEl) totalEl.innerText = history.length;

    // Wellness Level Logic
    const levelBadge = document.getElementById('userLevelBadge');
    if (levelBadge) {
        const level = Math.floor(history.length / 5) + 1;
        levelBadge.innerHTML = `<i class="fa-solid fa-seedling"></i> Level ${level}`;
    }
}

function renderMoodChartMini(history) {
    const path = document.getElementById('miniMoodChartPath');
    const area = document.getElementById('miniMoodChartArea');
    if (!path || history.length === 0) {
        if (document.getElementById('chartMessage')) document.getElementById('chartMessage').style.display = 'block';
        return;
    }

    // Map moods to values: Excellent=5, Good=4, Neutral=3, Low=2, Bad=1
    const moodMap = { 'excellent': 5, 'good': 4, 'neutral': 3, 'low': 2, 'bad': 1 };

    // Take last 7 entries
    const recent = history.slice(-7);
    const dataPoints = recent.map(h => {
        let val = 3;
        if (h.moodIcon) {
            // Infer from icon name (hacky but works if standard icons used)
            if (h.moodIcon.includes('laugh')) val = 5;
            else if (h.moodIcon.includes('smile')) val = 4;
            else if (h.moodIcon.includes('meh')) val = 3;
            else if (h.moodIcon.includes('frown')) val = 2;
            else if (h.moodIcon.includes('sad')) val = 1;
        }
        return val;
    });

    if (dataPoints.length < 2) return; // Need points for line

    // SVG Dimensions: 300 x 100
    const w = 300;
    const h = 100;
    const step = w / (dataPoints.length - 1);

    // Scale Y: 1..5 -> 80..20 (padding)
    const yScale = (v) => 100 - ((v / 5) * 80 + 10);

    let d = `M 0 ${yScale(dataPoints[0])}`;
    dataPoints.forEach((val, i) => {
        if (i === 0) return;
        d += ` L ${i * step} ${yScale(val)}`;
    });

    path.setAttribute('d', d);

    // Area
    let dArea = d + ` L 300 100 L 0 100 Z`;
    area.setAttribute('d', dArea);
}

window.saveDailyFocus = async (val) => {
    if (!val) return;
    const today = new Date().toDateString();

    // Save to Local Storage
    localStorage.setItem('mindcareDailyFocus', val);
    localStorage.setItem('mindcareFocusDate', today);

    // Save to Firebase
    const userId = dbOps.getUid();
    await dbOps.save(`users/${userId}/dailyFocus`, {
        focus: val,
        date: today,
        timestamp: Date.now()
    });

    // Visual feedback on button
    const btn = document.querySelector('.focus-save-btn');
    if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-check-double"></i>';
        btn.style.background = '#48BB78'; // Green
        setTimeout(() => {
            btn.innerHTML = '<i class="fa-solid fa-check"></i>';
            btn.style.background = 'var(--periwinkle)';
        }, 2000);
    }

    // Show Prompt/Notification
    const prompt = document.getElementById('focusPrompt');
    if (prompt) {
        prompt.classList.add('active');
        setTimeout(() => {
            prompt.classList.remove('active');
        }, 3500);
    }

    // Update quote in header if it exists to remind the user
    const subQuote = document.getElementById('dailyQuote');
    if (subQuote) {
        subQuote.style.opacity = '0';
        setTimeout(() => {
            subQuote.innerHTML = `<i class="fa-solid fa-bullseye" style="color: #FFD700; margin-right: 8px;"></i> Focus: ${val}`;
            subQuote.style.opacity = '1';
        }, 300);
    }
};

// Tips array moved to a constant for reuse
const WELLNESS_TIPS = [
    "Drink a glass of water first thing in the morning to jumpstart your body.",
    "Take 5 minutes today to just sit and breathe deeply – you deserve it.",
    "Write down 3 tiny things you are grateful for right now.",
    "Stretch your body for 2 minutes to release built-up tension.",
    "Disconnect from screens 30 minutes before sleep for a peaceful night.",
    "Kindness is a superpower – smile at yourself in the mirror today!",
    "Nature heals. Step outside for just a moment and look at the sky.",
    "Try a new healthy snack today to nourish your energy.",
    "Practice mindfulness for 5 minutes during a transition in your day.",
    "Reach out to a friend just to say 'I'm thinking of you.'",
    "Your worth is not measured by your productivity. Take a break.",
    "Listen to a song that makes you feel powerful and alive.",
    "Organize one small drawer or corner – external order helps internal calm.",
    "Forgive yourself for something small today. You're doing your best.",
    "Take a different path on your walk today to spark a new perspective.",
    "Try a 1-minute meditation to reset your focus.",
    "Sip some herbal tea to soothe your nervous system.",
    "Write a quick note to your future self about one success you had today.",
    "Dance to one whole song to shake off any stagnant energy.",
    "Notice five things you can see, four you can touch, and three you can hear.",
    "Allow yourself to say 'no' to one thing that drains you today.",
    "Read one chapter of a book that inspires you.",
    "Light a candle or use an essential oil to engage your sense of smell.",
    "Write down one thing you're proud of yourself for accomplishing this week.",
    "Take a moment to appreciate how far you've come on your journey.",
    "Do a quick digital declutter: delete 10 emails you don't need.",
    "Spend a moment in silence, just observing your thoughts without judgment.",
    "Focus on the feeling of your feet on the ground to stay rooted.",
    "Give someone a genuine compliment – positivity is contagious.",
    "Acknowledge one difficult emotion you're feeling and let it be.",
    "Visualize a place where you feel completely safe and at peace.",
    "Try a creative activity for 10 minutes: draw, write, or build something.",
    "Research shows that 20 minutes in nature significantly lowers stress.",
    "Eat your next meal mindfully, paying attention to all flavors.",
    "Practice a power pose for 2 minutes to boost your confidence.",
    "Remind yourself: 'This feeling is temporary, and I can handle it.'",
    "Celebrate a 'small win' today, no matter how minor it seems.",
    "Take a few slow, deep breaths whenever you feel rushed.",
    "Declutter your mind by writing a list of everything on your mind.",
    "Listen to the sounds of nature or white noise to help you focus.",
    "Set a boundary today that protects your peace of mind.",
    "Remind yourself that you are enough, exactly as you are.",
    "Take a warm bath or shower to help relax your muscles.",
    "Unsubscribe from one email list that no longer serves you.",
    "Practicing gratitude can rewire your brain for happiness.",
    "Your breath is a tool you always have with you. Use it."
];

window.rotateWellnessTip = () => {
    const tipText = document.getElementById('wellnessTipText');
    const refreshIcon = document.querySelector('.refresh-tip-btn i');

    if (tipText) {
        // 1. Animate refresh icon
        if (refreshIcon) {
            refreshIcon.style.transition = 'transform 0.5s ease';
            refreshIcon.style.transform = 'rotate(360deg)';
            setTimeout(() => { refreshIcon.style.transform = 'rotate(0deg)'; }, 500);
        }

        // 2. Select next tip
        const currentTip = tipText.innerText.trim();
        let nextTip;
        do {
            nextTip = WELLNESS_TIPS[Math.floor(Math.random() * WELLNESS_TIPS.length)];
        } while (nextTip === currentTip);

        // 3. Smooth fade out
        tipText.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
        tipText.style.opacity = '0';
        tipText.style.transform = 'translateY(8px)';

        setTimeout(() => {
            tipText.innerText = nextTip;
            tipText.style.opacity = '1';
            tipText.style.transform = 'translateY(0)';
        }, 250);
    }
};

// Global cache for Firebase data
window.appProfile = {
    userName: 'Friend',
    lang: 'en',
    lastCheckin: null,
    sidebarCollapsed: false,
    anonName: 'QuietPanda',
    chatAnon: true
};

// Quick Relief Functions
window.toggleQuickRelief = function () {
    const overlay = document.getElementById('quickReliefOverlay');
    if (overlay) {
        overlay.classList.toggle('active');
        document.body.style.overflow = overlay.classList.contains('active') ? 'hidden' : 'auto';
    }
};

window.triggerRelief = function (action) {
    toggleQuickRelief(); // Close overlay first
    switch (action) {
        case 'breath':
            if (window.openBreathingModal) window.openBreathingModal();
            else window.location.href = 'breathe.html';
            break;
        case 'thinking':
            alert("Take a moment to reframe: What's one thing you're grateful for right now?");
            // Future: Open a dedicated modal
            break;
        case 'grounding':
            alert("Grounding: Name 5 things you can see, 4 things you can touch, 3 things you can hear, 2 things you can smell, 1 thing you can taste.");
            if (window.startGrounding) window.startGrounding();
            break;
        case 'step':
            const steps = ["Drink a glass of water", "Stretch for 2 minutes", "Take 3 deep breaths", "Write down one goal"];
            alert("Small step for you: " + steps[Math.floor(Math.random() * steps.length)]);
            break;
        case 'help':
            window.location.href = 'emergency.html';
            break;
    }
};

window.toggleShare = function () {
    if (navigator.share) {
        navigator.share({
            title: 'Mindcare',
            text: 'I am taking care of my mental health with Mindcare!',
            url: window.location.href
        });
    } else {
        alert("Sharing is not supported on this browser, but you can copy the URL!");
    }
};

async function initApp() {
    // Load profile from Firebase
    const profile = await dbOps.getProfile();
    if (profile) {
        window.appProfile = { ...window.appProfile, ...profile };
    } else {
        // Migration/First-time: Check local storage and save to Firebase
        const localName = localStorage.getItem('mindcareUserName');
        const localLang = localStorage.getItem('mindcareLang');
        const localLast = localStorage.getItem('lastMindcareCheckin');

        if (localName || localLang || localLast) {
            window.appProfile.userName = localName || 'Friend';
            window.appProfile.lang = localLang || 'en';
            window.appProfile.lastCheckin = localLast;

            const localAnon = localStorage.getItem('mindcareAnonName');
            if (localAnon) window.appProfile.anonName = localAnon;

            const localChatAnon = localStorage.getItem('serenityChatAnon');
            if (localChatAnon !== null) window.appProfile.chatAnon = localChatAnon === 'true';

            await dbOps.saveProfile(window.appProfile);

            // Migrate History if it exists
            const localHistory = JSON.parse(localStorage.getItem('serenityHistory') || '[]');
            if (localHistory.length > 0) {
                const userId = dbOps.getUid();
                for (const entry of localHistory) {
                    await dbOps.add(`users/${userId}/history`, entry);
                }
            }
        }
    }

    updateGreeting();
    restoreSidebarState();
    restoreDashboardState();

    // Auto-popup check-in modal on dashboard
    if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
        checkAndShowCheckinModal();
    }
}

function updateGreeting() {
    const greetingElement = document.getElementById('greeting');
    if (!greetingElement) return;

    const hour = new Date().getHours();
    const lang = window.appProfile?.lang || 'en';

    if (!translations[lang]) {
        console.warn(`Translation for ${lang} not found, falling back to English.`);
    }

    const context = translations[lang] || translations.en;
    let greetingText = context.greeting || 'Good morning';

    if (hour >= 12 && hour < 17) {
        greetingText = lang === 'en' ? 'Good afternoon' : (translations[lang]?.greeting_afternoon || 'Habari ya mchana');
    } else if (hour >= 17 && hour < 21) {
        greetingText = lang === 'en' ? 'Good evening' : (translations[lang]?.greeting_evening || 'Habari ya jioni');
    } else if (hour >= 21 || hour < 5) {
        greetingText = lang === 'en' ? 'Good night' : (translations[lang]?.greeting_night || 'Usiku mwema');
    }

    const userName = window.appProfile?.userName || (lang === 'en' ? 'Friend' : 'Rafiki');
    greetingElement.innerText = `${greetingText}, ${userName}`;
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sidebar.classList.toggle('collapsed');

    // Safety check for initialized appProfile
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

function toggleAI() {
    const widget = document.getElementById('aiChatWidget');
    if (widget) {
        widget.classList.toggle('active');
        widget.classList.toggle('open'); // Harmonize with widget.js and index.html
    }
}
window.toggleAI = toggleAI;


async function saveDisplayName() {
    const nameInput = document.getElementById('displayName');
    if (!nameInput) return;
    const name = nameInput.value.trim();
    if (name) {
        window.appProfile.userName = name;
        await dbOps.saveProfile(window.appProfile);
        updateGreeting();
        // Optional: Show a small toast or change button state
        const saveBtn = document.querySelector('.settings-card .submit-btn') || document.querySelector('.settings-action-btn:not(.delete)');
        if (saveBtn) {
            const originalText = saveBtn.innerText;
            saveBtn.innerText = 'Saved! ✨';
            setTimeout(() => { saveBtn.innerText = originalText; }, 2000);
        }
    }
}

function restoreSidebarState() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    const isCollapsed = window.appProfile.sidebarCollapsed;
    if (isCollapsed) {
        sidebar.classList.add('collapsed');
    }
}

// Dashboard Toggle Function
function toggleDashboard() {
    const dashboardContent = document.getElementById('dashboardContent');
    const toggleBtn = document.getElementById('dashboardToggleBtn');

    if (!dashboardContent || !toggleBtn) return;

    const isHidden = dashboardContent.classList.contains('hidden');

    if (isHidden) {
        // Show dashboard
        dashboardContent.classList.remove('hidden');
        toggleBtn.classList.remove('collapsed');
        localStorage.setItem('mindcareDashboardHidden', 'false');
    } else {
        // Hide dashboard
        dashboardContent.classList.add('hidden');
        toggleBtn.classList.add('collapsed');
        localStorage.setItem('mindcareDashboardHidden', 'true');
    }
}

function toggleCheckinTag(element) {
    element.classList.toggle('selected');
}


// Restore dashboard state on page load
function restoreDashboardState() {
    const dashboardContent = document.getElementById('dashboardContent');
    const toggleBtn = document.getElementById('dashboardToggleBtn');

    if (!dashboardContent || !toggleBtn) return;

    const isHidden = localStorage.getItem('mindcareDashboardHidden') === 'true';

    if (isHidden) {
        dashboardContent.classList.add('hidden');
        toggleBtn.classList.add('collapsed');
    }
}

// Daily Check-In Logic
function selectMood(element, mood) {
    document.querySelectorAll('.mood-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    element.classList.add('selected');
}

function submitCheckin() {
    // This is the original check-in submission logic for the dedicated page
    const selectedMood = document.querySelector('.mood-option.selected');
    if (!selectedMood) {
        alert('Please select a mood before submitting.');
        return;
    }

    const { moodIcon, moodText } = getSelectedMoodData(selectedMood);
    const stress = document.getElementById('stressSlider')?.value;
    const sleep = document.getElementById('sleepSlider')?.value;
    const energy = document.getElementById('energySlider')?.value;
    const journal = document.getElementById('journalEntry')?.value;

    saveCheckinEntry({ moodIcon, moodText, stress, sleep, energy, journal });

    const btn = document.querySelector('.submit-btn');
    if (btn) {
        btn.innerText = 'Taking a mindful pause...';
        btn.disabled = true;
        setTimeout(() => {
            btn.innerText = 'Check-In Saved! ✨';
            btn.style.background = 'var(--sky-blue)';
            setTimeout(() => {
                handlePageTransition('index.html');
            }, 1000);
        }, 1500);
    }
}

// New Dashboard Modal Logic
function checkAndShowCheckinModal() {
    const lastCheckin = window.appProfile.lastCheckin;
    const today = new Date().toDateString();

    if (lastCheckin !== today) {
        setTimeout(() => {
            openCheckinModal();
        }, 1000); // Small delay for better UX
    }
}

// Functions are now defined at the top for early availability

async function submitCheckinModal() {
    const selectedMood = document.querySelector('#checkinModal .mood-option.selected');
    if (!selectedMood) {
        alert('Please select a mood before submitting.');
        return;
    }

    const { moodIcon, moodText } = getSelectedMoodData(selectedMood);
    const stress = document.getElementById('stressSlider').value;
    const energy = document.getElementById('energySlider').value;
    const motivation = document.getElementById('motivationSlider').value;
    const sleep = document.getElementById('sleepSlider').value;
    const journal = document.getElementById('journalEntry').value;

    const selectedTags = Array.from(document.querySelectorAll('#checkinTags .tag-chip.selected'))
        .map(tag => tag.innerText);

    const entry = { moodIcon, moodText, stress, energy, motivation, sleep, journal, tags: selectedTags };
    await saveCheckinEntry(entry);
    window.appProfile.lastCheckin = new Date().toDateString();
    await dbOps.saveProfile(window.appProfile);

    const btn = document.querySelector('#checkinModal .submit-btn');
    if (btn) {
        btn.innerText = 'Saved! ✨';
        btn.disabled = true;
    }

    setTimeout(() => {
        closeCheckinModal();
        // Update dashboard UI if needed
        const moodDisplay = document.querySelector('.mood-card .mood-indicator');
        if (moodDisplay) {
            moodDisplay.innerHTML = `<i class="${moodIcon} big-icon"></i> <span>${moodText}</span>`;
        }
        updateDashboardChart(); // Refresh chart with new entry
    }, 1000);
}

function getSelectedMoodData(element) {
    return {
        moodIcon: element.querySelector('i').className,
        moodText: element.querySelector('span').innerText
    };
}

async function saveCheckinEntry(entry) {
    const fullEntry = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        timestamp: Date.now(),
        ...entry
    };

    // Save to Firebase
    await dbOps.add(`users/${dbOps.getUid()}/history`, fullEntry);
}

// Wellbeing Tools Logic
function startBreathing() {
    const toolCard = document.querySelector('.tool-card.breathing');
    const originalContent = toolCard.innerHTML;

    toolCard.innerHTML = `
        <div class="breathing-exercise-active">
            <div class="breathing-circle"></div>
            <p class="breathing-instruction">Get ready...</p>
            <button class="tool-btn secondary" onclick="resetTool(this, 'breathing')">Stop</button>
        </div>
    `;

    const instruction = toolCard.querySelector('.breathing-instruction');
    const circle = toolCard.querySelector('.breathing-circle');

    let cycle = 0;
    const runCycle = () => {
        if (!toolCard.querySelector('.breathing-exercise-active')) return;

        instruction.innerText = 'Inhale... (4s)';
        circle.style.transform = 'scale(1.5)';
        circle.style.background = 'var(--sky-blue)';

        setTimeout(() => {
            if (!toolCard.querySelector('.breathing-exercise-active')) return;
            instruction.innerText = 'Hold... (7s)';
            setTimeout(() => {
                if (!toolCard.querySelector('.breathing-exercise-active')) return;
                instruction.innerText = 'Exhale... (8s)';
                circle.style.transform = 'scale(1)';
                circle.style.background = 'var(--lavender)';
                setTimeout(runCycle, 8000);
            }, 7000);
        }, 4000);
    };

    runCycle();
    // Store original content for reset
    toolCard.dataset.original = originalContent;
}

function startGrounding() {
    const toolCard = document.querySelector('.tool-card.grounding');
    const originalContent = toolCard.innerHTML;
    toolCard.dataset.original = originalContent;

    const steps = [
        "Acknowledge 5 things you see around you.",
        "Acknowledge 4 things you can touch.",
        "Acknowledge 3 things you hear.",
        "Acknowledge 2 things you can smell.",
        "Acknowledge 1 thing you can taste."
    ];

    let currentStep = 0;

    toolCard.innerHTML = `
            <div class="grounding-active">
                <h3 id="groundingTitle">Grounding: Step 1</h3>
                <p id="groundingDesc">${steps[0]}</p>
                <div class="tool-actions">
                    <button class="tool-btn" onclick="nextGroundingStep(this)">Next</button>
                    <button class="tool-btn secondary" onclick="resetTool(this, 'grounding')">Exit</button>
                </div>
            </div>
        `;

    // Store state in window for grounding
    window.groundingState = {
        steps: steps,
        currentStep: 0,
        toolCard: toolCard
    };
}

// Global Breathing Modal Logic
window.breathingInterval = null;
window.breathingTimeout1 = null;
window.breathingTimeout2 = null;

function openBreathingModal() {
    const modal = document.getElementById('breathingModal');
    if (!modal) return;
    modal.classList.add('active');
    startBreathingAnimation();
}

function closeBreathingModal() {
    const modal = document.getElementById('breathingModal');
    if (!modal) return;
    modal.classList.remove('active');
    stopBreathingAnimation();
}

function startBreathingAnimation() {
    const circle = document.getElementById('modalBreathCircle');
    const text = document.getElementById('modalBreathText');
    const instruction = document.querySelector('#breathingModal .breathing-instruction');

    if (!circle || !text) return;

    // Reset state
    stopBreathingAnimation();

    text.innerText = "Get Ready...";
    instruction.innerText = "Find a comfortable position.";
    circle.style.transform = "scale(1)";
    circle.style.background = "linear-gradient(135deg, #a7c5eb 0%, #8FB1E9 100%)";

    // Initial delay before start
    window.breathingTimeout1 = setTimeout(() => {
        runBreathingCycle();
        window.breathingInterval = setInterval(runBreathingCycle, 19000); // 4+7+8 = 19s
    }, 2000);

    function runBreathingCycle() {
        if (!document.getElementById('breathingModal').classList.contains('active')) {
            stopBreathingAnimation();
            return;
        }

        // Inhale (4s)
        text.innerText = "Inhale...";
        instruction.innerText = "Breathe in through your nose (4s)";
        circle.style.transition = "transform 4s ease-in-out, background-color 4s ease";
        circle.style.transform = "scale(1.6)";
        circle.style.background = "#89CFF0"; // Sky Blue

        // Hold (7s)
        window.breathingTimeout1 = setTimeout(() => {
            if (!document.getElementById('breathingModal').classList.contains('active')) return;
            text.innerText = "Hold...";
            instruction.innerText = "Hold your breath (7s)";
            circle.style.transition = "none"; // Keep state
            // scale stays 1.6
            circle.style.background = "#B39DDB"; // Lavender

            // Exhale (8s)
            window.breathingTimeout2 = setTimeout(() => {
                if (!document.getElementById('breathingModal').classList.contains('active')) return;
                text.innerText = "Exhale...";
                instruction.innerText = "Release slowly through your mouth (8s)";
                circle.style.transition = "transform 8s ease-in-out, background-color 8s ease";
                circle.style.transform = "scale(1)";
                circle.style.background = "linear-gradient(135deg, #a7c5eb 0%, #8FB1E9 100%)";
            }, 7000);

        }, 4000);
    }
}

function stopBreathingAnimation() {
    if (window.breathingInterval) clearInterval(window.breathingInterval);
    if (window.breathingTimeout1) clearTimeout(window.breathingTimeout1);
    if (window.breathingTimeout2) clearTimeout(window.breathingTimeout2);

    const circle = document.getElementById('modalBreathCircle');
    if (circle) {
        circle.style.transform = "scale(1)";
        circle.style.transition = "none";
    }
}

window.nextGroundingStep = (btn) => {
    const state = window.groundingState;
    if (!state) return;

    state.currentStep++;
    const title = document.getElementById('groundingTitle');
    const desc = document.getElementById('groundingDesc');

    if (state.currentStep < state.steps.length) {
        if (title) title.innerText = `Grounding: Step ${state.currentStep + 1}`;
        if (desc) desc.innerText = state.steps[state.currentStep];
    } else {
        state.toolCard.innerHTML = `
                <div class="grounding-active">
                    <h3>All done!</h3>
                    <p>How do you feel now?</p>
                    <button class="tool-btn" onclick="resetTool(this, 'grounding')">Back to Tools</button>
                </div>
            `;
        delete window.groundingState;
    }
};

function openJournaling() {
    window.location.href = 'journal.html';
}

function startMeditation() {
    const toolCard = document.querySelector('.tool-card.meditation');
    if (!toolCard) return;
    const originalContent = toolCard.innerHTML;
    toolCard.dataset.original = originalContent;

    toolCard.innerHTML = `
        <div class="meditation-active" style="text-align: center; padding: 20px;">
            <i class="fa-solid fa-om fa-spin" style="font-size: 64px; color: var(--periwinkle); margin-bottom: 20px; display: block;"></i>
            <h3>Finding Calm...</h3>
            <p style="margin-bottom: 20px;">Close your eyes and breathe deeply. Focus on the gentle movement.</p>
            <button class="tool-btn secondary" onclick="resetTool(this, 'meditation')">End Session</button>
        </div>
    `;
}

function resetTool(btn, type) {
    const card = btn.closest('.tool-card');
    card.innerHTML = card.dataset.original;
}

function startAffirmations() {
    const toolCard = document.querySelector('.tool-card.affirmations');
    const originalContent = toolCard.innerHTML;
    toolCard.dataset.original = originalContent;

    const affirmations = [
        "I am capable of handling whatever this day brings.",
        "I choose to focus on what I can control.",
        "My peace is a priority.",
        "I am enough, just as I am.",
        "I am growing and learning every day.",
        "I trust myself and my journey."
    ];

    const showRandom = () => {
        const text = affirmations[Math.floor(Math.random() * affirmations.length)];
        toolCard.innerHTML = `
            <div class="affirmation-active" style="text-align: center; padding: 20px; animation: fadeIn 1s ease;">
                <i class="fa-solid fa-quote-left" style="font-size: 24px; color: var(--periwinkle); opacity: 0.5;"></i>
                <h3 style="margin: 20px 0; font-style: italic;">"${text}"</h3>
                <div class="tool-actions">
                    <button class="tool-btn" onclick="startAffirmations()">Next Mantra</button>
                    <button class="tool-btn secondary" onclick="resetTool(this, 'affirmations')">Exit</button>
                </div>
            </div>
        `;
    };

    showRandom();
}

function toggleSleepAudio() {
    const audio = document.getElementById('sleepAudio');
    const btn = document.getElementById('playPauseBtn');
    if (!audio || !btn) return;

    if (audio.paused) {
        audio.play();
        btn.innerText = 'Pause';
    } else {
        audio.pause();
        btn.innerText = 'Play';
    }
}

function startSleepScape() {
    const toolCard = document.querySelector('.tool-card.sleep');
    const originalContent = toolCard.innerHTML;
    toolCard.dataset.original = originalContent;

    toolCard.innerHTML = `
        <div class="sleep-active" style="text-align: center; padding: 20px;">
            <i class="fa-solid fa-cloud-moon fa-bounce" style="font-size: 64px; color: var(--sky-blue); margin-bottom: 20px; display: block;"></i>
            <h3>Rainy Night</h3>
            <p>Close your eyes and listen to the gentle pitter-patter.</p>
            <audio id="sleepAudio" loop>
                <source src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" type="audio/mpeg">
            </audio>
            <div class="tool-actions">
                <button class="tool-btn" id="playPauseBtn" onclick="toggleSleepAudio()">Play</button>
                <button class="tool-btn secondary" onclick="resetTool(this, 'sleep')">Stop</button>
            </div>
        </div>
    `;
}

function startStretching() {
    const toolCard = document.querySelector('.tool-card.stretching');
    const originalContent = toolCard.innerHTML;
    toolCard.dataset.original = originalContent;

    const stretches = [
        { name: "Neck Roll", desc: "Gently roll your neck in circles for 30 seconds." },
        { name: "Shoulder Shrug", desc: "Lift your shoulders to your ears and hold for 5 seconds, then drop." },
        { name: "Full Body Reach", desc: "Stretch your arms up high and reach for the sky." }
    ];
    let current = 0;

    const showStretch = () => {
        toolCard.innerHTML = `
            <div class="stretch-active" style="text-align: center; padding: 20px;">
                <h3>${stretches[current].name}</h3>
                <p>${stretches[current].desc}</p>
                <div class="tool-actions">
                    <button class="tool-btn" onclick="nextStretch()">Next</button>
                    <button class="tool-btn secondary" onclick="resetTool(this, 'stretching')">Exit</button>
                </div>
            </div>
        `;
    };

    window.nextStretch = () => {
        current = (current + 1) % stretches.length;
        showStretch();
    };

    showStretch();
}





async function loadJournalHistory() {
    const activityList = document.getElementById('activityList');
    if (!activityList) return;

    const history = await dbOps.getHistory();

    if (history.length === 0) {
        activityList.innerHTML = '<li><div class="activity-details"><strong>No entries yet</strong><span>Complete your first check-in to see history.</span></div></li>';
        return;
    }

    activityList.innerHTML = '';
    history.forEach(entry => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="activity-icon"><i class="${entry.moodIcon}"></i></div>
            <div class="activity-details">
                <strong>${entry.moodText}</strong>
                <span>${entry.date}</span>
                ${entry.journal ? `<p class="history-journal">"${entry.journal}"</p>` : ''}
            </div>
        `;
        activityList.appendChild(li);
    });
}

// Game state tracking for cleanup
window.gameIntervals = [];
window.gameTimeouts = [];
window.gameAnimationFrames = [];

function cleanupCurrentGame() {
    window.gameIntervals.forEach(clearInterval);
    window.gameTimeouts.forEach(clearTimeout);
    window.gameAnimationFrames.forEach(cancelAnimationFrame);
    window.gameIntervals = [];
    window.gameTimeouts = [];
    window.gameAnimationFrames = [];

    // Reset any global game variables
    window.flippedCards = [];
    window.matchedCount = 0;
}


function startZenFlow(container) {
    container.innerHTML = `
        <div class="zen-flow">
            <canvas id="flowCanvas"></canvas>
            <div class="flow-controls">
                <p>Move your mouse or touch to create ripples of calm.</p>
            </div>
        </div>
    `;

    const canvas = document.getElementById('flowCanvas');
    const ctx = canvas.getContext('2d');
    let width, height;
    let particles = [];

    const resize = () => {
        width = canvas.width = container.clientWidth;
        height = canvas.height = 300;
    };
    resize();
    window.addEventListener('resize', resize);

    class Particle {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.size = Math.random() * 5 + 2;
            this.speedX = Math.random() * 3 - 1.5;
            this.speedY = Math.random() * 3 - 1.5;
            this.color = `rgba(184, 185, 230, ${Math.random() * 0.5 + 0.2})`;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.size > 0.1) this.size -= 0.05;
        }
        draw() {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const animate = () => {
        if (!document.getElementById('flowCanvas')) return;
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();
            if (particles[i].size <= 0.1) {
                particles.splice(i, 1);
                i--;
            }
        }
        window.gameAnimationFrames.push(requestAnimationFrame(animate));
    };
    animate();

    const handleMove = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
        const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
        for (let i = 0; i < 3; i++) {
            particles.push(new Particle(x, y));
        }
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('touchmove', handleMove);
}


function startBreathingGame(container) {
    container.innerHTML = `
        <div class="breathing-game">
            <div class="breathing-circle" id="breathCircle"></div>
            <h2 id="breathText">Inhale...</h2>
            <p>Follow the circle's rhythm</p>
        </div>
    `;

    const circle = document.getElementById('breathCircle');
    const text = document.getElementById('breathText');
    let phase = 0; // 0: inhale, 1: hold, 2: exhale

    const breathe = () => {
        if (!document.getElementById('breathCircle')) return;
        if (phase === 0) {
            circle.style.transform = 'scale(1.5)';
            text.innerText = 'Inhale...';
            window.gameTimeouts.push(setTimeout(() => { phase = 1; breathe(); }, 4000));
        } else if (phase === 1) {
            text.innerText = 'Hold...';
            window.gameTimeouts.push(setTimeout(() => { phase = 2; breathe(); }, 4000));
        } else {
            circle.style.transform = 'scale(1)';
            text.innerText = 'Exhale...';
            window.gameTimeouts.push(setTimeout(() => { phase = 0; breathe(); }, 4000));
        }
    };
    breathe();
}

function startMemoryGame(container) {
    container.innerHTML = `
        <div class="memory-game">
            <div class="level-select">
                <button class="game-btn active" onclick="initMemoryGrid(4)">Easy (2x2)</button>
                <button class="game-btn" onclick="initMemoryGrid(12)">Normal (4x3)</button>
                <button class="game-btn" onclick="initMemoryGrid(16)">Hard (4x4)</button>
            </div>
            <div class="memory-grid" id="memoryGrid"></div>
            <p id="memoryStatus">Select a level to start.</p>
        </div>
    `;

    // Default to normal
    window.gameTimeouts.push(setTimeout(() => initMemoryGrid(12), 10));
}

window.initMemoryGrid = (count) => {
    const grid = document.getElementById('memoryGrid');
    const status = document.getElementById('memoryStatus');
    if (!grid) return;

    // Update buttons
    document.querySelectorAll('.level-select .game-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText.includes(count === 4 ? 'Easy' : count === 12 ? 'Normal' : 'Hard'));
    });

    const allEmojis = ['🌟', '🍀', '🌸', '☀️', '🌈', '🦋', '🍎', '🍓', '🥑', '🎈', '🎨', '🧩'];
    const emojis = allEmojis.slice(0, count / 2);
    const doubled = [...emojis, ...emojis];
    const shuffled = doubled.sort(() => Math.random() - 0.5);

    grid.style.gridTemplateColumns = `repeat(${count === 4 ? 2 : 4}, 1fr)`;
    grid.innerHTML = shuffled.map((emoji, i) => `
        <div class="memory-card" onclick="flipCard(this, '${emoji}')" data-index="${i}">
            <div class="front">?</div>
            <div class="back">${emoji}</div>
        </div>
    `).join('');

    status.innerText = 'Find all matching pairs!';
    window.flippedCards = [];
    window.matchedCount = 0;
    window.totalPairs = count;
}

window.flipCard = (card, emoji) => {
    if (card.classList.contains('matched') || card.classList.contains('flipped') || window.flippedCards.length === 2) return;

    card.classList.add('flipped');
    window.flippedCards.push({ card, emoji });

    if (window.flippedCards.length === 2) {
        if (window.flippedCards[0].emoji === window.flippedCards[1].emoji) {
            window.flippedCards.forEach(c => c.card.classList.add('matched'));
            window.matchedCount += 2;
            window.flippedCards = [];
            if (window.matchedCount === window.totalPairs) {
                document.getElementById('memoryStatus').innerText = 'Well done! Clean mind, clear focus. ✨';
            }
        } else {
            setTimeout(() => {
                window.flippedCards.forEach(c => {
                    c.card.classList.remove('flipped');
                });
                window.flippedCards = [];
            }, 1000);
        }
    }
};

function startZenPop(container, name) {
    container.innerHTML = `
        <div class="zen-pop">
            <p>Bubbles of ${name}...</p>
            <canvas id="zenCanvas" width="600" height="400"></canvas>
        </div>
    `;

    const canvas = document.getElementById('zenCanvas');
    const ctx = canvas.getContext('2d');
    let bubbles = [];

    const createBubble = () => ({
        x: Math.random() * canvas.width,
        y: canvas.height + 20,
        r: 15 + Math.random() * 20,
        v: 1 + Math.random() * 2
    });

    const animate = () => {
        if (!document.getElementById('zenCanvas')) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (Math.random() < 0.05) bubbles.push(createBubble());

        bubbles = bubbles.filter(b => b.y > -b.r);
        bubbles.forEach(b => {
            b.y -= b.v;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(143, 132, 216, 0.3)';
            ctx.fill();
        });
        window.gameAnimationFrames.push(requestAnimationFrame(animate));
    };
    animate();

    canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        bubbles = bubbles.filter(b => Math.hypot(b.x - x, b.y - y) > b.r);
    };
}

window.startZenPopInHub = (btn) => {
    const card = btn.closest('.game-card');
    const container = card.parentElement; // Grid
    // Actually replacement is better on the card for instant play
    const originalHTML = card.innerHTML;
    card.dataset.original = originalHTML;

    card.innerHTML = `
        <div class="zen-pop-mini" style="width: 100%; height: 100%; min-height: 250px;">
             <canvas id="zenCanvasMini" style="width: 100%; height: 200px; background: #fff; border-radius: 12px;"></canvas>
             <button class="play-btn" style="margin-top: 10px;" onclick="resetGameCard(this)">Stop</button>
        </div>
    `;

    const canvas = document.getElementById('zenCanvasMini');
    const ctx = canvas.getContext('2d');
    canvas.width = card.clientWidth - 40;
    canvas.height = 180;

    let bubbles = [];
    const createBubble = () => ({
        x: Math.random() * canvas.width,
        y: canvas.height + 20,
        r: 10 + Math.random() * 15,
        v: 0.5 + Math.random() * 1.5
    });

    const animate = () => {
        if (!document.getElementById('zenCanvasMini')) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (Math.random() < 0.05) bubbles.push(createBubble());
        bubbles = bubbles.filter(b => b.y > -b.r);
        bubbles.forEach(b => {
            b.y -= b.v;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(143, 132, 216, 0.4)';
            ctx.fill();
        });
        requestAnimationFrame(animate);
    };
    animate();

    canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        bubbles = bubbles.filter(b => Math.hypot(b.x - x, b.y - y) > b.r);
    };
};

window.resetGameCard = (btn) => {
    const card = btn.closest('.game-card');
    card.innerHTML = card.dataset.original;
};


// --- Chess Game Logic ---
function initChessGame() {
    const board = document.getElementById('board');
    if (!board) return;
    board.innerHTML = '';

    // Initial board setup (simplified)
    const initialBoard = [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
    ];

    window.chessState = initialBoard;
    window.selectedSquare = null;
    window.currentPlayer = 'white';

    renderChessBoard();
}

function renderChessBoard() {
    const board = document.getElementById('board');
    if (!board) return;
    board.innerHTML = '';

    const pieceIcons = {
        'r': 'fa-chess-rook', 'n': 'fa-chess-knight', 'b': 'fa-chess-bishop', 'q': 'fa-chess-queen', 'k': 'fa-chess-king', 'p': 'fa-chess-pawn',
        'R': 'fa-chess-rook', 'N': 'fa-chess-knight', 'B': 'fa-chess-bishop', 'Q': 'fa-chess-queen', 'K': 'fa-chess-king', 'P': 'fa-chess-pawn'
    };

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const square = document.createElement('div');
            square.className = `chess-square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
            square.dataset.row = r;
            square.dataset.col = c;

            if (window.selectedSquare && window.selectedSquare.r === r && window.selectedSquare.c === c) {
                square.classList.add('selected');
            }

            const piece = window.chessState[r][c];
            if (piece) {
                const icon = document.createElement('i');
                const isWhite = piece === piece.toUpperCase();
                icon.className = `fa-solid ${pieceIcons[piece] || 'fa-chess-pawn'} ${isWhite ? 'white' : 'black'}`;
                square.appendChild(icon);
            }

            square.onclick = () => handleChessClick(r, c);
            board.appendChild(square);
        }
    }
}

function handleChessClick(r, c) {
    const piece = window.chessState[r][c];

    if (window.selectedSquare) {
        // Moving a piece
        const fromR = window.selectedSquare.r;
        const fromC = window.selectedSquare.c;
        const fromPiece = window.chessState[fromR][fromC];

        // Basic "move" (no validation for now to keep it simple as requested)
        window.chessState[r][c] = fromPiece;
        window.chessState[fromR][fromC] = null;
        window.selectedSquare = null;
        window.currentPlayer = window.currentPlayer === 'white' ? 'black' : 'white';

        const status = document.getElementById('chessStatus');
        if (status) status.innerText = `${window.currentPlayer.charAt(0).toUpperCase() + window.currentPlayer.slice(1)}'s Turn`;

        renderChessBoard();

        // AI "Move" (simple delay)
        if (window.currentPlayer === 'black') {
            setTimeout(() => {
                // Find a random black piece and move it
                let moves = [];
                for (let br = 0; br < 8; br++) {
                    for (let bc = 0; bc < 8; bc++) {
                        const p = window.chessState[br][bc];
                        if (p && p === p.toLowerCase()) {
                            moves.push({ r: br, c: bc });
                        }
                    }
                }
                if (moves.length > 0) {
                    const randomPiece = moves[Math.floor(Math.random() * moves.length)];
                    // Move it down one row if possible
                    const targetR = Math.min(7, randomPiece.r + 1);
                    const targetC = Math.max(0, Math.min(7, randomPiece.c + (Math.random() > 0.5 ? 1 : -1))); // Random horizontal move

                    window.chessState[targetR][targetC] = window.chessState[randomPiece.r][randomPiece.c];
                    window.chessState[randomPiece.r][randomPiece.c] = null;
                    window.currentPlayer = 'white';
                    if (status) status.innerText = "White's Turn";
                    renderChessBoard();
                }
            }, 1000);
        }
    } else {
        // Selecting a piece
        if (piece && ((window.currentPlayer === 'white' && piece === piece.toUpperCase()) ||
            (window.currentPlayer === 'black' && piece === piece.toLowerCase()))) {
            window.selectedSquare = { r, c };
            renderChessBoard();
        }
    }
}

// Localization System


async function changeLanguage(lang) {
    if (window.appProfile) {
        window.appProfile.lang = lang;
        await dbOps.saveProfile(window.appProfile);
        applyLocalization();
    }
}

function applyLocalization() {
    const lang = window.appProfile?.lang || 'en';
    const elements = document.querySelectorAll('[data-i18n]');

    elements.forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang] && translations[lang][key]) {
            // If it's a sidebar span or similar
            const span = el.querySelector('span');
            if (span) {
                span.innerText = translations[lang][key];
            } else {
                el.innerText = translations[lang][key];
            }
        }
    });

    // Update Greeting if present
    updateGreeting();
}

// Dynamic Dashboard Chart
// Dynamic Dashboard Chart with Chart.js
let moodTrendsChart = null;

async function updateDashboardChart() {
    const ctx = document.getElementById('moodTrendsChart');
    if (!ctx) return;

    // Get selected timeframe
    const timeframeSelect = document.getElementById('chartTimeframe');
    const days = timeframeSelect ? parseInt(timeframeSelect.value) : 7;

    const history = await dbOps.getHistory(); // Returns most recent first usually, but check sort

    // Ensure sorted by date (newest first for processing)
    const sortedHistory = history.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Calculate Stats
    calculateAndRenderStats(sortedHistory);
    renderActivityList(sortedHistory);

    // Filter for Chart (Chronological order needed for chart)
    const chartData = sortedHistory.slice(0, days).reverse();

    const labels = chartData.map(entry => {
        const d = new Date(entry.date);
        return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    });

    const moodMap = { 'excellent': 10, 'good': 8, 'neutral': 5, 'low': 3, 'bad': 1 };

    const moodValues = chartData.map(entry => moodMap[entry.moodText.toLowerCase()] || 5);
    const stressValues = chartData.map(entry => parseInt(entry.stress) || 0);

    if (moodTrendsChart) {
        moodTrendsChart.destroy();
    }

    // Gradient for Mood
    const gradientMood = ctx.getContext('2d').createLinearGradient(0, 0, 0, 400);
    gradientMood.addColorStop(0, 'rgba(143, 132, 216, 0.5)');
    gradientMood.addColorStop(1, 'rgba(143, 132, 216, 0.0)');

    // Gradient for Stress
    const gradientStress = ctx.getContext('2d').createLinearGradient(0, 0, 0, 400);
    gradientStress.addColorStop(0, 'rgba(242, 166, 194, 0.5)');
    gradientStress.addColorStop(1, 'rgba(242, 166, 194, 0.0)');

    moodTrendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Mood Level',
                    data: moodValues,
                    borderColor: '#8F84D8',
                    backgroundColor: gradientMood,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#8F84D8',
                    pointBorderWidth: 2,
                    borderWidth: 3
                },
                {
                    label: 'Stress Level',
                    data: stressValues,
                    borderColor: '#F2A6C2',
                    backgroundColor: gradientStress,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#F2A6C2',
                    pointBorderWidth: 2,
                    borderWidth: 2,
                    hidden: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    align: 'end',
                    labels: {
                        usePointStyle: true,
                        boxWidth: 8,
                        font: { family: "'Outfit', sans-serif" }
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    titleColor: '#6B6F8D',
                    bodyColor: '#6B6F8D',
                    borderColor: 'rgba(143, 132, 216, 0.2)',
                    borderWidth: 1,
                    padding: 12,
                    titleFont: { family: "'Outfit', sans-serif", weight: '600' },
                    bodyFont: { family: "'Outfit', sans-serif" },
                    displayColors: true,
                    boxPadding: 4,
                    callbacks: {
                        label: function (context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += context.parsed.y;
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    min: 0,
                    max: 10,  // Assuming stress is scaled 1-10 or 0-100? If 0-100, normalize.
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(240, 242, 245, 0.8)',
                        drawBorder: false
                    },
                    ticks: {
                        font: { family: "'Outfit', sans-serif" },
                        color: '#9ba1b9',
                        padding: 10
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        font: { family: "'Outfit', sans-serif" },
                        color: '#9ba1b9'
                    }
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            }
        }
    });
}

function calculateAndRenderStats(history) {
    if (!history) return;

    // Total Check-ins
    const totalEl = document.getElementById('totalCheckins');
    if (totalEl) totalEl.innerText = history.length;

    // Streak Calculation
    let streak = 0;
    if (history.length > 0) {
        // Sort newest first
        const dates = history.map(h => new Date(h.date).toDateString());
        const uniqueDates = [...new Set(dates)]; // Remove duplicates per day

        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();

        if (uniqueDates[0] === today) {
            streak = 1;
            for (let i = 1; i < uniqueDates.length; i++) {
                const prev = new Date(uniqueDates[i - 1]);
                const curr = new Date(uniqueDates[i]);
                const diffTime = Math.abs(prev - curr);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays === 1) streak++;
                else break;
            }
        } else if (uniqueDates[0] === yesterday) {
            streak = 1;
            for (let i = 1; i < uniqueDates.length; i++) {
                // Similar logic
                const prev = new Date(uniqueDates[i - 1]);
                const curr = new Date(uniqueDates[i]);
                const diffTime = Math.abs(prev - curr);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays === 1) streak++;
                else break;
            }
        } else {
            streak = 0;
        }
    }

    const streakEl = document.getElementById('currentStreak');
    if (streakEl) streakEl.innerText = `${streak} Days`;

    // Average Mood
    const moodMap = { 'excellent': 5, 'good': 4, 'neutral': 3, 'low': 2, 'bad': 1 };
    let totalMood = 0;
    let count = 0;
    history.forEach(h => {
        const val = moodMap[h.moodText.toLowerCase()];
        if (val) {
            totalMood += val;
            count++;
        }
    });

    const avg = count > 0 ? totalMood / count : 0;
    let avgText = 'N/A';
    if (avg >= 4.5) avgText = 'Excellent';
    else if (avg >= 3.5) avgText = 'Good';
    else if (avg >= 2.5) avgText = 'Neutral';
    else if (avg >= 1.5) avgText = 'Low';
    else if (avg > 0) avgText = 'Bad';

    const avgEl = document.getElementById('avgMood');
    if (avgEl) avgEl.innerText = avgText;
}

function renderActivityList(history) {
    const list = document.getElementById('activityList');
    if (!list) return;

    if (history.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding: 20px; color: #999;">No activity yet. Start checking in!</div>';
        return;
    }

    const recent = history.slice(0, 5); // Top 5
    list.innerHTML = recent.map(entry => {
        const moodClass = entry.moodText.toLowerCase();
        const iconMap = {
            'excellent': 'fa-face-laugh-beam',
            'good': 'fa-face-smile',
            'neutral': 'fa-face-meh',
            'low': 'fa-face-frown',
            'bad': 'fa-face-sad-tear'
        };

        return `
        <li class="activity-item">
            <div class="activity-icon ${moodClass}">
                <i class="fa-solid ${iconMap[moodClass] || 'fa-face-smile'}"></i>
            </div>
            <div class="activity-details">
                <div class="activity-date">${entry.date}</div>
                <div class="activity-mood">
                    <span class="mood-name">${entry.moodText}</span>
                    ${entry.journal ? '<span class="mood-badge journal" title="' + entry.journal + '"><i class="fa-solid fa-pen"></i> Journal</span>' : ''}
                    ${entry.symptoms && entry.symptoms.length > 0 ? `<span class="mood-badge symptoms" title="${entry.symptoms.join(', ')}"><i class="fa-solid fa-cloud-bolt"></i> ${entry.symptoms.length} Symptoms</span>` : ''}
                </div>
                ${entry.symptoms && entry.symptoms.length > 0 ? `<div class="symptoms-preview">${entry.symptoms.slice(0, 3).join(', ')}${entry.symptoms.length > 3 ? '...' : ''}</div>` : ''}
            </div>
            <div class="activity-metrics">
                <div class="metric-pill">
                    <span class="metric-label">Anxiety</span>
                    <span class="metric-val" style="color: #ef5350;">${entry.stress || '-'}</span>
                </div>
                <div class="metric-pill">
                    <span class="metric-label">Sleep</span>
                    <span class="metric-val" style="color: #4facfe;">${entry.sleep || '-'}%</span>
                </div>
            </div>
        </li>
        `;
    }).join('');
}


// PDF Export Logic
async function exportDataAsPDF() {
    const history = await dbOps.getHistory();
    if (history.length === 0) {
        alert("No data to export yet!");
        return;
    }

    const printWindow = window.open('', '_blank');
    let content = `
        <html>
        <head>
            <title>Mindcare Mood Report</title>
            <style>
                body { font-family: 'Outfit', sans-serif; padding: 40px; color: #6B6F8D; }
                h1 { color: #8F84D8; border-bottom: 2px solid #EAF0FB; padding-bottom: 10px; }
                .entry { margin-bottom: 20px; padding: 15px; border: 1px solid #EAF0FB; border-radius: 10px; }
                .date { font-weight: bold; color: #B8B9E6; }
                .metrics { margin: 10px 0; font-size: 14px; }
            </style>
        </head>
        <body>
            <h1>Mindcare Personal Mood Report</h1>
            <p>Generated on: ${new Date().toLocaleString()}</p>
    `;

    history.forEach(entry => {
        content += `
            <div class="entry">
                <div class="date">${entry.date}</div>
                <div><strong>Mood:</strong> ${entry.moodText}</div>
                <div class="metrics">Stress: ${entry.stress}/100 | Sleep: ${entry.sleep}/100 | Energy: ${entry.energy}/100</div>
                ${entry.journal ? `<div><em>"${entry.journal}"</em></div>` : ''}
            </div>
        `;
    });

    content += `</body></html>`;
    printWindow.document.write(content);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
}

// Update tool buttons with better selection
function initToolButtons() {
    console.log("Initializing tool buttons...");
    try {
        const breatheBtn = document.querySelector('.tool-card.breathing .tool-btn') || document.querySelector('.tool-btn[onclick*="startBreathing"]');
        const groundingBtn = document.querySelector('.tool-card.grounding .tool-btn') || document.querySelector('.tool-btn[onclick*="startGrounding"]');
        const journalBtn = document.querySelector('.tool-card.journaling .tool-btn') || document.querySelector('.tool-btn[onclick*="openJournaling"]');
        const meditationBtn = document.querySelector('.tool-card.meditation .tool-btn') || document.querySelector('.tool-btn[onclick*="startMeditation"]');
        const affirmationsBtn = document.querySelector('.tool-card.affirmations .tool-btn') || document.querySelector('.tool-btn[onclick*="startAffirmations"]');
        const sleepBtn = document.querySelector('.tool-card.sleep .tool-btn') || document.querySelector('.tool-btn[onclick*="startSleepScape"]');
        const stretchingBtn = document.querySelector('.tool-card.stretching .tool-btn') || document.querySelector('.tool-btn[onclick*="startStretching"]');

        if (breatheBtn) breatheBtn.onclick = (e) => { e.stopPropagation(); startBreathing(); };
        if (groundingBtn) groundingBtn.onclick = (e) => { e.stopPropagation(); startGrounding(); };
        if (journalBtn) journalBtn.onclick = (e) => { e.stopPropagation(); openJournaling(); };
        if (meditationBtn) meditationBtn.onclick = (e) => { e.stopPropagation(); startMeditation(); };
        if (affirmationsBtn) affirmationsBtn.onclick = (e) => { e.stopPropagation(); startAffirmations(); };
        if (sleepBtn) sleepBtn.onclick = (e) => { e.stopPropagation(); startSleepScape(); };
        if (stretchingBtn) stretchingBtn.onclick = (e) => { e.stopPropagation(); startStretching(); };

        console.log("Tool buttons initialized successfully.");
    } catch (err) {
        console.error("Error in initToolButtons:", err);
    }
}

function handleUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const tool = params.get('tool');
    if (tool === 'journal' || tool === 'journaling') {
        openJournaling();
    } else if (tool === 'breathing') {
        startBreathing();
    }
}

function initAIEventListeners() {
    console.log("Initializing AI Event Listeners...");
    window.toggleAI = () => {
        const widget = document.getElementById('aiChatWidget');
        if (widget) {
            widget.classList.toggle('active');
        } else {
            console.warn("AI Chat Widget element not found.");
        }
    };
}

function loadAiPersona() {
    const persona = window.appProfile?.aiPersona || 'Empathetic Guide';
    console.log(`AI Persona state: ${persona}`);
}

async function saveAiPersona(persona) {
    if (window.appProfile) {
        window.appProfile.aiPersona = persona;
        await dbOps.saveProfile(window.appProfile);
        console.log(`AI Persona saved: ${persona}`);
    }
}
window.saveAiPersona = saveAiPersona;

function cleanupCurrentGame() {
    // Clear all timeouts
    if (window.gameTimeouts) {
        window.gameTimeouts.forEach(t => clearTimeout(t));
        window.gameTimeouts = [];
    }
    // Cancel all animation frames
    if (window.gameAnimationFrames) {
        window.gameAnimationFrames.forEach(f => cancelAnimationFrame(f));
        window.gameAnimationFrames = [];
    }
    // Remove specific event listeners if needed (handled by element removal usually)
}

// Global Init Update
document.addEventListener('DOMContentLoaded', () => {
    const initTasks = [
        { name: 'Update Greeting', fn: updateGreeting },
        { name: 'Restore Sidebar', fn: restoreSidebarState },
        { name: 'Load Journal', fn: loadJournalHistory },
        { name: 'Update Chart', fn: updateDashboardChart },
        { name: 'Apply Localization', fn: applyLocalization },
        { name: 'Init AI Events', fn: initAIEventListeners },
        { name: 'Init Page Transitions', fn: initPageTransitions },
        { name: 'Load AI Persona', fn: loadAiPersona },
        { name: 'Init Tool Buttons', fn: initToolButtons },
        { name: 'Handle URL Params', fn: handleUrlParams }
    ];

    initTasks.forEach(task => {
        try {
            if (typeof task.fn === 'function') {
                task.fn();
            } else {
                console.warn(`Initialization Task "${task.name}" is not a function.`);
            }
        } catch (err) {
            console.error(`Failed to execute initialization task "${task.name}":`, err);
        }
    });
});

// Update sidebar active state based on current URL
function updateActiveNavItem(url) {
    const navItems = document.querySelectorAll('.sidebar nav li');
    navItems.forEach(li => {
        li.classList.remove('active');
        const link = li.querySelector('a');
        if (link && link.getAttribute('href') === url) {
            li.classList.add('active');
        }
    });
}

function initPageTransitions() {
    // Listen for back/forward buttons
    window.onpopstate = (e) => {
        if (e.state && e.state.url) {
            loadPageContent(e.state.url, false);
        }
    };

    // Replace standard link clicks with SPA navigation
    document.querySelectorAll('a').forEach(link => {
        const href = link.getAttribute('href');
        // Only internal .html links that aren't anchors
        if (href && href.endsWith('.html') && !href.startsWith('http') && !href.startsWith('#')) {
            link.onclick = (e) => {
                e.preventDefault();
                handlePageTransition(href);
            };
        }
    });

    // Remove transition overlay if it exists
    const existing = document.querySelector('.page-transition');
    if (existing) {
        existing.classList.remove('active');
        setTimeout(() => existing.remove(), 400);
    }
}

function handlePageTransition(url) {
    loadPageContent(url, true);
}

async function loadPageContent(url, pushState = true) {
    cleanupCurrentGame(); // Ensure any running game is stopped
    let transition = document.querySelector('.page-transition');
    if (!transition) {
        transition = document.createElement('div');
        transition.className = 'page-transition';
        document.body.appendChild(transition);
    }

    // Phase 1: Fade out / Show overlay
    setTimeout(() => transition.classList.add('active'), 10);

    try {
        // Fetch new page content
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to load page');
        const html = await response.text();

        // Parse the HTML
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const newContent = doc.querySelector('.main-content');
        const newTitle = doc.title;

        if (!newContent) throw new Error('Could not find .main-content in fetched page');

        // Wait for fade out animation to finish
        setTimeout(() => {
            // Update Title and Content
            document.title = newTitle;
            const currentMain = document.querySelector('.main-content');
            if (currentMain) {
                currentMain.innerHTML = newContent.innerHTML;
                // Re-scroll to top
                currentMain.scrollTop = 0;
            }

            // Update URL
            if (pushState) {
                history.pushState({ url }, '', url);
            }

            // Update Sidebar Active state
            updateActiveNavItem(url);

            // Brief pause before fading back in to ensure DOM has settled
            setTimeout(() => {
                // Phase 2: Fade in / Hide overlay
                transition.classList.remove('active');

                // Re-initialize page elements after fade in starts
                reInitPageElements();
            }, 100);
        }, 400); // Matches the new 0.4s CSS transition

    } catch (error) {
        console.error('Navigation error:', error);
        // Fallback to normal navigation if fetch fails
        window.location.href = url;
    }
}

// --- Zen Flow Logic ---
function startZenFlow(container) {
    container.innerHTML = `
        <div class="zen-flow-container">
            <p class="game-hint">Move your mouse or touch to create ripples of calm.</p>
            <canvas id="zenFlowCanvas"></canvas>
        </div>
    `;
    const canvas = document.getElementById('zenFlowCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resizeControl = () => {
        canvas.width = container.clientWidth;
        canvas.height = 400;
    };
    window.addEventListener('resize', resizeControl);
    resizeControl();

    let ripples = [];
    class Ripple {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.r = 0;
            this.opacity = 0.5;
        }
        update() {
            this.r += 2;
            this.opacity -= 0.01;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(143, 132, 216, ${this.opacity})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    const animate = () => {
        if (!document.getElementById('zenFlowCanvas')) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ripples.forEach((r, i) => {
            r.update();
            r.draw();
            if (r.opacity <= 0) ripples.splice(i, 1);
        });
        requestAnimationFrame(animate);
    };
    animate();

    const handleMove = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
        const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
        if (Math.random() > 0.8) ripples.push(new Ripple(x, y));
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('touchmove', handleMove);
}

// --- Memory Game Logic ---
function startMemoryGame(container) {
    container.innerHTML = `
        <div class="memory-game">
            <div class="memory-controls">
                <button class="tab-btn active" onclick="initMemoryGrid(4)">4 Cards</button>
                <button class="tab-btn" onclick="initMemoryGrid(12)">12 Cards</button>
                <button class="tab-btn" onclick="initMemoryGrid(24)">24 Cards</button>
            </div>
            <div id="memoryStatus" class="game-status">Match the pairs to focus your mind.</div>
            <div id="memoryGrid" class="memory-grid"></div>
        </div>
    `;
    initMemoryGrid(12);
}

function initMemoryGrid(count) {
    const grid = document.getElementById('memoryGrid');
    const status = document.getElementById('memoryStatus');
    if (!grid) return;

    // Update active tab button
    document.querySelectorAll('.memory-controls .tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText.includes(count.toString()));
    });

    const icons = ['🌟', '🍀', '🌸', '☀️', '🌈', '🦋', '🍎', '🍓', '🥑', '🎈', '🎨', '🧩'];
    const selectedIcons = icons.slice(0, count / 2);
    const deck = [...selectedIcons, ...selectedIcons].sort(() => Math.random() - 0.5);

    grid.style.gridTemplateColumns = `repeat(${count <= 4 ? 2 : 4}, 1fr)`;
    grid.innerHTML = deck.map((icon, i) => `
        <div class="memory-card" onclick="flipCard(this, '${icon}')" data-icon="${icon}">
            <div class="card-inner">
                <div class="card-front">?</div>
                <div class="card-back">${icon}</div>
            </div>
        </div>
    `).join('');

    window.flippedCards = [];
    window.matchedPairs = 0;
    window.totalPairs = count / 2;
}

window.flipCard = (card, icon) => {
    if (card.classList.contains('flipped') || card.classList.contains('matched') || window.flippedCards.length === 2) return;

    card.classList.add('flipped');
    window.flippedCards.push({ card, icon });

    if (window.flippedCards.length === 2) {
        if (window.flippedCards[0].icon === window.flippedCards[1].icon) {
            window.flippedCards.forEach(c => c.card.classList.add('matched'));
            window.matchedPairs++;
            window.flippedCards = [];
            if (window.matchedPairs === window.totalPairs) {
                document.getElementById('memoryStatus').innerText = 'Excellent focus! All pairs matched. ✨';
            }
        } else {
            setTimeout(() => {
                window.flippedCards.forEach(c => c.card.classList.remove('flipped'));
                window.flippedCards = [];
            }, 1000);
        }
    }
}

// --- Existing Logic Continues ---
function startExpressionGame(container) {
    const canvas = document.getElementById('expressionCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Set canvas size
    const resizeCanvas = () => {
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = 400; // Fixed height
    };
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    let painting = false;
    let brushColor = '#FF6B6B'; // Default Red

    window.setBrushColor = (color) => {
        brushColor = color;
    };

    window.clearCanvas = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const startPosition = (e) => {
        painting = true;
        draw(e);
    };

    const endPosition = () => {
        painting = false;
        ctx.beginPath();
    };

    const draw = (e) => {
        if (!painting) return;

        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
        const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;

        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = brushColor;

        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    canvas.addEventListener('mousedown', startPosition);
    canvas.addEventListener('touchstart', startPosition);

    canvas.addEventListener('mouseup', endPosition);
    canvas.addEventListener('touchend', endPosition);

    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('touchmove', draw);
}

// --- Story Game Logic ---
window.continueStory = (choice) => {
    const card = document.querySelector('.story-card');
    if (!card) return;

    if (choice === 'walk') {
        alert("You walk down the path. Sunlight filters through the leaves...");
        // Expand logic here
    } else if (choice === 'sit') {
        alert("You sit by the stream. The water flows gently over smooth stones...");
    }
};

function reInitPageElements() {
    updateGreeting();
    initToolButtons();

    // Re-bind game elements if on a game-specific page
    const url = window.location.href;
    if (url.includes('game-zenflow.html')) {
        const container = document.getElementById('gameModule');
        if (container) startZenFlow(container);
    } else if (url.includes('game-breathing.html')) {
        const container = document.getElementById('gameModule');
        if (container) startBreathingGame(container);
    } else if (url.includes('game-memory.html')) {
        const container = document.getElementById('gameModule');
        if (container) startMemoryGame(container);
    } else if (url.includes('game-zenpop.html')) {
        const container = document.getElementById('gameModule');
        if (container) startZenPop(container);
    } else if (url.includes('game-chess.html')) {
        initChessGame();
    } else if (url.includes('game-expression.html')) {
        const container = document.getElementById('gameModule');
        if (container) startExpressionGame(container);
    } else if (url.includes('game-story.html')) {
        // Story logic is simple for now, but we can init if needed
    } else if (url.includes('game-habits.html')) {
        // Habits logic is simple for now
    } else if (url.includes('game-color-flow.html')) {
        const container = document.getElementById('gameModule');
        if (container) startColorFlow(container);
    } else if (url.includes('game-sound-scape.html')) {
        const container = document.getElementById('gameModule');
        if (container) startSoundScape(container);
    } else if (url.includes('game-mindful-maze.html')) {
        const container = document.getElementById('gameModule');
        if (container) startMindfulMaze(container);
    } else if (url.includes('game-gratitude-tree.html')) {
        const container = document.getElementById('gameModule');
        if (container) startGratitudeTree(container);
    } else if (url.includes('community.html')) {
        initCommunity();
    }

    // Refresh charts and data
    updateDashboardChart();
    loadJournalHistory();
    applyLocalization();
    initAIEventListeners();

    // Crucial: Re-bind new links in the loaded content
    initPageTransitions();
}

// --- Community & Chat System ---
let currentFeedPage = 1;
const postsPerPage = 5;

function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText.toLowerCase().includes(tabId));
    });

    document.querySelectorAll('.community-view').forEach(view => {
        view.classList.remove('active');
    });
    const targetView = document.getElementById(tabId + 'View');
    if (targetView) targetView.classList.add('active');

    if (tabId === 'feed') {
        currentFeedPage = 1;
        renderFeed();
    }
    if (tabId === 'groups') renderGroups();
    if (tabId === 'chat') initChatSystem();
}

function initCommunity() {
    renderFeed();
    renderGroups();
    initChatSystem();
}

// Social Feed Logic
async function createPost() {
    const input = document.getElementById('postInput');
    const text = input.value.trim();
    if (!text) return;

    const persona = window.appProfile.anonName || 'QuietPanda';

    const post = {
        author: persona,
        content: text,
        time: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
        likes: 0,
        likedBy: {}, // Map of UIDs who liked
        comments: []
    };

    // Add loading state to button
    const btn = document.querySelector('.post-btn');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Posting...</span>';
    btn.disabled = true;

    try {
        // Save to Firebase
        await dbOps.add('posts', post);

        // Clear input with animation
        input.value = '';
        input.style.transform = 'scale(0.98)';
        setTimeout(() => {
            input.style.transform = 'scale(1)';
        }, 100);

        // Success feedback
        btn.innerHTML = '<i class="fa-solid fa-check"></i> <span>Posted!</span>';
        setTimeout(() => {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        }, 1500);

        currentFeedPage = 1;
        // Scroll to top smoothly
        document.querySelector('.main-content').scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        console.error('Error creating post:', error);
        btn.innerHTML = originalHTML;
        btn.disabled = false;
        alert('Failed to create post. Please try again.');
    }
}

function renderFeed() {
    const feed = document.getElementById('socialFeed');
    if (!feed) return;

    // Subscribe to real-time updates
    dbOps.subscribe('posts', (data) => {
        if (!data) {
            feed.innerHTML = '<div class="empty-state"><p>No posts yet. Be the first to share something supportive!</p></div>';
            return;
        }

        // Convert object to array and sort by timestamp
        const posts = Object.values(data).sort((a, b) => b.timestamp - a.timestamp);

        // Track likes for current user
        const uid = dbOps.getUid();
        posts.forEach(p => {
            p.likedByMe = p.likedBy && p.likedBy[uid];
        });

        const totalPages = Math.ceil(posts.length / postsPerPage);
        const start = (currentFeedPage - 1) * postsPerPage;
        const paginatedPosts = posts.slice(start, start + postsPerPage);

        feed.innerHTML = paginatedPosts.map(post => `
            <div class="post-card">
                <div class="post-header">
                    <img src="https://ui-avatars.com/api/?name=${post.author}&background=random" class="post-avatar">
                    <div class="post-meta">
                        <h4>${post.author}</h4>
                        <span class="post-time">${post.time}</span>
                    </div>
                </div>
                <div class="post-content">${post.content}</div>
                <div class="post-footer">
                    <button class="post-footer-btn ${post.likedByMe ? 'liked' : ''}" onclick="toggleLike('${post.id}')">
                        <i class="fa-${post.likedByMe ? 'solid' : 'regular'} fa-heart"></i> ${post.likes}
                    </button>
                    <button class="post-footer-btn" onclick="focusComment('${post.id}')"><i class="fa-regular fa-comment"></i> ${post.comments ? post.comments.length : 0}</button>
                </div>
            </div>
        `).join('');

        renderPagination(totalPages);
    });
}

function renderPagination(totalPages) {
    let paginationCont = document.querySelector('.pagination');
    if (!paginationCont) {
        paginationCont = document.createElement('div');
        paginationCont.className = 'pagination';
        document.getElementById('feedView').appendChild(paginationCont);
    }

    if (totalPages <= 1) {
        paginationCont.innerHTML = '';
        return;
    }

    let html = '';
    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="page-btn ${i === currentFeedPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    }
    paginationCont.innerHTML = html;
}

window.changePage = (page) => {
    currentFeedPage = page;
    renderFeed();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.toggleLike = async (postId) => {
    const post = await dbOps.read(`posts/${postId}`);
    if (post) {
        const uid = dbOps.getUid();
        if (!post.likedBy) post.likedBy = {};

        if (post.likedBy[uid]) {
            delete post.likedBy[uid];
            post.likes = Math.max(0, post.likes - 1);
        } else {
            post.likedBy[uid] = true;
            post.likes = (post.likes || 0) + 1;
        }

        await dbOps.save(`posts/${postId}`, post);
    }
};

// Groups Logic
async function renderGroups() {
    const grid = document.getElementById('groupGrid');
    if (!grid) return;

    let groups = await dbOps.getGroups();

    if (groups.length === 0) {
        const defaultGroup = { name: 'General Support', desc: 'A safe space for everyone.', members: 1, icon: 'fa-users' };
        await dbOps.addGroup(defaultGroup);
        groups = [defaultGroup];
    }

    grid.innerHTML = groups.map(g => `
        <div class="group-card">
            <div class="group-icon"><i class="fa-solid ${g.icon || 'fa-users'}"></i></div>
            <h3>${g.name}</h3>
            <p>${g.desc}</p>
            <span class="group-members">${g.members} members</span>
            <button class="tab-btn active" style="margin: 0 auto;" onclick="joinGroup('${g.name}')">Join Group</button>
        </div>
    `).join('');
}

window.createGroup = async () => {
    const name = prompt("Enter Group Name:");
    if (!name) return;
    const desc = prompt("Enter a short description:");

    const newGroup = {
        name: name,
        desc: desc || "New group created by you.",
        members: 1,
        icon: 'fa-users'
    };

    try {
        await dbOps.addGroup(newGroup);

        // Show success feedback
        const actionCard = document.querySelector('.create-group-card');
        if (actionCard) {
            const originalHTML = actionCard.innerHTML;
            actionCard.innerHTML = `
                <div class="action-icon">
                    <i class="fa-solid fa-check"></i>
                </div>
                <div class="action-content">
                    <strong>Group Created!</strong>
                    <p>Your group "${name}" has been created successfully.</p>
                </div>
            `;
            actionCard.style.background = 'linear-gradient(135deg, #48BB78 0%, #38A169 100%)';

            setTimeout(() => {
                actionCard.innerHTML = originalHTML;
                actionCard.style.background = '';
                renderGroups();
            }, 2000);
        } else {
            renderGroups();
        }
    } catch (error) {
        console.error('Error creating group:', error);
        alert("Failed to create group. Please try again.");
    }
};

// Real-Time Chat Logic
let activeChatContact = null;

function initChatSystem() {
    const contactList = document.getElementById('contactList');
    if (!contactList) return;

    const contacts = [
        { id: 'c1', name: 'Support Bot', status: 'Online' }
    ];

    contactList.innerHTML = contacts.map(c => `
        <div class="contact-item" onclick="openChat('${c.id}', '${c.name}')" id="contact_${c.id}">
            <div class="contact-avatar">${c.name[0]}</div>
            <div class="contact-info">
                <span class="contact-name">${c.name}</span>
                <span class="contact-status">${c.status}</span>
            </div>
        </div >
    `).join('');

    // Listen for storage changes from other tabs
    window.removeEventListener('storage', handleSync);
    window.addEventListener('storage', handleSync);
}

function handleSync(e) {
    // Legacy support, could be removed or updated to Firebase sync
    updateChatUI();
}

window.openChat = (id, name) => {
    activeChatContact = { id, name };
    document.querySelectorAll('.contact-item').forEach(i => i.classList.remove('active'));
    document.getElementById('contact_' + id).classList.add('active');
    document.getElementById('activeChatName').innerText = name;
    document.getElementById('chatInputRow').style.display = 'flex';
    updateChatUI();
};

async function updateChatUI() {
    const container = document.getElementById('chatMessages');
    if (!container || !activeChatContact) return;

    const chatKey = activeChatContact.id;
    const messages = await dbOps.getMessages(chatKey);

    if (messages.length === 0) {
        container.innerHTML = `<div class="chat-placeholder">No messages yet. Say hi to ${activeChatContact.name}!</div>`;
        return;
    }

    container.innerHTML = messages.map(m => `
        <div class="chat-bubble ${m.sentByMe ? 'sent' : 'received'}">
            ${m.text}
            <span class="chat-time">${m.time}</span>
        </div>
    `).join('');
    container.scrollTop = container.scrollHeight;
}

window.sendDirectMessage = async () => {
    const input = document.getElementById('communityChatInput');
    const text = input.value.trim();
    if (!text || !activeChatContact) return;

    const msg = {
        id: Date.now(),
        text: text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sentByMe: true
    };

    // Save user message
    const chatKey = activeChatContact.id;
    await dbOps.sendDirectMessage(chatKey, msg);

    // Clear input with animation
    input.value = '';
    input.style.transform = 'scale(0.98)';
    setTimeout(() => {
        input.style.transform = 'scale(1)';
    }, 100);

    updateChatUI();

    // Support Bot Auto-Reply with variety
    if (activeChatContact.id === 'c1') {
        const botResponses = [
            "I'm here to support you. How can I help you today?",
            "Thank you for reaching out. What's on your mind?",
            "I'm listening. Feel free to share what you're experiencing.",
            "You're not alone. How are you feeling right now?",
            "I'm the Support Bot. What would you like to talk about?"
        ];

        setTimeout(async () => {
            const botMsg = {
                id: Date.now() + 1,
                text: botResponses[Math.floor(Math.random() * botResponses.length)],
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                timestamp: Date.now() + 1,
                sentByMe: false
            };
            await dbOps.sendDirectMessage(chatKey, botMsg);
            if (activeChatContact.id === 'c1') updateChatUI();
        }, 1000 + Math.random() * 1000); // Random delay 1-2 seconds
    }
};


window.toggleChatIdentity = async () => {
    const badge = document.getElementById('chatIdentityToggle');
    const isAnon = badge.classList.toggle('anon');
    badge.innerText = isAnon ? 'Anonymous Mode' : 'Normal Mode';
    if (window.appProfile) {
        window.appProfile.chatAnon = isAnon;
        await dbOps.saveProfile(window.appProfile);
    }
};

// --- Color Flow Logic ---
function startColorFlow(container) {
    container.innerHTML = `
    <div class="color-flow">
            <p class="game-hint">Blend colors to create your own peaceful masterpiece.</p>
            <div id="colorFlowControls" class="color-controls" style="margin-bottom:15px;">
                <button onclick="changeFlowColor('#FFB7B2')" style="background:#FFB7B2; border-radius:50%; width:30px; height:30px; border:none; cursor:pointer; margin:5px;"></button>
                <button onclick="changeFlowColor('#B2E2F2')" style="background:#B2E2F2; border-radius:50%; width:30px; height:30px; border:none; cursor:pointer; margin:5px;"></button>
                <button onclick="changeFlowColor('#B2F2BB')" style="background:#B2F2BB; border-radius:50%; width:30px; height:30px; border:none; cursor:pointer; margin:5px;"></button>
                <button onclick="changeFlowColor('#F2B2E1')" style="background:#F2B2E1; border-radius:50%; width:30px; height:30px; border:none; cursor:pointer; margin:5px;"></button>
            </div>
            <canvas id="colorFlowCanvas" style="background:#fff; border-radius:20px; box-shadow:0 10px 30px rgba(0,0,0,0.05); cursor:crosshair; width:100%; height:400px;"></canvas>
        </div>
    `;
    const canvas = document.getElementById('colorFlowCanvas');
    const ctx = canvas.getContext('2d');

    const setSize = () => {
        canvas.width = canvas.clientWidth;
        canvas.height = 400;
    };
    setSize();
    window.addEventListener('resize', setSize);

    let currentColor = '#B2E2F2';
    window.changeFlowColor = (color) => currentColor = color;

    const handlePaint = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
        const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;

        ctx.beginPath();
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 40);
        grad.addColorStop(0, currentColor);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.1;
        ctx.arc(x, y, 40, 0, Math.PI * 2);
        ctx.fill();
    };

    canvas.addEventListener('mousemove', (e) => { if (e.buttons === 1) handlePaint(e); });
    canvas.addEventListener('touchmove', handlePaint);
}

// --- Sound Scape Logic ---
function startSoundScape(container) {
    container.innerHTML = `
    <div class="sound-scape">
            <p class="game-hint">Tap icons to create your perfect focus atmosphere.</p>
            <div class="sound-grid" style="display:grid; grid-template-columns:repeat(2,1fr); gap:20px; margin-top:20px;">
                <div class="sound-box" onclick="toggleSoundEffect(this, 'rain')" style="padding:30px; background:#fff; border-radius:20px; text-align:center; cursor:pointer; transition:all 0.3s; border:2px solid transparent;">
                    <i class="fa-solid fa-cloud-showers-heavy" style="font-size:30px; color:var(--periwinkle);"></i>
                    <div style="margin-top:10px; font-weight:500;">Rain</div>
                </div>
                <div class="sound-box" onclick="toggleSoundEffect(this, 'forest')" style="padding:30px; background:#fff; border-radius:20px; text-align:center; cursor:pointer; transition:all 0.3s; border:2px solid transparent;">
                    <i class="fa-solid fa-tree" style="font-size:30px; color:var(--periwinkle);"></i>
                    <div style="margin-top:10px; font-weight:500;">Forest</div>
                </div>
                <div class="sound-box" onclick="toggleSoundEffect(this, 'fire')" style="padding:30px; background:#fff; border-radius:20px; text-align:center; cursor:pointer; transition:all 0.3s; border:2px solid transparent;">
                    <i class="fa-solid fa-fire" style="font-size:30px; color:var(--periwinkle);"></i>
                    <div style="margin-top:10px; font-weight:500;">Fire</div>
                </div>
                <div class="sound-box" onclick="toggleSoundEffect(this, 'waves')" style="padding:30px; background:#fff; border-radius:20px; text-align:center; cursor:pointer; transition:all 0.3s; border:2px solid transparent;">
                    <i class="fa-solid fa-water" style="font-size:30px; color:var(--periwinkle);"></i>
                    <div style="margin-top:10px; font-weight:500;">Waves</div>
                </div>
            </div>
        </div>
    `;
    const style = document.createElement('style');
    style.innerHTML = `
        .sound - box.active { border - color: var(--periwinkle)!important; background: var(--pale - lavender)!important; transform: scale(1.05); }
`;
    document.head.appendChild(style);

    window.toggleSoundEffect = (el, type) => {
        el.classList.toggle('active');
    };
}

// --- Mindful Maze Logic ---
function startMindfulMaze(container) {
    container.innerHTML = `
    <div class="mindful-maze">
            <p class="game-hint">Guide the dot through the path with focused movements.</p>
            <div id="mazeContainer" style="position:relative; width:100%; height:400px; background:#f0f2f5; border-radius:20px; overflow:hidden;">
                <div id="mazePlayer" style="position:absolute; width:20px; height:20px; background:var(--periwinkle); border-radius:50%; top:20px; left:20px; transition:all 0.1s linear; box-shadow:0 0 10px var(--periwinkle); z-index:10;"></div>
                <div id="mazeGoal" style="position:absolute; width:30px; height:30px; background:var(--secondary); border-radius:50%; bottom:20px; right:20px; display:flex; align-items:center; justify-content:center; color:#fff;"><i class="fa-solid fa-star"></i></div>
            </div>
        </div>
    `;
    const player = document.getElementById('mazePlayer');
    const maze = document.getElementById('mazeContainer');
    let x = 20, y = 20;

    const handleMazeKey = (e) => {
        if (!document.getElementById('mazePlayer')) return;
        const step = 15;
        const bounds = maze.getBoundingClientRect();

        if (e.key === 'ArrowUp') y = Math.max(0, y - step);
        if (e.key === 'ArrowDown') y = Math.min(380, y + step);
        if (e.key === 'ArrowLeft') x = Math.max(0, x - step);
        if (e.key === 'ArrowRight') x = Math.min(bounds.width - 20, x + step);

        player.style.top = y + 'px';
        player.style.left = x + 'px';

        if (x > bounds.width - 60 && y > 340) {
            alert("Goal reached! Your focus is sharp. ✨");
            x = 20; y = 20;
            player.style.top = '20px';
            player.style.left = '20px';
        }
    };
    window.addEventListener('keydown', handleMazeKey);
}

// --- Gratitude Tree Logic ---
function startGratitudeTree(container) {
    container.innerHTML = `
    <div class="gratitude-tree">
            <p class="game-hint">What are you grateful for today? Add it to your tree.</p>
            <div style="display:flex; gap:10px; margin-bottom:20px;">
                <input type="text" id="gratitudeInput" placeholder="I am grateful for..." style="flex:1; padding:12px; border-radius:12px; border:2px solid var(--cool-gray); outline:none;">
                <button onclick="addGratitudeLeaf()" style="padding:10px 20px; border-radius:12px; background:var(--grad-lavender-sky); color:#fff; border:none; cursor:pointer;">Add</button>
            </div>
            <div id="treeContainer" style="position:relative; width:100%; height:300px; background:#fff; border-radius:20px; border:2px dashed var(--cool-gray); display:flex; flex-wrap:wrap; align-content:center; justify-content:center; gap:10px; padding:20px;">
            </div>
        </div>
    `;
    window.addGratitudeLeaf = () => {
        const input = document.getElementById('gratitudeInput');
        const text = input.value.trim();
        if (!text) return;

        const leaf = document.createElement('div');
        leaf.style.padding = '8px 15px';
        leaf.style.background = 'var(--pale-lavender)';
        leaf.style.borderRadius = '50px';
        leaf.style.fontSize = '14px';
        leaf.style.color = 'var(--periwinkle)';
        leaf.style.border = '1px solid var(--periwinkle)';
        leaf.style.animation = 'fadeIn 0.5s ease-out';
        leaf.innerText = text;

        document.getElementById('treeContainer').appendChild(leaf);
        input.value = '';
    };
}
// --- CBT Toolkit & Behavioral Logic ---

// Modal System Helper
function openToolModal(id, title, contentHTML) {
    let modal = document.getElementById('toolModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'toolModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2 id="toolModalTitle"></h2>
                    <button class="close-modal" onclick="closeToolModal()">&times;</button>
                </div>
                <div id="toolModalBody" class="modal-body"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    document.getElementById('toolModalTitle').innerText = title;
    document.getElementById('toolModalBody').innerHTML = contentHTML;
    modal.classList.add('active');
    modal.style.display = 'flex';
}

window.closeToolModal = function () {
    const modal = document.getElementById('toolModal');
    if (modal) modal.classList.remove('active');
};

// 1. Thought Record Worksheet
window.startThoughtRecord = function () {
    const html = `
        <div class="worksheet-form">
            <div class="form-group">
                <label>Situation: What happened? Who, where, when?</label>
                <textarea id="tr-situation" placeholder="Ex: My boss didn't reply to my email..."></textarea>
            </div>
            <div class="form-group">
                <label>Automatic Thought: What went through your mind?</label>
                <textarea id="tr-thought" placeholder="Ex: They think I'm doing a bad job..."></textarea>
            </div>
            <div class="form-group">
                <label>Emotion Rating (1-10): How intense was the feeling?</label>
                <input type="range" id="tr-emotion" min="1" max="10" value="5">
            </div>
            <div class="form-group">
                <label>Evidence For & Against: What facts support or contradict this thought?</label>
                <textarea id="tr-evidence" placeholder="For: They were short with me. Against: They were busy all day."></textarea>
            </div>
            <div class="form-group">
                <label>Balanced Thought: What's a more realistic perspective?</label>
                <textarea id="tr-balanced" placeholder="Ex: They are likely just busy and will reply later."></textarea>
            </div>
            <button class="tool-btn" onclick="saveThoughtRecord()">Save Entry</button>
        </div>
    `;
    openToolModal('thoughtRecord', 'Thought Record Worksheet', html);
};

window.saveThoughtRecord = function () {
    alert("Thought record saved! Reframing your thoughts helps reduce anxiety intensity.");
    closeToolModal();
};

// 2. Cognitive Distortion Identifier
window.startDistortionIdentifier = function () {
    const distortions = [
        "All-or-Nothing Thinking", "Overgeneralization", "Mental Filter",
        "Disqualifying the Positive", "Jumping to Conclusions", "Magnification",
        "Emotional Reasoning", "Should Statements", "Labeling", "Personalization"
    ];
    const html = `
        <div class="distortion-list">
            <p>Identify common unhelpful thinking patterns in your recent thoughts:</p>
            ${distortions.map(d => `
                <div class="distortion-item">
                    <input type="checkbox" id="dist-${d}">
                    <label for="dist-${d}"><strong>${d}</strong></label>
                </div>
            `).join('')}
            <button class="tool-btn" style="margin-top:20px;" onclick="closeToolModal()">Done Identifying</button>
        </div>
    `;
    openToolModal('distortions', 'Distortion Identifier', html);
};

// 3. Negative Thought Reframing
window.startReframing = function () {
    const html = `
        <div class="reframing-tool">
            <p>Step 1: Write the negative thought.</p>
            <input type="text" id="neg-thought" placeholder="I am always failing...">
            
            <div class="ai-reframe-suggestion" style="margin: 15px 0;">
                <button class="tool-btn secondary" onclick="reframeWithAI()">
                    <i class="fa-solid fa-robot"></i> Reframe with AI
                </button>
            </div>

            <p>Step 2: Ask yourself - Is this 100% true?</p>
            <p>Step 3: Write a positive counter-evidence.</p>
            <input type="text" id="pos-evidence" placeholder="I succeeded at X yesterday.">
            <button class="tool-btn" style="margin-top:20px;" onclick="closeToolModal()">Complete Reframe</button>
        </div>
    `;
    openToolModal('reframing', 'Reframing Assistant', html);
};

window.reframeWithAI = function () {
    const thought = document.getElementById('neg-thought').value.trim();
    if (!thought) {
        alert("Please enter a negative thought first.");
        return;
    }

    if (window.chatApp && window.chatApp.askAI) {
        const prompt = `I'm feeling stuck with this negative thought: "${thought}". Can you help me reframe it using CBT principles and provide three constructive alternatives?`;
        window.chatApp.askAI(prompt);
        closeToolModal();
    } else {
        alert("AI Assistant is currently unavailable.");
    }
};

// 4. Behavioral Activation Planner
window.startBehavioralActivation = function () {
    const html = `
        <div class="planner-form">
            <p>Plan an activity that gives you a sense of Mastery or Pleasure.</p>
            <div class="form-group">
                <label>Activity Name</label>
                <input type="text" id="ba-activity" placeholder="Go for a 10 min walk">
            </div>
            <div class="form-group">
                <label>Mood Before (1-10)</label>
                <input type="number" id="ba-before" min="1" max="10" value="3">
            </div>
            <button class="tool-btn" onclick="saveBAActivity()">Commit to Activity</button>
        </div>
    `;
    openToolModal('behavioral', 'Behavioral Planner', html);
};

window.saveBAActivity = function () {
    alert("Activity planned! Remember to come back and rate your mood after you complete it.");
    closeToolModal();
};

// 5. Exposure Ladder Builder
window.startExposureLadder = function () {
    const html = `
        <div class="ladder-builder">
            <p>Break down a fear into smaller steps (0-100 distress scale).</p>
            <div id="ladder-steps">
                <div class="form-group">
                    <input type="text" placeholder="Step 1: Low distress (e.g. Look at photo)">
                </div>
                <div class="form-group">
                    <input type="text" placeholder="Step 2: Medium distress (e.g. Stand near)">
                </div>
                <div class="form-group">
                    <input type="text" placeholder="Step 3: High distress (e.g. Direct interaction)">
                </div>
            </div>
            <button class="tool-btn" onclick="closeToolModal()">Save Ladder</button>
        </div>
    `;
    openToolModal('ladder', 'Exposure Ladder Builder', html);
};

// 6. Habit and Routine Builder
window.startHabitBuilder = function () {
    const html = `
        <div class="habit-builder">
            <p>Build your daily wellness routine.</p>
            <div class="habit-item"><input type="checkbox"> 10 mins Meditation</div>
            <div class="habit-item"><input type="checkbox"> Morning Stretch</div>
            <div class="habit-item"><input type="checkbox"> Goal Setting</div>
            <div class="habit-item"><input type="checkbox"> Journal Entry</div>
            <button class="tool-btn" style="margin-top:20px;" onclick="closeToolModal()">Save Routine</button>
        </div>
    `;
    openToolModal('habit', 'Wellness Routine Builder', html);
};

// 7. Mindfulness Micro-practices
window.startMicroMindfulness = function () {
    const practices = [
        "Focus on your breath for 3 inhalations.",
        "Notice three different colors in your room.",
        "Softly unclench your jaw and drop your shoulders.",
        "Feel the weight of your body on your chair."
    ];
    const random = practices[Math.floor(Math.random() * practices.length)];
    const html = `
        <div class="micro-practice text-center">
            <h3>Quick Practice:</h3>
            <p style="font-size:1.2rem; margin:20px 0;">${random}</p>
            <button class="tool-btn" onclick="closeToolModal()">I'm Finished</button>
        </div>
    `;
    openToolModal('micro', 'Mindfulness Micro-practice', html);
};

// 8. Emotion Labeling Tool
window.startEmotionLabeling = function () {
    const emotions = ["Anxious", "Frustrated", "Overwhelmed", "Numb", "Restless", "Sad", "Angry", "Calm"];
    const html = `
        <div class="emotion-cloud">
            <p>Select the emotion that best describes your state:</p>
            <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:center; margin:20px 0;">
                ${emotions.map(e => `<button class="tab-btn" onclick="labelEmotion('${e}')">${e}</button>`).join('')}
            </div>
            <div id="intensity-control" style="display:none;">
                <p>Intensity (1-10):</p>
                <input type="range" min="1" max="10" value="5">
                <button class="tool-btn" style="margin-top:10px;" onclick="closeToolModal()">Save Rating</button>
            </div>
        </div>
    `;
    openToolModal('emotions', 'Emotion Labeling', html);
};

window.labelEmotion = function (e) {
    document.getElementById('intensity-control').style.display = 'block';
};

// Utility Functions
function applyLocalization() {
    const lang = window.appProfile?.lang || 'en';
    const context = translations[lang] || translations.en;
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (context[key]) el.innerText = context[key];
    });
}

function changeLanguage(lang) {
    if (translations[lang]) {
        window.appProfile.lang = lang;
        dbOps.saveProfile(window.appProfile);
        applyLocalization();
        updateGreeting();
    }
}

async function loadJournalHistory() {
    const journals = await dbOps.read(`users/${dbOps.getUid()}/journals`);
    // Render journal history if container exists
    const container = document.getElementById('journalHistory');
    if (container && journals) {
        container.innerHTML = Object.values(journals).map(j => `
            <div class="journal-card">
                <div class="journal-date">${new Date(j.timestamp).toLocaleDateString()}</div>
                <p>${j.text}</p>
            </div>
        `).join('');
    }
}

function updateDashboardChart() {
    // This is handled by renderMoodChartMini in initDashboard
}

// Expose functions to window for HTML access
window.updateDashboardChart = updateDashboardChart;
window.exportDataAsPDF = exportDataAsPDF;
window.calculateAndRenderStats = calculateAndRenderStats;
window.renderActivityList = renderActivityList;
window.applyLocalization = applyLocalization;
window.changeLanguage = changeLanguage;

// --- Goal Management Logic ---

// Open Goal Modal
// End of script.js

