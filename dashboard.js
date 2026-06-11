(function() {
    'use strict';

    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const loginTime = localStorage.getItem('loginTime');
    if (isLoggedIn !== 'true' || !loginTime) { window.location.href = 'landingpage.html'; return; }

    const state = {
        currentSection: 'overview', currentMood: null,
        moodSelections: JSON.parse(localStorage.getItem('mindfulCampusMoods') || '[]'),
        voiceEnabled: true, currentTechnique: 'box',
        breathActive: false, breathPaused: false,
        breathInterval: null, breathTimeout: null, breathPhase: 0, breathRound: 0,
        breathCount: parseInt(localStorage.getItem('breathCount') || '0'),
        breathTotalTime: parseInt(localStorage.getItem('breathTotalTime') || '0'),
        breathStreak: parseInt(localStorage.getItem('breathStreak') || '0'),
        lastBreathDate: localStorage.getItem('lastBreathDate') || '',
        techniques: {
            box: { name: 'Box Breathing', phases: [
                { class: 'inhale', instruction: 'Breathe In...', duration: 4, label: 'Inhale', voiceWord: 'Breathe in' },
                { class: 'hold', instruction: 'Hold...', duration: 4, label: 'Hold', voiceWord: 'Hold' },
                { class: 'exhale', instruction: 'Breathe Out...', duration: 4, label: 'Exhale', voiceWord: 'Breathe out' },
                { class: 'hold', instruction: 'Hold...', duration: 4, label: 'Hold', voiceWord: 'Hold' }
            ], totalRounds: 3 },
            relax: { name: '4-7-8 Relaxation', phases: [
                { class: 'inhale', instruction: 'Breathe In...', duration: 4, label: 'Inhale', voiceWord: 'Breathe in' },
                { class: 'hold', instruction: 'Hold...', duration: 7, label: 'Hold', voiceWord: 'Hold' },
                { class: 'exhale', instruction: 'Release...', duration: 8, label: 'Exhale', voiceWord: 'Release' }
            ], totalRounds: 2 },
            energize: { name: 'Energizing Breath', phases: [
                { class: 'inhale', instruction: 'Quick Inhale!', duration: 2, label: 'Inhale', voiceWord: 'In' },
                { class: 'exhale', instruction: 'Force Out!', duration: 2, label: 'Exhale', voiceWord: 'Out' }
            ], totalRounds: 5 },
            calm: { name: 'Calming Waves', phases: [
                { class: 'inhale', instruction: 'Gentle Inhale...', duration: 5, label: 'Inhale', voiceWord: 'Breathe in' },
                { class: 'exhale', instruction: 'Slow Release...', duration: 5, label: 'Exhale', voiceWord: 'Breathe out' }
            ], totalRounds: 4 }
        },
        journalTag: null
    };

    const $ = (id) => document.getElementById(id);
    const sidebar = $('sidebar'), sidebarOverlay = $('sidebarOverlay'), menuBtn = $('menuBtn');
    const moodFeedback = $('moodFeedback'), moodTimeline = $('moodTimeline');
    const breathCircle = $('breathCircle'), breathTimer = $('breathTimer');
    const breathInstruction = $('breathInstruction'), breathFill = $('breathFill');
    const breathPhases = $('breathPhases'), breathParticles = $('breathParticles');
    const toast = $('toast'), logoutModal = $('logoutModal'), audioGuideCheck = $('audioGuide');

    function showToast(message, type) {
        if (!toast) return;
        toast.style.background = type === 'error' ? '#dc2626' : type === 'success' ? '#22c55e' : '#272e29';
        toast.textContent = message; toast.classList.add('show');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => { toast.classList.remove('show'); toast.style.background = '#272e29'; }, 3000);
    }

    const voiceSystem = {
        synth: null,
        init: function() {
            if (!('speechSynthesis' in window)) { if (audioGuideCheck) { audioGuideCheck.disabled = true; audioGuideCheck.checked = false; } return; }
            this.synth = window.speechSynthesis;
        },
        say: function(word) {
            if (!state.voiceEnabled || !this.synth) return;
            const u = new SpeechSynthesisUtterance(word); u.rate = 0.9; u.volume = 0.6;
            this.synth.speak(u);
        },
        stop: function() { if (this.synth) this.synth.cancel(); }
    };

    if (audioGuideCheck) audioGuideCheck.addEventListener('change', function() {
        state.voiceEnabled = this.checked;
        this.checked ? voiceSystem.say('Voice on') : voiceSystem.stop();
    });

    $('sidebarToggle')?.addEventListener('click', () => { if (window.innerWidth <= 1024) sidebar.classList.toggle('expanded'); });
    menuBtn?.addEventListener('click', () => { if (window.innerWidth <= 768) { sidebar.classList.add('mobile-open'); sidebarOverlay.classList.add('active'); } });
    sidebarOverlay?.addEventListener('click', () => { sidebar.classList.remove('mobile-open'); sidebarOverlay.classList.remove('active'); });

    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.dashboard-section');
    const secNames = { overview:'Overview','mood-tracker':'Mood Tracker',breathing:'Breathing',sleep:'Sleep Tracker',resources:'Resources',journal:'Journal',crisis:'Crisis Support' };

    function navigateTo(sectionId) {
        state.currentSection = sectionId;
        navItems.forEach(item => item.classList.toggle('active', item.dataset.section === sectionId));
        sections.forEach(section => section.classList.toggle('active', section.id === sectionId));
        if (window.innerWidth <= 768) { sidebar.classList.remove('mobile-open'); sidebarOverlay.classList.remove('active'); }
        if (sectionId !== 'breathing') voiceSystem.stop();
        if (sectionId === 'breathing') updateBreathingUI();
        if (sectionId === 'mood-tracker') renderMoodHistory();
        if (sectionId === 'overview') updateOverviewStats();
        if (sectionId === 'sleep') { updateSleepStats(); updateSleepChart(); }
        if (sectionId === 'resources') renderGratitudeHistory();
        updateBreadcrumb(secNames[sectionId] || sectionId);
    }

    navItems.forEach(item => item.addEventListener('click', (e) => { e.preventDefault(); navigateTo(item.dataset.section); }));
    document.querySelectorAll('.action-card').forEach(card => card.addEventListener('click', () => {
        const onclick = card.getAttribute('onclick'); if (onclick) { const m = onclick.match(/'([^']+)'/); if (m) navigateTo(m[1]); }
    }));

    function updateOverviewStats() {
    const recent = state.moodSelections.slice(-7);
    if (recent.length > 0) {
        const lastMood = recent[recent.length-1];
        $('currentMood').textContent = lastMood.label;
        // Update mood icon
        const icons = {great:'😊',good:'🙂',okay:'😐',low:'😔',struggling:'😢'};
        const iconEl = $('overviewMoodIcon');
        if (iconEl) iconEl.textContent = icons[lastMood.mood] || '😐';
        // Update today's chart emoji
        const todayEmoji = $('todayEmoji');
        if (todayEmoji) todayEmoji.textContent = icons[lastMood.mood] || '🙂';
        // Update mood time
        const timeEl = $('moodUpdateTime');
        if (timeEl) timeEl.textContent = 'Today at ' + new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    }
    $('streakDays').textContent = (()=>{const m=state.moodSelections;if(!m.length)return 0;let s=1;for(let i=m.length-1;i>0;i--){if((new Date(m[i].date)-new Date(m[i-1].date))/86400000===1)s++;else break;}return s;})();
    $('breathSessions').textContent = state.breathCount;
    $('journalEntries').textContent = JSON.parse(localStorage.getItem('journalEntries')||'[]').length;
    
    // Update sleep overview
    updateSleepOverview();
    // Update mood chart
    updateMoodChart();
    // Update wellness tip
    updateWellnessTip();
}

function updateSleepOverview() {
    const logs = JSON.parse(localStorage.getItem('sleepLogs')||'[]');
    if (logs.length > 0) {
        const last = logs[0];
        const hoursEl = $('overviewSleepHours');
        const qualityEl = $('overviewSleepQuality');
        const streakEl = $('overviewSleepStreak');
        const statusEl = $('sleepStatusMessage');
        if (hoursEl) hoursEl.textContent = last.hours + ' hrs';
        if (qualityEl) qualityEl.textContent = last.quality + '/5';
        if (streakEl) streakEl.textContent = $('sleepStreak')?.textContent || '0';
        if (statusEl) {
            statusEl.textContent = last.hours >= 7 ? '✅ Great sleep last night!' : last.hours >= 6 ? '⚠️ Slightly below target' : '❌ Sleep deprived - try to rest more';
            statusEl.style.color = last.hours >= 7 ? '#166534' : last.hours >= 6 ? '#854d0e' : '#dc2626';
        }
    }
}

function updateMoodChart() {
    const moods = state.moodSelections.slice(-7);
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const today = new Date();
    const icons = {great:'😊',good:'🙂',okay:'😐',low:'😔',struggling:'😢'};
    const heights = {great:90,good:70,okay:50,low:35,struggling:20};
    
    document.querySelectorAll('#moodChart .chart-bar').forEach((bar,i) => {
        const d = new Date(today);
        d.setDate(d.getDate()-(6-i));
        const ds = d.toISOString().split('T')[0];
        const mood = moods.find(m => m.date === ds);
        const emoji = bar.querySelector('.chart-emoji');
        if (mood) {
            bar.style.height = (heights[mood.mood] || 50) + '%';
            if (emoji) emoji.textContent = icons[mood.mood] || '😐';
            bar.title = mood.label + ' - ' + ds;
        }
    });
}

function updateWellnessTip() {
    const tips = [
        '💧 Stay hydrated! Drinking water throughout the day helps maintain energy and focus.',
        '🚶 Take a short walk between study sessions to refresh your mind and body.',
        '🧘 Practice 5 minutes of deep breathing before bed for better sleep quality.',
        '📵 Try a digital detox for 30 minutes before sleeping to improve rest.',
        '🙏 Write down 3 things you\'re grateful for today - it rewires your brain for positivity.',
        '🤝 Reach out to a friend or family member - social connection boosts mental health.',
        '🎵 Listen to calming music while studying to reduce stress and improve focus.',
        '☀️ Get 10-15 minutes of morning sunlight to regulate your sleep-wake cycle.'
    ];
    const tip = tips[new Date().getDate() % tips.length];
    const tipEl = $('wellnessTip');
    if (tipEl) tipEl.textContent = tip;
}

    document.querySelectorAll('.mood-option').forEach(option => option.addEventListener('click', () => {
        document.querySelectorAll('.mood-option').forEach(o=>{o.classList.remove('selected');});
        option.classList.add('selected');
        state.currentMood = option.dataset.mood;
        const msgs={great:'🌟 Amazing!',good:'🌈 Glad!',okay:'🍃 Neutral.',low:'💙 Be gentle.',struggling:'🫂 Call 1166.'};
        moodFeedback.innerHTML = '<strong>'+option.querySelector('.mood-emoji').textContent+'</strong> '+msgs[state.currentMood];
        moodFeedback.classList.add('visible');
    }));

    $('saveMoodBtn')?.addEventListener('click', () => {
    if(!state.currentMood){showToast('⚠️ Select a mood','error');return;}
    const today=new Date().toISOString().split('T')[0];
    const opt=document.querySelector('.mood-option[data-mood="'+state.currentMood+'"]');
    const label = opt?.querySelector('.mood-label')?.textContent || state.currentMood;
    const note = $('moodNote')?.value || '';
    state.moodSelections=state.moodSelections.filter(m=>m.date!==today);
    state.moodSelections.push({date:today,mood:state.currentMood,label:label,note:note});
    if(state.moodSelections.length>90)state.moodSelections=state.moodSelections.slice(-90);
    localStorage.setItem('mindfulCampusMoods',JSON.stringify(state.moodSelections));
    
    // 🔥 Save to Firebase
    saveToFirebase('moods', {
        mood: state.currentMood,
        label: label,
        note: note,
        date: today
    });
    
    showToast('✅ Mood saved!','success'); renderMoodHistory(); updateOverviewStats();
    $('moodNote').value=''; state.currentMood=null;
    document.querySelectorAll('.mood-option').forEach(o=>o.classList.remove('selected'));
    moodFeedback.classList.remove('visible');
});

    function renderMoodHistory(){
        if(!moodTimeline)return;
        const recent=state.moodSelections.slice(-10).reverse();
        const em={great:'😊',good:'🙂',okay:'😐',low:'😔',struggling:'😢'};
        moodTimeline.innerHTML=recent.map(m=>'<div class="timeline-entry"><span class="timeline-emoji">'+(em[m.mood]||'😐')+'</span><div class="timeline-info"><span class="timeline-mood">'+m.label+'</span><span class="timeline-date">'+m.date+'</span></div></div>').join('')||'<p style="text-align:center;color:var(--neutral-400);">No entries yet.</p>';
    }

    document.querySelectorAll('.technique-card').forEach(card=>card.addEventListener('click',()=>{
        document.querySelectorAll('.technique-card').forEach(c=>c.classList.remove('active'));
        card.classList.add('active'); voiceSystem.stop();
        state.breathActive=false; clearInterval(state.breathInterval); clearTimeout(state.breathTimeout);
        state.currentTechnique=card.dataset.technique; resetBreathing(); updateBreathingUI();
        voiceSystem.say(state.techniques[state.currentTechnique].name);
    }));

    function updateBreathingUI(){
        const t=state.techniques[state.currentTechnique];
        if($('techniqueName'))$('techniqueName').textContent=t.name;
        if($('breathRounds'))$('breathRounds').textContent='Round 0/'+t.totalRounds;
        if(breathInstruction)breathInstruction.textContent='Press circle to begin';
        if(breathTimer)breathTimer.textContent=t.phases[0].duration;
        if(breathPhases){breathPhases.innerHTML='';t.phases.forEach((p,i)=>{const d=document.createElement('span');d.className='phase-dot'+(i===0?' active':'');d.textContent=p.label+' '+p.duration+'s';breathPhases.appendChild(d);if(i<t.phases.length-1){const a=document.createElement('span');a.className='phase-arrow';a.textContent='→';breathPhases.appendChild(a);}});}
    }
    function createParticles(){if(!breathParticles)return;breathParticles.innerHTML='';for(let i=0;i<8;i++){const p=document.createElement('div');p.className='breath-particle';p.style.left=(20+Math.random()*60)+'%';p.style.top=(20+Math.random()*60)+'%';p.style.animationDelay=(Math.random()*1.5)+'s';breathParticles.appendChild(p);}}
    function resetBreathing(){
        clearInterval(state.breathInterval);clearTimeout(state.breathTimeout);
        state.breathActive=false;state.breathPaused=false;state.breathPhase=0;state.breathRound=0;
        voiceSystem.stop();breathCircle?.classList.remove('inhale','hold','exhale');
        const t=state.techniques[state.currentTechnique];
        if(breathTimer)breathTimer.textContent=t.phases[0].duration;
        if(breathFill)breathFill.style.strokeDashoffset='0';
        if($('breathRounds'))$('breathRounds').textContent='Round 0/'+t.totalRounds;
        document.querySelectorAll('#breathPhases .phase-dot').forEach((d,i)=>d.classList.toggle('active',i===0));
        if($('startBreathBtn'))$('startBreathBtn').textContent='▶️ Start';
        createParticles();
    }
    function startBreathing(){if(state.breathActive&&!state.breathPaused)return;if(state.breathPaused){state.breathPaused=false;runBreathPhase(state.breathPhase);return;}state.breathActive=true;state.breathPaused=false;state.breathPhase=0;state.breathRound=0;if($('startBreathBtn'))$('startBreathBtn').textContent='🔄 Restart';updateBreathStreak();runBreathPhase(0);}
    function runBreathPhase(pi){
        if(!state.breathActive||state.breathPaused)return;
        const t=state.techniques[state.currentTechnique],p=t.phases[pi];state.breathPhase=pi;
        breathCircle?.classList.remove('inhale','hold','exhale');void breathCircle?.offsetWidth;breathCircle?.classList.add(p.class);
        voiceSystem.say(p.voiceWord);
        document.querySelectorAll('#breathPhases .phase-dot').forEach((d,i)=>d.classList.toggle('active',i===pi));
        let s=p.duration;if(breathTimer)breathTimer.textContent=s;
        clearInterval(state.breathInterval);state.breathInterval=setInterval(()=>{if(!state.breathActive||state.breathPaused){clearInterval(state.breathInterval);return}s--;if(breathTimer)breathTimer.textContent=s>0?s:0;},1000);
        clearTimeout(state.breathTimeout);state.breathTimeout=setTimeout(()=>{clearInterval(state.breathInterval);const np=pi+1;if(np>=t.phases.length){state.breathRound++;if($('breathRounds'))$('breathRounds').textContent='Round '+state.breathRound+'/'+t.totalRounds;if(state.breathRound>=t.totalRounds){completeBreathing();return}runBreathPhase(0);}else runBreathPhase(np);},p.duration*1000);
    }
    function completeBreathing(){
    state.breathActive=false;state.breathPaused=false;
    breathCircle?.classList.remove('inhale','hold','exhale');
    const t=state.techniques[state.currentTechnique];
    if(breathTimer)breathTimer.textContent='✓';voiceSystem.say('Well done');
    state.breathCount++;
    
    // 🔥 Save breathing session to Firebase
    saveToFirebase('breathing', {
        technique: t.name,
        rounds: t.totalRounds,
        duration: Math.round(t.phases.reduce((a,b)=>a+b.duration,0)*t.totalRounds/60),
        date: new Date().toISOString().split('T')[0]
    });
    
    updateBreathStats();showToast('🎉 '+t.name+' complete!','success');
}
    function updateBreathStreak(){const t=new Date().toISOString().split('T')[0];if(state.lastBreathDate!==t){const y=new Date();y.setDate(y.getDate()-1);state.breathStreak=(state.lastBreathDate===y.toISOString().split('T')[0])?state.breathStreak+1:1;state.lastBreathDate=t;localStorage.setItem('breathStreak',state.breathStreak);localStorage.setItem('lastBreathDate',t);}}
    function updateBreathStats(){if($('breathCount'))$('breathCount').textContent=state.breathCount;if($('breathTotalTime'))$('breathTotalTime').textContent=state.breathTotalTime;if($('breathStreak'))$('breathStreak').textContent=state.breathStreak;}

    breathCircle?.addEventListener('click',()=>{if(state.breathActive&&!state.breathPaused){state.breathPaused=true;clearInterval(state.breathInterval);clearTimeout(state.breathTimeout);breathCircle.classList.remove('inhale','hold','exhale');voiceSystem.stop();}else if(state.breathPaused)startBreathing();else startBreathing();});
    $('startBreathBtn')?.addEventListener('click',startBreathing);
    $('pauseBreathBtn')?.addEventListener('click',()=>{if(!state.breathActive)return;if(state.breathPaused)startBreathing();else{state.breathPaused=true;clearInterval(state.breathInterval);clearTimeout(state.breathTimeout);voiceSystem.stop();}});
    $('resetBreathBtn')?.addEventListener('click',resetBreathing);
    $('skipBreathBtn')?.addEventListener('click',()=>{if(!state.breathActive||state.breathPaused)return;clearInterval(state.breathInterval);clearTimeout(state.breathTimeout);const t=state.techniques[state.currentTechnique];const np=state.breathPhase+1;if(np>=t.phases.length){state.breathRound++;if(state.breathRound>=t.totalRounds){completeBreathing();return}runBreathPhase(0);}else runBreathPhase(np);});

    // Sleep Tracker
    function calcSleepHours(bt,wt){const b=bt.split(':').map(Number),w=wt.split(':').map(Number);let bd=new Date(2024,0,1,b[0],b[1]),wd=new Date(2024,0,1,w[0],w[1]);if(wd<=bd)wd.setDate(wd.getDate()+1);return Math.round((wd-bd)/3600000*10)/10;}
    function updateSleepHoursDisplay(){const bt=$('sleepTime')?.value,wt=$('wakeTime')?.value,d=$('sleepHoursDisplay');if(bt&&wt&&d){const h=calcSleepHours(bt,wt);d.innerHTML='🕐 '+h+' hours';d.style.color=h>=7?'#22c55e':h>=6?'#f59e0b':'#dc2626';}}
    function saveSleepLog(){const bt=$('sleepTime')?.value,wt=$('wakeTime')?.value,q=$('sleepQuality')?.value,dr=$('sleepDreams')?.value,n=$('sleepNotes')?.value||'';if(!bt||!wt){showToast('⚠️ Enter bedtime and wake time','error');return}const h=calcSleepHours(bt,wt),today=new Date().toISOString().split('T')[0],data={date:today,bedtime:bt,waketime:wt,hours:h,quality:parseInt(q),dreams:dr,notes:n};const logs=JSON.parse(localStorage.getItem('sleepLogs')||'[]'),ex=logs.findIndex(l=>l.date===today);if(ex>=0)logs[ex]=data;else logs.unshift(data);localStorage.setItem('sleepLogs',JSON.stringify(logs.slice(0,90)));saveToFirebase('sleep', {
    hours: h,
    quality: parseInt(q),
    bedtime: bt,
    waketime: wt,
    dreams: dr,
    notes: n,
    date: today
});showToast('😴 Sleep saved! '+h+' hours','success');updateSleepStats();updateSleepChart();}
    function updateSleepStats(){const logs=JSON.parse(localStorage.getItem('sleepLogs')||'[]');if(!logs.length)return;const r=logs.slice(0,7),ah=Math.round(r.reduce((s,l)=>s+l.hours,0)/r.length*10)/10,aq=Math.round(r.reduce((s,l)=>s+l.quality,0)/r.length*10)/10;const beds=r.map(l=>l.bedtime.split(':').map(Number)),am=Math.round(beds.reduce((s,b)=>s+b[0]*60+b[1],0)/beds.length);let s=1;for(let i=1;i<logs.length;i++){if((new Date(logs[i-1].date)-new Date(logs[i].date))/86400000===1)s++;else break}if($('avgSleepHours'))$('avgSleepHours').textContent=ah+' hrs';if($('avgBedtime'))$('avgBedtime').textContent=Math.floor(am/60)+':'+(am%60<10?'0':'')+(am%60);if($('avgQuality'))$('avgQuality').textContent=aq+'/5';if($('sleepStreak'))$('sleepStreak').textContent=s;if($('sleepAvg'))$('sleepAvg').textContent='Avg: '+ah+' hrs';}
    function updateSleepChart(){const logs=JSON.parse(localStorage.getItem('sleepLogs')||'[]'),days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],today=new Date();document.querySelectorAll('.sleep-bar').forEach((bar,i)=>{const d=new Date(today);d.setDate(d.getDate()-(6-i));const ds=d.toISOString().split('T')[0],log=logs.find(l=>l.date===ds);const hs=bar.querySelector('.sleep-hour'),ds2=bar.querySelector('.sleep-day');if(log){bar.style.height=Math.min((log.hours/10)*100,100)+'%';if(hs)hs.textContent=log.hours+'h'}else{bar.style.height='20%';if(hs)hs.textContent='--'}if(ds2)ds2.textContent=days[d.getDay()];});}
    $('sleepTime')?.addEventListener('change',updateSleepHoursDisplay);
    $('wakeTime')?.addEventListener('change',updateSleepHoursDisplay);
    $('saveSleepBtn')?.addEventListener('click',saveSleepLog);

    // Journal
    document.querySelectorAll('.mood-tag').forEach(tag=>tag.addEventListener('click',()=>{document.querySelectorAll('.mood-tag').forEach(t=>t.classList.remove('selected'));tag.classList.add('selected');state.journalTag=tag.dataset.tag;}));
    $('saveJournalBtn')?.addEventListener('click',()=>{const t=$('journalTitle')?.value.trim(),c=$('journalContent')?.value.trim();if(!t||!c){showToast('⚠️ Add title and content','error');return}const e=JSON.parse(localStorage.getItem('journalEntries')||'[]');e.unshift({date:new Date().toISOString().split('T')[0],title:t,content:c.substring(0,150),tag:state.journalTag||'reflection'});localStorage.setItem('journalEntries',JSON.stringify(e.slice(0,50)));saveToFirebase('journals', {
    title: t,
    content: c.substring(0, 150),
    tag: state.journalTag || 'reflection',
    date: new Date().toISOString().split('T')[0]
});showToast('✅ Saved!','success');$('journalTitle').value='';$('journalContent').value='';state.journalTag=null;renderJournalEntries();updateOverviewStats();});
    function renderJournalEntries(){const l=$('entriesList');if(!l)return;const e=JSON.parse(localStorage.getItem('journalEntries')||'[]'),tags={happy:'😊 Happy',grateful:'🙏 Grateful',anxious:'😰 Anxious',tired:'😴 Tired',motivated:'💪 Motivated',reflection:'📝 Reflection'};l.innerHTML=e.slice(0,5).map(e=>'<div class="entry-item"><div class="entry-header"><span class="entry-date">'+e.date+'</span><span class="entry-tag">'+(tags[e.tag]||'📝')+'</span></div><h4>'+e.title+'</h4><p>'+e.content+'</p></div>').join('')||'<p style="text-align:center;color:var(--neutral-400);">No entries yet.</p>';}

    
    // ============================================
