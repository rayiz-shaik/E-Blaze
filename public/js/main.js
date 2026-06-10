/* main.js — E-Blaze 2K26 */

// ── API base — auto-detects: works on localhost AND on eblaze.online ──────
// No need to change this manually — it reads the current site's URL
const API_BASE = window.location.origin;

// ── Countdown ─────────────────────────────────────────────
const EVENT_DATE = new Date('2026-04-04T08:00:00');
function updateCountdown(){
  const d=document.getElementById('cd-days'),h=document.getElementById('cd-hours'),m=document.getElementById('cd-mins'),s=document.getElementById('cd-secs');
  if(!d)return;
  const now=new Date(),diff=EVENT_DATE-now;
  const live=document.getElementById('event-live-banner'),wrap=document.getElementById('countdown-wrap');
  if(diff<=0){if(wrap)wrap.style.display='none';if(live)live.classList.add('show');return;}
  if(live)live.classList.remove('show');if(wrap)wrap.style.display='';
  const days=Math.floor(diff/86400000),hours=Math.floor((diff%86400000)/3600000),mins=Math.floor((diff%3600000)/60000),secs=Math.floor((diff%60000)/1000);
  d.textContent=String(days).padStart(2,'0');h.textContent=String(hours).padStart(2,'0');
  m.textContent=String(mins).padStart(2,'0');s.textContent=String(secs).padStart(2,'0');
}
setInterval(updateCountdown,1000);updateCountdown();

// ── Navbar scroll ─────────────────────────────────────────
const nav=document.getElementById('navbar');
if(nav)window.addEventListener('scroll',()=>nav.classList.toggle('scrolled',window.scrollY>70));

// ── Active nav link ───────────────────────────────────────
const cur=window.location.pathname.split('/').pop()||'index.html';
document.querySelectorAll('.nav-link').forEach(l=>{const h=(l.getAttribute('href')||'').split('/').pop();l.classList.toggle('active',h===cur);});

// ── Hamburger ─────────────────────────────────────────────
const ham=document.getElementById('hamburger'),mob=document.getElementById('mobile-nav'),ov=document.getElementById('mobile-overlay'),cl=document.getElementById('mobile-close');
function openM(){mob?.classList.add('open');ov?.classList.add('open');document.body.style.overflow='hidden';}
function closeM(){mob?.classList.remove('open');ov?.classList.remove('open');document.body.style.overflow='';}
ham?.addEventListener('click',openM);cl?.addEventListener('click',closeM);ov?.addEventListener('click',closeM);
document.querySelectorAll('#mobile-nav .nav-link').forEach(l=>l.addEventListener('click',closeM));

// ── Stat counters ─────────────────────────────────────────
function animateCounters(){
  document.querySelectorAll('.stat-num[data-target]').forEach(el=>{
    const t=parseInt(el.getAttribute('data-target')),step=t/(1800/16);let c=0;
    const ti=setInterval(()=>{c+=step;if(c>=t){c=t;clearInterval(ti);}el.textContent=Math.floor(c);},16);
  });
}
const ss=document.querySelector('.stats-section');
if(ss)new IntersectionObserver(e=>{if(e[0].isIntersecting)animateCounters();},{threshold:0.3}).observe(ss);

// ── Scanline ─────────────────────────────────────────────
const sc=document.createElement('div');sc.className='scanline-overlay';document.body.appendChild(sc);

// ── Card hover glow ───────────────────────────────────────
document.querySelectorAll('.event-card,.event-full-card').forEach(c=>{
  c.addEventListener('mousemove',e=>{const r=c.getBoundingClientRect(),x=((e.clientX-r.left)/r.width)*100,y=((e.clientY-r.top)/r.height)*100;c.style.background=`radial-gradient(circle at ${x}% ${y}%,rgba(245,197,24,0.065) 0%,rgba(12,12,12,0.92) 55%)`;});
  c.addEventListener('mouseleave',()=>{c.style.background='';});
});

// ── FAQ accordion ─────────────────────────────────────────
document.querySelectorAll('.faq-question').forEach(q=>{
  q.addEventListener('click',()=>{const it=q.parentElement,was=it.classList.contains('open');document.querySelectorAll('.faq-item').forEach(i=>i.classList.remove('open'));if(!was)it.classList.add('open');});
});

