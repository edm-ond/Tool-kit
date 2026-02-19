// Thought Journal Workflow Logic

const traps = [
    {
        id: 'fortune-telling',
        name: 'Fortune-Telling',
        icon: 'fa-solid fa-crystal-ball',
        desc: 'Believing you can predict the future and assuming it\'s going to be negative.',
        challengeTitle: 'Fortune-Telling',
        unbalanced: 'I\'m going to make a mistake.',
        balanced: 'It\'s not guaranteed that I\'ll make a mistake. Even if I do, I can learn from it.',
        prompt: 'Are you 100% sure what the future holds? What else could happen? What\'s most likely to happen?'
    },
    {
        id: 'catastrophizing',
        name: 'Catastrophizing',
        icon: 'fa-solid fa-volcano',
        desc: 'Imagining the worst possible thing is going to happen and that we will be unable to cope.',
        challengeTitle: 'Catastrophizing',
        unbalanced: 'This is a total disaster. I can\'t handle this.',
        balanced: 'This is difficult, but it\'s not the end of the world. I have handled tough situations before.',
        prompt: 'What\'s the worst that could happen? How likely is that? If it did happen, how would you cope?'
    },
    {
        id: 'mind-reading',
        name: 'Mind-Reading',
        icon: 'fa-solid fa-comment-dots',
        desc: 'Believing you know exactly what others are thinking and assuming it\'s negative.',
        challengeTitle: 'Mind-Reading',
        unbalanced: 'They all think I\'m incompetent.',
        balanced: 'I don\'t know what they are thinking. They might be busy or thinking about their own issues.',
        prompt: 'Do you have any evidence for what they are thinking? Are there other explanations for their behavior?'
    },
    {
        id: 'black-white',
        name: 'Black and White Thinking',
        icon: 'fa-solid fa-circle-half-stroke',
        desc: 'Thinking of situations in extremes (either really good or really bad).',
        challengeTitle: 'Black & White',
        unbalanced: 'If I don\'t get an A, I\'m a failure.',
        balanced: 'Even if I don\'t get an A, I still put in effort and learned a lot. One grade doesn\'t define me.',
        prompt: 'Is there a middle ground? Is it really 0% or 100%? What are the shades of grey here?'
    },
    {
        id: 'over-generalizing',
        name: 'Over-Generalizing',
        icon: 'fa-solid fa-list-check',
        desc: 'Making sweeping judgements about things based on one or two experiences.',
        challengeTitle: 'Over-Generalizing',
        unbalanced: 'I always mess everything up.',
        balanced: 'I made a mistake this time, but that doesn\'t mean I always do. I\'ve had many successes too.',
        prompt: 'Just because it happened once, does it mean it will always happen? Are there exceptions to this "always" or "never"?'
    }
];

let currentStage = 1;
let selectedTraps = new Set();
let userData = {
    worry: '',
    traps: [],
    balancedThought: ''
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderTraps();
    updateProgress();
});

function renderTraps() {
    const list = document.getElementById('trapList');
    if (!list) return;

    list.innerHTML = traps.map(trap => `
        <div class="trap-item" id="trap-${trap.id}" onclick="toggleTrap('${trap.id}')">
            <div class="trap-icon"><i class="${trap.icon}"></i></div>
            <div class="trap-info">
                <h4>${trap.name}</h4>
                <p>${trap.desc}</p>
            </div>
        </div>
    `).join('');
}

window.toggleTrap = function (id) {
    const el = document.getElementById(`trap-${id}`);
    if (selectedTraps.has(id)) {
        selectedTraps.delete(id);
        el.classList.remove('selected');
    } else {
        selectedTraps.add(id);
        el.classList.add('selected');
    }
};

window.updateCounter = function (el, counterId) {
    const counter = document.getElementById(counterId);
    if (counter) {
        counter.innerText = `${el.value.length}/400`;
    }
};

window.nextStage = function () {
    if (currentStage === 1) {
        userData.worry = document.getElementById('worryInput').value.trim();
        if (!userData.worry) {
            alert('Please describe your worry first.');
            return;
        }
    } else if (currentStage === 2) {
        if (selectedTraps.size === 0) {
            alert('Please select at least one thinking trap.');
            return;
        }
        userData.traps = Array.from(selectedTraps);
        renderChallengeCards();
    } else if (currentStage === 3) {
        userData.balancedThought = document.getElementById('balancedInput').value.trim();
        if (!userData.balancedThought) {
            alert('Please enter your balanced thought.');
            return;
        }
        submitJournal();
        return;
    }

    currentStage++;
    showStage(currentStage);
};

window.prevStage = function () {
    currentStage--;
    showStage(currentStage);
};

function showStage(stage) {
    document.querySelectorAll('.stage-content').forEach(s => s.classList.remove('active'));
    document.getElementById(`stage${stage}`).classList.add('active');

    document.getElementById('prevBtn').style.display = stage === 1 ? 'none' : 'block';

    const nextBtnSpan = document.querySelector('#nextBtn span');
    if (stage === 3) {
        nextBtnSpan.innerText = 'Finish';
    } else {
        nextBtnSpan.innerText = 'Next';
    }

    updateProgress();
    window.scrollTo(0, 0);
}

function updateProgress() {
    const steps = [1, 2, 3];
    steps.forEach(s => {
        const stepEl = document.getElementById(`step${s}`);
        stepEl.classList.remove('active', 'completed');
        if (s < currentStage) stepEl.classList.add('completed');
        if (s === currentStage) stepEl.classList.add('active');
    });

    const progressLine = document.getElementById('progressLine');
    const width = ((currentStage - 1) / (steps.length - 1)) * 100;
    progressLine.style.width = `${width}%`;
}

function renderChallengeCards() {
    const container = document.getElementById('challengeContainer');
    const selectedData = traps.filter(t => selectedTraps.has(t.id));

    container.innerHTML = selectedData.map(trap => `
        <div class="challenge-card" style="margin-bottom: 30px;">
            <div class="challenge-header">${trap.challengeTitle}</div>
            <div class="challenge-body">
                <div class="challenge-item">
                    <h5>Unbalanced example</h5>
                    <p class="unbalanced-text">${trap.unbalanced}</p>
                </div>
                <div class="challenge-item">
                    <h5>Balanced example</h5>
                    <p class="balanced-text">${trap.balanced}</p>
                </div>
            </div>
            <div class="challenge-card-footer">
                <i class="fa-solid fa-lightbulb"></i> ${trap.prompt}
            </div>
        </div>
    `).join('');
}

function submitJournal() {
    console.log('Final Journal Data:', userData);
    alert('Great job! You\'ve successfully challenged your thought. Your journal entry has been saved.');
    window.location.href = 'healthy-thinking.html';
}