// ADVANCED VOICE-GUIDED MEDITATION
// ============================================
let medInterval = null, medSeconds = 300, medTotal = 300, medActive = false;
let medPhase = 0, medPhaseTimeout = null;

const meditationScript = {
    phases: [
        { name: 'Settling In', duration: 30, prompts: [
            { at: 0, text: 'Find a comfortable position. Close your eyes gently.' },
            { at: 10, text: 'Let your hands rest comfortably in your lap.' },
            { at: 20, text: 'Take a deep breath in... and slowly release.' }
        ]},
        { name: 'Body Relaxation', duration: 45, prompts: [
            { at: 0, text: 'Bring your attention to your feet. Feel them relax.' },
            { at: 10, text: 'Move up to your legs. Release any tension.' },
            { at: 20, text: 'Relax your stomach and chest. Let them soften.' },
            { at: 30, text: 'Soften your shoulders. Let them drop away from your ears.' },
            { at: 40, text: 'Relax your jaw, your face, the space between your eyebrows.' }
        ]},
        { name: 'Breath Awareness', duration: 60, prompts: [
            { at: 0, text: 'Now bring your awareness to your natural breath.' },
            { at: 10, text: 'Notice the cool air entering your nose.' },
            { at: 20, text: 'Feel the warm air leaving your body.' },
            { at: 30, text: 'Don\'t change your breath. Just observe it.' },
            { at: 40, text: 'Your breath is your anchor to this present moment.' },
            { at: 50, text: 'If thoughts come, acknowledge them and return to your breath.' }
        ]},
        { name: 'Deep Breathing', duration: 60, prompts: [
            { at: 0, text: 'Now breathe in deeply for 4 counts. 1... 2... 3... 4...' },
            { at: 10, text: 'Hold gently. 1... 2... 3... 4...' },
            { at: 20, text: 'Release slowly. 1... 2... 3... 4... 5... 6...' },
            { at: 30, text: 'Again. Breathe in peace. 1... 2... 3... 4...' },
            { at: 40, text: 'Hold the calm. 1... 2... 3... 4...' },
            { at: 50, text: 'Let go of stress. Release... 1... 2... 3... 4... 5... 6...' }
        ]},
        { name: 'Visualization', duration: 45, prompts: [
            { at: 0, text: 'Imagine a warm, golden light above your head.' },
            { at: 10, text: 'This light slowly flows down through your body.' },
            { at: 20, text: 'It fills you with warmth, peace, and healing energy.' },
            { at: 30, text: 'This light dissolves any tension or worry.' },
            { at: 40, text: 'You are completely safe, completely at peace.' }
        ]},
        { name: 'Stillness', duration: 30, prompts: [
            { at: 0, text: 'Rest in this peaceful stillness.' },
            { at: 15, text: 'Simply be. Nothing to do. Nowhere to go.' }
        ]},
        { name: 'Returning', duration: 30, prompts: [
            { at: 0, text: 'Begin to bring your awareness back to the room.' },
            { at: 5, text: 'Wiggle your fingers and toes gently.' },
            { at: 10, text: 'Notice the surface beneath you.' },
            { at: 15, text: 'Notice any sounds around you.' },
            { at: 20, text: 'When you\'re ready, slowly open your eyes.' },
            { at: 25, text: 'Take this calm, peaceful feeling with you into your day.' }
        ]}
    ]
};

