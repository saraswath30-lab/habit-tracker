document.addEventListener('DOMContentLoaded', () => {
    const habitForm = document.getElementById('add-habit-form');
    const habitInput = document.getElementById('habit-input');
    const habitsList = document.getElementById('habits-list');
    const dateDisplay = document.getElementById('current-date');
    const totalHabitsCount = document.getElementById('total-habits-count');
    const completedTodayCount = document.getElementById('completed-today-count');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressPercentageText = document.getElementById('progress-percentage');

    let habits = JSON.parse(localStorage.getItem('habits')) || [];
    
    // Set current date
    const today = new Date();
    const dateString = today.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'short', 
        day: 'numeric' 
    });
    const todayKey = today.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    dateDisplay.textContent = dateString;

    // Initialize/clean habits for new day
    function checkDayReset() {
        let changed = false;
        habits.forEach(habit => {
            if (habit.lastCompletedDate !== todayKey && habit.completedToday) {
                habit.completedToday = false;
                
                // If it wasn't completed yesterday, reset streak
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayKey = yesterday.toISOString().split('T')[0];
                
                if (habit.lastCompletedDate !== yesterdayKey) {
                    habit.streak = 0;
                }
                changed = true;
            }
        });
        
        if (changed) {
            saveHabits();
        }
    }

    function saveHabits() {
        localStorage.setItem('habits', JSON.stringify(habits));
        updateDashboard();
    }

    function updateDashboard() {
        totalHabitsCount.textContent = habits.length;
        const completedCount = habits.filter(h => h.completedToday).length;
        completedTodayCount.textContent = completedCount;

        // Update progress bar
        let percentage = 0;
        if (habits.length > 0) {
            percentage = Math.round((completedCount / habits.length) * 100);
        }
        
        progressBarFill.style.width = `${percentage}%`;
        progressPercentageText.textContent = `${percentage}%`;
        
        // Change progress bar color based on percentage
        if (percentage === 100) {
            progressBarFill.style.background = 'linear-gradient(90deg, var(--pastel-green), #81c784)';
            progressPercentageText.style.color = '#81c784';
        } else {
            progressBarFill.style.background = 'linear-gradient(90deg, var(--pastel-blue), var(--pastel-purple))';
            progressPercentageText.style.color = 'var(--text-primary)';
        }
    }

    function renderHabits() {
        habitsList.innerHTML = '';
        
        // Sort habits: incomplete first
        const sortedHabits = [...habits].sort((a, b) => {
            if (a.completedToday === b.completedToday) return 0;
            return a.completedToday ? 1 : -1;
        });

        if (sortedHabits.length === 0) {
            habitsList.innerHTML = '<p style="text-align:center; color: var(--text-secondary); margin-top:20px; font-size: 1.1rem;">No habits set yet. Start tracking today! 🌱</p>';
            return;
        }

        sortedHabits.forEach(habit => {
            const li = document.createElement('li');
            li.className = `habit-item ${habit.completedToday ? 'completed' : ''}`;
            
            // Format streak text appropriately
            let streakIcon = habit.streak >= 3 ? '🔥' : '⭐';
            if (habit.completedToday && habit.streak === 0) streakIcon = '⭐'; // Just started
            
            li.innerHTML = `
                <div class="habit-info">
                    <span class="habit-name">${escapeHTML(habit.name)}</span>
                    <span class="habit-streak">
                        <span class="streak-icon">${streakIcon}</span>
                        ${habit.streak} ${habit.streak === 1 ? 'day' : 'days'}
                    </span>
                </div>
                <div class="habit-actions">
                    <button class="complete-btn ${habit.completedToday ? 'active' : ''}" data-id="${habit.id}" aria-label="Mark complete"></button>
                    <button class="delete-btn" data-id="${habit.id}" aria-label="Delete habit">×</button>
                </div>
            `;
            
            habitsList.appendChild(li);
        });
    }

    function addHabit(e) {
        e.preventDefault();
        const name = habitInput.value.trim();
        
        if (!name) return;

        const newHabit = {
            id: Date.now().toString(),
            name: name,
            streak: 0,
            completedToday: false,
            lastCompletedDate: null,
            createdDate: todayKey
        };

        habits.push(newHabit);
        saveHabits();
        renderHabits();
        habitInput.value = '';
    }

    function toggleComplete(id) {
        const habit = habits.find(h => h.id === id);
        if (!habit) return;

        if (habit.completedToday) {
            // Undo completion
            habit.completedToday = false;
            habit.streak = Math.max(0, habit.streak - 1);
            
            if (habit.streak === 0) {
                habit.lastCompletedDate = null;
            }
        } else {
            // Mark complete
            habit.completedToday = true;
            habit.streak += 1;
            habit.lastCompletedDate = todayKey;
        }

        saveHabits();
        renderHabits();
    }

    function deleteHabit(id) {
        if(confirm('Are you sure you want to delete this habit?')) {
            habits = habits.filter(h => h.id !== id);
            saveHabits();
            renderHabits();
        }
    }

    // Event Delegation for generated buttons
    habitsList.addEventListener('click', (e) => {
        if (e.target.classList.contains('complete-btn')) {
            toggleComplete(e.target.dataset.id);
        } else if (e.target.classList.contains('delete-btn')) {
            deleteHabit(e.target.dataset.id);
        }
    });

    habitForm.addEventListener('submit', addHabit);

    // Escape HTML to prevent XSS
    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    // Initialization
    checkDayReset();
    updateDashboard();
    renderHabits();
});
