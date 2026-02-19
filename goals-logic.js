import { dbOps } from './firebase-manager.js';

// Global state for goals
let allGoals = [];

// Expose functions to window for HTML access
window.handleGoalSubmit = handleGoalSubmit;
window.renderGoalsByTab = renderGoalsByTab;
window.toggleGoalComplete = toggleGoalComplete;

document.addEventListener('DOMContentLoaded', async () => {
    const pagePath = window.location.pathname;

    if (pagePath.endsWith('goals.html')) {
        await initializedGoalsPage();
    } else if (pagePath.endsWith('index.html') || pagePath === '/') {
        await initDashboardGoals();
    }
});

async function initDashboardGoals() {
    await fetchGoals();
    renderDashboardGoals();
}

window.quickAddGoal = async (inputElement) => {
    const description = inputElement.value.trim();
    if (!description) return;

    await handleGoalSubmit(description, null); // No target date for quick goals
    inputElement.value = '';

    // Refresh
    await fetchGoals();
    // Check which page we are on to render correctly
    if (window.location.pathname.endsWith('goals.html')) {
        const activeTab = document.querySelector('.tab.active');
        if (activeTab) renderGoalsByTab(activeTab.innerText.toLowerCase());
    } else {
        renderDashboardGoals();
    }
};

window.deleteGoal = async (goalId) => {
    try {
        const userId = dbOps.getUid();
        await dbOps.delete(`users/${userId}/goals/${goalId}`);
        await fetchGoals();

        if (window.location.pathname.endsWith('goals.html')) {
            const activeTab = document.querySelector('.tab.active');
            if (activeTab) renderGoalsByTab(activeTab.innerText.toLowerCase());
        } else {
            renderDashboardGoals();
        }
    } catch (err) {
        console.error('Error deleting goal:', err);
    }
};

async function initializedGoalsPage() {
    await fetchGoals();
    renderGoalsByTab('active');
}

async function fetchGoals() {
    try {
        const userId = dbOps.getUid();
        const data = await dbOps.read(`users/${userId}/goals`);
        if (data) {
            allGoals = Object.entries(data).map(([id, goal]) => ({ id, ...goal }));
            // Sort by target date
            allGoals.sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate));
        } else {
            allGoals = [];
        }
    } catch (err) {
        console.error('Error fetching goals:', err);
    }
}

async function handleGoalSubmit(description, targetDate) {
    const goal = {
        description,
        targetDate: targetDate || new Date().toISOString().split('T')[0], // Default to today if null
        completed: false,
        timestamp: Date.now()
    };

    try {
        const userId = dbOps.getUid();
        await dbOps.add(`users/${userId}/goals`, goal);

        // If on new-goal.html, show success
        if (window.location.pathname.endsWith('new-goal.html')) {
            const modal = document.getElementById('successModal');
            if (modal) {
                modal.style.display = 'flex';
            } else {
                window.location.href = 'goals.html';
            }
        }
    } catch (err) {
        console.error('Error saving goal:', err);
        alert('Failed to save goal. Please try again.');
    }
}

function renderDashboardGoals() {
    const container = document.getElementById('goalsList');
    if (!container) return;

    // Filter out completed for dashboard main view (or show all? let's show active)
    const activeGoals = allGoals.filter(g => !g.completed);

    if (activeGoals.length === 0) {
        container.innerHTML = `
            <div class="empty-goals">
                <p>You haven't set any goals yet. Start small!</p>
            </div>
        `;
        return;
    }

    let html = '';
    activeGoals.slice(0, 5).forEach(goal => { // Show top 5
        html += `
            <div class="goal-item-dashboard">
                <div class="goal-checkbox" onclick="toggleGoalComplete('${goal.id}', ${goal.completed})">
                    <i class="fa-regular fa-circle"></i>
                </div>
                <span class="goal-text">${goal.description}</span>
                <button class="delete-goal-btn" onclick="deleteGoal('${goal.id}')" title="Remove Goal">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `;
    });

    container.innerHTML = html;
}

function renderGoalsByTab(tabType) {
    const container = document.getElementById('goalListContainer');
    if (!container) return;

    // Update stats whenever we render
    updateGoalStats();

    const filtered = allGoals.filter(g => tabType === 'completed' ? g.completed : !g.completed);

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 100px 40px; text-align: center; color: #999;">
                <p>${tabType === 'completed' ? 'No completed goals yet.' : "You haven't set any goals yet. Start small!"}</p>
                ${tabType === 'active' ? '<button onclick="window.location.href=\'new-goal.html\'" style="margin-top: 20px; padding: 10px 30px; border-radius: 20px; border: 1px solid #4A90E2; background: white; color: #4A90E2; font-weight: 600; cursor: pointer;">Add Goal</button>' : ''}
            </div>
        `;
        return;
    }

    // Group by date
    const grouped = {};
    filtered.forEach(goal => {
        const dateStr = formatDate(goal.targetDate);
        if (!grouped[dateStr]) grouped[dateStr] = [];
        grouped[dateStr].push(goal);
    });

    let html = '';
    Object.keys(grouped).forEach(date => {
        html += `<div class="date-divider">Target date: ${date}</div>`;
        grouped[date].forEach(goal => {
            html += `
                <div class="goal-item" onclick="toggleGoalComplete('${goal.id}', ${goal.completed})">
                    <div class="goal-content">
                        <h3>${goal.description}</h3>
                    </div>
                    <i class="fa-solid fa-chevron-right"></i>
                </div>
            `;
        });
    });

    container.innerHTML = html;
}

async function toggleGoalComplete(goalId, currentStatus) {
    // For this UI, clicking the item marks it as completed (or moves it to active)
    try {
        const userId = dbOps.getUid();
        await dbOps.update(`users/${userId}/goals/${goalId}`, { completed: !currentStatus });
        await fetchGoals(); // Refresh local list
        const activeTab = document.querySelector('.tab.active');
        renderGoalsByTab(activeTab.innerText.toLowerCase());
    } catch (err) {
        console.error('Error updating goal:', err);
    }
}

function formatDate(dateStr) {
    if (!dateStr || dateStr === 'No date set') return 'No date set';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function updateGoalStats() {
    const overviewContainer = document.querySelector('.progress-overview');
    if (!overviewContainer) return;

    const total = allGoals.length;
    const completed = allGoals.filter(g => g.completed).length;
    const active = total - completed;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

    const values = overviewContainer.querySelectorAll('.overview-value');
    if (values.length >= 3) {
        values[0].textContent = active;
        values[1].textContent = completed;
        values[2].textContent = `${rate}%`;
    }
}
