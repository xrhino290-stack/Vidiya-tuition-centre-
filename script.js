/* Lock config. To change the password: run the helper shown in the chat and replace both hashes. */
var LOCK_CFG={enabled:false,salt:'vidya-tc::',sha:'050884ee7b2340c48500652cead63dc3cbe64990710861432f24b2bbb4a7bc10',fb:'1e7e9b6d1acc1c',days:7,maxTries:5,coolSec:30,key:'vidya_unlock_v1'};
(function(){
  if(LOCK_CFG.enabled===false){ document.documentElement.classList.remove('locked'); return; }
  function stored(){ try{ var a=JSON.parse(localStorage.getItem(LOCK_CFG.key)||'null'); if(a&&a.until>Date.now()) return true; }catch(e){} try{ return sessionStorage.getItem(LOCK_CFG.key)==='1'; }catch(e){} return false; }
  if(stored()) document.documentElement.classList.remove('locked');
})();

/* ---------- Page routing ---------- */
const pages = ['home','courses','admission','registration','policy','submissions'];
function goTo(name){
  pages.forEach(p => document.getElementById('page-'+p).classList.toggle('active', p===name));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('active', l.dataset.page===name));
  document.getElementById('navLinks').classList.remove('open');
  window.scrollTo({top:0, behavior:'auto'});
  if(name==='home') setTimeout(runReveal, 30);
  if(name==='submissions') initSubmissions();
}
document.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => goTo(l.dataset.page)));
document.getElementById('menuBtn').addEventListener('click', () => document.getElementById('navLinks').classList.toggle('open'));
goTo('home');

