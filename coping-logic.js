export const copingData = {
    'General Worry': [
        "I can't predict the future, so there is no point in guessing.",
        "This feeling is uncomfortable, but I can handle it.",
        "Worrying is like a rocking chair; it gives you something to do but gets you nowhere.",
        "I will focus on what I can control right now.",
        "I am safe in this moment.",
        "My thoughts are just thoughts, not facts.",
        "I have survived 100% of my hard days.",
        "Peace is a choice I make in this moment.",
        "I trust myself to handle whatever comes my way.",
        "This moment is the only moment I have to live in.",
        "I release the need to know how everything will turn out.",
        "I am doing the best I can, and that is enough.",
        "I choose to focus on the present, not the 'what ifs'.",
        "My anxiety does not define my reality.",
        "I am grounded, I am present, I am okay."
    ],
    'Social Anxiety': [
        "I am allowed to take up space.",
        "People are more focused on themselves than on me.",
        "I don't need everyone's approval to be happy.",
        "It's okay to feel nervous; it means I care.",
        "I bring value to this conversation just by being myself.",
        "I can step away if I need a break.",
        "I am more than my anxiety.",
        "I am worthy of connection and belonging.",
        "I don't have to be perfect to be liked.",
        "My voice matters.",
        "It is safe for me to be myself.",
        "I am allowed to be quiet; I am allowed to be loud.",
        "Everyone feels awkward sometimes; it's capable of connection.",
        "I attract the right people by being my authentic self."
    ],
    'Perfectionism': [
        "Done is better than perfect.",
        "Mistakes are proof that I am trying and learning.",
        "My worth is not defined by my productivity.",
        "I am enough exactly as I am.",
        "I give myself permission to be a beginner.",
        "Progress over perfection, every single day.",
        "It's okay to make a mistake; it's part of being human.",
        "I will be as kind to myself as I am to others.",
        "Good enough is good enough.",
        "I release the need for everything to be flawless.",
        "My value is innate, not earned through achievement.",
        "Rest is productive.",
        "I embrace my imperfections; they make me unique.",
        "I am learning to enjoy the process, not just the outcome."
    ],
    'Panic': [
        "This will pass. It always does.",
        "I am breathing, and I am safe.",
        "Focus on my feet on the ground. I am grounded.",
        "I am in control of my breathing.",
        "My body is just reacting to stress; I am not in danger.",
        "One breath at a time. Just one.",
        "I can slow down. There is no rush.",
        "I am stronger than this panic.",
        "My feelings are waves; I can surf them.",
        "This adrenaline will fade.",
        "I am anchored in the present moment.",
        "I have gotten through this before, I can do it again.",
        "I am safe right here, right now."
    ],
    'Phobias': [
        "I can face this one step at a time.",
        "I am in a safe environment.",
        "My courage is bigger than my fear.",
        "I will not let fear decide my future.",
        "I am becoming more brave every day.",
        "It's okay to feel afraid, but I am still safe.",
        "I control my response to this situation.",
        "I am resilient and capable.",
        "I can do hard things.",
        "Fear is just a feeling, not a stop sign.",
        "I am expanding my comfort zone.",
        "I trust in my ability to cope."
    ],
    'Motivational': [
        "The best way to predict the future is to create it.",
        "Believe you can and you're halfway there.",
        "Strength doesn't come from what you can do; it comes from overcoming things you thought you couldn't.",
        "Your only limit is you.",
        "Believe in yourself as much as I believe in you.",
        "You've got this!",
        "Keep going, you're doing great.",
        "Small steps every day lead to big results.",
        "You are capable of amazing things.",
        "Every day is a fresh start.",
        "Don't watch the clock; do what it does. Keep going.",
        "You are stronger than you know.",
        "Challenges are what make life interesting; overcoming them is what makes life meaningful.",
        "Your potential is endless."
    ],
    'Surprise': [
        "You are loved more than you know.",
        "Today is a new opportunity.",
        "Inhale courage, exhale fear.",
        "You are capable of handling whatever this week throws at you.",
        "Be proud of how far you've come.",
        "Your feelings are valid, but they aren't facts.",
        "It's okay to take a break.",
        "You are exactly where you need to be.",
        "Progress is quiet and slow, but it is happening.",
        "Speak to yourself like you would to someone you love.",
        "This too shall pass.",
        "You don't have to carry it all alone.",
        "There is strength in your softness.",
        "One small positive thought can change your whole day.",
        "You are doing better than you think.",
        "Breathe. You've got this.",
        "Embrace the uncertainty. Some of the most beautiful chapters in our lives won't have a title yet.",
        "Happiness is not the absence of problems, it's the ability to deal with them.",
        "Don't ruin a good today by thinking about a bad yesterday.",
        "You are gold, baby. Solid gold.",
        "Difficult roads often lead to beautiful destinations.",
        "Believe in the person you are becoming.",
        "Give yourself credit for the days you made it when you thought you couldn't.",
        "Your vibe attracts your tribe.",
        "Life is tough, but so are you."
    ]
};

