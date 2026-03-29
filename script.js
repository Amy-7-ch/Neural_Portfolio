// ========================================
// SYSTEM STATE MANAGER
// ========================================
const SYSTEM_STATE = {
    mode: 'boot',
    isBooted: false,
    isTerminalOpen: true,
    isOSActive: false,
    userProfile: null,
    behaviorData: {
        scrollDepth: 0,
        sectionTime: {},
        clickCount: 0,
        projectClicks: 0,
        skillsTime: 0,
        startTime: Date.now()
    }
};

// ========================================
// UTILITY FUNCTIONS
// ========================================
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
}

// ========================================
// BOOT CONTROLLER
// ========================================
const BootController = {
    messages: [
        'Booting Neural Core...',
        'Connecting Data Streams...',
        'Initializing ML Models...',
        'Analyzing User Intent...',
        'System Ready'
    ],
    currentIndex: 0,
    bootScreen: null,
    bootLine: null,
    progressBar: null,
    progressText: null,
    particles: [],

    init() {
        this.bootScreen = document.getElementById('bootScreen');
        this.bootLine = document.getElementById('bootLine');
        this.progressBar = document.getElementById('bootProgressBar');
        this.progressText = document.getElementById('bootProgressText');

        if (!this.bootScreen) return;

        this.createParticles();
        document.addEventListener('keydown', () => this.skip(), { once: true });
        this.bootScreen.addEventListener('click', () => this.skip());
        this.start();
    },

    createParticles() {
        const container = document.getElementById('bootParticles');
        if (!container) return;

        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            particle.className = 'boot-particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 3 + 's';
            particle.style.animationDuration = 3 + Math.random() * 2 + 's';
            container.appendChild(particle);
        }
    },

    start() {
        const totalDuration = 2500;
        const messageInterval = totalDuration / this.messages.length;
        let progress = 0;

        const progressInterval = setInterval(() => {
            progress += 2;
            if (progress > 100) progress = 100;
            this.progressBar.style.width = progress + '%';
            this.progressText.textContent = progress + '%';
        }, 50);

        this.typeMessage(this.messages[0]);

        const interval = setInterval(() => {
            this.currentIndex++;
            if (this.currentIndex < this.messages.length) {
                this.typeMessage(this.messages[this.currentIndex]);
            } else {
                clearInterval(interval);
                clearInterval(progressInterval);
                this.progressBar.style.width = '100%';
                this.progressText.textContent = '100%';
                setTimeout(() => this.complete(), 300);
            }
        }, messageInterval);
    },

    typeMessage(message) {
        if (!this.bootLine) return;
        this.bootLine.textContent = '';
        let i = 0;

        const typeInterval = setInterval(() => {
            if (i < message.length) {
                this.bootLine.textContent += message.charAt(i);
                i++;
            } else {
                clearInterval(typeInterval);
            }
        }, 30);
    },

    skip() {
        if (SYSTEM_STATE.isBooted) return;
        this.complete();
    },

    complete() {
        if (SYSTEM_STATE.isBooted) return;
        SYSTEM_STATE.isBooted = true;
        SYSTEM_STATE.mode = 'terminal';
        this.bootScreen.classList.add('hidden');
        TerminalController.show();
    }
};