function setMeditation(minutes) {
    medTotal = minutes * 60;
    medSeconds = medTotal;
    medActive = false;
    medPhase = 0;
    clearInterval(medInterval);
    clearTimeout(medPhaseTimeout);
    
    document.querySelectorAll('.duration-btn').forEach(b => b.classList.remove('active'));
    const idx = minutes === 3 ? 0 : minutes === 5 ? 1 : minutes === 10 ? 2 : 3;
    const btns = document.querySelectorAll('.duration-btn');
    if (btns[idx]) btns[idx].classList.add('active');
    
    const d = $('medTimerDisplay'), s = $('medState');
    if (d) d.textContent = minutes + ':00';
    if (s) s.textContent = 'Ready';
    
    // Adjust phases based on duration
    if (minutes === 3) {
        meditationScript.phases = [
            { name: 'Settle', duration: 20, prompts: [{ at: 0, text: 'Close your eyes and breathe.' }] },
            { name: 'Breathe', duration: 90, prompts: [
                { at: 0, text: 'Breathe in calm... and release tension.' },
                { at: 45, text: 'Stay with your breath.' }
            ]},
            { name: 'Return', duration: 70, prompts: [
                { at: 0, text: 'Slowly return. Wiggle your fingers.' },
                { at: 30, text: 'Open your eyes when ready.' }
            ]}
        ];
    }
    
    resetMeditationUI();
}

