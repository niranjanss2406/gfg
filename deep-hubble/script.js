document.addEventListener('DOMContentLoaded', () => {
    // 0. Mouse Tracking Glow Effect
    const cursorGlow = document.querySelector('.cursor-glow');
    if (cursorGlow) {
        document.addEventListener('mousemove', (e) => {
            cursorGlow.style.opacity = '1';
            cursorGlow.style.left = `${e.clientX}px`;
            cursorGlow.style.top = `${e.clientY}px`;
        });
        
        // Hide glow when mouse leaves window
        document.addEventListener('mouseleave', () => {
            cursorGlow.style.opacity = '0';
        });
    }

    // 0.5. Click Scatter "Coding" Particles
    document.addEventListener('click', (e) => {
        // Prevent scatter effect from overriding button functionality by using passive generic click
        const particles = ['{}', '()', '[]', '</>', ';', '=>', '||', '&&', '++', '*'];
        const numParticles = 8 + Math.floor(Math.random() * 5); // 8 to 12 particles
        
        for (let i = 0; i < numParticles; i++) {
            createParticle(e.clientX, e.clientY, particles[Math.floor(Math.random() * particles.length)]);
        }
    });

    function createParticle(x, y, text) {
        const p = document.createElement('div');
        p.className = 'code-particle';
        p.textContent = text;
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        
        // Random physics calculations
        const angle = Math.random() * Math.PI * 2;
        const velocity = 40 + Math.random() * 120; // Scatter distance
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        const rot = (Math.random() - 0.5) * 360; // Rotation spin
        const duration = 0.5 + Math.random() * 0.4; // 0.5s to 0.9s duration
        
        // Random colors from theme
        const colors = ['var(--accent-primary)', 'var(--accent-secondary)', 'var(--text-primary)', 'var(--accent-success)', 'var(--accent-warning)'];
        p.style.color = colors[Math.floor(Math.random() * colors.length)];
        
        // Inject random CSS variables
        p.style.setProperty('--tx', `${tx}px`);
        p.style.setProperty('--ty', `${ty}px`);
        p.style.setProperty('--rot', `${rot}deg`);
        p.style.setProperty('--duration', `${duration}s`);
        
        document.body.appendChild(p);
        
        // Garbage collection
        setTimeout(() => {
            if (p.parentNode) p.remove();
        }, duration * 1000);
    }

    const API_BASE = 'http://localhost:8000/api';
    
    // 1. Populate Trending Problems from API
    const problemList = document.getElementById('problemList');
    let allProblems = [];

    async function fetchProblems() {
        try {
            const response = await fetch(`${API_BASE}/problems`);
            if (response.ok) {
                const data = await response.json();
                allProblems = data.problems;
                renderProblems(allProblems);
            } else {
                console.error("Failed to fetch problems");
                problemList.innerHTML = '<p style="text-align:center;width:100%;">Failed to load problems from server. Make sure the backend is running.</p>';
            }
        } catch (error) {
            console.error("Error fetching problems:", error);
            problemList.innerHTML = '<p style="text-align:center;width:100%;">Cannot connect to backend server. Make sure FastAPI is running on port 8000.</p>';
        }
    }

    function renderProblems(problems) {
        if (!problemList) return;
        problemList.innerHTML = '';
        problems.forEach(prob => {
            const diffClass = prob.difficulty.toLowerCase();
            const card = document.createElement('div');
            card.className = 'problem-card glass-panel';
            card.innerHTML = `
                <div class="problem-card-header">
                    <h3>${prob.id}. ${prob.title}</h3>
                    <span class="badge badge-${diffClass}">${prob.difficulty}</span>
                </div>
                <div class="problem-card-body">
                    <p style="color: var(--text-secondary); font-size: 0.9rem;">
                        Category: <strong style="color: var(--text-primary)">${prob.category}</strong>
                    </p>
                </div>
                <div class="problem-card-meta">
                    <span>Acceptance: ${prob.acceptance}</span>
                    <a href="#workspace" class="try-btn" style="color: var(--accent-primary); font-weight: 600;">Solve &rarr;</a>
                </div>
            `;
            // Add click event to fetch specific problem details
            const btn = card.querySelector('.try-btn');
            btn.addEventListener('click', () => loadProblemWorkspace(prob.id));
            problemList.appendChild(card);
        });
    }
    
    // Initial fetch
    fetchProblems();
    
    // Initialize additional features
    initializeNotifications();
    
    // Fetch individual problem details for workspace
    async function loadProblemWorkspace(id) {
        try {
            const response = await fetch(`${API_BASE}/problems/${id}`);
            if (response.ok) {
                const data = await response.json();
                const prob = data.problem;
                
                // Update Workspace DOM
                document.querySelector('.problem-meta h3').textContent = `${prob.id}. ${prob.title}`;
                const badge = document.querySelector('.problem-meta .badge');
                badge.className = `badge badge-${prob.difficulty.toLowerCase()}`;
                badge.textContent = prob.difficulty;
                
                // Update description (For simplicity, rewriting the whole statement area)
                const statementDiv = document.querySelector('.problem-statement');
                
                // Find or recreate description element
                let descEl = statementDiv.querySelector('.description');
                if(!descEl) {
                    descEl = document.createElement('p');
                    descEl.className = 'description';
                    statementDiv.insertBefore(descEl, statementDiv.querySelector('.example'));
                }
                descEl.textContent = prob.description;
                
                // Hide solution toggle again
                const solutionContent = document.getElementById('solutionContent');
                const toggleBtn = document.getElementById('toggleSolutionBtn');
                solutionContent.classList.add('hidden');
                toggleBtn.innerHTML = '<i class="icon-eye"></i> Show Solution';
                toggleBtn.style.background = 'rgba(255, 255, 255, 0.05)';
                toggleBtn.style.color = 'var(--text-primary)';
                
                // Update editor mock Code & clean console
                const codeInput = document.getElementById('codeInput');
                const consoleOutput = document.getElementById('consoleOutput');
                if (prob.starter_code) {
                    codeInput.value = prob.starter_code;
                }
                consoleOutput.className = 'console-body';
                consoleOutput.textContent = 'Run your code to see the output here...';
                
                // Switch language default based on starter code syntax hint
                const langSelect = document.getElementById('langSelect');
                if(prob.starter_code && prob.starter_code.includes('def ')) {
                    langSelect.value = 'python';
                } else {
                    langSelect.value = 'javascript';
                }
            }
        } catch (error) {
            console.error("Error loading problem details", error);
        }
    }

    // 2. Interactive "Spoiler-Free" Solution Toggle
    const toggleBtn = document.getElementById('toggleSolutionBtn');
    const solutionContent = document.getElementById('solutionContent');

    if (toggleBtn && solutionContent) {
        toggleBtn.addEventListener('click', () => {
            if (solutionContent.classList.contains('hidden')) {
                solutionContent.classList.remove('hidden');
                // Use a fade-in animation slightly different from initial load
                solutionContent.style.animation = 'fadeIn 0.5s ease forwards';
                toggleBtn.innerHTML = 'Hide Solution';
                toggleBtn.style.background = 'rgba(239, 68, 68, 0.1)';
                toggleBtn.style.color = 'var(--accent-danger)';
            } else {
                solutionContent.classList.add('hidden');
                toggleBtn.innerHTML = '<i class="icon-eye"></i> Show Solution';
                toggleBtn.style.background = 'rgba(255, 255, 255, 0.05)';
                toggleBtn.style.color = 'var(--text-primary)';
            }
        });
    }

    // 3. Smooth Scrolling for Navigation Links
    document.querySelectorAll('.nav-links a[href^="#"], .hero-cta a[href^="#"], .try-btn[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if(targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if(targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // 3.5. Problem Filters and Search
    const filterBtns = document.querySelectorAll('.filter-btn');
    const searchInput = document.getElementById('problemSearch');
    const searchBtn = document.getElementById('searchBtn');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const filterValue = btn.getAttribute('data-filter');
            applyFiltersAndSearch(filterValue, searchInput.value);
        });
    });
    
    // Search functionality
    if (searchInput && searchBtn) {
        searchBtn.addEventListener('click', () => {
            const filterValue = document.querySelector('.filter-btn.active')?.getAttribute('data-filter') || 'All';
            applyFiltersAndSearch(filterValue, searchInput.value);
        });
        
        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                const filterValue = document.querySelector('.filter-btn.active')?.getAttribute('data-filter') || 'All';
                applyFiltersAndSearch(filterValue, searchInput.value);
            }
        });
    }
    
    function applyFiltersAndSearch(filterValue, searchTerm) {
        if (!allProblems.length) return;
        
        let filtered = allProblems;
        
        // Apply difficulty filter
        if (filterValue && filterValue !== 'All') {
            filtered = filtered.filter(p => p.difficulty === filterValue);
        }
        
        // Apply search filter
        if (searchTerm && searchTerm.trim()) {
            const term = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(p => 
                p.title.toLowerCase().includes(term) || 
                p.category.toLowerCase().includes(term) ||
                p.description.toLowerCase().includes(term)
            );
        }
        
        renderProblems(filtered);
        
        // Show search results message
        if (searchTerm && searchTerm.trim()) {
            const resultsCount = filtered.length;
            const message = `${resultsCount} problem${resultsCount !== 1 ? 's' : ''} found for "${searchTerm}"`;
            showSearchMessage(message, resultsCount > 0 ? 'success' : 'warning');
        }
    }
    
    function showSearchMessage(message, type) {
        // Remove existing message
        const existingMsg = document.querySelector('.search-message');
        if (existingMsg) existingMsg.remove();
        
        const msgEl = document.createElement('div');
        msgEl.className = `search-message ${type}`;
        msgEl.textContent = message;
        msgEl.style.cssText = `
            padding: 0.75rem 1rem;
            margin-bottom: 1rem;
            border-radius: 8px;
            font-size: 0.9rem;
            text-align: center;
            color: ${type === 'success' ? 'var(--accent-success)' : 'var(--accent-warning)'};
            background: ${type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)'};
            border: 1px solid ${type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)'};
        `;
        
        const problemSection = document.querySelector('.problem-section');
        problemSection.insertBefore(msgEl, problemSection.querySelector('.problem-grid'));
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (msgEl.parentNode) msgEl.remove();
        }, 5000);
    }

    // 4. Code Execution Engine
    const langSelect = document.getElementById('langSelect');
    const codeInput = document.getElementById('codeInput');
    const runCodeBtn = document.getElementById('runCodeBtn');
    const consoleOutput = document.getElementById('consoleOutput');
    
    // Auto-update boilerplate on language switch
    if (langSelect && codeInput) {
        langSelect.addEventListener('change', (e) => {
            const lang = e.target.value;
            if (lang === 'python') {
                codeInput.value = `# Write python code here\nprint("Hello, Python!")`;
            } else {
                codeInput.value = `// Write javascript here\nconsole.log("Hello, JS!");`;
            }
        });
    }

    if (runCodeBtn && codeInput && consoleOutput) {
        runCodeBtn.addEventListener('click', async () => {
            const code = codeInput.value;
            const lang = langSelect.value;
            
            consoleOutput.className = 'console-body';
            consoleOutput.textContent = 'Executing...';
            runCodeBtn.disabled = true;
            runCodeBtn.innerHTML = 'Running...';
            
            if (lang === 'javascript') {
                // Execute JS directly in browser
                try {
                    // Capture console.log
                    let capturedLog = "";
                    const oldLog = console.log;
                    console.log = function(...args) {
                        capturedLog += args.join(" ") + "\\n";
                        // Also log to actual console for debugging
                        oldLog.apply(console, args);
                    };
                    
                    // Evaluate
                    const result = Math.random() > 0 ? eval(code) : new Function(code)();
                    
                    // Restore
                    console.log = oldLog;
                    
                    if (capturedLog) {
                        consoleOutput.textContent = capturedLog;
                        consoleOutput.classList.add('success');
                    } else if (result !== undefined) {
                        consoleOutput.textContent = String(result);
                        consoleOutput.classList.add('success');
                    } else {
                        consoleOutput.textContent = "Execution complete. No output.";
                    }
                } catch (err) {
                    consoleOutput.textContent = "Error: " + err.message;
                    consoleOutput.classList.add('error');
                } finally {
                    runCodeBtn.disabled = false;
                    runCodeBtn.innerHTML = 'Run Code <i class="icon-play"></i>';
                }
            } else if (lang === 'python') {
                // Execute Python via Backend API
                try {
                    const response = await fetch(`${API_BASE}/execute/python`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ code: code })
                    });
                    
                    const data = await response.json();
                    if (response.ok) {
                        consoleOutput.textContent = data.output || "Execution complete. No output.";
                        if (data.output && data.output.includes("Error:")) {
                            consoleOutput.classList.add('error');
                        } else {
                            consoleOutput.classList.add('success');
                        }
                    } else {
                        consoleOutput.textContent = "Server Error: Failed to execute code.";
                        consoleOutput.classList.add('error');
                    }
                } catch (err) {
                    consoleOutput.textContent = "Network Error: Cannot connect to code execution server.";
                    consoleOutput.classList.add('error');
                } finally {
                    runCodeBtn.disabled = false;
                    runCodeBtn.innerHTML = 'Run Code <i class="icon-play"></i>';
                }
            }
        });
    }
    
    // 5. Auth State & Modal Initialization
    checkAuthState();
});

