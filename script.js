document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('planner-form');
    const examDateInput = document.getElementById('exam-date');
    const subjectInput = document.getElementById('subject');
    const syllabusInput = document.getElementById('syllabus');
    const resultsContainer = document.getElementById('results-container');
    const scheduleTimeline = document.getElementById('schedule-timeline');
    const scheduleTitle = document.getElementById('schedule-title');
    const daysRemainingBadge = document.getElementById('days-remaining');
    
    // Focus Mode Elements
    const focusOverlay = document.getElementById('focus-overlay');
    const exitFocusBtn = document.getElementById('exit-focus-btn');
    const timerDisplay = document.getElementById('timer-display');
    const focusTaskTitle = document.getElementById('focus-task-title');
    const breathingAnim = document.getElementById('breathing-anim');
    const breathInstruction = document.getElementById('breath-instruction');
    
    let focusTimerInterval;
    let audioCtx;

    // --- Audio Engine ---
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playBeep(freq = 800, type = 'sine', duration = 0.1, vol = 0.1) {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        // Quick sweep down
        osc.frequency.exponentialRampToValueAtTime(freq / 2, audioCtx.currentTime + duration);
        
        gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    }

    function playSuccessChime() {
        if (!audioCtx) return;
        playBeep(440, 'triangle', 0.2, 0.1);
        setTimeout(() => playBeep(554, 'triangle', 0.2, 0.1), 100);
        setTimeout(() => playBeep(659, 'triangle', 0.4, 0.15), 200);
    }

    // --- Initialization ---
    const tzOffset = (new Date()).getTimezoneOffset() * 60000;
    const today = (new Date(Date.now() - tzOffset)).toISOString().split('T')[0];
    examDateInput.setAttribute('min', today);

    // Attach interaction sounds to inputs to feel like a terminal
    document.querySelectorAll('.holo-input').forEach(input => {
        input.addEventListener('focus', () => { initAudio(); playBeep(1200, 'sine', 0.05, 0.05); });
    });

    // --- Form Submit ---
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        initAudio();
        playBeep(300, 'square', 0.3, 0.1); // Process sound
        
        const subject = subjectInput.value.trim();
        const syllabusText = syllabusInput.value.trim();
        const examDateStr = examDateInput.value;
        const examDate = new Date(examDateStr);
        const currentDate = new Date();
        
        let topics = [];
        if (syllabusText) {
            topics = syllabusText.split(/[\n,]+/).map(t => t.trim()).filter(t => t.length > 0);
        }

        currentDate.setHours(0, 0, 0, 0);
        examDate.setHours(0, 0, 0, 0);

        const timeDiff = examDate.getTime() - currentDate.getTime();
        const daysRemaining = Math.max(0, Math.ceil(timeDiff / (1000 * 3600 * 24)));

        if (timeDiff < 0) {
            alert("Temporal anomaly detected. Please select a valid future date.");
            return;
        }

        setTimeout(() => {
            playSuccessChime();
            generateSchedule(subject, topics, daysRemaining);
        }, 500); // Artificial delay for dramatic effect
    });

    // --- Schedule Generation ---
    function generateSchedule(subject, topics, daysTotal) {
        scheduleTimeline.innerHTML = '<div class="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-cyan-400 via-blue-600 to-transparent opacity-50 shadow-[0_0_10px_#0ff]"></div>';
        
        scheduleTitle.textContent = subject + " :: Execution Path";
        daysRemainingBadge.textContent = daysTotal === 0 ? "T-0: EXAM DAY" : `T-MINUS ${daysTotal} DAYS`;

        resultsContainer.classList.remove('hidden');
        void resultsContainer.offsetWidth;
        resultsContainer.classList.add('opacity-100');
        resultsContainer.classList.remove('opacity-0');

        const schedule = buildPlan(subject, topics, daysTotal);

        schedule.forEach((item, index) => {
            const delay = index * 0.15;
            const node = document.createElement('div');
            node.className = `timeline-node pl-8 md:pl-12`;
            node.style.transitionDelay = `${delay}s`;

            let dotColor = item.phase === 'Mock / Review' ? 'border-pink-500 shadow-pink-500 text-pink-400' : 'border-cyan-400 shadow-cyan-400 text-cyan-400';
            
            let topicsListHtml = "";
            if (item.topics && item.topics.length > 0) {
                const lis = item.topics.map(t => `<li class="flex items-center gap-2"><div class="w-1 h-1 bg-cyan-500"></div><span class="text-sm border-b border-cyan-800/50">${t}</span></li>`).join('');
                topicsListHtml = `<div class="mt-4 pt-3 border-t border-cyan-900/50">
                                    <span class="text-[10px] font-black uppercase tracking-widest text-cyan-600 mb-2 block">Payload Data:</span>
                                    <ul class="space-y-1 text-cyan-100/80">${lis}</ul>
                                  </div>`;
            }

            node.innerHTML = `
                <!-- Glowing Node Dot -->
                <div class="absolute left-[-9px] top-6 w-4 h-4 rounded-full bg-cyber-dark border-2 ${dotColor} shadow-[0_0_10px_currentColor] transition-all hover:scale-150 hover:bg-current cursor-pointer" title="Access Node"></div>
                
                <div class="timeline-card rounded-md p-6">
                    <div class="flex justify-between items-start mb-3">
                        <h3 class="text-xl font-bold tracking-widest uppercase ${item.phase === 'Mock / Review' ? 'neon-text-pink' : 'neon-text-cyan'}">${item.dayLabel}</h3>
                        <span class="text-[10px] uppercase font-bold border border-current px-2 py-1 rounded text-cyan-500 opacity-80">${item.phase}</span>
                    </div>
                    <h4 class="text-md font-bold text-white mb-2 tracking-wide">${item.title}</h4>
                    <p class="text-sm text-cyan-200/70 leading-relaxed">${item.description}</p>
                    ${topicsListHtml}
                    
                    <div class="mt-5 text-right">
                        <button class="focus-btn text-xs font-bold uppercase tracking-widest text-cyber-dark bg-cyan-400 hover:bg-white hover:shadow-[0_0_15px_#0ff] transition-all px-4 py-2 rounded-sm" data-day="${item.dayLabel}">
                            Initiate Focus
                        </button>
                    </div>
                </div>
            `;
            
            scheduleTimeline.appendChild(node);
            
            // Trigger animation
            setTimeout(() => {
                node.classList.add('visible');
            }, 50);
        });

        // Attach listeners to new Focus Buttons
        document.querySelectorAll('.focus-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const day = e.target.getAttribute('data-day');
                startFocusMode(day);
            });
        });

        setTimeout(() => {
            window.scrollTo({
                top: resultsContainer.offsetTop - 50,
                behavior: 'smooth'
            });
        }, 300);
    }

    // --- Focus Mode Logic ---
    function startFocusMode(dayLabel) {
        initAudio();
        playBeep(200, 'sine', 0.5, 0.2); // deep engage sound
        
        focusTaskTitle.textContent = `${dayLabel} : Active Link`;
        timerDisplay.textContent = "25:00";
        focusOverlay.classList.remove('hidden');
        
        // fade in
        setTimeout(() => {
            focusOverlay.classList.replace('opacity-0', 'opacity-100');
            breathingAnim.classList.add('zen-active');
        }, 50);

        let secondsRemaining = 25 * 60;
        
        clearInterval(focusTimerInterval);
        focusTimerInterval = setInterval(() => {
            secondsRemaining--;
            if (secondsRemaining <= 0) {
                clearInterval(focusTimerInterval);
                playSuccessChime();
                timerDisplay.textContent = "00:00";
                breathInstruction.textContent = "Session Complete. Return to Nexus.";
                return;
            }
            const m = Math.floor(secondsRemaining / 60).toString().padStart(2, '0');
            const s = (secondsRemaining % 60).toString().padStart(2, '0');
            timerDisplay.textContent = `${m}:${s}`;
        }, 1000);
    }

    exitFocusBtn.addEventListener('click', () => {
        clearInterval(focusTimerInterval);
        breathingAnim.classList.remove('zen-active');
        focusOverlay.classList.replace('opacity-100', 'opacity-0');
        playBeep(800, 'sine', 0.1, 0.1);
        setTimeout(() => {
            focusOverlay.classList.add('hidden');
        }, 1000);
    });

    // --- Algorithm Helpers ---
    function distributeTopics(topics, numDays) {
        if (!topics || topics.length === 0) return Array(numDays).fill([]);
        if (numDays <= 0) return [];
        const result = Array.from({length: numDays}, () => []);
        topics.forEach((topic, i) => { result[i % numDays].push(topic); });
        return result;
    }

    function buildPlan(subject, topics, daysTotal) {
        const plan = [];
        if (daysTotal === 0) {
            plan.push({
                dayLabel: "T-0 / EXAM",
                phase: "Mock / Review",
                title: "FINAL DIRECTIVE",
                description: "All systems go. Execute acquired knowledge protocols.",
                topics: []
            });
            return plan;
        }

        const coreDays = Math.max(1, Math.floor(daysTotal * 0.5));
        const practiceDays = Math.max(1, Math.floor(daysTotal * 0.3));
        let revisionDays = daysTotal - coreDays - practiceDays;
        
        if (revisionDays <= 0 && daysTotal >= 3) {
            revisionDays = 1;
        }

        const coreTopics = distributeTopics(topics, coreDays);
        const practiceTopics = distributeTopics(topics, practiceDays);

        if (daysTotal <= 3) {
            const rapidDist = distributeTopics(topics, daysTotal > 1 ? daysTotal - 1 : 1);
            for (let i = 1; i <= daysTotal; i++) {
                if (i === daysTotal) {
                    plan.push({
                        dayLabel: `Day 0${i} / FINAL`,
                        phase: "Mock / Review",
                        title: "HIGH-YIELD OVERRIDE",
                        description: "Scan primary data nodes. Ensure sleep cycle optimization.",
                        topics: topics.slice(0, 3).concat(topics.length > 3 ? ["...[DATA TRUNCATED]"] : [])
                    });
                } else {
                    plan.push({
                        dayLabel: `Day 0${i}`,
                        phase: "Data Acquisition",
                        title: "RAPID CRAM INJECTION",
                        description: "High-density data ingestion. Focus on highest weighted algorithms.",
                        topics: rapidDist[(i-1)] || []
                    });
                }
            }
            return plan;
        }

        let currDay = 1;
        for (let i = 0; i < coreDays; i++) {
            plan.push({
                dayLabel: `Day ${currDay.toString().padStart(2, '0')}`,
                phase: "Data Acquisition",
                title: "DEEP CONCEPT SCAN",
                description: "Establish neural pathways for core concepts. Log detailed entries.",
                topics: coreTopics[i] || []
            });
            currDay++;
        }
        
        for (let i = 0; i < practiceDays; i++) {
            plan.push({
                dayLabel: `Day ${currDay.toString().padStart(2, '0')}`,
                phase: "Execution Sim",
                title: "ACTIVE RECALL PROTOCOL",
                description: "Execute past simulation parameters. Identify logic faults.",
                topics: practiceTopics[i] || []
            });
            currDay++;
        }
        
        for (let i = 0; i < revisionDays; i++) {
            if (currDay === daysTotal) {
                plan.push({
                    dayLabel: `Day ${currDay.toString().padStart(2, '0')}`,
                    phase: "Mock / Review",
                    title: "SYSTEMS CHECK",
                    description: "Light data parsing only. Avoid large new data packets to prevent buffer overflow.",
                    topics: []
                });
            } else {
                plan.push({
                    dayLabel: `Day ${currDay.toString().padStart(2, '0')}`,
                    phase: "Mock / Review",
                    title: "STRESS TEST",
                    description: "Run full simulated environment strictly under timer constraints.",
                    topics: ["Mixed Protocol Coverage"]
                });
            }
            currDay++;
        }

        return plan;
    }
});
