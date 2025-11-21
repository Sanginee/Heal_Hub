// Shared interactive behaviors for HealHub pages
(function(){
  // Utility: safe query
  const $ = (sel, el=document)=> el.querySelector(sel);
  const $$ = (sel, el=document)=> Array.from(el.querySelectorAll(sel));

  // 1) Mobile menu: inject hamburger and slide-over that clones any top nav links
  function initMobileMenu(){
    const header = document.querySelector('header') || document.querySelector('div[role="banner"]') || document.querySelector('div.flex.items-center');
    if(!header) return;
    if(header.querySelector('.hh-mobile-toggle')) return;

    const btn = document.createElement('button');
    btn.className = 'hh-mobile-toggle p-2 rounded-md mr-2 md:hidden';
    btn.setAttribute('aria-expanded','false');
    btn.innerHTML = '<span class="material-symbols-outlined">menu</span>';
    // insert at start of header
    header.insertBefore(btn, header.firstChild);

    const overlay = document.createElement('div');
    overlay.className = 'hh-mobile-overlay fixed inset-0 z-40 hidden';
    overlay.style.cssText = 'background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);';
    const panel = document.createElement('nav');
    panel.className = 'hh-mobile-panel fixed right-0 top-0 h-full w-72 bg-white dark:bg-[#0f0f13] p-4 shadow-lg overflow-auto';
    panel.innerHTML = '<button class="hh-close p-2 rounded-md mb-4"><span class="material-symbols-outlined">close</span></button>';
    // clone any nav links
    const nav = document.querySelector('nav');
    if(nav){
      const clone = nav.cloneNode(true);
      clone.classList.remove('hidden');
      clone.classList.remove('md:flex');
      panel.appendChild(clone);
    } else {
      panel.insertAdjacentHTML('beforeend','<ul class="flex flex-col gap-3"><li><a href="home.html">Home</a></li><li><a href="sos.html">SOS</a></li><li><a href="user.html">Profile</a></li></ul>');
    }
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    function open(){ overlay.classList.remove('hidden'); btn.setAttribute('aria-expanded','true'); document.body.style.overflow='hidden'; }
    function close(){ overlay.classList.add('hidden'); btn.setAttribute('aria-expanded','false'); document.body.style.overflow='auto'; }
    btn.addEventListener('click', open);
    overlay.querySelector('.hh-close')?.addEventListener('click', close);
    overlay.addEventListener('click', (e)=>{ if(e.target===overlay) close(); });
  }

  // 2) Ripple / click feedback for gradient buttons
  function initButtonFeedback(){
    $$('button').forEach(btn=>{
      // ensure container for ripple
      btn.classList.add('ripple-container');
      // quick scale feedback
      btn.addEventListener('click', (e)=>{
        btn.animate([{ transform: 'scale(0.98)' },{ transform: 'scale(1)' }], { duration: 120 });
      });
      // keyboard activation: create centered ripple
      btn.addEventListener('keydown', (ev)=>{
        if(ev.key === 'Enter' || ev.key === ' '){ createRipple(btn); }
      });
      // pointer ripple on click
      btn.addEventListener('pointerdown', (ev)=>{ createRipple(btn, ev); });
    });
  }

  // create ripple element inside a container (btn). If event provided, position at event coords; otherwise center.
  function createRipple(btn, ev){
    try{
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      // dark ripple variant for light backgrounds (try to detect)
      const bg = window.getComputedStyle(btn).backgroundColor || '';
      if(/rgb\(255,\s*255,\s*255\)|rgba\(255,\s*255,\s*255/i.test(bg) || /transparent/i.test(bg)){
        ripple.classList.add('ripple--dark');
      }
      const size = Math.max(rect.width, rect.height) * 2;
      ripple.style.width = ripple.style.height = size + 'px';
      if(ev && ev.clientX){
        const x = ev.clientX - rect.left - size/2;
        const y = ev.clientY - rect.top - size/2;
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
      } else {
        ripple.style.left = (rect.width/2 - size/2) + 'px';
        ripple.style.top = (rect.height/2 - size/2) + 'px';
      }
      btn.appendChild(ripple);
      // remove after animation
      setTimeout(()=>{ ripple.remove(); }, 700);
    }catch(e){ /* fail silently */ }
  }

  // 3) Smooth anchor scrolling
  function initSmoothScroll(){
    $$('a[href^="#"]').forEach(a=>{
      a.addEventListener('click', (e)=>{
        e.preventDefault();
        const id = a.getAttribute('href').slice(1);
        const target = document.getElementById(id);
        if(target) target.scrollIntoView({behavior:'smooth', block:'start'});
      });
    });
  }

  // 4) Horizontal scroll helpers: keyboard arrows and show overflow indicator
  function initHorizontalScrollables(){
    $$('[overflow-x-auto], .overflow-x-auto, .flex.space-x-4').forEach(el=>{
      el.tabIndex = 0;
      el.addEventListener('keydown', (e)=>{
        if(e.key === 'ArrowRight') el.scrollBy({left: 200, behavior:'smooth'});
        if(e.key === 'ArrowLeft') el.scrollBy({left: -200, behavior:'smooth'});
      });
    });
  }

  // 5) Clipboard helpers: buttons with data-copy copy nearby text
  function initClipboard(){
    $$('button[data-copy]').forEach(btn=>{
      btn.addEventListener('click', async ()=>{
        const sel = btn.getAttribute('data-copy') || btn.closest('.card')?.innerText || '';
        try{ await navigator.clipboard.writeText(sel); btn.innerText='Copied'; setTimeout(()=> btn.innerText='Copy',1200);}catch(e){ alert('Copy failed'); }
      });
    });
  }

  // 6) Generic action wiring for call/sms buttons using attributes
  function initActionButtons(){
    $$('button[data-tel], a[data-tel]').forEach(el=>{
      el.addEventListener('click', ()=>{ const num = el.getAttribute('data-tel'); window.location.href = 'tel:'+num; });
    });
    $$('button[data-sms], a[data-sms]').forEach(el=>{
      el.addEventListener('click', ()=>{ const num = el.getAttribute('data-sms'); window.location.href = 'sms:'+num; });
    });
  }

  /* --- Logout handling (site-wide) --- */
  function initLogoutButtons(){
    const els = Array.from(document.querySelectorAll('[data-logout], .hh-logout, #logoutBtn'));
    if(!els.length) return;
    els.forEach(el=>{
      el.addEventListener('click', (e)=>{
        e.preventDefault();
        try{ localStorage.removeItem('hh_session'); }catch(e){}
        showToast('Logged out');
        setTimeout(()=>{ window.location.href = 'login.html'; }, 700);
      });
      // keyboard accessibility
      el.addEventListener('keydown', (ev)=>{ if(ev.key==='Enter' || ev.key===' ') el.click(); });
    });
  }

  /* --- Auth helper: require auth to navigate --- */
  function requireAuthNavigate(href){
    const session = load('hh_session', null);
    if(session && session.email){ window.location.href = href; return; }
    try{ localStorage.setItem('hh_next', href); }catch(e){}
    window.location.href = 'login.html';
  }

  // 7) Back to top button
  function initBackToTop(){
    const btn = document.createElement('button');
    btn.className = 'hh-back-to-top fixed right-4 bottom-24 z-50 p-3 rounded-full bg-primary text-white hidden';
    btn.innerHTML = '<span class="material-symbols-outlined">arrow_upward</span>';
    document.body.appendChild(btn);
    window.addEventListener('scroll', ()=>{ if(window.scrollY>400) btn.classList.remove('hidden'); else btn.classList.add('hidden'); });
    btn.addEventListener('click', ()=> window.scrollTo({top:0, behavior:'smooth'}));
  }

  /* --- Toast helper (shared) --- */
  function showToast(text, ms=1400){
    const t = document.createElement('div');
    t.className = 'hh-toast';
    t.textContent = text;
    Object.assign(t.style,{position:'fixed',left:'50%',transform:'translateX(-50%)',bottom:'110px',padding:'10px 16px',borderRadius:'12px',background:'linear-gradient(90deg, #6b4bff, #9c7bff)',color:'#fff',boxShadow:'0 12px 36px rgba(0,0,0,0.45)',zIndex:99999,opacity:1,transition:'opacity 300ms'});
    document.body.appendChild(t);
    setTimeout(()=> t.style.opacity='0', ms);
    setTimeout(()=> t.remove(), ms+300);
  }

  /* --- Persistence helpers --- */
  function save(key, value){ try{ localStorage.setItem(key, JSON.stringify(value)); }catch(e){} }
  function load(key, fallback){ try{ const v = localStorage.getItem(key); return v? JSON.parse(v): fallback; }catch(e){ return fallback; } }

  /* --- Page: Prescriptions interactions --- */
  function initPrescriptionInteractions(){
    const btns = Array.from(document.querySelectorAll('button')).filter(b=>/refill|request refill|request refill/i.test(b.textContent));
    if(!btns.length) return;
    btns.forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const original = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Requested';
        showToast('Refill requested');
        // store simulated request
        const requests = load('hh_refills', []);
        requests.push({title: original, time: Date.now()});
        save('hh_refills', requests);
        setTimeout(()=>{ btn.disabled=false; btn.textContent=original; }, 1400);
      });
    });
  }

  /* --- Page: Appointment wizard --- */
  function initAppointmentWizard(){
    // detect by presence of 'Proceed to Confirm' button
    const proceed = Array.from(document.querySelectorAll('button')).find(b=>/proceed to confirm/i.test(b.textContent));
    if(!proceed) return;
    let selectedDoctor = null;
    let selectedTime = null;

    // Doctor selection: any visible text containing 'Dr.' becomes selectable
    const possible = Array.from(document.querySelectorAll('main *')).filter(el=> el.children.length===0 && /Dr\.|Dr\s+/i.test(el.textContent));
    possible.forEach(el=>{
      const card = el.closest('article, .card, div');
      if(!card) return;
      card.style.cursor='pointer';
      card.addEventListener('click', ()=>{
        // clear prior
        document.querySelectorAll('.hh-selected-doctor').forEach(x=> x.classList.remove('hh-selected-doctor'));
        card.classList.add('hh-selected-doctor');
        selectedDoctor = el.textContent.trim();
        showToast(`Selected ${selectedDoctor}`);
      });
    });

    // Time slots: buttons with AM/PM pattern
    const timeBtns = Array.from(document.querySelectorAll('button')).filter(b=> /\d{1,2}:\d{2}\s*(AM|PM)/i.test(b.textContent));
    timeBtns.forEach(b=>{
      b.addEventListener('click', ()=>{
        timeBtns.forEach(x=> x.classList.remove('hh-time-selected'));
        b.classList.add('hh-time-selected');
        selectedTime = b.textContent.trim();
        showToast(`Time ${selectedTime} selected`);
      });
    });

    // Create modal on confirm
    function ensureModal(){
      let modal = document.getElementById('hh-appointment-modal');
      if(modal) return modal;
      modal = document.createElement('div');
      modal.id = 'hh-appointment-modal';
      modal.className = 'hh-modal';
      modal.innerHTML = `<div class="hh-modal-bg" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:9998"><div style="background:#fff;color:#000;padding:18px;border-radius:12px;max-width:420px;width:90%"><h3 style="margin:0 0 8px">Confirm Appointment</h3><div id="hh-appointment-summary" style="font-size:14px;color:#333;margin-bottom:12px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button id="hh-appointment-cancel">Cancel</button><button id="hh-appointment-confirm">Confirm</button></div></div></div>`;
      document.body.appendChild(modal);
      modal.querySelector('#hh-appointment-cancel').addEventListener('click', ()=> modal.remove());
      modal.querySelector('#hh-appointment-confirm').addEventListener('click', ()=>{
        const bookings = load('hh_bookings', []);
        bookings.push({doctor:selectedDoctor||'(none)', time:selectedTime||'(none)', when: Date.now()});
        save('hh_bookings', bookings);
        showToast('Appointment confirmed');
        modal.remove();
      });
      return modal;
    }

    proceed.addEventListener('click', ()=>{
      const modal = ensureModal();
      const sum = modal.querySelector('#hh-appointment-summary');
      sum.textContent = `Doctor: ${selectedDoctor||'(not selected)'}\nTime: ${selectedTime||'(not selected)'}`;
      modal.style.display='block';
    });
  }

  /* --- Page: SOS enhancements --- */
  function initSOSEnhancements(){
    if(!document.getElementById('sosButton')) return;
    // wire contact call buttons if they lack data-tel
    const contactCards = Array.from(document.querySelectorAll('.px-4 .flex.items-center'));
    contactCards.forEach((card, i)=>{
      const btn = card.querySelector('button');
      if(btn && !btn.getAttribute('data-tel')){
        // fabricate a demo number
        const num = '+100000' + String(100 + i);
        btn.setAttribute('data-tel', num);
      }
    });
    // If modal exists, enhance confirm to record SOS sent
    const confirm = document.getElementById('confirmSos');
    if(confirm) confirm.addEventListener('click', ()=>{
      const sos = load('hh_sos', []);
      sos.push({time:Date.now(), coords:window._hh_last_coords||null});
      save('hh_sos', sos);
    });
  }

  /* --- Page: User profile inline editing --- */
  function initUserProfileEditing(){
    const nameEl = document.querySelector('main p.text-[22px], .doc-name, .user-name, .text-[22px]');
    if(!nameEl) return;
    nameEl.title = 'Double-click to edit';
    nameEl.addEventListener('dblclick', ()=>{
      const old = nameEl.textContent.trim();
      const input = document.createElement('input');
      input.value = old; input.style.fontSize='1.1rem'; input.style.fontWeight='700';
      nameEl.replaceWith(input);
      input.focus();
      input.addEventListener('blur', ()=>{ const v = input.value.trim()||old; const p = document.createElement('p'); p.textContent = v; p.className = nameEl.className; input.replaceWith(p); showToast('Profile name updated'); save('hh_profile', {name:v}); });
    });
    // restore from storage
    const profile = load('hh_profile', null);
    if(profile && profile.name){ nameEl.textContent = profile.name; }
  }

  /* --- Page: Home interactions --- */
  function initHomeInteractions(){
    // header / hero / CTA buttons
    const homeSignup = document.getElementById('homeSignupBtn');
    const heroBtn = document.getElementById('heroGetStarted');
    const ctaBtn = document.getElementById('ctaSignUpNow');
    // adapt header button depending on session
    const sess = load('hh_session', null);
    if(homeSignup){
      if(sess && sess.email){
        homeSignup.innerHTML = '<span class="truncate">Profile</span>';
        homeSignup.addEventListener('click', ()=> window.location.href = 'user.html');
      } else {
        homeSignup.innerHTML = '<span class="truncate">Sign Up</span>';
        homeSignup.addEventListener('click', ()=> window.location.href = 'signup.html');
      }
    }
    if(ctaBtn) ctaBtn.addEventListener('click', ()=> window.location.href = 'signup.html');
    if(heroBtn){
      heroBtn.addEventListener('click', ()=>{
        const features = document.getElementById('features');
        if(features) features.scrollIntoView({behavior:'smooth', block:'start'});
        else window.location.href = 'signup.html';
      });
    }

    // Feature cards navigation (data-href) with hover/icon feedback
    Array.from(document.querySelectorAll('[data-href]')).forEach(card=>{
      card.style.cursor = 'pointer';
      card.setAttribute('role','button');
      card.tabIndex = 0;
      const href = card.getAttribute('data-href');
      card.addEventListener('click', ()=>{ if(!href) return; if(/appointment|prescription|user|profile/i.test(href)) requireAuthNavigate(href); else window.location.href = href; });
      card.addEventListener('keydown', (ev)=>{ if(ev.key==='Enter' || ev.key===' ') card.click(); });
      // icon hover animation
      const icon = card.querySelector('.material-symbols-outlined');
      if(icon){
        icon.style.transition = 'transform 220ms ease, color 200ms';
        card.addEventListener('mouseenter', ()=>{ icon.style.transform = 'translateY(-6px) scale(1.08) rotate(-6deg)'; });
        card.addEventListener('mouseleave', ()=>{ icon.style.transform = 'none'; });
        card.addEventListener('pointerdown', ()=>{ icon.style.transform = 'translateY(-2px) scale(0.98)'; setTimeout(()=> icon.style.transform='none', 180); });
      }
      // initial micro transform for reveal
      card.style.transition = 'transform 420ms ease, opacity 420ms ease';
      card.style.transform = 'translateY(12px)';
      card.style.opacity = '0';
    });

    // Testimonials auto-rotate
    (function(){
      const tSection = document.getElementById('testimonials');
      if(!tSection) return;
      const cards = Array.from(tSection.querySelectorAll('.grid > div'));
      if(cards.length < 2) return;
      let idx = 0;
      function show(i){ cards.forEach((c,ci)=>{ c.style.display = (ci===i)? 'flex' : 'none'; }); }
      show(0);
      let timer = setInterval(()=>{ idx = (idx+1) % cards.length; show(idx); }, 4200);
      tSection.addEventListener('mouseenter', ()=> clearInterval(timer));
      tSection.addEventListener('mouseleave', ()=> { timer = setInterval(()=>{ idx = (idx+1) % cards.length; show(idx); }, 4200); });
    })();

    // Reveal-on-scroll for feature cards
    try{
      const obs = new IntersectionObserver((entries)=>{
        entries.forEach(en=>{
          if(en.isIntersecting){
            en.target.style.transform = 'translateY(0)';
            en.target.style.opacity = '1';
            obs.unobserve(en.target);
          }
        });
      }, {threshold: 0.12});
      document.querySelectorAll('[data-href]').forEach(el => obs.observe(el));
    }catch(e){ /* older browsers fallback: reveal all */ document.querySelectorAll('[data-href]').forEach(el=>{ el.style.transform='none'; el.style.opacity='1'; }); }
  }

  /* --- Page: Consultancy interactions --- */
  function initConsultancyInteractions(){
    const consultRoot = document.getElementById('consultancy-root') || document.querySelector('.consultancy') || document.querySelector('main');
    if(!consultRoot) return;
    // simple search/filter if there is an input
    const search = consultRoot.querySelector('input[type="search"], input.search');
    if(search){
      search.addEventListener('input', ()=>{
        const q = search.value.trim().toLowerCase();
        Array.from(consultRoot.querySelectorAll('.card, article, .doctor-card, li')).forEach(item=>{
          const text = item.innerText.trim().toLowerCase();
          item.style.display = (!q || text.includes(q))? '' : 'none';
        });
      });
    }
    // Book buttons -> appointment page
    Array.from(consultRoot.querySelectorAll('button, a')).forEach(el=>{
      if(/book|appointment|consult/i.test(el.textContent)){
        el.addEventListener('click', ()=>{ window.location.href = 'appointment.html'; });
      }
    });
  }

  /* --- Page: Diet interactions --- */
  function initDietInteractions(){
    const root = document.getElementById('diet-root') || document.querySelector('.diet') || document.querySelector('main');
    if(!root) return;
    // toggle meal details
    Array.from(root.querySelectorAll('.meal-toggle, button')).forEach(btn=>{
      if(/meal|plan|recipe|show details/i.test(btn.textContent)){
        btn.addEventListener('click', ()=>{
          const card = btn.closest('.card') || btn.closest('div');
          const details = card?.querySelector('.meal-details');
          if(details) details.style.display = details.style.display === 'none' ? '' : 'none';
        });
      }
    });
    // Save diet preference demo
    const saveBtn = root.querySelector('button[data-save-diet], button.save-diet');
    if(saveBtn) saveBtn.addEventListener('click', ()=>{ showToast('Diet preference saved'); });
  }

  /* --- Page: Exercise interactions --- */
  function initExerciseInteractions(){
    const root = document.getElementById('exercise-root') || document.querySelector('.exercise') || document.querySelector('main');
    if(!root) return;
    // start/stop timers for exercises
    Array.from(root.querySelectorAll('button')).forEach(btn=>{
      if(/start|begin workout|play/i.test(btn.textContent)){
        btn.addEventListener('click', ()=>{
          btn.disabled = true; showToast('Workout started');
          setTimeout(()=>{ btn.disabled=false; showToast('Great job — workout complete'); }, 2000);
        });
      }
    });
  }

  /* --- Page: Feel (mood) interactions --- */
  function initFeelInteractions(){
    const root = document.getElementById('feel-root') || document.querySelector('.feel') || document.querySelector('main');
    if(!root) return;
    Array.from(root.querySelectorAll('button, input[type="button"]')).forEach(btn=>{
      if(/happy|sad|angry|anxious|ok|fine|mood/i.test(btn.textContent)){
        btn.addEventListener('click', ()=>{
          const mood = btn.textContent.trim();
          const logs = load('hh_mood_logs', []);
          logs.push({mood, time: Date.now()}); save('hh_mood_logs', logs);
          showToast(`Logged: ${mood}`);
        });
      }
    });
  }

  /* --- Page: Mental exercises interactions --- */
  function initMentalInteractions(){
    const root = document.getElementById('mental-root') || document.querySelector('.mental') || document.querySelector('main');
    if(!root) return;
    Array.from(root.querySelectorAll('button')).forEach(btn=>{
      if(/start|play|begin|guided/i.test(btn.textContent)){
        btn.addEventListener('click', ()=>{ showToast('Starting session'); setTimeout(()=> showToast('Session complete'), 2000); });
      }
    });
  }

  /* --- Page: Period tracker interactions --- */
  function initPeriodInteractions(){
    const root = document.getElementById('period-root') || document.querySelector('.period') || document.querySelector('main');
    if(!root) return;
    const addBtn = root.querySelector('button[data-add-period], button.add-period');
    if(addBtn) addBtn.addEventListener('click', ()=>{
      const cycles = load('hh_cycles', []); cycles.push({when:Date.now()}); save('hh_cycles', cycles); showToast('Period logged');
    });
  }

  /* --- Page: Signup form wiring (defensive) --- */
  function initSignupForm(){
    const form = document.getElementById('signupForm') || document.querySelector('form#signup');
    if(!form) return;
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = (form.querySelector('input[name="email"]')?.value || '').trim().toLowerCase();
      const name = (form.querySelector('input[name="name"]')?.value || '').trim() || 'User';
      const password = (form.querySelector('input[name="password"]')?.value || '').trim();
      if(!email || !password){ showToast('Please provide email and password'); return; }
      const users = load('hh_users', []);
      users.push({email, name, password}); save('hh_users', users);
      showToast('Account created');
      setTimeout(()=> window.location.href = 'login.html', 700);
    });
  }

  /* --- Bottom nav behavior --- */
  function initBottomNavBehavior(){
    const items = document.querySelectorAll('.nav-item, nav .nav-item');
    if(!items.length) return;
    items.forEach(it=>{
      it.addEventListener('click', ()=>{
        items.forEach(x=> x.classList.remove('active'));
        it.classList.add('active');
        const nav = it.getAttribute('data-nav');
        if(nav === 'find') window.location.href = 'consultancy.html';
        if(nav === 'appts') requireAuthNavigate('appointment.html');
        if(nav === 'rx') requireAuthNavigate('prescription.html');
        if(nav === 'profile') requireAuthNavigate('user.html');
      });
    });
  }

  // Initialization
  function init(){
    initMobileMenu();
    initButtonFeedback();
    initSmoothScroll();
    initHorizontalScrollables();
    initClipboard();
    initActionButtons();
    initLogoutButtons();
    initBackToTop();
    // page-specific
    initPrescriptionInteractions();
    initAppointmentWizard();
    initSOSEnhancements();
    initUserProfileEditing();
    initHomeInteractions();
    initConsultancyInteractions();
    initDietInteractions();
    initExerciseInteractions();
    initFeelInteractions();
    initMentalInteractions();
    initPeriodInteractions();
    initSignupForm();
    initBottomNavBehavior();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