// ── Gallery tabs ─────────────────────────────────────────
document.querySelectorAll('.gallery-tab').forEach(t=>{
  t.addEventListener('click',()=>{
    document.querySelectorAll('.gallery-tab').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.gallery-panel').forEach(p=>p.classList.remove('active'));
    t.classList.add('active');
    document.getElementById('panel-'+t.getAttribute('data-year'))?.classList.add('active');
  });
});

// ── Events filter ─────────────────────────────────────────
document.querySelectorAll('.filter-btn').forEach(b=>{
  b.addEventListener('click',()=>{
    document.querySelectorAll('.filter-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');
    const f=b.getAttribute('data-filter');
    document.querySelectorAll('.event-full-card').forEach(c=>{
      if(f==='all'||c.getAttribute('data-cat')===f){c.style.display='flex';requestAnimationFrame(()=>c.style.opacity='1');}
      else{c.style.opacity='0';setTimeout(()=>c.style.display='none',260);}
    });
  });
});

// ── Fee calculator ────────────────────────────────────────
// Updated pricing: base 99, accom 100, each workshop 150
// Workshop bundle pricing: 1 = ₹200, 2 = ₹350
const FEES={base:99,accom:100,workshop1:200,workshop2:350};

function calcFee(){
  const feeEl=document.getElementById('fee-amount'),noteEl=document.getElementById('fee-note');
  if(!feeEl)return;
  const accom=document.querySelector('input[name="accommodation"]:checked')?.value||'no';
  const wsChecked=[...document.querySelectorAll('input[name="workshop"]:checked')].map(r=>r.value).filter(v=>v!=='none');
  let total=FEES.base;
  let notes=['Events access ₹99'];
  if(accom==='yes'){total+=FEES.accom;notes.push('food & accommodation ₹100');}
  if(wsChecked.length===1){total+=FEES.workshop1;notes.push('1 workshop ₹200');}
  else if(wsChecked.length===2){total+=FEES.workshop2;notes.push('2 workshops bundle ₹350 (save ₹50)');}
  feeEl.textContent=`₹${total}`;
  if(noteEl)noteEl.textContent='Includes: '+notes.join(' + ');
}
document.querySelectorAll('input[name="workshop"],input[name="accommodation"]').forEach(el=>el.addEventListener('change',calcFee));
if(document.getElementById('fee-amount'))calcFee();

// ── Contact form ──────────────────────────────────────────
window.handleContact=async function(){
  const nameEl=document.getElementById('cf-name');
  const emailEl=document.getElementById('cf-email');
  const subjectEl=document.getElementById('cf-subject');
  const msgEl=document.getElementById('cf-message');
  const btn=document.getElementById('contact-submit-btn');
  const successEl=document.getElementById('contact-success');
  const errEl=document.getElementById('contact-error');
  if(!nameEl||!emailEl)return;
  // Clear previous state
  if(errEl)errEl.style.display='none';
  nameEl.style.borderColor=''; emailEl.style.borderColor='';
  // Validate
  let hasErr=false;
  if(!nameEl.value.trim()){nameEl.style.borderColor='#ff6b6b';hasErr=true;}
  if(!isEmail(emailEl.value)){emailEl.style.borderColor='#ff6b6b';hasErr=true;}
  if(hasErr)return;
  // Send
  if(btn){btn.textContent='Sending...';btn.disabled=true;}
  try{
    const resp=await fetch(`${API_BASE}/api/contact`,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        name:nameEl.value.trim(),
        email:emailEl.value.trim(),
        subject:subjectEl?.value||'General Enquiry',
        message:msgEl?.value.trim()||'(no message)'
      })
    });
    const data=await resp.json();
    if(data.success){
      if(successEl)successEl.style.display='block';
      nameEl.value='';emailEl.value='';if(subjectEl)subjectEl.value='';if(msgEl)msgEl.value='';
    } else {
      if(errEl){errEl.textContent='⚠️ Failed to send. Please email us directly at eblaze.eee.svuce@gmail.com';errEl.style.display='block';}
    }
  }catch(e){
    if(errEl){errEl.textContent='⚠️ Network error. Please email us at eblaze.eee.svuce@gmail.com';errEl.style.display='block';}
  }finally{
    if(btn){btn.textContent='Send Message →';btn.disabled=false;}
  }
};