function toggleMeditation() {
    if (medActive) { pauseMeditation(); return; }
    
    medActive = true;
    medPhase = 0;
    
    const s = $('medState'), c = $('meditationCircle'), b = $('medStartBtn');
    if (s) s.textContent = 'Beginning...';
    if (c) c.classList.add('active');
    if (b) b.textContent = '⏸ Pause';
    
    voiceSystem.say('Welcome to your guided meditation. Find a comfortable position and prepare to relax.');
    
    // Start countdown timer
    medInterval = setInterval(() => {
        if (!medActive) { clearInterval(medInterval); return; }
        if (medSeconds <= 0) { completeMeditation(); return; }
        medSeconds--;
        const m = Math.floor(medSeconds / 60), sec = medSeconds % 60;
        const d = $('medTimerDisplay');
        if (d) d.textContent = m + ':' + (sec < 10 ? '0' : '') + sec;
        updateMeditationCircle();
    }, 1000);
    
    // Start phase-based voice guidance
    runMeditationPhases();
}

function runMeditationPhases() {
    if (!medActive || medPhase >= meditationScript.phases.length) return;
    
    const phase = meditationScript.phases[medPhase];
    const s = $('medState');
    if (s) s.textContent = phase.name;
    
    // Schedule all prompts for this phase
    phase.prompts.forEach(prompt => {
        const delay = (medTotal - medSeconds + prompt.at) * 1000;
        setTimeout(() => {
            if (!medActive) return;
            voiceSystem.say(prompt.text);
        }, Math.max(0, delay - (medTotal - medSeconds) * 1000));
    });
    
    // Move to next phase after phase duration
    const remainingTime = (medTotal - medSeconds);
    const phaseDelay = Math.max(0, (phase.duration - remainingTime) * 1000);
    
    medPhaseTimeout = setTimeout(() => {
        medPhase++;
        if (medPhase < meditationScript.phases.length) {
            runMeditationPhases();
        }
    }, phaseDelay);
}

