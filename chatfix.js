// Attach chatbot functionality directly
(function() {
    var btn = document.getElementById('chatbotToggle');
    var win = document.getElementById('chatbotWindow');
    var closeBtn = document.getElementById('closeChat');
    var sendBtn = document.getElementById('chatbotSendBtn');
    var input = document.getElementById('chatbotInput');
    var messages = document.getElementById('chatbotMessages');
    var typing = document.getElementById('chatbotTyping');
    var isOpen = false;

    if (!btn) { console.error('Button not found'); return; }

    // OPEN/CLOSE
    btn.onclick = function() {
        if (isOpen) {
            win.style.display = 'none';
            btn.style.display = 'flex';
            isOpen = false;
        } else {
            win.style.display = 'flex';
            btn.style.display = 'none';
            isOpen = true;
            input.focus();
        }
    };

    if (closeBtn) closeBtn.onclick = function() { win.style.display = 'none'; btn.style.display = 'flex'; isOpen = false; };

    // SEND MESSAGE
    function sendMsg() {
        var msg = input.value.trim();
        if (!msg) return;
        
        var d = document.createElement('div');
        d.className = 'chat-message user-message';
        d.innerHTML = '<div class="message-avatar">👤</div><div class="message-content">' + msg + '</div>';
        messages.appendChild(d);
        messages.scrollTop = messages.scrollHeight;
        
        typing.style.display = 'flex';
        input.value = '';
        
        fetch('/api/chat', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({message:msg, sessionId:'s'+Date.now()}) })
        .then(r => r.json())
        .then(data => {
            typing.style.display = 'none';
            var b = document.createElement('div');
            b.className = 'chat-message bot-message';
            b.innerHTML = '<div class="message-avatar">🧠</div><div class="message-content">' + (data.reply||'Hi!').replace(/\n/g,'<br>') + '</div>';
            messages.appendChild(b);
            messages.scrollTop = messages.scrollHeight;
        })
        .catch(() => { typing.style.display = 'none'; });
    }

    sendBtn.onclick = sendMsg;
    input.onkeypress = function(e) { if (e.key==='Enter') sendMsg(); };

    // SUGGESTIONS
    var chips = document.querySelectorAll('.suggestion-chip');
    for (var i=0; i<chips.length; i++) {
        chips[i].onclick = function() {
            var msg = this.getAttribute('data-message');
            if (msg) {
                input.value = msg;
                sendMsg();
                document.getElementById('chatbotSuggestions').style.display = 'none';
            }
        };
    }

    console.log('✅ Chatbot ready');
})();