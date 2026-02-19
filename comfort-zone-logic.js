const challenges = {
    unknown: [
        "Take a different route home today.",
        "Order a drink or meal you've never tried before.",
        "Go to a movie or cafe by yourself.",
        "Sign up for a class in something you know nothing about.",
        "Ask a stranger for the time or directions, even if you don't need them.",
        "Listen to a genre of music you usually dislike.",
        "Read a book or watch a documentary on a topic you're unfamiliar with.",
        "Try a new hobby for at least 30 minutes.",
        "Attend a local event or meetup solo.",
        "Explore a neighborhood you've never been to."
    ],
    perfectionism: [
        "Send an email with a minor, intentional typo.",
        "Leave your bed unmade for a whole day.",
        "Post a photo on social media without any filters or editing.",
        "Start a task and stop after 15 minutes, even if it's not finished.",
        "Arrive exactly on time to an appointment (if you're usually early).",
        "Cook a new recipe and don't worry if it doesn't look like the picture.",
        "Draw something for 10 minutes and don't use an eraser.",
        "Admit you don't know the answer to something in a conversation.",
        "Wear an outfit that doesn't perfectly match.",
        "Complete a chore 'good enough' rather than perfectly."
    ],
    social: [
        "Give a sincere compliment to a stranger.",
        "Call a friend or family member instead of texting.",
        "Initiate a conversation with someone you usually just nod to.",
        "Ask someone for a small favor.",
        "Keep eye contact with someone for 3 seconds longer than usual.",
        "Introduce yourself to a neighbor you haven't met.",
        "Join a group conversation and contribute at least one point.",
        "Express a different opinion in a polite way during a discussion.",
        "Ask a store clerk for a recommendation.",
        "Attend a social gathering and stay for at least 30 minutes."
    ],
    vulnerability: [
        "Share a small personal struggle with a trusted friend.",
        "Apologize to someone for a past mistake, no matter how small.",
        "Tell someone you appreciate them and why.",
        "Ask for help with a task you're struggling with.",
        "Share an 'uncool' interest or hobby with someone.",
        "Write a letter (or email) to yourself about your feelings and read it back.",
        "Say 'no' to an invitation you don't want to attend, without a long excuse.",
        "Ask someone for feedback on something you've done.",
        "Tell someone about a goal you're nervous about sharing.",
        "Express a feeling (happy, sad, nervous) as soon as you feel it."
    ],
    creativity: [
        "Write a short poem or story and show it to one person.",
        "Try a DIY craft you've seen online.",
        "Doodle on a piece of paper while listening to a podcast.",
        "Rearrange the furniture in one room of your house.",
        "Make a playlist for a specific mood you're in.",
        "Take 5 photos of ordinary things from unusual angles.",
        "Try a new way of styling your hair or accessorizing.",
        "Write down 10 'bad' ideas for a problem you're facing.",
        "Sing along to your favorite song as loud as you can (when alone).",
        "Dance in your room to three songs in a row."
    ]
};

let currentCategory = 'unknown';
let isShuffling = false;

function showChallenges() {
    const initialView = document.getElementById('initialView');
    const challengesView = document.getElementById('challengesView');

    initialView.style.display = 'none';
    challengesView.classList.add('active'); // CSS transition handles fade-in

    generateChallenges();
}

function selectCategory(category) {
    if (isShuffling) return; // Guard
    currentCategory = category;

    // Update tabs
    document.querySelectorAll('.cz-category-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-category') === category) {
            tab.classList.add('active');
        }
    });

    // Small scale effect
    const activeTab = document.querySelector(`.cz-category-tab[data-category="${category}"]`);
    if (activeTab) {
        activeTab.style.transform = 'scale(0.95)';
        setTimeout(() => activeTab.style.transform = 'translateY(-3px) scale(1)', 100);
    }

    generateChallenges();
}

function generateChallenges() {
    if (isShuffling) return;
    isShuffling = true;

    const carousel = document.getElementById('carousel');
    const categoryChallenges = challenges[currentCategory];

    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) generateBtn.style.pointerEvents = 'none';

    // Animation: Slide out existing cards
    const existingCards = carousel.querySelectorAll('.cz-card');
    if (existingCards.length > 0) {
        existingCards.forEach((card, i) => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
        });

        setTimeout(() => {
            renderNewChallenges(carousel, categoryChallenges);
        }, 400);
    } else {
        renderNewChallenges(carousel, categoryChallenges);
    }
}

function renderNewChallenges(carousel, categoryChallenges) {
    // Shuffle and pick 3-4 for a cleaner look
    const shuffled = [...categoryChallenges].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, 4);

    carousel.innerHTML = '';

    // Ensure scroll is reset before adding new cards to prevent "jumping"
    carousel.scrollLeft = 0;

    selected.forEach((challenge, index) => {
        const card = document.createElement('div');
        card.className = 'cz-card';
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';

        // Use inline style for delay to satisfy transitions
        card.style.transitionDelay = `${index * 100}ms`;

        card.innerHTML = `
            <div class="cz-card-text">${challenge}</div>
            <div class="cz-accept-btn" onclick="toggleAccept(this)">
                <i class="fa-regular fa-circle"></i>
                <span>Accept!</span>
            </div>
        `;
        carousel.appendChild(card);

        // Force reflow
        void card.offsetWidth;

        // Trigger animation
        requestAnimationFrame(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        });
    });

    setTimeout(() => {
        isShuffling = false;
        const generateBtn = document.getElementById('generateBtn');
        if (generateBtn) generateBtn.style.pointerEvents = 'auto';
    }, 600);
}

function toggleAccept(btn) {
    const icon = btn.querySelector('i');
    const text = btn.querySelector('span');

    if (icon.classList.contains('fa-regular')) {
        icon.className = 'fa-solid fa-circle-check';
        text.innerText = 'Accepted!';
        btn.classList.add('active');

        // Add a small celebration effect or sound if desired
        confettiEffect(btn);
    } else {
        icon.className = 'fa-regular fa-circle';
        text.innerText = 'Accept!';
        btn.classList.remove('active');
    }
}

function confettiEffect(element) {
    // Simple visual feedback
    element.style.transform = 'scale(1.1)';
    setTimeout(() => {
        element.style.transform = 'scale(1)';
    }, 200);
}

// Ensure the generate button rotates when clicked
document.getElementById('generateBtn')?.addEventListener('mousedown', function () {
    this.style.transform = 'scale(0.9)';
});

document.getElementById('generateBtn')?.addEventListener('mouseup', function () {
    this.style.transform = 'scale(1.1)';
});