function updateMeditationCircle() {
    const c = $('meditationCircle');
    if (!c) return;
    const progress = (medTotal - medSeconds) / medTotal;
    c.style.background = `conic-gradient(var(--primary-400) ${progress * 360}deg, var(--primary-100) 0deg)`;
}

function pauseMeditation() {
    medActive = false;
    clearInterval(medInterval);
    clearTimeout(medPhaseTimeout);
    voiceSystem.stop();
    
    const s = $('medState'), c = $('meditationCircle'), b = $('medStartBtn');
    if (s) s.textContent = 'Paused';
    if (c) c.classList.remove('active');
    if (b) b.textContent = '▶ Resume';
}

function completeMeditation() {
    medActive = false;
    clearInterval(medInterval);
    clearTimeout(medPhaseTimeout);
    
    const d = $('medTimerDisplay'), s = $('medState'), c = $('meditationCircle'), b = $('medStartBtn');
    if (d) d.textContent = '0:00';
    if (s) s.textContent = 'Complete! 🎉';
    if (c) { c.classList.remove('active'); c.style.background = 'linear-gradient(135deg,var(--primary-100),var(--primary-200))'; }
    if (b) b.textContent = '▶ Start Again';
    
    voiceSystem.say('Beautiful. Take a moment to notice how calm and centered you feel. You can return to this peaceful state anytime. Namaste.');
    showToast('🧘 Meditation complete! You did wonderfully.', 'success');
    createCelebrationParticles();
}

