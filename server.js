const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Free therapeutic responses (no API needed!)
const responses = {
  stress: [
    "I understand exam stress can feel overwhelming. Let's break this down. 🧘 Try the Box Breathing technique in the Breathe section - inhale 4s, hold 4s, exhale 4s, hold 4s. Repeat 3 times. How do you feel after?",
    "Academic pressure is real. 💚 Here's what helps: study in 25-minute chunks, take breaks, and practice the 4-7-8 breathing technique before exams. Would you like to try a quick exercise right now?",
    "Stress is your body's alarm system. 🌿 Let's calm it together. Close your eyes, take a deep breath, and count to 4. You're safe. You're capable. What's one small thing you can do right now to feel better?"
  ],
  down: [
    "I'm sorry you're feeling this way. 💙 You are not alone. Many students go through this. Please remember: this feeling won't last forever. Have you tried writing in the Journal section? Sometimes putting thoughts on paper helps.",
    "Thank you for trusting me with this. 🫂 Feeling down is more common than you think. Small steps help: take a short walk, call a friend, or try the grounding exercise in Crisis Support. Would any of these help?"
  ],
  sleep: [
    "Sleep troubles are tough. 😴 Try the 4-7-8 breathing technique in the Breathe section - it's clinically proven to help with sleep. Also: no screens 30 min before bed, and write down worries in the Journal before sleeping.",
    "Can't sleep? Your mind might be too active. 🧠 Progressive muscle relaxation helps: tense each muscle group for 5 seconds, then release. Start from toes up to head. The Breathe section has guided exercises too."
  ],
  hello: [
    "Hi there! 👋 I'm Mindful Buddy, your wellness companion. How are you feeling today? You can talk to me about stress, anxiety, sleep, or anything on your mind.",
    "Hello! 💚 Thanks for reaching out. Taking care of your mental health is important. How can I support you today?"
  ],
  default: [
    "I hear you. 💚 Sometimes just talking helps. The Journal section is great for organizing thoughts, and the Mood Tracker helps spot patterns. What would be most helpful right now?",
    "Thank you for sharing. 🌿 Remember: you're doing great just by reaching out. Try the breathing exercises - they're proven to reduce stress in just a few minutes. Would you like guidance?",
    "I'm here for you. 🧘 Taking small steps matters. Check out the Resources section for helpful articles, or try a quick breathing exercise now. What feels manageable right now?"
  ]
};

// Crisis detection
const crisisKeywords = ['suicide', 'kill myself', 'end my life', 'self-harm', 'hurt myself', 'die', 'not worth living'];

app.post('/api/chat', (req, res) => {
  const { message, sessionId } = req.body;
  const msg = (message || '').toLowerCase();
  
  let reply;
  
  // Crisis check first
  if (crisisKeywords.some(word => msg.includes(word))) {
    reply = "🚨 IMPORTANT: If you're thinking about suicide, please call 988 (Suicide & Crisis Lifeline) or text HOME to 741741 RIGHT NOW. You are not alone, and people care about you. These services are free, confidential, and available 24/7. 💙 Please reach out - you matter.";
  }
  // Match keywords
  else if (msg.includes('stress') || msg.includes('exam') || msg.includes('overwhelm')) {
    reply = responses.stress[Math.floor(Math.random() * responses.stress.length)];
  }
  else if (msg.includes('down') || msg.includes('sad') || msg.includes('depress') || msg.includes('hopeless')) {
    reply = responses.down[Math.floor(Math.random() * responses.down.length)];
  }
  else if (msg.includes('sleep') || msg.includes('tired') || msg.includes('insomnia')) {
    reply = responses.sleep[Math.floor(Math.random() * responses.sleep.length)];
  }
  else if (msg.includes('hi') || msg.includes('hello') || msg.includes('hey')) {
    reply = responses.hello[Math.floor(Math.random() * responses.hello.length)];
  }
  else {
    reply = responses.default[Math.floor(Math.random() * responses.default.length)];
  }
  
  // Simulate typing delay for realism
  setTimeout(() => {
    res.json({ reply, sessionId });
  }, 1000);
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', model: 'therapeutic-smart' });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'landingpage.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'dashboard.html')));

// Resources API
app.get('/api/resources', (req, res) => {
    res.json({
        resources: [
            { title: 'Mindfulness Meditation', type: 'video', url: 'https://www.youtube.com/watch?v=inpok4MKVLM', category: 'meditation' },
            { title: 'Sleep Hygiene Guide', type: 'article', url: 'https://www.sleepfoundation.org/sleep-hygiene', category: 'sleep' },
            { title: 'Study-Life Balance', type: 'article', url: 'https://www.verywellmind.com/how-to-balance-school-and-life-3144796', category: 'balance' },
            { title: '7 Cups Free Support', type: 'service', url: 'https://www.7cups.com', category: 'support' },
            { title: 'Nutrition & Mood', type: 'article', url: 'https://www.healthline.com/nutrition/mood-food', category: 'nutrition' },
            { title: 'Exercise for Anxiety', type: 'video', url: 'https://www.youtube.com/watch?v=byL1V8VLLy0', category: 'exercise' }
        ]
    });
});

app.listen(PORT, () => {
  console.log('Mindful Campus Server Running');
  console.log('http://localhost:' + PORT);
  console.log('Therapeutic Chatbot Ready');
});