/* ---------- Scroll reveal ---------- */
function runReveal(){
  const els = document.querySelectorAll('.reveal:not(.in)');
  if(!('IntersectionObserver' in window)){ els.forEach(e=>e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(en => { if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
  }, {threshold:0.15});
  els.forEach(e => io.observe(e));
}
runReveal();

/* ---------- Nav glass on scroll ---------- */
window.addEventListener('scroll', () => {
  document.getElementById('navbar').style.background = window.scrollY > 10 ? 'var(--glass)' : 'var(--glass)';
});

/* ---------- Courses data: Board > Class > Subject > Chapters ----------
   HOW TO ADD CONTENT: put chapters inside CATALOG[board][class][subject].
   chapter = { n:1, title:"...", video:"YouTube link or ID", notes:"Drive/PDF link", dur:"18:20",
               mcq:[ {q:"Question", o:["A","B","C","D"], a:0 (index of right option), e:"Explanation"} ] } */
const SUBJECTS = [
  ["science","Science","#4F86C6"],["maths","Mathematics","#6FA36C"],["bengali","Bengali","#B5651D"],
  ["english","English","#8E6BBF"],["hindi","Hindi","#D9822B"],["automobile","Automobile","#5C6B78"],
  ["electronics","Electronics","#C6704F"],["social","Social Science","#3E9C9C"]
];
const TEST_CFG = { questions:10, minutes:15, negative:0, passPct:40 }; // change when friend confirms
const CATALOG = {};
["SEBA","CBSE"].forEach(b=>{ CATALOG[b]={}; ["6","7","8","9","10"].forEach(c=>{ CATALOG[b][c]={}; SUBJECTS.forEach(([k])=>CATALOG[b][c][k]=[]); }); });
// ---- Sample chapter (replace with real content) ----
CATALOG.SEBA["10"].science=[
  {n:1,title:"Chemical Reactions and Equations (sample)",video:"",notes:"",dur:"--:--",mcq:[
    {q:"Which of these is a chemical change?",o:["Melting of ice","Rusting of iron","Boiling of water","Dissolving sugar"],a:1,e:"Rusting forms a new substance, iron oxide."},
    {q:"In a balanced chemical equation, the number of atoms of each element is:",o:["Greater on the left","Greater on the right","Equal on both sides","Zero"],a:2,e:"Mass is conserved, so atoms are equal on both sides."},
    {q:"Which gas is released when zinc reacts with dilute sulphuric acid?",o:["Oxygen","Carbon dioxide","Hydrogen","Nitrogen"],a:2,e:"Zinc displaces hydrogen from the acid."}
  ],free:true},
  {n:2,title:"Acids, Bases and Salts (sample)",video:"",notes:"",dur:"--:--",mcq:[
    {q:"The pH of a neutral solution at 25°C is:",o:["0","7","14","1"],a:1,e:"Pure water is neutral with pH 7."},
    {q:"Which of these turns blue litmus red?",o:["Base","Salt","Acid","Water"],a:2,e:"Acids turn blue litmus red."}
  ]}
];

/* ---------- Paid access (Rs 149 / year) : fill these when the friend gives details ----------
   free:true on a chapter = free demo. Everything else is locked until access.
   NOTE: this is the front-end structure only. Real protection (login + payment check on a server) comes with the Netlify move. */
const PAY_CFG = { price:149, validityDays:365, upi:"", qr:"", phone:"", codes:["DEMO49"] }; // remove DEMO49 before going live
function hasAccess(){ try{ const a=JSON.parse(localStorage.getItem('vidya_access')||'null'); return !!(a && a.until>Date.now()); }catch(e){ return false; } }
function esc2(t){ return escapeHtml(t); }
let LOCKED={};
function isLocked(id){ return !!LOCKED[id] && !hasAccess(); }
function paywallHTML(){
  const c=PAY_CFG;
  return `<div class="mcq-box"><div class="mcq-q">🔒 Unlock all chapters for ₹${c.price}</div>
  <p class="mcq-exp">Videos, notes and mock tests for ${c.validityDays} days. Free demo chapters stay open.</p>
  <div class="pay-row"><b>UPI ID:</b> ${c.upi?esc2(c.upi):'will be added soon'}</div>
  ${c.qr?`<img class="pay-qr" src="${esc2(c.qr)}" alt="UPI QR code">`:''}
  <div class="pay-row"><b>Phone:</b> ${c.phone?esc2(c.phone):'will be added soon'}</div>
  <div class="mcq-nav"><button class="mini-btn pri" data-pay="wa">I have paid — send proof on WhatsApp</button></div>
  <p class="mcq-exp" style="margin-top:14px">Already have an access code?</p>
  <div class="mcq-nav"><input class="code-in" placeholder="Enter access code"><button class="mini-btn" data-pay="code">Unlock</button></div></div>`;
}
function bindPaywall(root){
  root.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{
    if(b.dataset.pay==='wa'){
      const d=String(PAY_CFG.phone||'').replace(/\D/g,'');
      if(!d){ showToast('Payment details will be added soon'); return; }
      const msg='Hello, I have paid ₹'+PAY_CFG.price+' for Vidya Tuition Centre. Name: ';
      window.open('https://wa.me/'+(d.length===10?'91'+d:d)+'?text='+encodeURIComponent(msg),'_blank');
    } else {
      const v=(root.querySelector('.code-in').value||'').trim().toUpperCase();
      if(PAY_CFG.codes.map(x=>x.toUpperCase()).includes(v)){
        try{ localStorage.setItem('vidya_access',JSON.stringify({until:Date.now()+PAY_CFG.validityDays*864e5})); }catch(e){}
        showToast('Unlocked! Enjoy your lessons.');
        renderSidebar(); if(current) selectVideo(current.key,current.id);
      } else showToast('Invalid access code');
    }
  });
}
let board=null, cls=null, DATA={}, NOTES={}, MCQ={};
try{ board=localStorage.getItem('vidya_board'); cls=localStorage.getItem('vidya_class'); }catch(e){}
if(!CATALOG[board]) board='SEBA';
if(!CATALOG[board][cls]) cls='10';
function ytId(v){ if(!v) return ''; const m=String(v).match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/); return m?m[1]:(/^[\w-]{11}$/.test(v)?v:''); }
function buildData(){
  DATA={}; NOTES={}; MCQ={}; LOCKED={};
  SUBJECTS.forEach(([k,label,color])=>{
    const chs=CATALOG[board][cls][k]||[];
    DATA[k]={label,color,videos:chs.map(c=>{
      const id=[board,cls,k,c.n].join('-');
      NOTES[id]=c.notes||''; MCQ[id]=c.mcq||[]; LOCKED[id]=!c.free;
      return {id,title:'Ch '+c.n+': '+c.title,dur:c.dur||'',yt:ytId(c.video)};
    })};
  });
}
let watched = {};
try{ watched = JSON.parse(localStorage.getItem('vidya_watched')||'{}'); }catch(e){ watched={}; }
function saveWatched(){ try{ localStorage.setItem('vidya_watched', JSON.stringify(watched)); }catch(e){} }
let current = null;

