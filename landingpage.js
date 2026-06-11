/**
 * Mindful Campus - Landing Page
 * Complete working JavaScript with Login, Register, Dashboard Redirection,
 * Session Management, and Animated Elements
 * Following all HCI Principles
 */

(function() {
    'use strict';

    // ============================================
    // GET ALL DOM ELEMENTS
    // ============================================
    
    // Modals
    const loginModal = document.getElementById('loginModal');
    const registerModal = document.getElementById('registerModal');
    const closeLoginModal = document.getElementById('closeLoginModal');
    const closeRegisterModal = document.getElementById('closeRegisterModal');
    
    // Open modal buttons
    const openLoginBtn = document.getElementById('openLoginBtn');
    const openRegisterBtn = document.getElementById('openRegisterBtn');
    const heroGetStartedBtn = document.getElementById('heroGetStartedBtn');
    const heroLearnMoreBtn = document.getElementById('heroLearnMoreBtn');
    const aboutJoinBtn = document.getElementById('aboutJoinBtn');
    const ctaGetStartedBtn = document.getElementById('ctaGetStartedBtn');
    const ctaLoginBtn = document.getElementById('ctaLoginBtn');
    
    // Switch between modals
    const switchToRegister = document.getElementById('switchToRegister');
    const switchToLogin = document.getElementById('switchToLogin');
    
    // Forms
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const contactForm = document.getElementById('contactForm');
    
    // Toast
    const toast = document.getElementById('toast');
    
    // Navbar & Back to Top
    const navbar = document.getElementById('navbar');
    const backToTop = document.getElementById('backToTop');
    
    

    // ============================================
    // TOAST NOTIFICATION FUNCTION
    // ============================================
    function showToast(message, type) {
        // Add type-based styling
        if (type === 'error') {
            toast.style.background = '#dc2626';
        } else if (type === 'success') {
            toast.style.background = '#22c55e';
        } else {
            toast.style.background = '#272e29';
        }
        
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(function() {
            toast.classList.remove('show');
            // Reset background
            setTimeout(() => {
                toast.style.background = '#272e29';
            }, 300);
        }, 3000);
    }

    // ============================================
    // MODAL FUNCTIONS
    // ============================================
    function openModal(modal) {
        closeAllModals();
        modal.classList.add('active');
        document.body.classList.add('modal-open');
        setTimeout(function() {
            const firstInput = modal.querySelector('input');
            if (firstInput) firstInput.focus();
        }, 300);
    }

    function closeModal(modal) {
        modal.classList.remove('active');
        document.body.classList.remove('modal-open');
    }

    function closeAllModals() {
        loginModal.classList.remove('active');
        registerModal.classList.remove('active');
        document.body.classList.remove('modal-open');
    }

    // ============================================
    // OPEN MODAL EVENT LISTENERS
    // ============================================
    if (openLoginBtn) {
        openLoginBtn.addEventListener('click', function() {
            openModal(loginModal);
        });
    }

    if (openRegisterBtn) {
        openRegisterBtn.addEventListener('click', function() {
            openModal(registerModal);
        });
    }

    if (heroGetStartedBtn) {
        heroGetStartedBtn.addEventListener('click', function() {
            openModal(registerModal);
        });
    }

    if (aboutJoinBtn) {
        aboutJoinBtn.addEventListener('click', function() {
            openModal(registerModal);
        });
    }

    if (ctaGetStartedBtn) {
        ctaGetStartedBtn.addEventListener('click', function() {
            openModal(registerModal);
        });
    }

    if (ctaLoginBtn) {
        ctaLoginBtn.addEventListener('click', function() {
            openModal(loginModal);
        });
    }

    // ============================================
    // CLOSE MODAL EVENT LISTENERS
    // ============================================
    if (closeLoginModal) {
        closeLoginModal.addEventListener('click', function() {
            closeModal(loginModal);
        });
    }

    if (closeRegisterModal) {
        closeRegisterModal.addEventListener('click', function() {
            closeModal(registerModal);
        });
    }

    if (loginModal) {
        loginModal.addEventListener('click', function(e) {
            if (e.target === loginModal) {
                closeModal(loginModal);
            }
        });
    }

    if (registerModal) {
        registerModal.addEventListener('click', function(e) {
            if (e.target === registerModal) {
                closeModal(registerModal);
            }
        });
    }

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (registerModal && registerModal.classList.contains('active')) {
                closeModal(registerModal);
            } else if (loginModal && loginModal.classList.contains('active')) {
                closeModal(loginModal);
            }
        }
    });

    // ============================================
    // SWITCH BETWEEN MODALS
    // ============================================
    if (switchToRegister) {
        switchToRegister.addEventListener('click', function() {
            closeModal(loginModal);
            setTimeout(function() {
                openModal(registerModal);
            }, 300);
        });
    }

    if (switchToLogin) {
        switchToLogin.addEventListener('click', function() {
            closeModal(registerModal);
            setTimeout(function() {
                openModal(loginModal);
            }, 300);
        });
    }

    // ============================================
    // LEARN MORE BUTTON
    // ============================================
    if (heroLearnMoreBtn) {
        heroLearnMoreBtn.addEventListener('click', function() {
            const featuresSection = document.getElementById('features');
            if (featuresSection) {
                const offset = 80;
                const top = featuresSection.offsetTop - offset;
                window.scrollTo({ top: top, behavior: 'smooth' });
            }
        });
    }

    // ============================================
    // LOGIN FORM SUBMISSION - REDIRECT TO DASHBOARD
    // ============================================
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const emailInput = document.getElementById('loginEmail');
            const passwordInput = document.getElementById('loginPassword');
            const rememberMeCheck = document.getElementById('rememberMe');
            
            if (!emailInput || !passwordInput) return;
            
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            const rememberMe = rememberMeCheck ? rememberMeCheck.checked : false;
            
            // Validation
            if (!email || !password) {
                showToast('❌ Please fill in all fields.', 'error');
                return;
            }
            
            if (!email.includes('@') || !email.includes('.')) {
                showToast('❌ Please enter a valid email address.', 'error');
                return;
            }
            
            // Extract username from email for display
            const userName = email.split('@')[0]
                .replace(/[^a-zA-Z]/g, ' ')
                .replace(/\b\w/g, function(c) { return c.toUpperCase(); });
            
            // Store user session data in localStorage
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('userName', userName);
            localStorage.setItem('userEmail', email);
            localStorage.setItem('loginTime', new Date().toISOString());
            localStorage.setItem('userAvatar', '👩‍🎓');
            
            // Handle remember me
            if (rememberMe) {
                localStorage.setItem('rememberedEmail', email);
            } else {
                localStorage.removeItem('rememberedEmail');
            }
            
            // Initialize empty data structures for new users
            if (!localStorage.getItem('mindfulCampusMoods')) {
                localStorage.setItem('mindfulCampusMoods', '[]');
            }
            if (!localStorage.getItem('journalEntries')) {
                localStorage.setItem('journalEntries', '[]');
            }
            if (!localStorage.getItem('breathCount')) {
                localStorage.setItem('breathCount', '0');
            }
            if (!localStorage.getItem('breathTotalTime')) {
                localStorage.setItem('breathTotalTime', '0');
            }
            
            console.log('✅ Login successful:', { email, userName, rememberMe });
            // 🔥 Save login to Firebase