function resetMeditationUI() {
    medActive = false;
    clearInterval(medInterval);
    clearTimeout(medPhaseTimeout);
    
    const d = $('medTimerDisplay'), s = $('medState'), c = $('meditationCircle'), b = $('medStartBtn');
    if (d) d.textContent = Math.floor(medTotal / 60) + ':00';
    if (s) s.textContent = 'Ready';
    if (c) { c.classList.remove('active'); c.style.background = 'linear-gradient(135deg,var(--primary-100),var(--primary-200))'; }
    if (b) b.textContent = '▶ Start';
}

function resetMeditation() {
    medSeconds = medTotal;
    medPhase = 0;
    resetMeditationUI();
    voiceSystem.stop();
}
    function resetMeditation(){medActive=false;clearInterval(medInterval);medSeconds=medTotal;const d=$('medTimerDisplay'),s=$('medState'),c=$('meditationCircle'),b=$('medStartBtn');if(d)d.textContent=Math.floor(medTotal/60)+':00';if(s)s.textContent='Ready';if(c)c.classList.remove('active');if(b)b.textContent='▶ Start';}
    function boostMood(type){const r=$('boostResult');const a={breathing:'🌬️ Take 5 deep breaths.',stretch:'🤸 Stretch!',music:'🎵 Happy music!',dance:'💃 Dance!',nature:'🌿 Nature time.',laugh:'😂 Laugh!'};if(r){r.textContent=a[type];r.style.display='block';}voiceSystem.say(a[type]);}
    function saveGratitude(){const g1=$('gratitude1')?.value?.trim()||'',g2=$('gratitude2')?.value?.trim()||'',g3=$('gratitude3')?.value?.trim()||'';if(!g1&&!g2&&!g3){showToast('⚠️ Write something','error');return}const e=JSON.parse(localStorage.getItem('gratitudeEntries')||'[]');e.unshift({date:new Date().toISOString().split('T')[0],items:[g1,g2,g3].filter(Boolean)});localStorage.setItem('gratitudeEntries',JSON.stringify(e.slice(0,30)));saveToFirebase('gratitude', {
    items: [g1, g2, g3].filter(Boolean),
    date: new Date().toISOString().split('T')[0]
});$('gratitude1').value='';$('gratitude2').value='';$('gratitude3').value='';showToast('🙏 Saved!','success');renderGratitudeHistory();}
    function renderGratitudeHistory(){const h=$('gratitudeHistory');if(!h)return;const e=JSON.parse(localStorage.getItem('gratitudeEntries')||'[]');if(!e.length){h.innerHTML='<p>No entries yet.</p>';return}h.innerHTML='<strong>Recent:</strong><br>'+e.slice(0,3).map(e=>'📅 '+e.date+': '+e.items.join(', ')).join('<br>');}
    const affList=['"I am capable."','"I choose kindness."','"I am enough."','"I release control."','"Peace begins with me."'];
    function newAffirmation(){const t=$('affirmationText');if(!t)return;let n=affList[Math.floor(Math.random()*affList.length)];while(n===t.textContent)n=affList[Math.floor(Math.random()*affList.length)];t.textContent=n;}
    function speakAffirmation(){const t=$('affirmationText');if(t)voiceSystem.say(t.textContent.replace(/"/g,''));}
    function playSound(type){document.querySelectorAll('.sound-btn').forEach(b=>b.classList.remove('active'));const btn=document.querySelector('.sound-btn[onclick*="'+type+'"]');if(btn)btn.classList.add('active');const n={rain:'🌧️ Rain',ocean:'🌊 Ocean',forest:'🌲 Forest',fire:'🔥 Fireplace'};showToast('🎧 '+n[type],'success');}

    window.setMeditation=setMeditation;window.toggleMeditation=toggleMeditation;window.resetMeditation=resetMeditation;
    window.boostMood=boostMood;window.saveGratitude=saveGratitude;window.newAffirmation=newAffirmation;
    window.speakAffirmation=speakAffirmation;window.playSound=playSound;

    // Crisis
    document.querySelectorAll('.crisis-option-card').forEach(c=>c.addEventListener('click',function(e){if(this.getAttribute('href'))return;e.preventDefault();showToast('🆘 Help available 24/7');}));

    // Logout
    $('logoutBtn')?.addEventListener('click',()=>logoutModal.classList.add('active'));
    $('cancelLogout')?.addEventListener('click',()=>logoutModal.classList.remove('active'));
    $('confirmLogout')?.addEventListener('click',()=>{voiceSystem.stop();localStorage.removeItem('isLoggedIn');localStorage.removeItem('loginTime');window.location.href='landingpage.html';});
    logoutModal?.addEventListener('click',(e)=>{if(e.target===logoutModal)logoutModal.classList.remove('active');});

    // User Info
    $('notificationBtn')?.addEventListener('click',()=>{showToast('🔔 Check in daily!');$('notificationDot')?.classList.remove('visible');});
    const userName=localStorage.getItem('userName')||'Student';
    if($('userName'))$('userName').textContent=userName;
    if($('userEmail'))$('userEmail').textContent=localStorage.getItem('userEmail')||'student@campus.edu';
    if($('greetingText')){const h=new Date().getHours();$('greetingText').textContent=(h<12?'Good Morning':h<17?'Good Afternoon':'Good Evening')+', '+userName.split(' ')[0];}
    if($('currentDate'))$('currentDate').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});

    function updateBreadcrumb(name){const bc=$('breadcrumbCurrent');if(bc)bc.textContent=name;}

    document.addEventListener('keydown',function(e){
        if(e.ctrlKey||e.metaKey){switch(e.key.toLowerCase()){case'm':e.preventDefault();navigateTo('mood-tracker');break;case'b':e.preventDefault();navigateTo('breathing');break;case's':e.preventDefault();navigateTo('sleep');break;case'j':e.preventDefault();navigateTo('journal');break;case'r':e.preventDefault();navigateTo('resources');break;case'h':e.preventDefault();navigateTo('crisis');break;case'k':e.preventDefault();$('shortcutsModal')?.classList.add('active');break;}}
        if(e.key==='?'&&!e.ctrlKey&&document.activeElement===document.body){e.preventDefault();$('shortcutsModal')?.classList.add('active');}
        if(e.key==='Escape')$('shortcutsModal')?.classList.remove('active');
    });

    var chatbot={init:function(){var btn=$('chatbotToggle'),win=$('chatbotWindow'),isOpen=false;if(!btn)return;btn.onclick=function(){if(isOpen){win.style.display='none';btn.style.display='flex';isOpen=false}else{win.style.display='flex';btn.style.display='none';isOpen=true}};var cb=$('closeChat');if(cb)cb.onclick=function(){win.style.display='none';btn.style.display='flex';isOpen=false};document.querySelectorAll('.suggestion-chip').forEach(function(c){c.onclick=function(){var m=this.getAttribute('data-message');if(m){addMsg('user',m);$('chatbotTyping').style.display='flex';fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:m,sessionId:'s'+Date.now()})}).then(function(r){return r.json()}).then(function(d){$('chatbotTyping').style.display='none';addMsg('bot',d.reply||'Hi!')}).catch(function(){$('chatbotTyping').style.display='none';addMsg('bot','Error')});$('chatbotSuggestions').style.display='none'}}});$('chatbotSendBtn').onclick=function(){var i=$('chatbotInput'),m=i.value.trim();if(!m)return;addMsg('user',m);$('chatbotTyping').style.display='flex';i.value='';fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:m,sessionId:'s'+Date.now()})}).then(function(r){return r.json()}).then(function(d){$('chatbotTyping').style.display='none';addMsg('bot',d.reply||'Hi!')}).catch(function(){$('chatbotTyping').style.display='none';addMsg('bot','Error')})};$('chatbotInput').onkeypress=function(e){if(e.key==='Enter')$('chatbotSendBtn').click()};function addMsg(t,text){var c=$('chatbotMessages'),d=document.createElement('div');d.className='chat-message '+t+'-message';d.innerHTML='<div class="message-avatar">'+(t==='bot'?'🧠':'👤')+'</div><div class="message-content">'+text.replace(/\n/g,'<br>')+'</div>';c.appendChild(d);c.scrollTop=c.scrollHeight}}};