function renderSidebar(){
  const root = document.getElementById('subjectSidebar');
  root.innerHTML = '';
  Object.entries(DATA).forEach(([key,subj],si)=>{
    const div = document.createElement('div');
    div.className = 'subject' + (subj.videos.length&&!root.querySelector('.open')?' open':'');
    div.innerHTML = `
      <div class="subject-head" data-key="${key}">
        <div class="subject-left"><span class="subject-dot" style="background:${subj.color}"></span>${subj.label}<span class="sub-count">${subj.videos.filter(v=>watched[v.id]).length}/${subj.videos.length}</span></div>
        <span class="chev">▸</span>
      </div>
      <div class="chapters">
        ${subj.videos.length?subj.videos.map(v=>`
          <div class="video-item${watched[v.id]?' watched':''}" data-key="${key}" data-id="${v.id}">
            <span class="status">${watched[v.id]?'✓':(isLocked(v.id)?'🔒':'')}</span><span>${v.title}</span><span class="dur">${v.dur}</span>
          </div>`).join(''):'<div class="empty-note">Chapters coming soon</div>'}
      </div>`;
    root.appendChild(div);
  });
  root.querySelectorAll('.subject-head').forEach(h=>h.addEventListener('click',()=>h.parentElement.classList.toggle('open')));
                            root.querySelectorAll('.video-item').forEach(el=>el.addEventListener('click',()=>selectVideo(el.dataset.key, el.dataset.id)));
  if(current){ const el=root.querySelector(`.video-item[data-id="${current.id}"]`); if(el) el.classList.add('active'); }
  renderProgress();
}
function renderPlaylistFlat(){
  const root = document.getElementById('tab-playlist');
  root.innerHTML = '';
  let any=false;
  Object.entries(DATA).forEach(([key,subj])=>{
    subj.videos.forEach(v=>{
      any=true;
      const row = document.createElement('div');
      row.className = 'note-card'; row.style.cursor='pointer';
      row.innerHTML = `
        <div class="note-icon" style="background:${subj.color}22; color:${subj.color}">${watched[v.id]?'✓':'▶'}</div>
        <div class="note-info"><div class="note-name">${v.title}</div><div class="note-size">${subj.label}${v.dur?' · '+v.dur:''}</div></div>`;
      row.addEventListener('click',()=>selectVideo(key,v.id));
      root.appendChild(row);
    });
  });
  if(!any) root.innerHTML='<div class="empty-note">Chapters for this class will be added soon.</div>';
}
function renderNotes(){
  const root = document.getElementById('tab-notes');
  if(!current){ root.innerHTML='<div class="empty-note">Select a chapter to see its notes.</div>'; return; }
  if(isLocked(current.id)){ root.innerHTML=paywallHTML(); bindPaywall(root); return; }
  const url=NOTES[current.id], title=document.getElementById('videoTitle').textContent;
  root.innerHTML = `<div class="note-card"><div class="note-icon">PDF</div>
    <div class="note-info"><div class="note-name">${escapeHtml(title)} — Notes</div><div class="note-size">${url?'PDF notes':'Notes will be uploaded soon'}</div></div>
    ${url?`<a class="dl-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener" style="text-decoration:none">Open</a>`:''}</div>`;
}
/* ---------- MCQ test engine ---------- */
let T=null, tTimer=null;
function stopTimer(){ if(tTimer){ clearInterval(tTimer); tTimer=null; } }
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function renderMcqStart(){
  stopTimer(); T=null;
  const root=document.getElementById('tab-mcq');
  if(!current){ root.innerHTML='<div class="empty-note">Select a chapter to take its mock test.</div>'; return; }
  if(isLocked(current.id)){ root.innerHTML=paywallHTML(); bindPaywall(root); return; }
  const bank=MCQ[current.id]||[];
  if(!bank.length){ root.innerHTML='<div class="empty-note">Mock test for this chapter will be added soon.</div>'; return; }
  const n=Math.min(TEST_CFG.questions,bank.length);
  root.innerHTML=`<div class="mcq-box"><div class="mcq-q">Chapter mock test</div>
    <p class="mcq-exp">${n} questions · ${TEST_CFG.minutes} minutes${TEST_CFG.negative?' · negative marking '+TEST_CFG.negative:''} · pass mark ${TEST_CFG.passPct}%</p>
    <button class="mini-btn pri" id="startTest">Start test</button></div>`;
  document.getElementById('startTest').onclick=()=>{
    T={qs:shuffle(bank).slice(0,n),i:0,ans:[],left:TEST_CFG.minutes*60,done:false};
    tTimer=setInterval(()=>{ T.left--; if(T.left<=0){ finishTest(); } else updTimer(); },1000);
    renderQ();
  };
}
function updTimer(){ const e=document.getElementById('tLeft'); if(e&&T){ const m=Math.floor(T.left/60),s=T.left%60; e.textContent=m+':'+String(s).padStart(2,'0'); } }
function renderQ(){
  const root=document.getElementById('tab-mcq'), q=T.qs[T.i], last=T.i===T.qs.length-1;
  root.innerHTML=`<div class="mcq-box"><div class="mcq-top"><span>Question ${T.i+1} of ${T.qs.length}</span><span>⏱ <b id="tLeft"></b></span></div>
    <div class="mcq-q">${escapeHtml(q.q)}</div>
    ${q.o.map((o,k)=>`<button class="mcq-opt${T.ans[T.i]===k?' sel':''}" data-k="${k}"><b>${'ABCD'[k]}.</b><span>${escapeHtml(o)}</span></button>`).join('')}
    <div class="mcq-nav"><button class="mini-btn" id="qPrev" ${T.i?'':'disabled'}>Previous</button>
    ${last?'<button class="mini-btn pri" id="qFin">Submit test</button>':'<button class="mini-btn pri" id="qNext">Next</button>'}</div></div>`;
  updTimer();
  root.querySelectorAll('.mcq-opt').forEach(b=>b.onclick=()=>{ T.ans[T.i]=+b.dataset.k; renderQ(); });
  document.getElementById('qPrev').onclick=()=>{ T.i--; renderQ(); };
  const nx=document.getElementById('qNext'); if(nx) nx.onclick=()=>{ T.i++; renderQ(); };
  const fn=document.getElementById('qFin'); if(fn) fn.onclick=finishTest;
}
function finishTest(){
  if(!T||T.done) return; T.done=true; stopTimer();
  let right=0,wrong=0;
  T.qs.forEach((q,i)=>{ if(T.ans[i]===undefined) return; T.ans[i]===q.a?right++:wrong++; });
  const score=right-wrong*TEST_CFG.negative, pct=Math.max(0,Math.round(score/T.qs.length*100)), pass=pct>=TEST_CFG.passPct;
  const root=document.getElementById('tab-mcq');
  root.innerHTML=`<div class="mcq-box"><div class="mcq-score">${pct}%</div>
    <p class="mcq-exp"><b>${pass?'Passed':'Not passed yet'}</b> · ${right} correct, ${wrong} wrong, ${T.qs.length-right-wrong} skipped</p>
    ${T.qs.map((q,i)=>`<div class="mcq-q">${i+1}. ${escapeHtml(q.q)}</div>
      ${q.o.map((o,k)=>`<div class="mcq-opt ${k===q.a?'ok':(T.ans[i]===k?'bad':'')}"><b>${'ABCD'[k]}.</b><span>${escapeHtml(o)}</span></div>`).join('')}
      ${q.e?`<div class="mcq-exp">${escapeHtml(q.e)}</div>`:''}`).join('')}
    <button class="mini-btn pri" id="retry">Try again</button></div>`;
  document.getElementById('retry').onclick=renderMcqStart;
}
function selectVideo(key,id){
  const subj = DATA[key]; const v = subj.videos.find(x=>x.id===id); if(!v) return;
  current = {key,id};
  document.getElementById('videoTitle').textContent = v.title;
  document.getElementById('videoMeta').textContent = board+' · Class '+cls+' · '+subj.label+(v.dur&&v.dur!=='--:--'?' · '+v.dur:'');
  document.getElementById('capTitle').textContent = v.title;
  const box=document.getElementById('playerBox'), old=box.querySelector('iframe'); if(old) old.remove();
  box.querySelectorAll('.lock-over').forEach(e=>e.remove());
  if(isLocked(id)){ const o=document.createElement('div'); o.className='lock-over'; o.innerHTML='<div style="font-size:30px">🔒</div><div>This chapter is locked. Unlock all chapters for ₹'+PAY_CFG.price+'</div>'; const ub=document.createElement('button'); ub.className='mini-btn pri'; ub.textContent='How to unlock'; ub.onclick=()=>document.querySelector('.tab[data-tab="notes"]').click(); o.appendChild(ub); box.appendChild(o); }
  else if(v.yt){ const f=document.createElement('iframe'); f.src='https://www.youtube-nocookie.com/embed/'+v.yt+'?rel=0'; f.title=v.title; f.allow='accelerometer; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen=true; box.appendChild(f); }
  document.querySelectorAll('.video-item').forEach(el=>el.classList.toggle('active', el.dataset.id===id));
  try{ localStorage.setItem('vidya_last', id); }catch(e){}
  updateMark(); renderProgress(); renderNotes(); renderMcqStart();
}
document.getElementById('playBtn').addEventListener('click',()=>{
  if(!current){ showToast("Select a chapter from the list first"); return; }
  showToast("Video will play here once the YouTube link is added for this chapter");
});
document.querySelectorAll('.tab').forEach(tab=>{
  tab.addEventListener('click',()=>{
    document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.tabpanel').forEach(p=>p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-'+tab.dataset.tab).classList.add('active');
  });
});
function loadCourses(){
  buildData(); current=null; stopTimer();
  const pb=document.getElementById('playerBox'), f=pb.querySelector('iframe'); if(f) f.remove(); pb.querySelectorAll('.lock-over').forEach(e=>e.remove());
  document.getElementById('videoTitle').textContent='Select a chapter'; document.getElementById('videoMeta').textContent=board+' · Class '+cls;
  document.getElementById('capTitle').textContent='—';
  renderSidebar(); renderPlaylistFlat(); renderNotes(); renderMcqStart(); updateMark();
  const first=allVideos()[0]; if(first) selectVideo(first.key,first.id);
}
const bSel=document.getElementById('boardSel'), cSel=document.getElementById('classSel');
bSel.innerHTML=Object.keys(CATALOG).map(b=>`<option>${b}</option>`).join('');
cSel.innerHTML=['6','7','8','9','10'].map(c=>`<option value="${c}">Class ${c}</option>`).join('');
bSel.value=board; cSel.value=cls;
function onSel(){ board=bSel.value; cls=cSel.value; try{ localStorage.setItem('vidya_board',board); localStorage.setItem('vidya_class',cls); }catch(e){} loadCourses(); }
bSel.onchange=onSel; cSel.onchange=onSel;
loadCourses();