// ========================================
// TERMINAL CONTROLLER
// ========================================
const TerminalController = {
    screen: null,
    input: null,
    output: null,
    commandHistory: [],
    historyIndex: -1,

    init() {
        this.screen = document.getElementById('terminalScreen');
        this.input = document.getElementById('terminalInput');
        this.output = document.getElementById('terminalOutput');

        if (!this.input) return;

        this.input.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.getElementById('terminalMinimize')?.addEventListener('click', () => this.minimize());
        document.getElementById('openTerminalBtn')?.addEventListener('click', () => this.show());
    },

    show() {
        if (!this.screen) return;
        SYSTEM_STATE.mode = 'terminal';
        SYSTEM_STATE.isTerminalOpen = true;
        this.screen.classList.add('active');
        this.screen.classList.remove('minimized');
        setTimeout(() => this.input?.focus(), 100);
    },

    minimize() {
        if (!this.screen) return;
        SYSTEM_STATE.isTerminalOpen = false;
        this.screen.classList.remove('active');
        this.screen.classList.add('minimized');

        if (SYSTEM_STATE.mode === 'os') return;
        this.enterOS();
    },

    handleKeyDown(e) {
        if (e.key === 'Enter') {
            const command = this.input.value.trim().toUpperCase();
            if (command) {
                this.commandHistory.push(command);
                this.historyIndex = this.commandHistory.length;
                this.executeCommand(command);
            }
            this.input.value = '';
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (this.historyIndex > 0) {
                this.historyIndex--;
                this.input.value = this.commandHistory[this.historyIndex];
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (this.historyIndex < this.commandHistory.length - 1) {
                this.historyIndex++;
                this.input.value = this.commandHistory[this.historyIndex];
            } else {
                this.historyIndex = this.commandHistory.length;
                this.input.value = '';
            }
        } else if (e.key === 'Escape') {
            this.minimize();
        }
    },

    executeCommand(command) {
        this.addLine(`<span class="terminal-muted">></span> ${command}`);

        const cmd = CommandHandler.parse(command);
        if (cmd) {
            cmd();
        } else {
            this.addLine(`<span class="terminal-error">[ERROR]</span> Unknown command: ${command}`);
            this.addLine(`<span class="terminal-muted">[HINT]</span> Type <span class="terminal-highlight">HELP</span> for available commands`);
        }

        this.scrollToBottom();
    },

    addLine(html) {
        const line = document.createElement('div');
        line.className = 'terminal-line';
        line.innerHTML = html;
        this.output.appendChild(line);
    },

    scrollToBottom() {
        const body = document.getElementById('terminalBody');
        if (body) {
            body.scrollTop = body.scrollHeight;
        }
    },

    clear() {
        const ascii = this.output.querySelector('.terminal-ascii');
        this.output.innerHTML = '';
        if (ascii) this.output.appendChild(ascii);
    },

    enterOS() {
        SYSTEM_STATE.mode = 'os';
        SYSTEM_STATE.isOSActive = true;
        this.screen.classList.remove('active');
        this.screen.classList.add('minimized');

        const dashboard = document.getElementById('osDashboard');
        if (dashboard) {
            dashboard.classList.add('active');
            setTimeout(() => {
                UIController.init();
                BehaviorController.init();
                this.updateSystemTime();
            }, 100);
        }
    },

    updateSystemTime() {
        const updateTime = () => {
            const now = new Date();
            const timeStr = now.toLocaleTimeString('en-US', { hour12: false });
            const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const systemTimeEl = document.getElementById('systemTime');
            if (systemTimeEl) {
                systemTimeEl.textContent = `${dateStr} ${timeStr}`;
            }
        };

        updateTime();
        setInterval(updateTime, 1000);

        const updateMetrics = () => {
            const cpuEl = document.getElementById('cpuMetric');
            const memEl = document.getElementById('memMetric');
            if (cpuEl) cpuEl.textContent = Math.floor(15 + Math.random() * 20) + '%';
            if (memEl) memEl.textContent = (1 + Math.random() * 0.5).toFixed(1) + 'GB';
        };

        updateMetrics();
        setInterval(updateMetrics, 3000);
    }
};

// ========================================
// COMMAND HANDLER
// ========================================
const CommandHandler = {
    commands: {
        'HELP': () => {
            const helpText = `
<div class="cmd-table">
    <div class="cmd-row"><span class="cmd-name">ACCESS NEURAL.SYSTEM</span><span class="cmd-desc">Enter the Neural Data OS</span></div>
    <div class="cmd-row"><span class="cmd-name">FETCH PROFILE</span><span class="cmd-desc">Display profile information</span></div>
    <div class="cmd-row"><span class="cmd-name">SCAN SKILLS</span><span class="cmd-desc">Analyze technical capabilities</span></div>
    <div class="cmd-row"><span class="cmd-name">RUN PROJECT_ANALYSIS</span><span class="cmd-desc">Execute project analysis</span></div>
    <div class="cmd-row"><span class="cmd-name">SHOW EXPERIENCE</span><span class="cmd-desc">Display work timeline</span></div>
    <div class="cmd-row"><span class="cmd-name">CONTACT</span><span class="cmd-desc">Show contact endpoints</span></div>
    <div class="cmd-row"><span class="cmd-name">CLEAR</span><span class="cmd-desc">Clear terminal output</span></div>
</div>`;
            TerminalController.addLine(helpText);
        },

        'ACCESS NEURAL.SYSTEM': () => {
            TerminalController.addLine('<span class="terminal-success">[SUCCESS]</span> Initializing Neural Data OS...');
            TerminalController.addLine('<span class="terminal-info">[INFO]</span> Loading dashboard components...');
            setTimeout(() => {
                TerminalController.enterOS();
            }, 800);
        },

        'ENTER': () => {
            CommandHandler.commands['ACCESS NEURAL.SYSTEM']();
        },

        'FETCH PROFILE': () => {
            const profileText = `
<span class="terminal-info">╔══════════════════════════════════════╗</span>
<span class="terminal-info">║       NEURAL PROFILE DATA            ║</span>
<span class="terminal-info">╚══════════════════════════════════════╝</span>

<span class="terminal-success">NAME:</span>     Amay Chinchmalatpure
<span class="terminal-success">ROLE:</span>     Data Analyst & AI/ML Engineer
<span class="terminal-success">STATUS:</span>   <span class="terminal-highlight">AVAILABLE FOR OPPORTUNITIES</span>
<span class="terminal-success">LOCATION:</span> Amravati, Maharashtra, India

<span class="terminal-muted">// Education</span>
<span class="terminal-warning">DEGREE:</span>   B.Tech in AI & Data Science
<span class="terminal-warning">INST:</span>     P.R. Pote Patil College
<span class="terminal-warning">YEAR:</span>     2024 - 2028

<span class="terminal-muted">// Current Positions</span>
• AI/ML Intern @ IBM (Edu-net, AICTE)
• GDG President @ Google Developer Group
• Technical Head @ P.R. Pote Patil College`;
            TerminalController.addLine(profileText);
        },

        'SCAN SKILLS': () => {
            TerminalController.addLine('<span class="terminal-info">[SCANNING]</span> Analyzing capability matrix...');
            setTimeout(() => {
                const skillsText = `
<span class="terminal-success">CAPABILITY_MATRIX_ANALYSIS</span>

<span class="terminal-warning">PROGRAMMING:</span>
  Python     ████████████████████░░ 90%
  SQL        █████████████████░░░░░ 85%
  JavaScript ███████████████░░░░░░░ 75%
  R          ██████████████░░░░░░░░ 70%

<span class="terminal-warning">AI/ML:</span>
  ML Models  █████████████████░░░░░ 88%
  TensorFlow ████████████████░░░░░░ 80%
  sklearn    █████████████████░░░░░ 85%
  NLP        ███████████████░░░░░░░ 75%

<span class="terminal-warning">DATA_ANALYTICS:</span>
  Visualization ██████████████████░░ 92%
  Pandas        ████████████████████ 90%
  NumPy         █████████████████░░░ 88%

<span class="terminal-highlight">[RESULT]</span> High compatibility for Data Analyst roles`;
                TerminalController.addLine(skillsText);
            }, 500);
        },

        'RUN PROJECT_ANALYSIS': () => {
            TerminalController.addLine('<span class="terminal-info">[EXECUTING]</span> Running project analysis...');
            setTimeout(() => {
                TerminalController.addLine('<span class="terminal-warning">[PROCESSING]</span> Analyzing 4 project datasets...');
            }, 300);
            setTimeout(() => {
                const projectsText = `
<span class="terminal-success">PROJECT_ANALYSIS_COMPLETE</span>

<span class="terminal-highlight">PROJECT_001: PramaanX</span>
  TYPE:     Voter Authentication System
  ACCURACY: 99.2%
  STATUS:   ✓ PRODUCTION READY

<span class="terminal-highlight">PROJECT_002: Electro Detector</span>
  TYPE:     Anomaly Detection
  ACCURACY: 97.5%
  STATUS:   ✓ PRODUCTION READY

<span class="terminal-highlight">PROJECT_003: NyayaInsight</span>
  TYPE:     Legal Analytics Platform
  ACCURACY: 89%
  STATUS:   ✓ PRODUCTION READY

<span class="terminal-highlight">PROJECT_004: Data Dashboard</span>
  TYPE:     Interactive Visualization
  DATASETS: 50+
  STATUS:   ✓ PRODUCTION READY

<span class="terminal-success">[METRICS]</span> Avg Model Accuracy: 94.2%`;
                TerminalController.addLine(projectsText);
            }, 1000);
        },

        'SHOW EXPERIENCE': () => {
            const expText = `
<span class="terminal-info">TIMELINE_ENGINE_OUTPUT</span>

<span class="terminal-success">● 2025.12 - PRESENT</span>
  <span class="terminal-highlight">AI/ML Intern</span> @ IBM (Edu-net, AICTE)
  Building enterprise AI solutions

<span class="terminal-success">● 2025.08 - PRESENT</span>
  <span class="terminal-highlight">GDG President</span> @ Google
  Leading 1000+ developer community

<span class="terminal-success">● 2025.07 - PRESENT</span>
  <span class="terminal-highlight">Technical Head</span> @ P.R. Pote Patil
  Organizing hackathons & workshops

<span class="terminal-success">● 2025.06 - 2025.07</span>
  <span class="terminal-highlight">Web Dev Intern</span> @ Prodigy InfoTech
  Built responsive applications`;
            TerminalController.addLine(expText);
        },

        'CONTACT': () => {
            const contactText = `
<span class="terminal-info">SIGNAL_ENDPOINTS</span>

<span class="terminal-success">EMAIL:</span>    er.engineer77@gmail.com
<span class="terminal-success">PHONE:</span>    +91 7020859930
<span class="terminal-success">LINKEDIN:</span> linkedin.com/in/amy716
<span class="terminal-success">GITHUB:</span>   github.com/Amy-7-ch

<span class="terminal-highlight">[STATUS]</span> All channels ACTIVE
<span class="terminal-success">[SIGNAL]</span> Ready to receive transmissions`;
            TerminalController.addLine(contactText);
        },

        'CLEAR': () => {
            TerminalController.clear();
        },

        'WHOAMI': () => {
            TerminalController.addLine('<span class="terminal-success">visitor</span> @ neural-data-os');
        },

        'DATE': () => {
            TerminalController.addLine(`<span class="terminal-info">${new Date().toString()}</span>`);
        },

        'SUDO': () => {
            TerminalController.addLine('<span class="terminal-error">[ACCESS DENIED]</span> Nice try! Admin privileges required 😄');
        },

        'HACK': () => {
            TerminalController.addLine('<span class="terminal-error">[ALERT]</span> Intrusion detected...');
            setTimeout(() => {
                TerminalController.addLine('<span class="terminal-success">[JK]</span> Welcome, fellow hacker! 🎩');
            }, 500);
        },

        'MATRIX': () => {
            TerminalController.addLine('<span class="terminal-success">Wake up, Neo...</span>');
            setTimeout(() => TerminalController.addLine('<span class="terminal-success">The Matrix has you...</span>'), 500);
            setTimeout(() => TerminalController.addLine('<span class="terminal-highlight">Follow the white rabbit 🐰</span>'), 1000);
        },

        'COFFEE': () => {
            TerminalController.addLine('<span class="terminal-warning">☕ Brewing neural coffee...</span>');
            setTimeout(() => TerminalController.addLine('<span class="terminal-success">[COMPLETE]</span> Coffee.exe executed successfully'), 800);
        }
    },

    parse(input) {
        const upperInput = input.toUpperCase().trim();

        if (this.commands[upperInput]) {
            return this.commands[upperInput];
        }

        for (const cmd of Object.keys(this.commands)) {
            if (upperInput.startsWith(cmd) || cmd.startsWith(upperInput)) {
                return this.commands[cmd];
            }
        }

        return null;
    }
};

// ========================================
// UI CONTROLLER
// ========================================
const UIController = {
    initialized: false,

    init() {
        if (this.initialized) return;
        this.initialized = true;

        this.initNavigation();
        this.initTypingEffect();
        this.initParticles();
        this.initRevealAnimations();
        this.initSkillBars();
        this.initSmoothScroll();
        this.initContactForm();
        this.initProjectCards();
        this.initParallax();
        this.initCardEffects();
        this.initCounters();
        this.updateStatsTime();
    },

    initNavigation() {
        const nav = document.getElementById('nav');
        const navToggle = document.getElementById('navToggle');
        const navMobile = document.getElementById('navMobile');
        const navLinks = document.querySelectorAll('.nav-link, .nav-mobile-link');

        const handleScroll = throttle(() => {
            if (window.scrollY > 50) {
                nav?.classList.add('scrolled');
            } else {
                nav?.classList.remove('scrolled');
            }
            this.updateActiveNavLink();
        }, 100);

        window.addEventListener('scroll', handleScroll, { passive: true });

        navToggle?.addEventListener('click', () => {
            navToggle.classList.toggle('active');
            navMobile?.classList.toggle('active');
            document.body.style.overflow = navMobile?.classList.contains('active') ? 'hidden' : '';
        });

        navLinks.forEach((link) => {
            link.addEventListener('click', () => {
                navToggle?.classList.remove('active');
                navMobile?.classList.remove('active');
                document.body.style.overflow = '';
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navMobile?.classList.contains('active')) {
                navToggle?.classList.remove('active');
                navMobile?.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    },

    updateActiveNavLink() {
        const sections = ['about', 'skills', 'projects', 'experience', 'contact'];
        const scrollPos = window.scrollY + 250;
        const navLinks = document.querySelectorAll('.nav-link');

        sections.forEach((section) => {
            const element = document.getElementById(section);
            if (element) {
                const top = element.offsetTop;
                const height = element.offsetHeight;

                if (scrollPos >= top && scrollPos < top + height) {
                    navLinks.forEach((link) => {
                        link.classList.remove('active');
                        if (link.getAttribute('href') === `#${section}`) {
                            link.classList.add('active');
                        }
                    });
                }
            }
        });
    },

    initTypingEffect() {
        const roles = ['Data Analyst', 'AI/ML Engineer', 'Problem Solver', 'Tech Enthusiast'];
        let roleIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        const typingText = document.getElementById('typingText');

        function typeEffect() {
            if (!typingText) return;

            const currentRole = roles[roleIndex];

            if (isDeleting) {
                typingText.textContent = currentRole.substring(0, charIndex - 1);
                charIndex--;
            } else {
                typingText.textContent = currentRole.substring(0, charIndex + 1);
                charIndex++;
            }

            let typeSpeed = isDeleting ? 40 : 80;

            if (!isDeleting && charIndex === currentRole.length) {
                typeSpeed = 2500;
                isDeleting = true;
            } else if (isDeleting && charIndex === 0) {
                isDeleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                typeSpeed = 500;
            }

            setTimeout(typeEffect, typeSpeed);
        }

        typeEffect();
    },

    initParticles() {
        const canvas = document.getElementById('particleCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: true });
        let animationFrameId;
        let particles = [];

        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }

        resizeCanvas();
        window.addEventListener('resize', debounce(resizeCanvas, 250));

        const colors = [
            'rgba(0, 255, 170, 0.6)',
            'rgba(255, 107, 157, 0.4)',
            'rgba(168, 85, 247, 0.4)',
            'rgba(0, 212, 255, 0.4)'
        ];

        const particleCount = window.innerWidth < 768 ? 25 : 50;

        function initParticles() {
            particles = [];
            for (let i = 0; i < particleCount; i++) {
                particles.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    vx: (Math.random() - 0.5) * 0.3,
                    vy: (Math.random() - 0.5) * 0.3,
                    radius: Math.random() * 1.5 + 0.5,
                    color: colors[Math.floor(Math.random() * colors.length)]
                });
            }
        }

        initParticles();

        function animateParticles() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            particles.forEach((p, i) => {
                p.x += p.vx;
                p.y += p.vy;

                if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.fill();

                if (i < particles.length - 1) {
                    particles.slice(i + 1, i + 4).forEach((p2) => {
                        const dx = p.x - p2.x;
                        const dy = p.y - p2.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < 100) {
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(p2.x, p2.y);
                            ctx.strokeStyle = `rgba(0, 255, 170, ${0.1 * (1 - dist / 100)})`;
                            ctx.lineWidth = 0.5;
                            ctx.stroke();
                        }
                    });
                }
            });

            animationFrameId = requestAnimationFrame(animateParticles);
        }

        const canvasObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animateParticles();
                } else {
                    cancelAnimationFrame(animationFrameId);
                }
            });
        });

        canvasObserver.observe(canvas);
    },

    initRevealAnimations() {
        const revealElements = document.querySelectorAll('.reveal');

        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry, index) => {
                    if (entry.isIntersecting) {
                        setTimeout(() => {
                            entry.target.classList.add('active');
                        }, index * 50);
                        revealObserver.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.1,
                rootMargin: '0px 0px -50px 0px'
            }
        );

        revealElements.forEach((el) => revealObserver.observe(el));
    },

    initSkillBars() {
        const skillBars = document.querySelectorAll('.skill-fill');
        const statBars = document.querySelectorAll('.stat-fill');

        const skillObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const width = entry.target.style.getPropertyValue('--width');
                        entry.target.style.width = width;
                        skillObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.5 }
        );

        skillBars.forEach((bar) => skillObserver.observe(bar));
        statBars.forEach((bar) => skillObserver.observe(bar));
    },

    initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const targetId = this.getAttribute('href');

                if (targetId === '#') return;

                const target = document.querySelector(targetId);
                if (target) {
                    const nav = document.getElementById('nav');
                    const systemBar = document.getElementById('systemBar');
                    const navHeight = (nav?.offsetHeight || 0) + (systemBar?.offsetHeight || 0);
                    const targetPosition = target.offsetTop - navHeight - 20;

                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    },

    initContactForm() {
        const contactForm = document.getElementById('contactForm');

        if (contactForm) {
            contactForm.addEventListener('submit', function (e) {
                e.preventDefault();

                const formData = new FormData(this);
                const data = Object.fromEntries(formData);
                console.log('Form data:', data);

                const submitBtn = this.querySelector('button[type="submit"]');
                const originalText = submitBtn.innerHTML;

                submitBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="20,6 9,17 4,12"></polyline>
                    </svg>
                    TRANSMISSION_SENT
                `;
                submitBtn.disabled = true;

                setTimeout(() => {
                    submitBtn.innerHTML = originalText;
                    submitBtn.disabled = false;
                    this.reset();
                }, 3000);
            });

            const inputs = contactForm.querySelectorAll('input, textarea');
            inputs.forEach((input) => {
                input.addEventListener('focus', function () {
                    this.parentElement.classList.add('focused');
                });

                input.addEventListener('blur', function () {
                    this.parentElement.classList.remove('focused');
                    if (this.value.trim() === '' && this.hasAttribute('required')) {
                        this.style.borderColor = 'rgba(255, 75, 87, 0.5)';
                    } else {
                        this.style.borderColor = '';
                    }
                });

                input.addEventListener('input', function () {
                    if (this.style.borderColor) {
                        this.style.borderColor = '';
                    }
                });
            });
        }
    },

    initProjectCards() {
        const expandBtns = document.querySelectorAll('.project-expand-btn');

        expandBtns.forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = btn.closest('.project-card');
                const wasExpanded = card.classList.contains('expanded');

                // Close other expanded cards
                document.querySelectorAll('.project-card.expanded').forEach((c) => {
                    if (c !== card) c.classList.remove('expanded');
                });

                card.classList.toggle('expanded');
                SYSTEM_STATE.behaviorData.projectClicks++;
            });
        });
    },

    initParallax() {
        if (window.innerWidth <= 1024) return;

        let mouseX = 0,
            mouseY = 0;
        let targetX = 0,
            targetY = 0;

        const handleMouseMove = throttle((e) => {
            targetX = (e.clientX / window.innerWidth - 0.5) * 15;
            targetY = (e.clientY / window.innerHeight - 0.5) * 15;
        }, 50);

        function updateParallax() {
            mouseX += (targetX - mouseX) * 0.08;
            mouseY += (targetY - mouseY) * 0.08;

            const shapes = document.querySelectorAll('.bg-shape');
            shapes.forEach((shape, i) => {
                const speed = (i + 1) * 0.25;
                shape.style.transform = `translate(${mouseX * speed}px, ${mouseY * speed}px)`;
            });

            requestAnimationFrame(updateParallax);
        }

        document.addEventListener('mousemove', handleMouseMove);
        updateParallax();
    },

    initCardEffects() {
        if (!window.matchMedia('(hover: hover)').matches) return;

        const cards = document.querySelectorAll('.project-card, .skill-card, .highlight-card');

        cards.forEach((card) => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                const rotateX = (y - centerY) / 25;
                const rotateY = (centerX - x) / 25;

                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
            });
        });

        const magneticBtns = document.querySelectorAll('.btn-glow, .btn-ghost');

        magneticBtns.forEach((btn) => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;

                btn.style.transform = `translate(${x * 0.1}px, ${y * 0.1}px)`;
            });

            btn.addEventListener('mouseleave', () => {
                btn.style.transform = '';
            });
        });
    },

    initCounters() {
        const counters = document.querySelectorAll('[data-count]');

        const counterObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const target = entry.target;
                        const countTo = parseInt(target.dataset.count);
                        const duration = 1500;
                        const startTime = performance.now();
                        const startValue = 0;

                        function updateCounter(currentTime) {
                            const elapsed = currentTime - startTime;
                            const progress = Math.min(elapsed / duration, 1);
                            const easeOut = 1 - Math.pow(1 - progress, 3);
                            const currentValue = Math.floor(startValue + (countTo - startValue) * easeOut);

                            target.textContent = currentValue + (countTo >= 1000 ? '+' : '');

                            if (progress < 1) {
                                requestAnimationFrame(updateCounter);
                            }
                        }

                        requestAnimationFrame(updateCounter);
                        counterObserver.unobserve(target);
                    }
                });
            },
            { threshold: 0.5 }
        );

        counters.forEach((counter) => counterObserver.observe(counter));
    },

    updateStatsTime() {
        const statsTime = document.getElementById('statsTime');
        if (statsTime) {
            const now = new Date();
            statsTime.textContent = now.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    },
};

// ========================================
// BEHAVIOR CONTROLLER
// ========================================
const BehaviorController = {
    sectionTimers: {},
    currentSection: null,
    analysisTimeout: null,
    hintShown: false,

    init() {
        this.trackScrollDepth();
        this.trackSectionTime();
        this.trackClicks();
        this.analysisTimeout = setTimeout(() => this.analyzeProfile(), 12000);
    },

    trackScrollDepth() {
        const handleScroll = throttle(() => {
            const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrollPercent = (window.scrollY / scrollHeight) * 100;
            SYSTEM_STATE.behaviorData.scrollDepth = Math.max(
                SYSTEM_STATE.behaviorData.scrollDepth,
                scrollPercent
            );
        }, 200);

        window.addEventListener('scroll', handleScroll, { passive: true });
    },

    trackSectionTime() {
        const sections = document.querySelectorAll('.section, .hero');

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const sectionId = entry.target.id || 'hero';

                    if (entry.isIntersecting) {
                        this.currentSection = sectionId;
                        this.sectionTimers[sectionId] = Date.now();
                    } else if (this.sectionTimers[sectionId]) {
                        const timeSpent = Date.now() - this.sectionTimers[sectionId];
                        SYSTEM_STATE.behaviorData.sectionTime[sectionId] =
                            (SYSTEM_STATE.behaviorData.sectionTime[sectionId] || 0) + timeSpent;

                        if (sectionId === 'skills') {
                            SYSTEM_STATE.behaviorData.skillsTime += timeSpent;
                        }
                    }
                });
            },
            { threshold: 0.3 }
        );

        sections.forEach((section) => observer.observe(section));
    },

    trackClicks() {
        document.addEventListener(
            'click',
            () => {
                SYSTEM_STATE.behaviorData.clickCount++;
            },
            { passive: true }
        );
    },

    analyzeProfile() {
        const data = SYSTEM_STATE.behaviorData;
        const totalTime = Date.now() - data.startTime;

        const scrollSpeed = data.scrollDepth / (totalTime / 1000);
        const projectFocus = data.projectClicks > 1 || (data.sectionTime.projects || 0) > 5000;
        const skillsFocus = data.skillsTime > 8000;

        let profile = null;

        if (scrollSpeed > 4 && projectFocus) {
            profile = 'recruiter';
        } else if (skillsFocus || totalTime > 35000) {
            profile = 'developer';
        }

        if (profile && !this.hintShown) {
            SYSTEM_STATE.userProfile = profile;
            this.showHint(profile);
            this.hintShown = true;
        }
    },

    showHint(profile) {
        const hintBanner = document.getElementById('hintBanner');
        const hintText = document.getElementById('hintText');

        if (!hintBanner || !hintText) return;

        if (profile === 'recruiter') {
            hintText.innerHTML =
                '💡 <span class="text-gradient">Recommended:</span> View Projects for key achievements';
            document.getElementById('projects')?.classList.add('section-highlighted');
        } else {
            hintText.innerHTML =
                '💡 <span class="text-gradient">Recommended:</span> Explore Technical Skills';
            document.getElementById('skills')?.classList.add('section-highlighted');
        }

        hintBanner.classList.add('visible');

        document.getElementById('hintClose')?.addEventListener('click', () => {
            hintBanner.classList.remove('visible');
        });

        setTimeout(() => {
            hintBanner.classList.remove('visible');
        }, 8000);

        AIAssistant.showContextMessage(profile);
    }
};

// ========================================
// AI ASSISTANT
// ========================================
const AIAssistant = {
    isOpen: false,
    panel: null,
    content: null,

    responses: {
        explain: {
            pramaanx:
                "<strong>PramaanX</strong> is a voter authentication system that combines facial recognition, fingerprint analysis, and document verification. It achieves <span class='text-gradient'>99.2% accuracy</span> with sub-2-second processing, making it viable for large-scale elections.",
            electro:
                "<strong>Electro Detector</strong> uses LSTM neural networks to analyze electrical signals and predict equipment failures. This enables <span class='text-gradient'>predictive maintenance</span>, reducing costly downtime in industrial settings.",
            nyaya:
                "<strong>NyayaInsight</strong> uses BERT-based NLP to analyze 10,000+ legal documents, predict case outcomes with <span class='text-gradient-purple'>89% accuracy</span>, and save lawyers up to 70% research time.",
            dashboard:
                "The <strong>Data Dashboard</strong> empowers non-technical users to derive insights from complex datasets through intuitive visualizations and <span class='text-gradient-accent'>automated reporting</span>."
        },
        strengths:
            "<strong>Key Strengths:</strong><br><br>💡 <span class='text-gradient'>Problem Solving</span> - Breaking complex challenges into elegant solutions<br><br>📊 <span class='text-gradient'>Data Analysis</span> - Transforming raw data into actionable insights<br><br>🤖 <span class='text-gradient'>AI/ML</span> - Building intelligent systems with TensorFlow & scikit-learn<br><br>👥 <span class='text-gradient'>Leadership</span> - Leading GDG and mentoring 1000+ developers",
        fit:
            "<strong>Ideal Role Fit:</strong><br><br>🎯 <span class='text-gradient'>Data Analyst</span> - Strong analytics & visualization skills<br><br>🤖 <span class='text-gradient'>ML Engineer</span> - Hands-on TensorFlow & scikit-learn experience<br><br>💼 <span class='text-gradient'>AI Developer</span> - Building intelligent systems at IBM<br><br>👔 <span class='text-gradient'>Technical Lead</span> - Proven leadership at GDG & college",
        contact:
            "<strong>Connection Endpoints:</strong><br><br>📧 <span class='text-gradient'>Email:</span> er.engineer77@gmail.com<br><br>📱 <span class='text-gradient'>Phone:</span> +91 7020859930<br><br>💼 <span class='text-gradient'>LinkedIn:</span> linkedin.com/in/amy716<br><br>🐙 <span class='text-gradient'>GitHub:</span> github.com/Amy-7-ch<br><br><span class='terminal-green'>● Status: Available for opportunities</span>"
    },

    init() {
        this.panel = document.getElementById('aiPanel');
        this.content = document.getElementById('aiContent');

        const toggle = document.getElementById('aiToggle');
        const assistant = document.getElementById('aiAssistant');

        toggle?.addEventListener('click', () => {
            this.isOpen = !this.isOpen;
            assistant?.classList.toggle('open', this.isOpen);

            if (this.isOpen) {
                const notification = document.getElementById('aiNotification');
                if (notification) notification.style.display = 'none';
            }
        });

        document.querySelectorAll('.ai-action-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                this.handleAction(action);
            });
        });
    },

    handleAction(action) {
        let response = '';

        switch (action) {
            case 'explain':
                const visibleProject = this.getVisibleProject();
                response =
                    this.responses.explain[visibleProject] ||
                    "Click on any project card to learn more, then ask me to explain!";
                break;
            case 'strengths':
                response = this.responses.strengths;
                break;
            case 'fit':
                response = this.responses.fit;
                break;
            case 'contact':
                response = this.responses.contact;
                break;
        }

        this.showMessage(response);
    },

    getVisibleProject() {
        const projectCards = document.querySelectorAll('.project-card');
        for (const card of projectCards) {
            const rect = card.getBoundingClientRect();
            if (rect.top >= 0 && rect.top < window.innerHeight / 2) {
                return card.dataset.project;
            }
        }
        return 'pramaanx';
    },

    showMessage(message) {
        if (this.content) {
            this.content.innerHTML = `<p class="ai-message">${message}</p>`;
        }
    },

    showContextMessage(profile) {
        if (profile === 'recruiter') {
            this.showMessage(
                "I notice you're exploring efficiently! Would you like me to highlight the <span class='text-gradient'>key achievements</span> in Amy's projects?"
            );
        } else {
            this.showMessage(
                "I see you're interested in technical details! Feel free to ask about <span class='text-gradient'>specific technologies</span> or approaches used."
            );
        }
    }
};

// ========================================
// HACKER NAME - SIMPLE INFINITE ANIMATION
// ========================================
const HackerName = {
    element: null,
    originalName: 'Amay',
    chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*',
    intervalId: null,

    init() {
        this.element = document.getElementById('hackerName');
        if (!this.element) return;

        // Start the infinite animation
        this.startAnimation();
    },

    startAnimation() {
        const name = this.originalName;
        
        // Create character spans
        this.element.innerHTML = name
            .split('')
            .map((char, i) => `<span class="char" data-char="${char}" data-index="${i}">${char}</span>`)
            .join('');

        // Random glitch effect
        this.intervalId = setInterval(() => {
            this.glitchRandomChar();
        }, 100);

        // Periodic full scramble
        setInterval(() => {
            this.fullScramble();
        }, 4000);
    },

    glitchRandomChar() {
        const chars = this.element.querySelectorAll('.char');
        const randomIndex = Math.floor(Math.random() * chars.length);
        const char = chars[randomIndex];
        const originalChar = char.dataset.char;

        // 30% chance to glitch
        if (Math.random() > 0.7) {
            const randomChar = this.chars[Math.floor(Math.random() * this.chars.length)];
            char.textContent = randomChar;
            char.classList.add('glitch');

            setTimeout(() => {
                char.textContent = originalChar;
                char.classList.remove('glitch');
            }, 100);
        }
    },

    fullScramble() {
        const chars = this.element.querySelectorAll('.char');
        let iterations = 0;
        const maxIterations = 10;

        const scrambleInterval = setInterval(() => {
            chars.forEach((char, index) => {
                if (iterations < maxIterations) {
                    const randomChar = this.chars[Math.floor(Math.random() * this.chars.length)];
                    char.textContent = randomChar;
                    char.classList.add('glitch');
                } else {
                    char.textContent = char.dataset.char;
                    char.classList.remove('glitch');
                }
            });

            iterations++;

            if (iterations > maxIterations) {
                clearInterval(scrambleInterval);
            }
        }, 50);
    }
};

// ========================================
// INITIALIZATION
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize boot sequence
    BootController.init();

    // Initialize terminal
    TerminalController.init();

    // Initialize AI Assistant
    AIAssistant.init();

    
    // Initialize Hacker Name Animation
    HackerName.init();

    // Console branding
    console.log('%c🧠 Neural Data OS v3.0', 'color: #00ffaa; font-size: 16px; font-weight: bold;');
    console.log('%c   Initializing neural pathways...', 'color: #5a6d80;');
});

// ========================================
// CLEANUP
// ========================================
window.addEventListener('beforeunload', () => {
    if (BehaviorController.analysisTimeout) {
        clearTimeout(BehaviorController.analysisTimeout);
    }
});