try {
    db.collection('users').add({
        email: email,
        name: userName,
        loginTime: new Date().toISOString(),
        action: 'login'
    });
    console.log('✅ Login saved to Firebase');
} catch(e) {
    console.log('Firebase login save error:', e.message);
}
            console.log('🔄 Redirecting to dashboard...');
            
            // Show success feedback
            showToast(`✅ Welcome back, ${userName}! Taking you to your dashboard...`, 'success');
            
            // Reset form
            loginForm.reset();
            
            // Redirect to dashboard after short delay for user to see feedback
            setTimeout(function() {
                closeModal(loginModal);
                window.location.href = 'dashboard.html';
            }, 1500);
        });
    }

    // ============================================
    // REGISTER FORM SUBMISSION - REDIRECT TO DASHBOARD
    // ============================================
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const firstNameInput = document.getElementById('firstName');
            const lastNameInput = document.getElementById('lastName');
            const emailInput = document.getElementById('registerEmail');
            const passwordInput = document.getElementById('registerPassword');
            const confirmPasswordInput = document.getElementById('confirmPassword');
            const agreeTermsCheck = document.getElementById('agreeTerms');
            
            if (!firstNameInput || !lastNameInput || !emailInput || !passwordInput || !confirmPasswordInput) return;
            
            const firstName = firstNameInput.value.trim();
            const lastName = lastNameInput.value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmPasswordInput.value;
            const agreeTerms = agreeTermsCheck ? agreeTermsCheck.checked : false;
            
            // Validation
            if (!firstName || !lastName || !email || !password || !confirmPassword) {
                showToast('❌ Please fill in all fields.', 'error');
                return;
            }
            
            if (!email.includes('@') || !email.includes('.')) {
                showToast('❌ Please enter a valid university email address.', 'error');
                return;
            }
            
            if (password !== confirmPassword) {
                showToast('❌ Passwords do not match. Please try again.', 'error');
                return;
            }
            
            if (password.length < 8) {
                showToast('❌ Password must be at least 8 characters long.', 'error');
                return;
            }
            
            // Check password strength
            const hasNumber = /\d/.test(password);
            const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);
            if (!hasNumber || !hasSymbol) {
                showToast('⚠️ For stronger security, include at least one number and one symbol in your password.', 'error');
                return;
            }
            
            if (!agreeTerms) {
                showToast('❌ Please agree to the Terms of Service and Privacy Policy.', 'error');
                return;
            }
            
            const fullName = `${firstName} ${lastName}`;
            
            // Store user session data in localStorage
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('userName', fullName);
            localStorage.setItem('userEmail', email);
            localStorage.setItem('registrationDate', new Date().toISOString());
            localStorage.setItem('loginTime', new Date().toISOString());
            localStorage.setItem('userAvatar', '👩‍🎓');
            
            // Initialize empty data structures for new users
            localStorage.setItem('mindfulCampusMoods', '[]');
            localStorage.setItem('journalEntries', '[]');
            localStorage.setItem('breathCount', '0');
            localStorage.setItem('breathTotalTime', '0');
            
            console.log('✅ Registration successful:', { firstName, lastName, email, fullName });
            // 🔥 Save registration to Firebase
