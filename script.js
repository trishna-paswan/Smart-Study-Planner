document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('planner-form');
    const examDateInput = document.getElementById('exam-date');
    const subjectInput = document.getElementById('subject');
    const syllabusInput = document.getElementById('syllabus');
    const resultsContainer = document.getElementById('results-container');
    const scheduleList = document.getElementById('schedule-list');
    const scheduleTitle = document.getElementById('schedule-title');
    const daysRemainingBadge = document.getElementById('days-remaining');

    // Set minimum date to today (local timezone)
    const tzOffset = (new Date()).getTimezoneOffset() * 60000;
    const today = (new Date(Date.now() - tzOffset)).toISOString().split('T')[0];
    examDateInput.setAttribute('min', today);

    // Initialise tilt for static UI elements safely
    try {
        VanillaTilt.init(document.querySelectorAll("[data-tilt]"));
    } catch (e) {
        console.warn("VanillaTilt not loaded or failed to initialize", e);
    }

    // Handling form submission (pressing Enter will automatically trigger this)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const subject = subjectInput.value.trim();
        const syllabusText = syllabusInput.value.trim();
        const examDateStr = examDateInput.value;
        const examDate = new Date(examDateStr);
        const currentDate = new Date();
        
        // Split syllabus by comma or newline and filter empties
        let topics = [];
        if (syllabusText) {
            topics = syllabusText.split(/[\n,]+/).map(t => t.trim()).filter(t => t.length > 0);
        }

        // Reset times for accurate day calculation
        currentDate.setHours(0, 0, 0, 0);
        examDate.setHours(0, 0, 0, 0);

        const timeDiff = examDate.getTime() - currentDate.getTime();
        const daysRemaining = Math.max(0, Math.ceil(timeDiff / (1000 * 3600 * 24)));

        if (timeDiff < 0) {
            alert("Please select a valid future date.");
            return;
        }

        generateSchedule(subject, topics, daysRemaining, examDate);
    });

    function generateSchedule(subject, topics, daysTotal, examDate) {
        // Clear previous results
        scheduleList.innerHTML = '';
        
        scheduleTitle.textContent = `${subject} Mastery Path`;
        
        let headerText = daysTotal === 0 ? "Exam is today!" : (daysTotal === 1 ? "1 day remaining" : `${daysTotal} days remaining`);
        daysRemainingBadge.textContent = headerText;

        resultsContainer.classList.remove('hidden');
        // Trigger reflow to restart transition
        void resultsContainer.offsetWidth;
        resultsContainer.classList.add('opacity-100');

        const schedule = buildPlan(subject, topics, daysTotal);

        schedule.forEach((item, index) => {
            const delay = index * 0.1; // Staggered animation
            
            const card = document.createElement('div');
            
            // Adding tilt data attributes for dynamic elements
            card.setAttribute('data-tilt', '');
            card.setAttribute('data-tilt-max', '6');
            card.setAttribute('data-tilt-speed', '400');
            card.setAttribute('data-tilt-perspective', '1000');
            card.setAttribute('data-tilt-glare', 'true');
            card.setAttribute('data-tilt-max-glare', '0.1');

            card.className = `schedule-card-3d rounded-[2rem] p-8 flex flex-col justify-between group`;
            card.style.animationDelay = `${delay}s`;

            let dotColorClass = "text-teal-400";
            let badgeClass = "bg-teal-500/10 text-teal-400 border-teal-500/30";
            
            if (item.phase === "Practice") {
                dotColorClass = "text-indigo-400";
                badgeClass = "bg-indigo-500/10 text-indigo-400 border-indigo-500/30";
            } else if (item.phase === "Revision") {
                dotColorClass = "text-purple-400";
                badgeClass = "bg-purple-500/10 text-purple-400 border-purple-500/30";
            }

            // Generate Topics List HTML using translateZ for the 3D popping effect
            let topicsHtml = "";
            if (item.topics && item.topics.length > 0) {
                const lis = item.topics.map(t => `<li class="flex items-center gap-3"><div class="w-1.5 h-1.5 rounded-full bg-slate-400 shadow-[0_0_5px_rgba(255,255,255,0.5)]"></div><span class="text-slate-200 font-medium">${t}</span></li>`).join('');
                topicsHtml = `<div class="mt-6 pt-5 border-t border-slate-700/50" style="transform: translateZ(25px);">
                                <span class="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 block drop-shadow-sm">Focus Topics:</span>
                                <ul class="space-y-2">${lis}</ul>
                              </div>`;
            }

            card.innerHTML = `
                <div class="relative z-10 h-full flex flex-col" style="transform: translateZ(35px);">
                    <div class="flex justify-between items-start mb-5">
                        <h3 class="text-2xl font-black text-white tracking-tight drop-shadow-md">${item.dayLabel}</h3>
                        <span class="text-xs font-black px-4 py-1.5 rounded-full border ${badgeClass} uppercase tracking-widest shadow-inner">${item.phase}</span>
                    </div>
                    <h4 class="text-xl font-bold ${dotColorClass} mb-3 drop-shadow-sm" style="transform: translateZ(20px);">${item.title}</h4>
                    <p class="text-[15px] text-slate-300 leading-relaxed font-light flex-grow" style="transform: translateZ(10px);">${item.description}</p>
                    ${topicsHtml}
                </div>
            `;
            scheduleList.appendChild(card);
        });

        // Initialize tilt for the new dynamically added cards safely
        try {
            VanillaTilt.init(scheduleList.querySelectorAll("[data-tilt]"));
        } catch (e) {
            console.warn("VanillaTilt not loaded for dynamic cards");
        }

        // Smooth scroll to results
        setTimeout(() => {
            const formRect = form.getBoundingClientRect();
            window.scrollTo({
                top: window.scrollY + formRect.bottom - 20,
                behavior: 'smooth'
            });
        }, 150);
    }

    // Algorithm to evenly distribute an array of topics across a given number of days
    function distributeTopics(topics, numDays) {
        if (!topics || topics.length === 0) return Array(numDays).fill([]);
        if (numDays <= 0) return [];
        
        const result = Array.from({length: numDays}, () => []);
        topics.forEach((topic, i) => {
            result[i % numDays].push(topic);
        });
        return result;
    }

    // Build the actual plan logic
    function buildPlan(subject, topics, daysTotal) {
        const plan = [];
        
        if (daysTotal === 0) {
            plan.push({
                dayLabel: "Exam Day",
                phase: "Revision",
                title: "Showtime 😎",
                description: "You've prepared for this. Do a quick high-level review of your notes. Stay calm, and trust your preparation.",
                topics: []
            });
            return plan;
        }

        const coreRatio = 0.5;
        const practiceRatio = 0.3;
        
        let coreDays = Math.max(1, Math.floor(daysTotal * coreRatio));
        let practiceDays = Math.max(1, Math.floor(daysTotal * practiceRatio));
        let revisionDays = daysTotal - coreDays - practiceDays;
        
        if (revisionDays <= 0 && daysTotal >= 3) {
            revisionDays = 1;
            practiceDays = Math.max(1, practiceDays - 1);
        }

        const coreTopicsDistribution = distributeTopics(topics, coreDays);
        const practiceTopicsDistribution = distributeTopics(topics, practiceDays);

        // Very short timelines (1-3 days)
        if (daysTotal <= 3) {
            // Distribute all topics over the available core days, minus revision day if possible
            const rapidDist = distributeTopics(topics, daysTotal > 1 ? daysTotal - 1 : 1);
            
            for (let i = 1; i <= daysTotal; i++) {
                if (i === daysTotal) {
                    plan.push({
                        dayLabel: `Day ${i} (Final Day)`,
                        phase: "Revision",
                        title: `High-Yield Review`,
                        description: `Review all formulas, definitions, and chapter summaries. Get a full night's sleep to optimize recall.`,
                        topics: topics.slice(0, 3).concat(topics.length > 3 ? ["...and other key areas"] : []) // show a summary
                    });
                } else {
                    plan.push({
                        dayLabel: `Day ${i}`,
                        phase: "Core",
                        title: `Intensive Cram Session`,
                        description: `Focus intensely on the most heavily weighted topics. Build quick mind maps to aid retention.`,
                        topics: rapidDist[(i-1)] || []
                    });
                }
            }
            return plan;
        }

        // Standard timeline (4+ days)
        let currentDay = 1;
        
        // 1. Core Phase
        for (let i = 0; i < coreDays; i++) {
            plan.push({
                dayLabel: `Day ${currentDay}`,
                phase: "Core",
                title: `Concept Deep Dive`,
                description: `Thoroughly study these topics from your syllabus. Create comprehensive digital or handwritten notes.`,
                topics: coreTopicsDistribution[i] || []
            });
            currentDay++;
        }
        
        // 2. Practice Phase
        for (let i = 0; i < practiceDays; i++) {
            plan.push({
                dayLabel: `Day ${currentDay}`,
                phase: "Practice",
                title: `Active Problem Solving`,
                description: `Shift from reading to active recall. Solve past papers and specific questions related to these topics.`,
                topics: practiceTopicsDistribution[i] || []
            });
            currentDay++;
        }
        
        // 3. Revision Phase
        for (let i = 0; i < revisionDays; i++) {
            if (currentDay === daysTotal) {
                plan.push({
                    dayLabel: `Day ${currentDay}`,
                    phase: "Revision",
                    title: `The Day Before`,
                    description: `Light review mode. Skim through your summaries. Try not to learn anything drastically new today to prevent panic.`,
                    topics: []
                });
            } else {
                plan.push({
                    dayLabel: `Day ${currentDay}`,
                    phase: "Revision",
                    title: `Mock Testing Iteration`,
                    description: `Take a full-length mock paper strictly under timed exam conditions to test stamina and time management.`,
                    topics: ["Mixed Syllabus Coverage"]
                });
            }
            currentDay++;
        }

        return plan;
    }
});