// ============================================
// FULLY FUNCTIONAL RESOURCES
// ============================================

const phq9Questions = [
    'Little interest or pleasure in doing things?',
    'Feeling down, depressed, or hopeless?',
    'Trouble falling/staying asleep, or sleeping too much?',
    'Feeling tired or having little energy?',
    'Poor appetite or overeating?',
    'Feeling bad about yourself?',
    'Trouble concentrating?',
    'Moving or speaking slowly, or the opposite?',
    'Thoughts of hurting yourself?'
];

window.startPhq9 = function() {
    var card = document.getElementById('phq9-container');
    var html = '<div style="text-align:left;"><p style="font-weight:600;margin-bottom:0.5rem;font-size:0.85rem;">Over the last 2 weeks, how often:</p>';
    phq9Questions.forEach(function(q, i) {
        html += '<div style="margin-bottom:0.5rem;"><p style="font-size:0.8rem;margin-bottom:0.2rem;">' + (i+1) + '. ' + q + '</p>';
        html += '<select id="phq9-q' + i + '" style="width:100%;padding:0.4rem;border:1px solid #cbd5cc;border-radius:8px;font-size:0.8rem;">';
        html += '<option value="0">Not at all (0)</option><option value="1">Several days (1)</option><option value="2">Over half (2)</option><option value="3">Nearly every day (3)</option></select></div>';
    });
    html += '<button class="btn btn-primary btn-full" onclick="window.calcPhq9()" style="margin-top:0.5rem;">📊 Get Results</button></div>';
    card.innerHTML = html;
};

window.calcPhq9 = function() {
    var s = 0;
    for (var i = 0; i < 9; i++) { 
        var el = document.getElementById('phq9-q' + i); 
        if (el) s += parseInt(el.value); 
    }
    var sv = s <= 4 ? 'Minimal' : s <= 9 ? 'Mild' : s <= 14 ? 'Moderate' : s <= 19 ? 'Moderately Severe' : 'Severe';
    var color = s >= 15 ? '#fef2f2' : '#f0fdf4';
    var advice = s >= 15 ? '🆘 Please reach out to a professional or call 1166.' : s >= 10 ? '⚠️ Consider talking to a counselor.' : '✅ Keep taking care of yourself!';
    
    var resultDiv = document.getElementById('phq9-result');
    if (resultDiv) {
        resultDiv.innerHTML = '<div style="padding:0.75rem;background:' + color + ';border-radius:8px;"><strong>Score: ' + s + '/27 - ' + sv + '</strong><br>' + advice + '</div>';
        resultDiv.style.display = 'block';
    }
    showToast('📊 PHQ-9 Score: ' + s + '/27', s >= 15 ? 'error' : 'success');
};

window.startGad7 = function() {
    var qs = ['Nervous/anxious?', 'Cannot stop worrying?', 'Worrying too much?', 'Trouble relaxing?', 'Restless?', 'Irritable?', 'Afraid something awful will happen?'];
    var h = '<div style="text-align:left;"><p style="font-weight:600;font-size:0.85rem;">Over the last 2 weeks:</p>';
    qs.forEach(function(q, i) {
        h += '<div style="margin-bottom:0.4rem;"><p style="font-size:0.8rem;">' + q + '</p><select id="gad7-q' + i + '" style="width:100%;padding:0.4rem;border:1px solid #cbd5cc;border-radius:8px;font-size:0.8rem;"><option value="0">Not at all</option><option value="1">Several days</option><option value="2">Over half</option><option value="3">Nearly every day</option></select></div>';
    });
    h += '<button class="btn btn-primary btn-full" onclick="window.calcGad7()" style="margin-top:0.5rem;">📊 Get Result</button></div>';
    var r = document.getElementById('gad7-result'); r.innerHTML = h; r.style.display = 'block';
};