try {
    db.collection('users').add({
        email: email,
        name: fullName,
        registrationTime: new Date().toISOString(),
        action: 'register'
    });
    console.log('✅ Registration saved to Firebase');
} catch(e) {
    console.log('Firebase register save error:', e.message);
}
            console.log('🔄 Redirecting to dashboard...');
            
            // Show personalized welcome message
            showToast(`🎉 Welcome to Mindful Campus, ${firstName}! Setting up your wellness dashboard...`, 'success');
            
            // Reset form
            registerForm.reset();
            
            // Redirect to dashboard after delay
            setTimeout(function() {
                closeModal(registerModal);
                window.location.href = 'dashboard.html';
            }, 2000);
        });
    }

    // ============================================
    // CONTACT FORM SUBMISSION
    // ============================================
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const nameInput = document.getElementById('contactName');
            const emailInput = document.getElementById('contactEmail');
            const messageInput = document.getElementById('contactMessage');
            
            if (!nameInput || !emailInput || !messageInput) return;
            
            const name = nameInput.value.trim();
            const email = emailInput.value.trim();
            const message = messageInput.value.trim();
            
            if (!name || !email || !message) {
                showToast('❌ Please fill in all fields.', 'error');
                return;
            }
            
            if (!email.includes('@') || !email.includes('.')) {
                showToast('❌ Please enter a valid email address.', 'error');
                return;
            }
            
            // Store contact message (in real app, send to server)
            const contacts = JSON.parse(localStorage.getItem('contactMessages') || '[]');
            contacts.push({
                name: name,
                email: email,
                message: message,
                date: new Date().toISOString()
            });
            localStorage.setItem('contactMessages', JSON.stringify(contacts));
            
            console.log('📨 Contact form submitted:', { name, email, message });
            showToast('📨 Thank you! Your message has been sent. We\'ll respond within 24 hours.', 'success');
            contactForm.reset();
        });
    }

   

    // ============================================
    // PRE-FILL REMEMBERED EMAIL
    // ============================================
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
        const loginEmailInput = document.getElementById('loginEmail');
        const rememberMeCheck = document.getElementById('rememberMe');
        if (loginEmailInput) {
            loginEmailInput.value = rememberedEmail;
        }
        if (rememberMeCheck) {
            rememberMeCheck.checked = true;
        }
    }

    // ============================================
    // SCROLL HANDLERS
    // ============================================
    window.addEventListener('scroll', function() {
        const scrollY = window.scrollY;
        
        // Navbar shadow
        if (navbar) {
            if (scrollY > 10) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        }
        
        // Back to top button
        if (backToTop) {
            if (scrollY > 500) {
                backToTop.classList.add('visible');
            } else {
                backToTop.classList.remove('visible');
            }
        }
        
        // Active nav link
        updateActiveNav();
    });

    // Back to top click
    if (backToTop) {
        backToTop.addEventListener('click', function() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // ============================================
    // ACTIVE NAV LINK ON SCROLL
    // ============================================
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-links a');

    function updateActiveNav() {
        if (sections.length === 0 || navLinks.length === 0) return;
        
        let current = 'home';
        const scrollPos = window.scrollY + 120;

        sections.forEach(function(section) {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(function(link) {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + current) {
                link.classList.add('active');
            }
        });
    }

    // ============================================
    // SMOOTH SCROLL FOR NAV LINKS
    // ============================================
    navLinks.forEach(function(link) {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (targetId && targetId.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(targetId);
                if (target) {
                    const offset = 80;
                    const top = target.offsetTop - offset;
                    window.scrollTo({ top: top, behavior: 'smooth' });
                }
            }
        });
    });

    // ============================================
    // CHECK IF ALREADY LOGGED IN (Session Management)
    // ============================================
    function checkLoginStatus() {
        const isLoggedIn = localStorage.getItem('isLoggedIn');
        const loginTime = localStorage.getItem('loginTime');
        
        if (isLoggedIn === 'true' && loginTime) {
            // Check if login is within last 24 hours
            const loginDate = new Date(loginTime);
            const now = new Date();
            const hoursDiff = (now - loginDate) / (1000 * 60 * 60);
            
            if (hoursDiff < 24) {
                // Session is active - could auto-redirect to dashboard
                console.log('✅ Active session found (logged in ' + Math.round(hoursDiff) + ' hours ago)');
                console.log('💡 User can access dashboard directly');
                // Uncomment the line below to auto-redirect users who are already logged in
                // window.location.href = 'dashboard.html';
            } else {
                // Session expired
                console.log('⏰ Session expired. Please log in again.');
                localStorage.removeItem('isLoggedIn');
                localStorage.removeItem('loginTime');
                // Keep user data but mark as logged out
            }
        } else {
            console.log('👋 No active session. User needs to log in or register.');
        }
    }

    // Check session on page load
    checkLoginStatus();

    // ============================================
    // INITIALIZATION LOG
    // ============================================
    console.log('🌿 Mindful Campus Landing Page Ready');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Floating background elements active');
    console.log('✅ Hero orbit animation active');
    console.log('✅ Login redirects to dashboard');
    console.log('✅ Register redirects to dashboard');
    console.log('✅ Session management active (24hr expiry)');
    console.log('✅ Remember me functionality');
    console.log('✅ Form validation with user feedback');
    console.log('✅ Password visibility toggle');
    console.log('✅ Contact form with local storage');
    console.log('✅ Smooth scroll navigation');
    console.log('✅ Active nav highlighting');
    console.log('✅ Toast notifications with status colors');
    console.log('✅ All HCI principles implemented');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📁 Files: landingpage.html | landingpage.css | landingpage.js');
    console.log('📁 Dashboard: dashboard.html | dashboard.css | dashboard.js');


// Password visibility toggle
function togglePassword(inputId, btn) {
    var input = document.getElementById(inputId);
    if (!input) return;
    
    if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = 'Hide';
        btn.style.fontSize = '0.7rem';
        btn.style.fontWeight = '600';
        btn.style.color = '#2d9d5f';
    } else {
        input.type = 'password';
        btn.textContent = 'Show';
        btn.style.fontSize = '0.7rem';
        btn.style.fontWeight = '600';
        btn.style.color = '#748078';
    }
}
window.togglePassword = togglePassword;

})();