export const CATEGORIES = {
    'General Worry': { icon: 'fa-solid fa-brain', label: 'General Worry' },
    'Social Anxiety': { icon: 'fa-solid fa-user-shield', label: 'Social Anxiety' },
    'Perfectionism': { icon: 'fa-solid fa-check-double', label: 'Perfectionism' },
    'Panic': { icon: 'fa-solid fa-wind', label: 'Panic Relief' },
    'Phobias': { icon: 'fa-solid fa-mask', label: 'Facing Fears' },
    'Motivational': { icon: 'fa-solid fa-bolt', label: 'Motivational' },
    'Surprise': { icon: 'fa-solid fa-shuffle', label: 'Surprise Me!' }
};

let currentCategory = 'General Worry';
let currentCardIndex = 0;

export function initCopingCards() {
    setupEventListeners();
    renderCategories();
    updateCards();
}

function setupEventListeners() {
    const modal = document.getElementById('copingModal');
    const closeBtn = document.getElementById('closeCoping');
    const trigger = document.getElementById('copingFab') || document.querySelector('.fab');

    if (trigger) {
        trigger.style.cursor = 'pointer';
        trigger.onclick = () => {
            window.location.href = 'coping-cards.html';
        };
    }

    if (closeBtn) {
        closeBtn.onclick = () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        };
    }

    window.onclick = (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    };

    const prevBtn = document.getElementById('prevCard');
    const nextBtn = document.getElementById('nextCard');

    if (prevBtn) prevBtn.onclick = () => moveCard(-1);
    if (nextBtn) nextBtn.onclick = () => moveCard(1);

    const carousel = document.getElementById('cardsCarousel');
    let startX = 0;

    if (carousel) {
        carousel.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
        });

        carousel.addEventListener('touchend', (e) => {
            const endX = e.changedTouches[0].clientX;
            const diff = startX - endX;
            if (Math.abs(diff) > 50) {
                moveCard(diff > 0 ? 1 : -1);
            }
        });
    }
}

function renderCategories() {
    const list = document.getElementById('categoryList');
    if (!list) return;

    list.innerHTML = '';
    Object.keys(copingData).forEach(cat => {
        const item = document.createElement('div');
        const config = CATEGORIES[cat] || { icon: 'fa-solid fa-layer-group', label: cat };

        item.className = `category-item ${cat === currentCategory ? 'active' : ''}`;
        item.innerHTML = `
            <i class="${config.icon}"></i>
            <span>${config.label}</span>
        `;
        item.onclick = () => {
            currentCategory = cat;
            currentCardIndex = 0;
            renderCategories();
            updateCards();
        };
        list.appendChild(item);
    });
}

function updateCards() {
    const carousel = document.getElementById('cardsCarousel');
    const indicator = document.getElementById('cardIndicator');
    if (!carousel || !indicator) return;

    const cards = copingData[currentCategory];
    carousel.innerHTML = '';

    cards.forEach((text, index) => {
        const card = document.createElement('div');
        card.className = `coping-card ${index === currentCardIndex ? 'active' : ''}`;
        if (index < currentCardIndex) card.classList.add('prev');
        if (index > currentCardIndex) card.classList.add('next');

        card.innerHTML = `<p>${text}</p>`;
        carousel.appendChild(card);
    });

    indicator.innerHTML = '';
    cards.forEach((_, index) => {
        const dot = document.createElement('div');
        dot.className = `indicator-dot ${index === currentCardIndex ? 'active' : ''}`;
        indicator.appendChild(dot);
    });
}

function moveCard(direction) {
    const cards = copingData[currentCategory];
    if (!cards) return;
    currentCardIndex = (currentIndex + direction + cards.length) % cards.length;
    updateCards();
}

// Initializing only if explicitly called or if not on dedicated page
if (typeof window !== 'undefined' && !window.location.pathname.includes('coping-cards.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        initCopingCards();
    });
}
