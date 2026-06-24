document.addEventListener('DOMContentLoaded',function(){

/* ===== CUSTOM MOUSE CURSOR ===== */
const customCursor = document.querySelector('.custom-cursor');
const customCursorDot = document.querySelector('.custom-cursor-dot');
let mx = 0, my = 0; // Mouse X, Y
let cx = 0, cy = 0; // Cursor follower X, Y
let isMouseInside = false;

window.addEventListener('mousemove', function(e) {
  mx = e.clientX;
  my = e.clientY;
  if (!isMouseInside) {
    isMouseInside = true;
    if(customCursor) customCursor.style.opacity = '1';
    if(customCursorDot) customCursorDot.style.opacity = '1';
  }
  if(customCursorDot) {
    customCursorDot.style.left = mx + 'px';
    customCursorDot.style.top = my + 'px';
  }
});

window.addEventListener('mouseleave', function() {
  isMouseInside = false;
  if(customCursor) customCursor.style.opacity = '0';
  if(customCursorDot) customCursorDot.style.opacity = '0';
});

function updateCursorPos() {
  if (isMouseInside && customCursor) {
    cx += (mx - cx) * 0.12; // LERP equation
    cy += (my - cy) * 0.12;
    customCursor.style.left = cx + 'px';
    customCursor.style.top = cy + 'px';
  }
  requestAnimationFrame(updateCursorPos);
}
updateCursorPos();

function initCursorInteractions() {
  document.querySelectorAll('a, button, .div-card, .logo, .nav-tab, .btn, input, textarea, label, .sol-card, .process-step').forEach(function(el) {
    // Avoid double bindings
    if (el.dataset.cursorBound) return;
    el.dataset.cursorBound = "true";

    el.addEventListener('mouseenter', function() {
      if(customCursor) {
        customCursor.style.width = '55px';
        customCursor.style.height = '55px';
        customCursor.style.borderColor = 'rgba(232, 184, 75, 0.8)';
        customCursor.style.backgroundColor = 'rgba(232, 184, 75, 0.08)';
      }
    });
    el.addEventListener('mouseleave', function() {
      if(customCursor) {
        customCursor.style.width = '40px';
        customCursor.style.height = '40px';
        customCursor.style.borderColor = 'var(--amber)';
        customCursor.style.backgroundColor = 'transparent';
      }
    });
  });
}
initCursorInteractions();


/* ===== GLASS CARD 3D TILT PHYSICS ===== */
function initTiltPhysics() {
  document.querySelectorAll('.glass-card').forEach(function(card){
    if (window.innerWidth > 820) {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = "true";

      card.classList.add('glow-effect');

      card.addEventListener('mousemove', function(e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var w = rect.width;
        var h = rect.height;
        
        // Tilt math (-12 to 12 degrees max rotation)
        var rotateX = ((y / h) - 0.5) * -12;
        var rotateY = ((x / w) - 0.5) * 12;
        
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
        card.style.setProperty('--mouse-x', x + 'px');
        card.style.setProperty('--mouse-y', y + 'px');
      });
      
      card.addEventListener('mouseleave', function() {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      });
    }
  });
}
initTiltPhysics();


/* ===== BACKDROP INTERACTIVE CANVAS ENGINE ===== */
const canvas = document.getElementById('hero-network-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let particles = [];
const numParticles = 60;
const connectionDist = 110;
let mouse = { x: null, y: null, active: false };
let animationFrameId = null;

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}

class Particle {
  constructor() {
    this.x = Math.random() * (canvas ? canvas.width : 500);
    this.y = Math.random() * (canvas ? canvas.height : 500);
    this.vx = (Math.random() - 0.5) * 0.5;
    this.vy = (Math.random() - 0.5) * 0.5;
    this.radius = Math.random() * 2 + 1;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
    if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
  }
  draw() {
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232, 184, 75, 0.5)';
    ctx.fill();
  }
}

function initParticles() {
  if (!canvas) return;
  resizeCanvas();
  particles = [];
  for (let i = 0; i < numParticles; i++) {
    particles.push(new Particle());
  }
}

function drawConnections() {
  if (!ctx) return;
  for (let i = 0; i < particles.length; i++) {
    let p1 = particles[i];
    
    // Connections between particles
    for (let j = i + 1; j < particles.length; j++) {
      let p2 = particles[j];
      let dx = p1.x - p2.x;
      let dy = p1.y - p2.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < connectionDist) {
        let alpha = (1 - dist / connectionDist) * 0.22;
        ctx.strokeStyle = 'rgba(232, 184, 75, ' + alpha + ')';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
    
    // Connections to mouse pointer
    if (mouse.active && mouse.x !== null && mouse.y !== null) {
      let dxM = p1.x - mouse.x;
      let dyM = p1.y - mouse.y;
      let distM = Math.sqrt(dxM * dxM + dyM * dyM);
      if (distM < connectionDist * 1.5) {
        let alphaM = (1 - distM / (connectionDist * 1.5)) * 0.35;
        ctx.strokeStyle = 'rgba(107, 94, 255, ' + alphaM + ')';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }
  }
}

function animateParticles() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(function(p) {
    p.update();
    p.draw();
  });
  drawConnections();
  animationFrameId = requestAnimationFrame(animateParticles);
}

function startParticles() {
  if (!canvas) return;
  if (!animationFrameId) {
    initParticles();
    animateParticles();
  }
}

function stopParticles() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

window.addEventListener('resize', function() {
  if (canvas && document.getElementById('inicio').classList.contains('active')) {
    resizeCanvas();
  }
});

// Setup canvas mouse listener
const heroSection = document.querySelector('.hero');
if (heroSection && canvas) {
  heroSection.addEventListener('mousemove', function(e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
  });
  heroSection.addEventListener('mouseleave', function() {
    mouse.active = false;
  });
}

// Start particles on load if main tab is active
if (document.getElementById('inicio')?.classList.contains('active')) {
  startParticles();
}


/* ===== TAB SYSTEM WITH EXIT & ENTRY TRANSITIONS ===== */
const tabs=document.querySelectorAll('.nav-tab');
const pages=document.querySelectorAll('.tab-page');

function activateTab(id){
  const currentActivePage = document.querySelector('.tab-page.active');
  const nextActivePage = document.getElementById(id);
  
  if (!nextActivePage) return;
  if (currentActivePage === nextActivePage) return;

  tabs.forEach(function(t){t.classList.toggle('active',t.dataset.tab===id)});
  window.scrollTo({top:0,behavior:'smooth'});
  history.replaceState(null,'','#'+id);
  document.title=id==='inicio'?'VEXORA SRL — Soluciones Tecnológicas Empresariales':document.querySelector('.nav-tab.active').textContent+' — VEXORA SRL';
  
  // Transition out the current page
  if (currentActivePage) {
    currentActivePage.classList.add('tab-exiting');
    currentActivePage.classList.remove('active');
    setTimeout(function() {
      currentActivePage.classList.remove('tab-exiting');
    }, 400);
  }

  // Transition in the next page
  nextActivePage.classList.add('active', 'tab-entering');
  setTimeout(function() {
    nextActivePage.classList.remove('tab-entering');
  }, 500);

  // Manage particles state for saving performance resources
  if (id === 'inicio') {
    startParticles();
  } else {
    stopParticles();
  }

  /* re-observe reveals in new active tab */
  setTimeout(function(){
    nextActivePage.querySelectorAll('.reveal,.reveal-left,.reveal-right,.reveal-scale').forEach(function(el){
      el.classList.remove('visible');
      revealObserver.observe(el);
    });
  }, 100);
  
  updateParallax();
}

tabs.forEach(function(t){t.addEventListener('click',function(){activateTab(this.dataset.tab)})});

/* hash on load */
if(location.hash){
  var h=location.hash.slice(1);
  if(document.getElementById(h))activateTab(h);
}


/* ===== HEADER SCROLL ===== */
const header=document.querySelector('header');
window.addEventListener('scroll',function(){header.classList.toggle('scrolled',window.scrollY>60)});


/* ===== SCROLL PARALLAX ===== */
const parallaxOrbes=document.querySelectorAll('.parallax-orbe');
const parallaxGrids=document.querySelectorAll('.parallax-grid');

function updateParallax(){
  var sy=window.scrollY;
  parallaxOrbes.forEach(function(o){
    var speed=parseFloat(o.dataset.speed)||.06;
    o.style.transform='translateY('+(sy*speed)+'px) translateX('+(Math.sin(sy*.0008)*20)+'px)';
  });
  parallaxGrids.forEach(function(g){
    var speed=parseFloat(g.dataset.speed)||.12;
    g.style.transform='translateY('+(sy*speed)+'px)';
  });
}
var ticking=false;
window.addEventListener('scroll',function(){
  if(!ticking){requestAnimationFrame(function(){updateParallax();ticking=false});ticking=true}
});
updateParallax();


/* ===== DIVISION ACCORDION EXPAND ===== */
document.querySelectorAll('.div-card').forEach(function(card){
  card.addEventListener('click',function(){
    var expand=this.nextElementSibling;
    var wasOpen=expand&&expand.classList.contains('open');
    
    // Close all open blocks
    document.querySelectorAll('.div-expand').forEach(function(e){
      e.classList.remove('open');
    });
    document.querySelectorAll('.div-card').forEach(function(c){
      c.classList.remove('active-card');
    });
    
    if(expand&&!wasOpen) {
      expand.classList.add('open');
      this.classList.add('active-card');
      
      // Re-initialize physics and cursor bounds on newly displayed cards
      setTimeout(function() {
        initTiltPhysics();
        initCursorInteractions();
      }, 100);
      
      // Smooth scroll to card
      setTimeout(function(){
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  });
});


/* ===== SCROLL REVEAL ===== */
var revealObserver=new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if(e.isIntersecting){e.target.classList.add('visible');revealObserver.unobserve(e.target)}
  });
},{threshold:.08,rootMargin:'0px 0px -30px 0px'});

document.querySelectorAll('.reveal,.reveal-left,.reveal-right,.reveal-scale').forEach(function(el){revealObserver.observe(el)});


/* ===== MOBILE NAV ===== */
var toggle=document.querySelector('.nav-toggle');
var navlinks=document.querySelector('.navlinks');
var backdrop=document.querySelector('.menu-backdrop');

function closeMenu() {
  if (navlinks) navlinks.classList.remove('open');
  if (toggle) {
    toggle.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  if(backdrop) backdrop.classList.remove('open');
  document.body.classList.remove('menu-active');
}

function toggleMenu() {
  if (!navlinks || !toggle) return;
  var isOpen = navlinks.classList.contains('open');
  navlinks.classList.toggle('open', !isOpen);
  toggle.classList.toggle('open', !isOpen);
  toggle.setAttribute('aria-expanded', !isOpen);
  if(backdrop) backdrop.classList.toggle('open', !isOpen);
  document.body.classList.toggle('menu-active', !isOpen);
}

if(toggle) toggle.addEventListener('click', toggleMenu);
if(backdrop) backdrop.addEventListener('click', closeMenu);

document.querySelectorAll('.nav-tab').forEach(function(t){
  t.addEventListener('click',function(){
    if(window.innerWidth<=820){
      closeMenu();
    }
  });
});
document.querySelector('.theme-toggle')?.addEventListener('click',function(){
  if(window.innerWidth<=820){
    closeMenu();
  }
});


/* ===== CONTACT FORM ===== */
document.getElementById('contactForm')?.addEventListener('submit',function(e){
  e.preventDefault();
  var s=this.querySelector('.form-status');
  s.style.opacity='1';
  s.textContent='✓ Mensaje enviado con éxito. Nos pondremos en contacto pronto.';
  setTimeout(function(){s.style.opacity='0'},5000);
});


/* ===== THEME TOGGLE ===== */
document.querySelector('.theme-toggle')?.addEventListener('click',function(){
  var cur=document.documentElement.getAttribute('data-theme')||'dark';
  var next=cur==='light'?'dark':'light';
  document.documentElement.setAttribute('data-theme',next);
  localStorage.setItem('theme',next);
});
window.matchMedia('(prefers-color-scheme:light)').addEventListener('change',function(e){
  if(!localStorage.getItem('theme')){
    document.documentElement.setAttribute('data-theme',e.matches?'light':'dark');
  }
});

/* ===== FOOTER NAV ===== */
document.querySelectorAll('[data-tab-link]').forEach(function(el){
  el.addEventListener('click',function(){activateTab(this.dataset.tabLink)});
});

console.log('VEXORA — v5.0 premium + glassmorphism');
});