// Auth Modal Global Functions
let currentAuthMode = 'login';
const API_BASE_GLOBAL = 'http://localhost:8000/api';

function openAuthModal(mode) {
    currentAuthMode = mode;
    updateAuthUI();
    document.getElementById('authModal').classList.remove('hidden');
    document.getElementById('authError').classList.add('hidden');
}

function closeAuthModal() {
    document.getElementById('authModal').classList.add('hidden');
    document.getElementById('authForm').reset();
}

function toggleAuthMode() {
    currentAuthMode = currentAuthMode === 'login' ? 'register' : 'login';
    updateAuthUI();
}

function updateAuthUI() {
    document.getElementById('modalTitle').textContent = currentAuthMode === 'login' ? 'Welcome Back' : 'Create Account';
    document.getElementById('authSubmitBtn').textContent = currentAuthMode === 'login' ? 'Log In' : 'Sign Up';
    document.getElementById('authSwitchText').textContent = currentAuthMode === 'login' ? "Don't have an account?" : "Already have an account?";
    document.getElementById('authSwitchLink').textContent = currentAuthMode === 'login' ? 'Sign Up' : 'Log In';
    document.getElementById('authError').classList.add('hidden');
}

async function handleAuth(event) {
    event.preventDefault();
    const username = document.getElementById('usernameInput').value;
    const password = document.getElementById('passwordInput').value;
    const errorEl = document.getElementById('authError');
    
    errorEl.classList.add('hidden');
    
    const endpoint = currentAuthMode === 'login' ? '/login' : '/register';
    
    try {
        const response = await fetch(`${API_BASE_GLOBAL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (currentAuthMode === 'login') {
                // Save user state
                localStorage.setItem('codeMasterUser', JSON.stringify(data.user));
                localStorage.setItem('codeMasterToken', data.token);
                
                // Track login session
                loginTracker.startSession();
                
                // Show login welcome notification
                showLoginWelcomeNotification(data.user.username);
                
                closeAuthModal();
                checkAuthState();
            } else {
                // Registration successful, auto switch to login
                alert('Registration successful! Please log in.');
                toggleAuthMode();
            }
        } else {
            errorEl.textContent = data.detail || 'Authentication failed';
            errorEl.classList.remove('hidden');
        }
    } catch (error) {
        errorEl.textContent = 'Server error. Is the backend running?';
        errorEl.classList.remove('hidden');
    }
}

function checkAuthState() {
    const user = JSON.parse(localStorage.getItem('codeMasterUser'));
    const authContainer = document.getElementById('authContainer');
    
    if (user && authContainer) {
        authContainer.innerHTML = `
            <span style="display: flex; align-items: center; margin-right: 1rem; color: var(--text-secondary); font-weight: 500;">
                Hi, <span class="text-gradient" style="margin-left: 0.5rem; font-weight: 700;">${user.username}</span>
            </span>
            <button class="btn btn-primary btn-sm" onclick="showDashboard()" style="margin-right: 0.5rem;">Dashboard</button>
            <button class="btn btn-glass btn-sm" onclick="handleLogout()">Log Out</button>
        `;
    } else if (authContainer) {
        // When not logged in, ensure the default login buttons are visible
        authContainer.innerHTML = `
            <button class="btn btn-glass" onclick="openAuthModal('login')">Log In</button>
            <button class="btn btn-primary" onclick="openAuthModal('register')">Sign Up</button>
        `;
        showExploreView(); // Enforce default state
    }
}

function handleLogout() {
    // End current session
    loginTracker.endSession();
    
    localStorage.removeItem('codeMasterUser');
    localStorage.removeItem('codeMasterToken');
    checkAuthState();
    showExploreView();
}

// Global View Switching Logic
function showDashboard() {
    document.getElementById('exploreView').classList.add('hidden');
    document.getElementById('dashboardView').classList.remove('hidden');
    renderHeatmap();
    initializeAchievements();
    initializeGoals();
    initializeNotifications();
    updateLoginUsageDisplay();
}

// Update login usage display in dashboard
function updateLoginUsageDisplay() {
    // Update stats
    document.getElementById('lastLoginTime').textContent = loginTracker.getFormattedLastLogin();
    document.getElementById('totalSessions').textContent = `${loginTracker.getUsageData().totalSessions} sessions`;
    document.getElementById('avgSessionTime').textContent = loginTracker.getAverageSessionTime();
    document.getElementById('loginStreak').textContent = `${loginTracker.getUsageData().loginStreak} days`;
    
    // Update login history
    const historyList = document.getElementById('loginHistoryList');
    const history = loginTracker.getLoginHistory();
    
    historyList.innerHTML = '';
    
    if (history.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); font-style: italic;">No login history available</p>';
        return;
    }
    
    history.forEach((login, index) => {
        const loginTime = new Date(login.timestamp);
        const timeAgo = getTimeAgo(login.timestamp);
        
        const historyItem = document.createElement('div');
        historyItem.className = `login-history-item ${index === 0 ? 'current' : ''}`;
        historyItem.innerHTML = `
            <div class="login-time">${timeAgo}</div>
            <div class="login-device">${login.device}</div>
        `;
        
        historyList.appendChild(historyItem);
    });
    
    // Update insights
    updateLoginInsights();
}

// Update login insights
function updateLoginInsights() {
    const data = loginTracker.getUsageData();
    
    // Most active day (sample data for demo)
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    document.getElementById('mostActiveDay').textContent = 'Wednesday';
    
    // Peak hours (sample data for demo)
    document.getElementById('peakHours').textContent = '2-4 PM';
    
    // Preferred device
    const deviceCounts = {};
    data.loginHistory.forEach(login => {
        deviceCounts[login.device] = (deviceCounts[login.device] || 0) + 1;
    });
    
    const preferredDevice = Object.keys(deviceCounts).reduce((a, b) => 
        deviceCounts[a] > deviceCounts[b] ? a : b, 'Windows PC');
    
    document.getElementById('preferredDevice').textContent = preferredDevice;
}

// Show login welcome notification with usage stats
function showLoginWelcomeNotification(username) {
    const usageData = loginTracker.getUsageData();
    const streak = usageData.loginStreak;
    const sessions = usageData.totalSessions;
    
    let message = `Welcome back, ${username}! `;
    
    if (streak > 1) {
        message += `You're on a ${streak}-day login streak! 🔥`;
    } else if (sessions > 1) {
        message += `You've logged in ${sessions} times. Keep it up! 💪`;
    } else {
        message += `This is your first login. Welcome to CodeMaster! 🎉`;
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'login-welcome-notification glass-panel';
    notification.innerHTML = `
        <div class="welcome-content">
            <div class="welcome-icon">👋</div>
            <div class="welcome-text">
                <h4>Welcome Back!</h4>
                <p>${message}</p>
            </div>
            <button class="welcome-close" onclick="this.closest('.login-welcome-notification').remove()">×</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

function showExploreView() {
    document.getElementById('exploreView').classList.remove('hidden');
    document.getElementById('dashboardView').classList.add('hidden');
}

// Generate stylized mock heatmap with tooltips
function renderHeatmap() {
    const grid = document.getElementById('heatmapGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    // Create 365 days of mock activity (last 52 weeks)
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 364);
    
    for (let i = 0; i < 365; i++) {
        const cell = document.createElement('div');
        cell.className = 'heatmap-cell';
        
        const cellDate = new Date(startDate);
        cellDate.setDate(startDate.getDate() + i);
        const dateStr = cellDate.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            year: 'numeric'
        });
        
        // Randomly assign activity levels to make it look realistic
        const rand = Math.random();
        let level = 0;
        if (rand > 0.95) level = 4;
        else if (rand > 0.85) level = 3;
        else if (rand > 0.7) level = 2;
        else if (rand > 0.5) level = 1;
        
        if (level > 0) {
            cell.dataset.level = level;
        }
        
        // Add tooltip
        cell.title = `${dateStr}: ${level > 0 ? `${level} problems solved` : 'No activity'}`;
        
        // Add click handler for interactivity
        cell.addEventListener('click', () => {
            showActivityTooltip(cell, dateStr, level);
        });
        
        grid.appendChild(cell);
    }
    
    // Animate progress bars on dashboard load
    animateProgressBars();
}

// Show activity tooltip on cell click
function showActivityTooltip(cell, dateStr, level) {
    // Remove existing tooltips
    document.querySelectorAll('.activity-tooltip').forEach(t => t.remove());
    
    const tooltip = document.createElement('div');
    tooltip.className = 'activity-tooltip glass-panel';
    tooltip.innerHTML = `
        <div class="tooltip-date">${dateStr}</div>
        <div class="tooltip-activity">
            ${level > 0 ? `${level} problem${level > 1 ? 's' : ''} solved` : 'No activity'}
        </div>
    `;
    
    document.body.appendChild(tooltip);
    
    // Position tooltip
    const rect = cell.getBoundingClientRect();
    tooltip.style.left = `${rect.left + rect.width/2}px`;
    tooltip.style.top = `${rect.top - 10}px`;
    tooltip.style.transform = 'translate(-50%, -100%)';
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (tooltip.parentNode) {
            tooltip.remove();
        }
    }, 3000);
    
    // Remove on click outside
    document.addEventListener('click', function removeTooltip(e) {
        if (!tooltip.contains(e.target) && e.target !== cell) {
            tooltip.remove();
            document.removeEventListener('click', removeTooltip);
        }
    });
}

// Animate progress bars
function animateProgressBars() {
    const progressBars = document.querySelectorAll('.progress-fill');
    progressBars.forEach((bar, index) => {
        // Reset width first
        bar.style.width = '0%';
        
        // Animate after a small delay
        setTimeout(() => {
            const targetWidth = bar.style.width; // This will be set from inline styles
            bar.style.width = targetWidth || '0%';
        }, index * 100);
    });
}

// Add click handlers for achievements
function initializeAchievements() {
    const achievements = document.querySelectorAll('.achievement');
    achievements.forEach(achievement => {
        achievement.addEventListener('click', () => {
            if (achievement.classList.contains('locked')) {
                showAchievementModal(achievement, false);
            } else {
                showAchievementModal(achievement, true);
            }
        });
    });
}

// Show achievement modal
function showAchievementModal(achievement, unlocked) {
    const icon = achievement.querySelector('.achievement-icon').textContent;
    const title = achievement.querySelector('h5').textContent;
    const desc = achievement.querySelector('p').textContent;
    
    // Create modal
    const modal = document.createElement('div');
    modal.className = 'modal-overlay achievement-modal';
    modal.innerHTML = `
        <div class="modal-content glass-panel" style="max-width: 400px; text-align: center;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">${icon}</div>
            <h3 style="margin-bottom: 0.5rem;">${title}</h3>
            <p style="color: var(--text-secondary); margin-bottom: 2rem;">${desc}</p>
            ${unlocked ? 
                '<div style="color: var(--accent-success); font-weight: 600;">✓ Unlocked</div>' :
                '<div style="color: var(--text-muted);">🔒 Locked - Keep solving problems!</div>'
            }
            <button class="btn btn-primary" onclick="this.closest('.modal-overlay').remove()" style="margin-top: 1.5rem;">Close</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Auto remove after animation
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// Login Usage Tracking System
class LoginTracker {
    constructor() {
        this.storageKey = 'codeMasterLoginUsage';
        this.sessionStartTime = null;
        this.init();
    }

    init() {
        // Initialize usage data if not exists
        if (!localStorage.getItem(this.storageKey)) {
            this.createSampleData();
        }
    }

    createSampleData() {
        const now = Date.now();
        const sampleData = {
            totalSessions: 47,
            lastLogin: now - 7200000, // 2 hours ago
            loginHistory: [
                {
                    timestamp: now - 7200000,
                    device: 'Windows PC',
                    sessionId: 'session_' + now + '_sample1'
                },
                {
                    timestamp: now - 86400000, // 1 day ago
                    device: 'Windows PC',
                    sessionId: 'session_' + (now - 86400000) + '_sample2'
                },
                {
                    timestamp: now - 172800000, // 2 days ago
                    device: 'Android',
                    sessionId: 'session_' + (now - 172800000) + '_sample3'
                },
                {
                    timestamp: now - 259200000, // 3 days ago
                    device: 'Windows PC',
                    sessionId: 'session_' + (now - 259200000) + '_sample4'
                },
                {
                    timestamp: now - 345600000, // 4 days ago
                    device: 'iOS',
                    sessionId: 'session_' + (now - 345600000) + '_sample5'
                }
            ],
            totalSessionTime: 396000000, // ~110 hours in milliseconds
            loginStreak: 7,
            lastLoginDate: new Date().toDateString()
        };
        localStorage.setItem(this.storageKey, JSON.stringify(sampleData));
    }

    startSession() {
        this.sessionStartTime = Date.now();
        const data = this.getUsageData();
        data.totalSessions += 1;
        
        // Add to login history
        const loginEntry = {
            timestamp: Date.now(),
            device: this.getDeviceInfo(),
            sessionId: this.generateSessionId()
        };
        data.loginHistory.unshift(loginEntry);
        
        // Keep only last 10 logins
        if (data.loginHistory.length > 10) {
            data.loginHistory = data.loginHistory.slice(0, 10);
        }
        
        // Update streak
        this.updateLoginStreak(data);
        
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    endSession() {
        if (this.sessionStartTime) {
            const sessionDuration = Date.now() - this.sessionStartTime;
            const data = this.getUsageData();
            data.totalSessionTime += sessionDuration;
            data.lastLogin = Date.now();
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            this.sessionStartTime = null;
        }
    }

    updateLoginStreak(data) {
        const today = new Date().toDateString();
        const lastLoginDate = data.lastLoginDate;
        
        if (lastLoginDate === today) {
            // Already logged in today, don't increment streak
            return;
        }
        
        const lastLogin = new Date(lastLoginDate);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        if (lastLoginDate && lastLogin.toDateString() === yesterday.toDateString()) {
            // Consecutive day, increment streak
            data.loginStreak += 1;
        } else if (!lastLoginDate || lastLogin < yesterday) {
            // Streak broken or first login
            data.loginStreak = 1;
        }
        
        data.lastLoginDate = today;
    }

    getUsageData() {
        return JSON.parse(localStorage.getItem(this.storageKey));
    }

    getDeviceInfo() {
        const ua = navigator.userAgent;
        if (ua.includes('Windows')) return 'Windows PC';
        if (ua.includes('Mac')) return 'Mac';
        if (ua.includes('Linux')) return 'Linux';
        if (ua.includes('Android')) return 'Android';
        if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
        return 'Unknown';
    }

    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    getFormattedLastLogin() {
        const data = this.getUsageData();
        if (!data.lastLogin) return 'Never';
        
        const now = Date.now();
        const diff = now - data.lastLogin;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
        if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
        return `${days} day${days !== 1 ? 's' : ''} ago`;
    }

    getAverageSessionTime() {
        const data = this.getUsageData();
        if (data.totalSessions === 0) return '0 minutes';
        
        const avgMs = data.totalSessionTime / data.totalSessions;
        const avgMinutes = Math.floor(avgMs / 60000);
        const avgHours = Math.floor(avgMinutes / 60);
        
        if (avgHours > 0) {
            return `${avgHours}.${Math.floor((avgMinutes % 60) / 6)} hours`;
        }
        return `${avgMinutes} minutes`;
    }

    getLoginHistory() {
        const data = this.getUsageData();
        return data.loginHistory.slice(0, 5); // Return last 5 logins
    }
}

// Initialize login tracker
const loginTracker = new LoginTracker();

// Show goal setting modal
function showGoalModal() {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay goal-modal';
    modal.innerHTML = `
        <div class="modal-content glass-panel" style="max-width: 500px;">
            <h3 style="margin-bottom: 1.5rem; text-align: center;">Set New Goal</h3>
            <form id="goalForm" onsubmit="handleGoalSubmit(event)">
                <div class="form-group">
                    <label>Goal Type</label>
                    <select id="goalType" required style="width: 100%; padding: 0.75rem 1rem; background: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: var(--text-primary); font-family: var(--font-main); outline: none;">
                        <option value="daily">Daily Problems</option>
                        <option value="weekly">Weekly Hours</option>
                        <option value="category">Category Mastery</option>
                        <option value="streak">Solving Streak</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Target</label>
                    <input type="text" id="goalTarget" required placeholder="e.g., 5 problems, 10 hours, 50 arrays" style="width: 100%; padding: 0.75rem 1rem; background: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: var(--text-primary); font-family: var(--font-main); outline: none;" />
                </div>
                <div class="form-group">
                    <label>Deadline (Optional)</label>
                    <input type="date" id="goalDeadline" style="width: 100%; padding: 0.75rem 1rem; background: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: var(--text-primary); font-family: var(--font-main); outline: none;" />
                </div>
                <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                    <button type="button" class="btn btn-glass" onclick="this.closest('.modal-overlay').remove()" style="flex: 1;">Cancel</button>
                    <button type="submit" class="btn btn-primary" style="flex: 1;">Create Goal</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// Handle goal form submission
function handleGoalSubmit(event) {
    event.preventDefault();
    
    const type = document.getElementById('goalType').value;
    const target = document.getElementById('goalTarget').value;
    const deadline = document.getElementById('goalDeadline').value;
    
    // In a real app, this would save to backend
    alert(`Goal created: ${type} - ${target}${deadline ? ` by ${deadline}` : ''}`);
    
    // Close modal
    event.target.closest('.modal-overlay').remove();
}

// Track session on page unload
window.addEventListener('beforeunload', () => {
    loginTracker.endSession();
});

// Track session on page visibility change (when tab becomes hidden)
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // Tab is hidden, end session
        loginTracker.endSession();
    } else {
        // Tab is visible again, start new session if user is logged in
        const user = JSON.parse(localStorage.getItem('codeMasterUser'));
        if (user) {
            loginTracker.startSession();
        }
    }
});

// Show detailed login usage modal
function showLoginUsageModal() {
    const data = loginTracker.getUsageData();
    const avgSession = loginTracker.getAverageSessionTime();
    const lastLogin = loginTracker.getFormattedLastLogin();
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay usage-modal';
    modal.innerHTML = `
        <div class="modal-content glass-panel" style="max-width: 600px; max-height: 80vh; overflow-y: auto;">
            <h3 style="margin-bottom: 1.5rem; text-align: center;">📊 Login Usage Statistics</h3>
            
            <div class="usage-stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
                <div class="usage-stat-card" style="text-align: center; padding: 1rem; background: rgba(255, 255, 255, 0.02); border-radius: 8px;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">${data.totalSessions}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">Total Sessions</div>
                </div>
                <div class="usage-stat-card" style="text-align: center; padding: 1rem; background: rgba(255, 255, 255, 0.02); border-radius: 8px;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">${avgSession}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">Avg Session</div>
                </div>
                <div class="usage-stat-card" style="text-align: center; padding: 1rem; background: rgba(255, 255, 255, 0.02); border-radius: 8px;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">${data.loginStreak}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">Day Streak</div>
                </div>
                <div class="usage-stat-card" style="text-align: center; padding: 1rem; background: rgba(255, 255, 255, 0.02); border-radius: 8px;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">${lastLogin}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">Last Login</div>
                </div>
            </div>
            
            <div class="usage-details">
                <h4 style="margin-bottom: 1rem;">Recent Activity</h4>
                <div class="detailed-history" id="detailedHistory" style="max-height: 300px; overflow-y: auto;">
                    <!-- Detailed history will be populated here -->
                </div>
            </div>
            
            <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                <button class="btn btn-glass" onclick="this.closest('.modal-overlay').remove()" style="flex: 1;">Close</button>
                <button class="btn btn-primary" onclick="exportUsageData()" style="flex: 1;">Export Data</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Populate detailed history
    populateDetailedHistory('detailedHistory');
    
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// Populate detailed login history
function populateDetailedHistory(containerId) {
    const container = document.getElementById(containerId);
    const history = loginTracker.getUsageData().loginHistory;
    
    if (history.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); font-style: italic;">No login history available</p>';
        return;
    }
    
    container.innerHTML = '';
    
    history.forEach((login, index) => {
        const loginDate = new Date(login.timestamp);
        const formattedDate = loginDate.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const historyItem = document.createElement('div');
        historyItem.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0.75rem 1rem;
            margin-bottom: 0.5rem;
            background: rgba(255, 255, 255, 0.02);
            border-radius: 6px;
            border-left: 3px solid ${index === 0 ? 'var(--accent-primary)' : 'transparent'};
        `;
        
        historyItem.innerHTML = `
            <div>
                <div style="font-weight: 500; color: var(--text-primary);">${formattedDate}</div>
                <div style="font-size: 0.8rem; color: var(--text-secondary);">${login.device}</div>
            </div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">
                ${index === 0 ? 'Current Session' : `Session ${history.length - index}`}
            </div>
        `;
        
        container.appendChild(historyItem);
    });
}

// Export usage data
function exportUsageData() {
    const data = loginTracker.getUsageData();
    const exportData = {
        ...data,
        exportDate: new Date().toISOString(),
        formattedStats: {
            totalSessions: data.totalSessions,
            averageSessionTime: loginTracker.getAverageSessionTime(),
            loginStreak: data.loginStreak,
            lastLogin: loginTracker.getFormattedLastLogin()
        }
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `codmaster-login-usage-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert('Usage data exported successfully!');
}

// Allow navbar logo to reset view
document.querySelector('.logo').addEventListener('click', (e) => {
    e.preventDefault();
    showExploreView();
});