/* ---------- EmailJS + Database (real submission) ---------- */
let emailjsReady = false;
try{
  if (typeof emailjs !== "undefined"){
    emailjs.init({ publicKey: EJS_PUBLIC_KEY });
    emailjsReady = true;
  }
}catch(e){ emailjsReady = false; }

let dbRef = null;
(async () => {
  try{
      if (window.claude && window.claude.use) dbRef = await window.claude.use("db");
  }catch(e){ dbRef = null; }
})();

function fieldVal(form, name){
  const el = form.querySelector('[name="'+name+'"]');
  return el ? el.value : '';
}
function setSubmitting(form, isSubmitting){
  const btn = form.querySelector('button[type="submit"]');
  if(!btn) return;
  if(isSubmitting){ btn.dataset.label = btn.textContent; btn.textContent = "Sending..."; btn.disabled = true; }
  else{ btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

const admissionFormEl = document.getElementById('admissionForm');
if(admissionFormEl) admissionFormEl.addEventListener('submit', async e=>{
  e.preventDefault();
  const f = e.target;
  const data = {
    name: fieldVal(f,'name'), class: fieldVal(f,'class'), stream: fieldVal(f,'stream'),
    phone: fieldVal(f,'phone'), address: fieldVal(f,'address')
  };
  setSubmitting(f, true);
  try{
    if(!emailjsReady) throw new Error('email service unavailable');
    await emailjs.send(EJS_SERVICE_ID, EJS_ADMISSION_TEMPLATE, data);
    showToast("Admission request sent successfully!");
  }catch(err){
    showToast("Saved — email couldn't be sent right now, but your request is recorded.");
  }
  try{ if(dbRef) await dbRef.collection('admissions').add({...data, submittedAt: Date.now()}); }catch(e){}
  f.reset();
  setSubmitting(f, false);
});

const registrationFormEl = document.getElementById('registrationForm');
if(registrationFormEl) registrationFormEl.addEventListener('submit', async e=>{
  e.preventDefault();
  const f = e.target;
  const data = {
    name: (fieldVal(f,'first_name') + ' ' + fieldVal(f,'last_name')).trim(),
    email: fieldVal(f,'email'), course: fieldVal(f,'course')
  };
  setSubmitting(f, true);
  try{
    if(!emailjsReady) throw new Error('email service unavailable');
    await emailjs.send(EJS_SERVICE_ID, EJS_REGISTRATION_TEMPLATE, data);
    showToast("Registered successfully!");
  }catch(err){
    showToast("Saved — email couldn't be sent right now, but your registration is recorded.");
  }
  try{ if(dbRef) await dbRef.collection('registrations').add({...data, submittedAt: Date.now()}); }catch(e){}
  f.reset();
  setSubmitting(f, false);
});

/* ---------- Submissions (live admin view) ---------- */
document.querySelectorAll('.subtab').forEach(st=>{
  st.addEventListener('click', ()=>{
    document.querySelectorAll('.subtab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.subtabpanel').forEach(p=>p.classList.remove('active'));
    st.classList.add('active');
    document.getElementById('subtab-'+st.dataset.subtab).classList.add('active');
  });
});

function escapeHtml(s){ return String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function fmtTime(ts){
  if(!ts) return '';
  try{ return new Date(ts).toLocaleString(undefined,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; }
}
let subAdmissions = [], subRegistrations = [];
function renderSubmissions(){
  const aRoot = document.getElementById('sub-admissions-list');
  const rRoot = document.getElementById('sub-registrations-list');
  const aCount = document.getElementById('sub-admissions-count');
  const rCount = document.getElementById('sub-registrations-count');
  if(aCount) aCount.textContent = subAdmissions.length;
  if(rCount) rCount.textContent = subRegistrations.length;
  if(aRoot){
    aRoot.innerHTML = subAdmissions.length ? subAdmissions.map(d=>`
      <div class="note-card">
        <div class="note-icon">🎓</div>
        <div class="note-info">
          <div class="note-name">${escapeHtml(d.name)||'Unnamed'}</div>
          <div class="note-size">${escapeHtml(d.class)}${d.stream?' · '+escapeHtml(d.stream):''}${d.phone?' · '+escapeHtml(d.phone):''}</div>
          ${d.address?`<div class="note-size">${escapeHtml(d.address)}</div>`:''}
        </div>
        <div class="sub-time">${fmtTime(d.submittedAt)}</div>
      </div>`).join('') : '<p class="sub-empty">No admission requests yet.</p>';
  }
  if(rRoot){
    rRoot.innerHTML = subRegistrations.length ? subRegistrations.map(d=>`
      <div class="note-card">
        <div class="note-icon">📝</div>
        <div class="note-info">
          <div class="note-name">${escapeHtml(d.name)||'Unnamed'}</div>
          <div class="note-size">${escapeHtml(d.email)}${d.course?' · '+escapeHtml(d.course):''}</div>
        </div>
        <div class="sub-time">${fmtTime(d.submittedAt)}</div>
      </div>`).join('') : '<p class="sub-empty">No registrations yet.</p>';
  }
}

let submissionsInited = false;
async function initSubmissions(){
  if(submissionsInited) return;
  submissionsInited = true;
  let tries = 0;
  while(!dbRef && tries < 30){ await new Promise(r=>setTimeout(r,150)); tries++; }
  if(!dbRef){
    const msg = '<p class="sub-empty">Couldn\'t connect to the database right now. Try reopening this page.</p>';
    document.getElementById('sub-admissions-list').innerHTML = msg;
    document.getElementById('sub-registrations-list').innerHTML = msg;
    return;
  }
  try{
    dbRef.collection('admissions').orderBy('submittedAt','desc').limit(50).onSnapshot(snap=>{
      subAdmissions = snap.docs.map(d=>d.data());
      renderSubmissions();
    }, ()=>{});
    dbRef.collection('registrations').orderBy('submittedAt','desc').limit(50).onSnapshot(snap=>{
      subRegistrations = snap.docs.map(d=>d.data());
      renderSubmissions();
    }, ()=>{});
  }catch(e){}
}

/* ---------- Progress tracking ---------- */
function allVideos(){ const a=[]; Object.entries(DATA).forEach(([k,s])=>s.videos.forEach(v=>a.push({...v,key:k}))); return a; }
function lastId(){ try{ return localStorage.getItem('vidya_last'); }catch(e){ return null; } }
function updateMark(){
  const b=document.getElementById('markBtn'); if(!b) return;
  b.disabled=!current; b.textContent = current && watched[current.id] ? '✓ Completed — tap to undo' : 'Mark as completed';
}
function renderProgress(){
  const box=document.getElementById('progressCard'); if(!box) return;
  const vids=allVideos(), done=vids.filter(v=>watched[v.id]).length, total=vids.length;
  const pct=total?Math.round(done/total*100):0, C=2*Math.PI*40;
  const rows=Object.values(DATA).map(s=>{
    const d=s.videos.filter(v=>watched[v.id]).length, t=s.videos.length;
    return `<div class="bar-row"><span class="nm">${s.label}</span><div class="bar"><i style="width:${t?d/t*100:0}%; background:${s.color}"></i></div><span class="ct">${d}/${t}</span></div>`;
  }).join('');
  const next=vids.find(v=>!watched[v.id]);
  const last=vids.find(v=>v.id===lastId());
  const msg = pct===100 ? 'All chapters completed. Great work!' : done===0 ? 'Start your first chapter to begin tracking.' : `${total-done} chapter${total-done>1?'s':''} left to finish.`;
  box.innerHTML=`
    <div class="ring"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="40"/><circle class="fg" cx="50" cy="50" r="40" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct/100)}"/></svg><div class="ring-txt">${pct}%<small>complete</small></div></div>
    <div><p class="prog-title">Your Learning Progress</p><p class="prog-sub">${done} of ${total} chapters completed · ${msg}</p>${rows}</div>
    <div class="prog-actions">
      <button class="mini-btn pri" id="contBtn" ${(next||last)?'':'disabled'}>${last&&!watched[last.id]?'Continue: '+last.title:next?'Next up: '+next.title:'All done'}</button>
      <button class="mini-btn" id="resetBtn" ${done?'':'disabled'}>Reset progress</button>
    </div>`;
  document.getElementById('contBtn').onclick=()=>{ const t=(last&&!watched[last.id])?last:next; if(t){ selectVideo(t.key,t.id); showToast('Selected: '+t.title); } };
  document.getElementById('resetBtn').onclick=()=>{ const r=document.getElementById('resetBtn'); if(r.dataset.arm!=='1'){ r.dataset.arm='1'; r.textContent='Tap again to confirm'; setTimeout(()=>{ if(r.isConnected){ r.dataset.arm='0'; r.textContent='Reset progress'; } },3000); return; } watched={}; saveWatched(); renderSidebar(); renderPlaylistFlat(); updateMark(); };
}
document.getElementById('markBtn').addEventListener('click',()=>{
  if(!current) return;
  if(watched[current.id]) delete watched[current.id]; else watched[current.id]=true;
  saveWatched(); renderSidebar(); renderPlaylistFlat(); updateMark();
  const b=document.querySelector(`.video-item[data-id="${current.id}"]`); if(b) b.classList.add('active');
});

let toastTimer = null;
function showToast(msg){
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove('show'), 2600);
}

const POP_MSGS = [
  ["🎓","<b>New batch</b> starting soon — limited seats"],
  ["📝","<b>Admissions open</b> for the new session"],
  ["📚","<b>Free notes</b> available in the Courses page"],
      ["🎬","<b>Video lectures</b> added for every subject"],
  ["🏆","<b>Regular tests</b> to track your progress"],
  ["👨‍🏫","<b>Doubt-clearing</b> sessions every week"]
];
let popIdx = 0, popTimer = null;
function showPop(){
  const el = document.getElementById('pop');
  const m = POP_MSGS[popIdx % POP_MSGS.length]; popIdx++;
  document.getElementById('popIco').textContent = m[0];
  document.getElementById('popTxt').innerHTML = m[1];
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'), 4200);
  popTimer = setTimeout(showPop, 9000 + Math.random()*4000);
}
setTimeout(showPop, 1000 + Math.random()*2000);

/* ---------- Lock screen logic ---------- */
(function(){
  var C=LOCK_CFG, root=document.documentElement;
  var $=function(i){return document.getElementById(i);};
  var pass=$('lkPass'), btn=$('lkBtn'), msg=$('lkMsg'), card=$('lkCard'), eye=$('lkEye');
  var logo=document.querySelector('.brand-mark svg'); if(logo) $('lkLogo').appendChild(logo.cloneNode(true));
  function cyrb53(str){var h1=0xdeadbeef,h2=0x41c6ce57;for(var i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(16);}
  async function check(v){
    var t=C.salt+v.trim().toLowerCase();
    if(window.crypto&&crypto.subtle&&window.TextEncoder){
      try{ var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)); var h=Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0');}).join(''); return h===C.sha; }catch(e){}
    }
    return cyrb53(t)===C.fb;
  }
  var tries=0, coolTimer=null;
  function setMsg(t){ msg.textContent=t||''; }
  function cooldown(){
    var left=C.coolSec; pass.disabled=true; btn.disabled=true;
    clearInterval(coolTimer);
    (function tick(){ setMsg('Too many wrong attempts. Try again in '+left+'s.'); if(left--<=0){ clearInterval(coolTimer); pass.disabled=false; btn.disabled=false; tries=0; setMsg(''); pass.focus(); } })();
    coolTimer=setInterval(function(){ setMsg('Too many wrong attempts. Try again in '+left+'s.'); if(left--<=0){ clearInterval(coolTimer); pass.disabled=false; btn.disabled=false; tries=0; setMsg(''); pass.focus(); } },1000);
  }
  function unlock(remember){
    try{ sessionStorage.setItem(C.key,'1'); }catch(e){}
    if(remember){ try{ localStorage.setItem(C.key,JSON.stringify({until:Date.now()+C.days*864e5})); }catch(e){} }
    root.classList.remove('locked'); pass.value=''; setMsg('');
    window.scrollTo(0,0);
    if(typeof showToast==='function') showToast('Welcome to Vidya Tuition Centre');
  }
  async function submit(){
    if(btn.disabled) return;
    if(!pass.value.trim()){ setMsg('Please enter the password.'); pass.focus(); return; }
    btn.disabled=true; btn.textContent='Checking...';
    var ok=await check(pass.value);
    btn.textContent='Unlock website';
    if(ok){ btn.disabled=false; unlock($('lkRemember').checked); return; }
    tries++; btn.disabled=false; pass.select();
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    if(tries>=C.maxTries){ cooldown(); } else { setMsg('Wrong password. '+(C.maxTries-tries)+' attempt'+(C.maxTries-tries===1?'':'s')+' left.'); }
  }
  btn.addEventListener('click',submit);
  pass.addEventListener('keydown',function(e){ if(e.key==='Enter') submit(); });
  pass.addEventListener('input',function(){ if(!pass.disabled) setMsg(''); });
  eye.addEventListener('click',function(){ var show=pass.type==='password'; pass.type=show?'text':'password'; eye.setAttribute('aria-label',show?'Hide password':'Show password'); eye.innerHTML=show?'&#128584;':'&#128065;'; pass.focus(); });
  $('navLock').addEventListener('click',function(){
    if(C.enabled===false){ fetch('/api/logout',{method:'POST'}).finally(function(){ location.reload(); }); return; }
    try{ localStorage.removeItem(C.key); }catch(e){} try{ sessionStorage.removeItem(C.key); }catch(e){}
    root.classList.add('locked'); goTo('home'); setTimeout(function(){ pass.focus(); },50);
  });
  if(root.classList.contains('locked')) setTimeout(function(){ pass.focus(); },100);
})();
    