// ── Register form submit ──────────────────────────────────
window.handleRegister=async function(){
  const btn=document.getElementById('submit-btn'),errBox=document.getElementById('form-errors');
  if(errBox)errBox.style.display='none';
  clearFE();
  const f={name:document.getElementById('reg-name')?.value.trim(),rollNumber:document.getElementById('reg-roll')?.value.trim(),email:document.getElementById('reg-email')?.value.trim(),phone:document.getElementById('reg-phone')?.value.trim(),college:document.getElementById('reg-college')?.value.trim(),department:document.getElementById('reg-dept')?.value,yearOfStudy:document.getElementById('reg-year')?.value,gender:document.getElementById('reg-gender')?.value,heardVia:document.getElementById('reg-source')?.value,accommodation:document.querySelector('input[name="accommodation"]:checked')?.value||'no'};
  const wsChecked=[...document.querySelectorAll('input[name="workshop"]:checked')].map(r=>r.value).filter(v=>v!=='none');
  const evHidden=document.getElementById('events-hidden');
  const events=evHidden ? JSON.parse(evHidden.value||'[]') : [];
  f.workshops=wsChecked;f.events=events;
  const errs=[];
  if(!f.name)errs.push('Full name is required');
  if(!f.rollNumber)errs.push('Roll number is required');
  if(!isEmail(f.email))errs.push('Valid email is required');
  if(!isPhone(f.phone))errs.push('Valid 10-digit phone number is required');
  if(!f.college)errs.push('College name is required');
  if(!f.department)errs.push('Department is required');
  if(!f.yearOfStudy)errs.push('Year of study is required');
  if(!f.heardVia)errs.push('Please tell us how you heard about E-Blaze');
  if(wsChecked.length===0){
    errs.push('Please select at least 1 workshop — it is mandatory for registration');
    const minW=document.getElementById('ws-min-warning');if(minW)minW.style.display='block';
  }
  if(wsChecked.length>2)errs.push('You can select a maximum of 2 workshops');
  if(errs.length){if(errBox){errBox.innerHTML=errs.map(e=>`• ${e}`).join('<br>');errBox.style.display='block';errBox.scrollIntoView({behavior:'smooth',block:'center'});}return;}
  if(btn){btn.textContent='⏳ Submitting...';btn.disabled=true;}
  try{
    const resp=await fetch(`${API_BASE}/api/register`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
    const data=await resp.json();
    if(data.success){window.location.href=`payment.html?id=${data.registrationId}&fee=${data.totalFee}&name=${encodeURIComponent(f.name)}&email=${encodeURIComponent(f.email)}`;}
    else{if(errBox){errBox.innerHTML='• '+(data.errors?data.errors.join('<br>• '):data.message);errBox.style.display='block';}if(btn){btn.textContent='⚡ PROCEED TO PAYMENT →';btn.disabled=false;}}
  }catch(e){if(errBox){errBox.innerHTML='• Network error. Please check connection.';errBox.style.display='block';}if(btn){btn.textContent='⚡ PROCEED TO PAYMENT →';btn.disabled=false;}}
};

function isEmail(v){return/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||'');}
function isPhone(v){return/^[6-9]\d{9}$/.test((v||'').replace(/[\s-]/g,''));}
function clearFE(){document.querySelectorAll('.fe-err').forEach(e=>e.remove());document.querySelectorAll('.form-input,.form-select').forEach(e=>e.style.borderColor='');}

// Real-time email/phone validation
document.querySelectorAll('#reg-email').forEach(el=>{el.addEventListener('blur',()=>{if(el.value&&!isEmail(el.value))el.style.borderColor='#ff6b6b';else el.style.borderColor='';});});
document.querySelectorAll('#reg-phone').forEach(el=>{el.addEventListener('blur',()=>{if(el.value&&!isPhone(el.value))el.style.borderColor='#ff6b6b';else el.style.borderColor='';});});

// Workshop max-2 enforcement
document.querySelectorAll('input[name="workshop"]').forEach(cb=>{
  cb.addEventListener('change',()=>{
    const checked=[...document.querySelectorAll('input[name="workshop"]:checked')].filter(c=>c.value!=='none');
    if(checked.length>2){cb.checked=false;const w=document.getElementById('ws-warning');if(w)w.style.display='block';return;}
    const w=document.getElementById('ws-warning');if(w)w.style.display='none';
    calcFee();
  });
});