window.calcGad7 = function() {
    var s = 0;
    for (var i = 0; i < 7; i++) { var el = document.getElementById('gad7-q' + i); if (el) s += parseInt(el.value); }
    var r = document.getElementById('gad7-result');
    r.innerHTML = '<div style="padding:0.75rem;background:' + (s >= 10 ? '#fef2f2' : '#f0fdf4') + ';border-radius:8px;"><strong>Score: ' + s + '/21</strong><br>' + (s >= 15 ? '🆘 Seek professional support.' : s >= 10 ? '⚠️ Consider coping strategies.' : s >= 5 ? '⚠️ Mild - monitor yourself.' : '✅ Minimal anxiety.') + '</div>';
    showToast('📊 GAD-7 Score: ' + s + '/21', s >= 10 ? 'error' : 'success');
};

window.startGrounding = function() {
    var steps = [{ s: 'SEE', n: 5, i: '👀' }, { s: 'TOUCH', n: 4, i: '✋' }, { s: 'HEAR', n: 3, i: '👂' }, { s: 'SMELL', n: 2, i: '👃' }, { s: 'TASTE', n: 1, i: '👅' }];
    var o = document.getElementById('grounding-output');
    o.innerHTML = '<div style="text-align:left;padding:0.5rem;">' + steps.map(function(st) {
        return '<div style="padding:0.5rem;margin-bottom:0.3rem;background:#f0fdf4;border-radius:8px;border-left:3px solid #2d9d5f;"><span style="font-size:1.5rem;">' + st.i + '</span> <strong>' + st.s + '</strong>: Find <strong>' + st.n + '</strong> thing' + (st.n > 1 ? 's' : '') + ' you can ' + st.s.toLowerCase() + '.</div>';
    }).join('') + '</div>';
    o.style.display = 'block';
    showToast('🧘 Follow the 5-4-3-2-1 steps', 'success');
};

window.challengeThought = function() {
    var t = document.getElementById('negativeThought')?.value?.trim();
    if (!t) { showToast('⚠️ Enter a negative thought first', 'error'); return; }
    var questions = ['🤔 What evidence supports this thought?', '🔍 What evidence contradicts it?', '👥 What would I tell a friend?', '⏰ Will this matter in 1 year?', '🌈 What is a more balanced thought?'];
    var r = document.getElementById('thought-result');
    r.innerHTML = '<div style="text-align:left;padding:0.5rem;background:#fef9c3;border-radius:8px;border-left:3px solid #f59e0b;"><strong>Challenging:</strong> "' + t + '"<br><br>' + questions.map(function(q) { return '<p style="margin-bottom:0.3rem;font-size:0.85rem;">' + q + '</p>'; }).join('') + '<p style="margin-top:0.5rem;font-weight:600;color:#166534;">💡 Answer these honestly. You may find the thought is not entirely true.</p></div>';
    r.style.display = 'block';
    showToast('🧠 Thought challenged!', 'success');
};

window.startSleepHygiene = function() {
    var habits = ['I go to bed at consistent times', 'I avoid screens 30min before bed', 'My room is cool & dark', 'I avoid caffeine after 2 PM', 'I exercise regularly', 'I avoid heavy meals before bed', 'I have a relaxing bedtime routine'];
    var h = '<div style="text-align:left;">';
    habits.forEach(function(hb, i) {
        h += '<label style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0;cursor:pointer;font-size:0.83rem;border-bottom:1px solid #f1f5f3;"><input type="checkbox" id="sh-q' + i + '" style="width:auto;accent-color:#2d9d5f;">' + hb + '</label>';
    });
    h += '<button class="btn btn-primary btn-full" onclick="window.calcSleepHygiene()" style="margin-top:0.5rem;">📊 Check Score</button></div>';
    var r = document.getElementById('sleep-hygiene-result'); r.innerHTML = h; r.style.display = 'block';
};

window.calcSleepHygiene = function() {
    var s = 0;
    for (var i = 0; i < 7; i++) { if (document.getElementById('sh-q' + i)?.checked) s++; }
    var r = document.getElementById('sleep-hygiene-result');
    r.innerHTML = '<div style="padding:0.75rem;background:' + (s >= 5 ? '#f0fdf4' : s >= 3 ? '#fef9c3' : '#fef2f2') + ';border-radius:8px;"><strong>Score: ' + s + '/7</strong><br>' + (s >= 5 ? '✅ Great sleep habits!' : s >= 3 ? '⚠️ Room for improvement.' : '❌ Poor sleep hygiene.') + '</div>';
    showToast('😴 Sleep Score: ' + s + '/7', s >= 4 ? 'success' : 'error');
};

window.startSafetyPlan = function() {
    var o = document.getElementById('safety-plan-output');
    o.innerHTML = '<div style="text-align:left;padding:0.5rem;background:#fef2f2;border-radius:8px;border-left:3px solid #dc2626;"><p style="font-weight:700;color:#dc2626;">🆘 My Safety Plan</p><ol style="padding-left:1.2rem;font-size:0.85rem;line-height:1.8;"><li>Practice <strong>deep breathing</strong> for 5 minutes</li><li>Use <strong>5-4-3-2-1 grounding</strong></li><li>Call a <strong>trusted person</strong>: _______</li><li>Go to a <strong>safe place</strong>: _______</li><li>Call <strong>1166</strong> (Mental Health Helpline)</li></ol><p style="font-size:0.75rem;color:#dc2626;font-weight:600;margin-top:0.5rem;">You matter. You are not alone. 💙</p></div>';
    o.style.display = 'block';
    showToast('🆘 Safety plan created!', 'success');
};

// Save to Firebase
function saveToFirebase(collection, data) {
    try {
        const email = localStorage.getItem('userEmail') || 'anonymous';
        const uid = email.replace(/[^a-zA-Z0-9]/g, '_');
        db.collection(collection).add({
            userId: uid,
            email: email,
            ...data,
            timestamp: new Date().toISOString()
        });
        console.log('✅ Saved to Firebase:', collection);
    } catch(e) {
        console.log('Firebase save error:', e.message);
    }
}

// ============================================
// INIT
// ============================================
function init(){
    updateBreadcrumb('Overview');
    chatbot.init();
    voiceSystem.init();
    updateOverviewStats();
    renderMoodHistory();
    renderGratitudeHistory();
    renderJournalEntries();
    updateBreathStats();
    updateSleepStats();
    updateSleepChart();
    createParticles();
    navigateTo('overview');
    setTimeout(()=>$('notificationDot')?.classList.add('visible'),2000);
    console.log('🌿 Dashboard Ready');
}

init();
})();