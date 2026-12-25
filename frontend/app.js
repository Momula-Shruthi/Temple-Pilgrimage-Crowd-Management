// ================================================================
// APP.JS
// ================================================================
let APP = { role:'pilgrim', user:'', temple:'', otp:'', mob:'', chart:null };

// ── PARTICLES (warm saffron/orange dots) ─────────────────────────
(function(){
  const cv=document.getElementById('ptcl'); if(!cv) return;
  const cx=cv.getContext('2d');
  let W,H,pts=[];
  function rsz(){ W=cv.width=window.innerWidth; H=cv.height=window.innerHeight; }
  rsz(); window.addEventListener('resize',rsz);
  for(let i=0;i<55;i++) pts.push({
    x:Math.random()*2000, y:Math.random()*2000,
    r:Math.random()*2.2+0.5, vx:(Math.random()-.5)*.25, vy:-Math.random()*.35-.07,
    a:Math.random()*.4+.08,
    c:['#e07020','#f59030','#f5c030','#e8a040','#d4820a'][Math.floor(Math.random()*5)]
  });
  function draw(){
    cx.clearRect(0,0,W,H);
    pts.forEach(p=>{
      cx.beginPath(); cx.arc(p.x%W, p.y%H, p.r, 0, Math.PI*2);
      cx.fillStyle=p.c; cx.globalAlpha=p.a; cx.fill();
      p.x+=p.vx; p.y+=p.vy;
      if(p.y<0) p.y=H; if(p.x<0) p.x=W; if(p.x>W) p.x=0;
      p.a+=(Math.random()-.5)*.02; p.a=Math.max(.04,Math.min(.5,p.a));
    });
    cx.globalAlpha=1; requestAnimationFrame(draw);
  }
  draw();
})();

// ── IMAGE INJECTION ───────────────────────────────────────────────
function injectImages(){
  ['somnath','dwaraka','ambaji','pavagadh'].forEach(t=>{
    const th=document.getElementById('th-'+t); if(th) th.src=TIMGS[t];
    const ti=document.getElementById('ti-'+t); if(ti) ti.src=TIMGS[t];
  });
  setLoginBg('somnath');
}

function setLoginBg(t){
  const el=document.getElementById('loginPhotoBg');
  if(el) el.style.backgroundImage=`url('${TIMGS[t]}')`;
}

function setPageBg(id, t){
  const el=document.getElementById(id);
  if(el) el.style.backgroundImage=`url('${TIMGS[t]}')`;
}

// ── NAVIGATION ───────────────────────────────────────────────────
function showPage(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0,0);
}

// ── LOGIN ────────────────────────────────────────────────────────
function switchRole(btn, role){
  document.querySelectorAll('.role-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active'); APP.role=role;
  document.getElementById('flPilgrim').style.display = role==='pilgrim'?'':'none';
  document.getElementById('flPolice').style.display  = role==='police' ?'':'none';
  document.getElementById('flAuth').style.display    = role==='authority'?'':'none';
}

function sendOTP(){
  const mob=document.getElementById('pMobile').value.trim();
  if(!mob||mob.replace(/\D/g,'').length<10){ toast('Please enter a valid mobile number','err'); return; }
  APP.mob=mob; APP.otp=String(Math.floor(100000+Math.random()*900000));
  document.getElementById('stepOTP').style.display='';
  document.getElementById('otpShow').textContent=APP.otp;
  toast('OTP sent! Demo: '+APP.otp,'ok');
}

function resendOTP(){
  APP.otp=String(Math.floor(100000+Math.random()*900000));
  document.getElementById('otpShow').textContent=APP.otp;
  toast('New OTP: '+APP.otp,'ok');
}

function omv(el,idx){
  el.value=el.value.replace(/[^0-9]/g,'');
  const bs=document.querySelectorAll('.ob');
  if(el.value&&idx<5) bs[idx+1].focus();
  if(!el.value&&idx>0) bs[idx-1].focus();
}

function verifyOTP(){
  const entered=Array.from(document.querySelectorAll('.ob')).map(b=>b.value).join('');
  if(entered.length<6){ toast('Enter all 6 digits','err'); return; }
  if(entered===APP.otp){
    APP.user=APP.mob;
    DB.addSession({role:'pilgrim',user:APP.user,action:'login'});
    finishLogin();
  } else {
    toast('Incorrect OTP. Try again.','err');
    document.querySelectorAll('.ob').forEach(b=>{ b.value=''; b.style.borderColor='#fca5a5'; });
    setTimeout(()=>document.querySelectorAll('.ob').forEach(b=>b.style.borderColor=''),1500);
    document.querySelectorAll('.ob')[0].focus();
  }
}

function staffLogin(role){
  const creds={police:{id:'POL001',pw:'police123'},authority:{id:'AUTH001',pw:'auth123'}};
  const id=(document.getElementById(role==='police'?'polBadge':'authId')||{}).value?.trim();
  const pw=(document.getElementById(role==='police'?'polPass':'authCode')||{}).value;
  if(!id||!pw){ toast('Please fill in all fields','err'); return; }
  const c=creds[role];
  if(id===c.id&&pw===c.pw){ APP.user=id; DB.addSession({role,user:id,action:'login'}); finishLogin(); }
  else toast('Invalid credentials','err');
}

function finishLogin(){
  const lbl={pilgrim:'Pilgrim',police:'Police Officer',authority:'Temple Authority'}[APP.role];
  const txt=lbl+' — '+APP.user;
  ['nu1','nu2'].forEach(id=>{ const e=document.getElementById(id); if(e) e.textContent=txt; });
  showPage('templePage');
  toast('Welcome, '+lbl+'!','ok');
}

function logout(){
  if(APP.chart){ APP.chart.destroy(); APP.chart=null; }
  APP={role:'pilgrim',user:'',temple:'',otp:'',mob:'',chart:null};
  document.querySelectorAll('.ob').forEach(b=>b.value='');
  const os=document.getElementById('stepOTP'); if(os) os.style.display='none';
  const pm=document.getElementById('pMobile'); if(pm) pm.value='';
  showPage('loginPage');
}

// ── TEMPLE SELECT ────────────────────────────────────────────────
function selectTemple(t){
  APP.temple=t;
  const info=TEMPLES[t];
  const hi=document.getElementById('himg'); if(hi) hi.src=TIMGS[t];
  document.getElementById('hname').textContent=info.name;
  document.getElementById('hloc').textContent=info.location;
  document.getElementById('dashLbl').textContent=info.name;
  setPageBg('dashBg',t); setPageBg('featBg',t); setPageBg('tselBg',t);
  buildOptions(); showPage('dashPage');
}

// ── OPTIONS ──────────────────────────────────────────────────────
const OPTS=[
  {id:'crowd',     title:'Crowd Analysis',  desc:'RF & XGBoost crowd prediction', roles:['pilgrim','police','authority'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>'},
  {id:'booking',   title:'Book a Visit',    desc:'Reserve your visit date & ticket', roles:['pilgrim'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'},
  {id:'history',   title:'Temple History',  desc:'Discover the heritage', roles:['pilgrim','police','authority'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>'},
  {id:'route',     title:'Route to Temple', desc:'Directions from your location', roles:['pilgrim'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>'},
  {id:'missing',   title:'Missing Person',  desc:'Report & search missing persons', roles:['pilgrim','police','authority'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>'},
  {id:'complaint', title:'Complaint Box',   desc:'Submit feedback or complaint', roles:['pilgrim','police','authority'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'}
  ,
  {id:'database', title:'Database Records', desc:'View user-submitted temple data', roles:['police','authority'],
   ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>'}
];

function buildOptions(){
  const g=document.getElementById('ogrid'); g.innerHTML='';
  OPTS.filter(o=>o.roles.includes(APP.role)).forEach(o=>{
    g.innerHTML+=`<div class="oc" onclick="loadFeat('${o.id}')"><div class="oico">${o.ico}</div><h4>${o.title}</h4><p>${o.desc}</p></div>`;
  });
}

// ── FEATURE LOADER ───────────────────────────────────────────────
const FLBL={crowd:'Crowd Analysis',booking:'Book a Visit',history:'Temple History',route:'Route to Temple',missing:'Missing Persons',complaint:'Complaint Box',database:'Database Records'};

function loadFeat(id){
  if(APP.chart){ APP.chart.destroy(); APP.chart=null; }
  document.getElementById('featLbl').textContent=FLBL[id];
  const fc=document.getElementById('fcnt'); fc.innerHTML='';
  ({crowd:bCrowd,booking:bBooking,history:bHistory,route:bRoute,missing:bMissing,complaint:bComplaint,database:bDatabase})[id]();
  showPage('featurePage');
}

// ================================================================
// 1. CROWD ANALYSIS
// ================================================================
function bCrowd(){
  const t=APP.temple, info=TEMPLES[t];
  const stats=MLEngine.getDatasetStats();
  const status=MLEngine.getStatus();
  const latestDataDate=stats.dateTo;
  const earliestDataDate=stats.dateFrom;
  const defaultStartIdx=Math.max(0, DATASET.length-90);
  const from=DATASET[defaultStartIdx]?.dt || earliestDataDate;
  const to=latestDataDate;

  // Quick stats from dataset
  const allV=DATASET.map(r=>r.v);
  const avg=Math.round(allV.reduce((a,b)=>a+b,0)/allV.length);
  const mx=Math.max(...allV), mn=Math.min(...allV);
  const highDays=DATASET.filter(r=>r.lv==='High').length;

  const dotCls = status.done ? 'ml-dot ready' : 'ml-dot';
  const mlStatusText = status.done
    ? `Python ML API ready - <strong>${status.model||'Ensemble model'}</strong> | Records: <strong>${(status.records||DATASET.length).toLocaleString()}</strong>`
    : 'Waiting for Python ML API at localhost:8000...';
  const mlStatusHtml = `
    <div class="ml-status">
      <div class="${dotCls}" id="mlDot"></div>
      <span id="mlStatusTxt">${mlStatusText}</span>
    </div>`;

  document.getElementById('fcnt').innerHTML = `
<div style="margin-bottom:1.5rem">
  <h3 class="ftitle">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
    Crowd Analysis — ${info.name}
  </h3>
  ${mlStatusHtml}

  <div class="srow">
    <div class="sc"><div class="sv vg">${avg.toLocaleString()}</div><div class="sl">Dataset Average</div></div>
    <div class="sc"><div class="sv vh">${mx.toLocaleString()}</div><div class="sl">All-time Peak</div></div>
    <div class="sc"><div class="sv vl">${mn.toLocaleString()}</div><div class="sl">All-time Low</div></div>
    <div class="sc"><div class="sv vg">${highDays}</div><div class="sl">High Crowd Days</div></div>
  </div>

  <div class="mlbox" id="pred7box">
    <h5>Python ML Prediction - Next 7 Days</h5>
    <div class="pchips" id="pred7chips"><span class="pc">Waiting for Python API...</span></div>
  </div>

  <div class="cwrap">
    <h4 style="font-family:'Cormorant Garamond',serif;color:var(--brown);font-size:1.18rem;margin-bottom:1rem">
      Visitor Trend with ML Predictions
    </h4>
    <div class="drow">
      <div class="fg"><label>From Date</label><input type="date" id="fd" value="${from}" min="${earliestDataDate}" max="${latestDataDate}"/></div>
      <div class="fg"><label>To Date</label><input type="date" id="fd2" value="${to}" min="${earliestDataDate}" max="${latestDataDate}"/></div>
      <button class="bprim" style="padding:.7rem 1.1rem;font-size:.85rem;white-space:nowrap" onclick="updateChart()">Update Graph</button>
    </div>
    <canvas id="cChart"></canvas>
    <p class="cnote">
      <span style="display:inline-block;width:12px;height:12px;background:#16a34a;border-radius:2px;vertical-align:middle;margin-right:4px"></span>Low &nbsp;
      <span style="display:inline-block;width:12px;height:12px;background:#ea6a00;border-radius:2px;vertical-align:middle;margin-right:4px"></span>Medium &nbsp;
      <span style="display:inline-block;width:12px;height:12px;background:#dc2626;border-radius:2px;vertical-align:middle;margin-right:4px"></span>High &nbsp;|&nbsp;
      <span style="color:var(--orange);font-weight:700">— RF</span> &nbsp;
      <span style="color:#3b6fd4;font-weight:700">— XGBoost</span> &nbsp;
      <span style="color:#166534;font-weight:700">Ensemble ML</span> &nbsp;
      Dataset: ${stats.dateFrom} to ${stats.dateTo} (${DATASET.length} records)
    </p>
  </div>
</div>`;

  // Draw initial chart immediately
  updateChart();

  // Wire up ML when ready
  MLEngine.onReady(async s=>{
    const dot=document.getElementById('mlDot');
    const txt=document.getElementById('mlStatusTxt');
    if(dot){ dot.className='ml-dot ready'; }
    if(txt) txt.innerHTML=`Python ML API ready - <strong>${s.model||'Ensemble model'}</strong> | Records: <strong>${(s.records||DATASET.length).toLocaleString()}</strong>`;
    // Fill 7-day predictions
    let preds=[];
    try {
      preds=await MLEngine.predict7Days();
    } catch(err) {
      console.error(err);
      const box=document.getElementById('pred7chips');
      if(box) box.innerHTML='<span class="pc">Python API prediction failed.</span>';
      return;
    }
    const chips=preds.map(p=>{
      const lc=p.level==='Low'?'lp-l':p.level==='Medium'?'lp-m':'lp-h';
      return `<span class="pc">
        <b>${p.day} ${p.date.slice(5)}</b>: ${p.ensemble.toLocaleString()}
        <span class="lp ${lc}" style="font-size:.64rem;padding:.08rem .4rem">${p.level}</span>
        <span class="mc-pill mc-rf" style="font-size:.63rem;padding:.06rem .38rem;border-radius:12px">RF:${p.rf.toLocaleString()}</span>
        <span class="mc-pill mc-xgb" style="font-size:.63rem;padding:.06rem .38rem;border-radius:12px">XGB:${p.xgb.toLocaleString()}</span>
      </span>`;
    }).join('');
    const box=document.getElementById('pred7chips');
    if(box) box.innerHTML=chips;
    // Redraw chart with ML overlay
    updateChart();
  });
}

async function updateChart(){
  const from=document.getElementById('fd')?.value;
  const to=document.getElementById('fd2')?.value;
  if(!from||!to||from>to){ toast('Invalid date range','err'); return; }

  const recs=MLEngine.getRecordsBetween(from,to);
  if(!recs.length){ toast('No data in this range','err'); return; }

  const step=Math.max(1,Math.floor(recs.length/80));
  const fil=recs.filter((_,i)=>i%step===0);

  const labels=fil.map(r=>r.dt.slice(5));
  const actual=fil.map(r=>r.v);
  const bgClrs=fil.map(r=>r.lv==='Low'?'rgba(22,163,74,0.6)':r.lv==='Medium'?'rgba(234,106,0,0.6)':'rgba(220,38,38,0.6)');

  // ML lines come from the Python API.
  const status=MLEngine.getStatus();
  const rfLine=[], xgbLine=[], ensembleLine=[];
  if(status.done){
    try {
      const predictions=await MLEngine.predictRange(from,to);
      const predByDate=Object.fromEntries(predictions.map(p=>[p.date,p]));
      fil.forEach(r=>{
        const p=predByDate[r.dt];
        rfLine.push(p ? p.rf : null);
        xgbLine.push(p ? p.xgb : null);
        ensembleLine.push(p ? p.ensemble : null);
      });
    } catch(err) {
      console.error(err);
      toast('Python ML API is not running. Start ml_server.py to see prediction lines.','err');
    }
  }

  if(APP.chart){ APP.chart.destroy(); APP.chart=null; }

  const ctx=document.getElementById('cChart')?.getContext('2d');
  if(!ctx){ console.warn('cChart canvas not found'); return; }

  const datasets=[
    {type:'bar',label:'Actual Visitors',data:actual,backgroundColor:bgClrs,borderRadius:3,order:3,barPercentage:0.85}
  ];
  if(rfLine.length){
    datasets.push({type:'line',label:'Random Forest',data:rfLine,borderColor:'#e07020',borderWidth:2,pointRadius:0,tension:0.35,fill:false,order:1});
    datasets.push({type:'line',label:'XGBoost',data:xgbLine,borderColor:'#3b6fd4',borderWidth:2,borderDash:[5,3],pointRadius:0,tension:0.35,fill:false,order:2});
    datasets.push({type:'line',label:'Ensemble ML',data:ensembleLine,borderColor:'#166534',borderWidth:2.5,pointRadius:0,tension:0.35,fill:false,order:0});
  }

  APP.chart=new Chart(ctx,{
    data:{labels,datasets},
    options:{
      responsive:true,
      maintainAspectRatio:false,
      plugins:{
        legend:{labels:{color:getComputedStyle(document.body).getPropertyValue('--brown')||'#7a3a10',font:{size:11,family:'Nunito'}}},
        tooltip:{
          backgroundColor:'rgba(255,250,240,0.96)',titleColor:'#7a3a10',bodyColor:'#6b3a18',
          borderColor:'rgba(224,112,32,0.3)',borderWidth:1,
          callbacks:{
            afterBody:ctx2=>{
              const idx=ctx2[0].dataIndex;
              return `Crowd Level: ${fil[idx]?.lv||''}`;
            }
          }
        }
      },
      scales:{
        x:{ticks:{color:'#9a6040',maxTicksLimit:14,font:{size:10}},grid:{color:'rgba(224,112,32,0.08)'}},
        y:{beginAtZero:false,ticks:{color:'#9a6040',callback:v=>v.toLocaleString()},grid:{color:'rgba(224,112,32,0.08)'},title:{display:true,text:'Daily Visitors',color:'#9a6040',font:{size:11}}}
      }
    }
  });
}

// ================================================================
// 2. BOOKING
// ================================================================
function bBooking(){
  const today=new Date().toISOString().split('T')[0];
  const slots=renderSlotOptions();
  document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
  Book a Visit — ${TEMPLES[APP.temple].name}
</h3>
<div class="card" style="max-width:640px">
  <div class="fg"><label>Full Name</label><input type="text" id="bn" placeholder="Your full name"/></div>
  <div class="frow">
    <div class="fg"><label>Visit Date</label><input type="date" id="bd" min="${today}" onchange="showForecast()"/></div>
    <div class="fg"><label>No. of Tickets</label><input type="number" id="bt" min="1" max="20" value="1"/></div>
  </div>
  <div class="fg"><label>Slot Booking</label><select id="bslot" onchange="updateSlotPreview()">${slots}</select></div>
  <div class="queue-panel" id="slotPreview">${renderQueuePreview('')}</div>
  <div id="fcst"></div>
  <div class="frow">
    <div class="fg"><label>Mobile Number</label><input type="tel" id="bm" placeholder="10-digit mobile"/></div>
    <div class="fg"><label>Email Address</label><input type="email" id="be" placeholder="your@email.com"/></div>
  </div>
  <div class="fg"><label>Home Address</label><input type="text" id="ba" placeholder="Full address"/></div>
  <div class="fg"><label>Special Requirements</label><textarea id="bx" placeholder="Wheelchair access, prasad booking, etc."></textarea></div>
  <button class="bprim" onclick="submitBooking()">Confirm Booking</button>
  <div class="okmsg" id="bokmsg"></div>
</div>`;
}

function renderSlotOptions(){
  const slots=[
    '06:00 AM - 07:00 AM','07:00 AM - 08:00 AM','08:00 AM - 09:00 AM',
    '09:00 AM - 10:00 AM','10:00 AM - 11:00 AM','11:00 AM - 12:00 PM',
    '02:00 PM - 03:00 PM','03:00 PM - 04:00 PM','04:00 PM - 05:00 PM',
    '05:00 PM - 06:00 PM','06:00 PM - 07:00 PM','07:00 PM - 08:00 PM'
  ];
  return '<option value="">Select a darshan slot</option>'+slots.map(s=>`<option>${s}</option>`).join('');
}

function estimateSlotQueue(slot){
  if(!slot) return {position:'-', wait:'-', status:'Select a slot'};
  const hour=parseInt(slot.slice(0,2),10);
  const busy={7:18,8:24,9:22,10:16,17:20,18:26,19:21}[hour] || 9;
  return {
    position:busy,
    wait:Math.max(0,(busy-1)*5),
    status:busy>20?'Heavy Queue':busy>12?'Moderate Queue':'On Time'
  };
}

function renderQueuePreview(slot){
  const q=estimateSlotQueue(slot);
  return `<div class="qitem"><b>${q.position}</b><span>Queue Status</span></div>
    <div class="qitem"><b>${q.wait}${q.wait==='-'?'':' min'}</b><span>Waiting Time Estimation</span></div>
    <div class="qitem"><b>${q.status}</b><span>Current Slot Load</span></div>`;
}

function updateSlotPreview(){
  const slot=v('bslot');
  const el=document.getElementById('slotPreview');
  if(el) el.innerHTML=renderQueuePreview(slot);
}

async function showForecast(){
  const date=document.getElementById('bd')?.value; if(!date) return;
  const d=new Date(date);
  const mo=d.getMonth()+1;
  // Use dataset monthly avg as quick estimate while model trains
  const monthRecs=DATASET.filter(r=>r.mo===mo);
  const histAvg=monthRecs.length?Math.round(monthRecs.reduce((s,r)=>s+r.v,0)/monthRecs.length):DS_AVG;
  const lc=MLEngine.getLevel(histAvg)==='Low'?'lp-l':MLEngine.getLevel(histAvg)==='Medium'?'lp-m':'lp-h';

  let html=`<div class="mlbox" style="margin-bottom:1rem">
    <h5>ML Crowd Forecast for ${date}</h5>
    <p style="color:var(--text2);font-size:.86rem">
      Historical monthly average: <strong style="color:var(--orange)">${histAvg.toLocaleString()}</strong>
      <span class="lp ${lc}" style="margin-left:5px">${MLEngine.getLevel(histAvg)}</span>
    </p>`;

  const status=MLEngine.getStatus();
  if(status.done){
    const p=await MLEngine.predictForDate(date);
    const rc=p.level==='Low'?'lp-l':p.level==='Medium'?'lp-m':'lp-h';
    html+=`<div class="model-compare" style="margin-top:.6rem">
      <span class="mc-pill mc-rf">RF: ${p.rf.toLocaleString()}</span>
      <span class="mc-pill mc-xgb">XGBoost: ${p.xgb.toLocaleString()}</span>
      <span class="mc-pill mc-ens">Ensemble: ${p.ensemble.toLocaleString()} <span class="lp ${rc}" style="font-size:.66rem;padding:.06rem .38rem">${p.level}</span></span>
    </div>`;
  } else {
    html+=`<p style="font-size:.76rem;color:var(--muted);margin-top:.4rem">Start the Python ML server to load API predictions.</p>`;
  }
  html+='</div>';
  document.getElementById('fcst').innerHTML=html;

  // Update when ML finishes
  MLEngine.onReady(()=>showForecast());
}

async function submitBooking(){
  const name=v('bn'),date=v('bd'),tickets=v('bt'),mob=v('bm'),email=v('be'),addr=v('ba'),slot=v('bslot');
  if(!name||!date||!slot||!mob||!email||!addr){ toast('Please fill all required fields','err'); return; }
  const booking=await DB.addBooking({name,date,slot,tickets,mobile:mob,email,address:addr,specialRequirements:v('bx'),temple:APP.temple,role:APP.role,user:APP.user});
  let predTxt='';
  const status=MLEngine.getStatus();
  if(status.done){
    const p=await MLEngine.predictForDate(date);
    const rc=p.level==='Low'?'lp-l':p.level==='Medium'?'lp-m':'lp-h';
    predTxt=`<br>Python ML Crowd Forecast: <strong>RF ${p.rf.toLocaleString()}</strong> | <strong>XGB ${p.xgb.toLocaleString()}</strong> | Ensemble <strong>${p.ensemble.toLocaleString()}</strong> — <span class="lp ${rc}">${p.level}</span>`;
  }
  const el=document.getElementById('bokmsg');
  el.style.display='block';
  el.innerHTML=`Booking confirmed! Reference: <strong>${booking.id}</strong><br>
    Token: <strong>${booking.token}</strong><br>
    Slot: <strong>${slot}</strong> | Queue position: <strong>${booking.queuePosition}</strong> | Estimated wait: <strong>${booking.estimatedWait} min</strong> | Status: <strong>${booking.queueStatus}</strong><br>
    ${name}, your visit to ${TEMPLES[APP.temple].name} on ${date} (${tickets} ticket${tickets>1?'s':''}) is booked.${predTxt}`;
  toast('Booking saved!','ok');
}

// ================================================================
// 3. HISTORY
// ================================================================
function bHistory(){
  const t=TEMPLES[APP.temple];
  const paras=t.history.split('\n').filter(Boolean).map(p=>`<p>${p.trim()}</p>`).join('');
  document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
  History — ${t.name}
</h3>
<div class="card">
  <img class="hstimg" src="${TIMGS[APP.temple]}" alt="${t.name}"/>
  <div class="hsttxt">${paras}<p style="color:var(--muted);font-size:.82rem;margin-top:1rem">Location: ${t.address}</p></div>
</div>`;
}

// ================================================================
// 4. ROUTE
// ================================================================
function bRoute(){
  document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
  Route to ${TEMPLES[APP.temple].name}
</h3>
<div class="card" style="max-width:600px">
  <div class="fg"><label>Your Starting Location</label><input type="text" id="uaddr" placeholder="Enter your city or address"/></div>
  <button class="bprim" onclick="showRoute()">Find Best Route</button>
  <div id="mapBox"></div>
</div>`;
}

function showRoute(){
  const from=v('uaddr'); if(!from){ toast('Please enter your address','err'); return; }
  const dest=encodeURIComponent(TEMPLES[APP.temple].address);
  const orig=encodeURIComponent(from);
  document.getElementById('mapBox').innerHTML=`
    <div class="route-summary">
      <strong>From:</strong> ${from}<br>
      <strong>To:</strong> ${TEMPLES[APP.temple].address}
    </div>
    <iframe class="mframe" src="https://maps.google.com/maps?saddr=${orig}&daddr=${dest}&output=embed" allowfullscreen loading="lazy"></iframe>`;
}

// ================================================================
// 5. MISSING PERSONS
// ================================================================
function bMissing(){
  document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
  Missing Persons — ${TEMPLES[APP.temple].name}
</h3>
<div class="mtabs">
  <button class="mta active" onclick="mTab(this,'list')">View Records</button>
  <button class="mta" onclick="mTab(this,'form')">Report Missing Person</button>
</div>
<div id="mlist"><div class="empty"><p>Loading records...</p></div></div>
<div id="mform" style="display:none">${renderMForm()}</div>`;
  loadMissingList();
}

function mTab(btn,tab){
  document.querySelectorAll('.mta').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('mlist').style.display=tab==='list'?'':'none';
  document.getElementById('mform').style.display=tab==='form'?'':'none';
}

async function loadMissingList(){
  const el=document.getElementById('mlist');
  if(!el) return;
  try { el.innerHTML=await renderMList(); }
  catch(err){ console.error(err); el.innerHTML=`<div class="empty"><p>Could not load missing person records.</p></div>`; }
}

async function renderMList(){
  const recs=await DB.getMissing(APP.temple);
  if(!recs.length) return `<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><p>No missing person records for this temple.</p></div>`;
  return `<div class="rgrid">${recs.map(r=>{
    const sc=r.status==='found'?'rs-f':'rs-m';
    const photo=r.photo?`<img class="rph" src="${r.photo}" alt="${r.name}"/>`:`<div class="rphold"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>`;
    const mkBtn=(APP.role==='police'||APP.role==='authority')&&r.status==='missing'?`<button class="mkbtn" onclick="markFound('${r.id}')">Mark Found</button>`:'';
    return `<div class="rcard">${photo}<div class="rbdy"><h4>${r.name}</h4><p>Age: ${r.age} | ${r.gender||''}</p><p>Last seen: ${r.lastSeen||'—'}</p><p>Contact: ${r.contact}</p><p style="font-size:.7rem;color:var(--muted)">Reported: ${r.reportedOn} | ID: ${r.id}</p><span class="rst ${sc}">${r.status==='found'?'Found':'Missing'}</span>${mkBtn}</div></div>`;
  }).join('')}</div>`;
}

async function markFound(id){ await DB.markFound(id); await loadMissingList(); toast('Status updated to Found','ok'); }

function renderMForm(){
  return `<div class="card" style="max-width:640px">
    <div class="fg"><label>Missing Person's Name</label><input type="text" id="mpn" placeholder="Full name"/></div>
    <div class="frow">
      <div class="fg"><label>Age</label><input type="number" id="mpa" min="1" max="120" placeholder="Age"/></div>
      <div class="fg"><label>Gender</label><select id="mpg"><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
    </div>
    <div class="fg"><label>Upload Photo</label>
      <div class="uarea" onclick="document.getElementById('mpph').click()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <input type="file" id="mpph" accept="image/*" onchange="prevPhoto(this)"/>
        <span id="phlbl">Click to upload a recent photo</span>
        <img id="pprev"/>
      </div>
    </div>
    <div class="frow">
      <div class="fg"><label>Parent / Guardian Name</label><input type="text" id="mppar" placeholder="Parent or guardian"/></div>
      <div class="fg"><label>Relationship</label><input type="text" id="mprel" placeholder="Father, Mother, etc."/></div>
    </div>
    <div class="fg"><label>Your Contact Mobile</label><input type="tel" id="mpc" placeholder="10-digit mobile"/></div>
    <div class="fg"><label>Last Seen Location</label><input type="text" id="mpl" placeholder="Where last seen at the temple"/></div>
    <div class="fg"><label>Description</label><textarea id="mpd" placeholder="Clothing colour, identifying marks, health conditions..."></textarea></div>
    <button class="bprim" onclick="submitMissing()">Submit Report</button>
    <div class="okmsg" id="mok"></div>
  </div>`;
}

function prevPhoto(input){
  const file=input.files[0]; if(!file) return;
  const rd=new FileReader();
  rd.onload=e=>{ const pv=document.getElementById('pprev'); pv.src=e.target.result; pv.style.display='block'; document.getElementById('phlbl').textContent='Photo: '+file.name; };
  rd.readAsDataURL(file);
}

async function submitMissing(){
  const name=v('mpn'),age=v('mpa'),par=v('mppar'),mob=v('mpc');
  if(!name||!age||!par||!mob){ toast('Please fill all required fields','err'); return; }
  const pv=document.getElementById('pprev');
  const ref=await DB.addMissing({name,age,gender:v('mpg'),parentName:par,relation:v('mprel'),contact:mob,lastSeen:v('mpl'),details:v('mpd'),photo:pv?.style.display!=='none'?pv.src:null,temple:APP.temple,reportedBy:APP.user});
  const el=document.getElementById('mok'); el.style.display='block';
  el.innerHTML=`Report submitted. Reference: <strong>${ref}</strong><br>Authorities at ${TEMPLES[APP.temple].name} have been notified.`;
  await loadMissingList();
  toast('Report saved!','ok');
}

// ================================================================
// 6. COMPLAINT
// ================================================================
function bComplaint(){
  if(APP.role==='police'||APP.role==='authority'){
    document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
  Complaints â€” ${TEMPLES[APP.temple].name}
</h3>
<div id="complaintList"><div class="empty"><p>Loading complaints...</p></div></div>`;
    loadComplaintList();
    return;
  }
  const today=new Date().toISOString().split('T')[0];
  document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
  Complaint Box — ${TEMPLES[APP.temple].name}
</h3>
<div class="card" style="max-width:580px">
  <div class="fg"><label>Your Name</label><input type="text" id="cn" placeholder="Full name"/></div>
  <div class="frow">
    <div class="fg"><label>Mobile Number</label><input type="tel" id="cm" placeholder="10-digit mobile"/></div>
    <div class="fg"><label>Category</label>
      <select id="ct"><option value="">Select</option><option>Crowd Management</option><option>Facilities / Cleanliness</option><option>Security Issue</option><option>Staff Behaviour</option><option>Theft / Pickpocket</option><option>Prasad / Food Quality</option><option>Infrastructure</option><option>Other</option></select>
    </div>
  </div>
  <div class="fg"><label>Date of Incident</label><input type="date" id="cd" max="${today}"/></div>
  <div class="fg"><label>Complaint Details</label><textarea id="cdtl" placeholder="Describe your complaint clearly..."></textarea></div>
  <div class="fg"><label>Attach Evidence (optional)</label>
    <div class="uarea" onclick="document.getElementById('cf').click()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
      <input type="file" id="cf" accept="image/*,.pdf" onchange="document.getElementById('cfl').textContent='Attached: '+this.files[0].name"/>
      <span id="cfl">Click to attach photo or document</span>
    </div>
  </div>
  <button class="bprim" onclick="submitComplaint()">Submit Complaint</button>
  <div class="okmsg" id="cok"></div>
</div>`;
}

async function submitComplaint(){
  const name=v('cn'),mob=v('cm'),cat=v('ct'),dtl=v('cdtl');
  if(!name||!mob||!cat||!dtl){ toast('Please fill all required fields','err'); return; }
  const ref=await DB.addComplaint({name,mobile:mob,type:cat,details:dtl,date:v('cd'),temple:APP.temple,role:APP.role,user:APP.user});
  const el=document.getElementById('cok'); el.style.display='block';
  el.innerHTML=`Complaint registered. Reference: <strong>${ref}</strong><br>Our team will review within 48 hours and contact you at ${mob}.`;
  toast('Complaint saved!','ok');
}

async function loadComplaintList(){
  const el=document.getElementById('complaintList');
  if(!el) return;
  try{
    const recs=await DB.getComplaints(APP.temple);
    if(!recs.length){
      el.innerHTML=`<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><p>No complaints for this temple.</p></div>`;
      return;
    }
    el.innerHTML=`<div class="rgrid">${recs.map(r=>`
      <div class="rcard"><div class="rbdy">
        <h4>${r.name}</h4>
        <p>Category: ${r.type}</p>
        <p>Mobile: ${r.mobile}</p>
        <p>Incident date: ${r.incident_date||'Not provided'}</p>
        <p>${r.details}</p>
        <p style="font-size:.7rem;color:var(--muted)">Complaint ID: ${r.id} | Submitted: ${r.created_at}</p>
      </div></div>`).join('')}</div>`;
  }catch(err){
    console.error(err);
    el.innerHTML=`<div class="empty"><p>Could not load complaints.</p></div>`;
  }
}

async function bDatabase(){
  const templeName=TEMPLES[APP.temple].name;
  document.getElementById('fcnt').innerHTML=`
<h3 class="ftitle">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>
  Database Records â€” ${templeName}
</h3>
<div id="dbView"><div class="empty"><p>Loading database records...</p></div></div>`;
  try{
    const data=await DB.getDatabase(APP.temple);
    document.getElementById('dbView').innerHTML=renderDatabase(data);
  }catch(err){
    console.error(err);
    document.getElementById('dbView').innerHTML=`<div class="empty"><p>Could not load database records.</p></div>`;
  }
}

function renderDatabase(data){
  return `
<div class="db-section">
  <h4>Bookings (${data.bookings.length})</h4>
  ${renderDbTable(data.bookings, ['id','name','date','slot','token','queue_position','estimated_wait','queue_status','tickets','mobile','email','address','special_requirements'])}
</div>
<div class="db-section">
  <h4>Complaints (${data.complaints.length})</h4>
  ${renderDbTable(data.complaints, ['id','name','mobile','type','details','incident_date','created_at'])}
</div>
<div class="db-section">
  <h4>Missing Persons (${data.missing.length})</h4>
  ${renderDbTable(data.missing, ['id','status','name','age','gender','parent_name','relation','contact','last_seen','details','reported_on','reported_by'])}
</div>`;
}

function renderDbTable(rows, cols){
  if(!rows.length) return `<div class="empty small-empty"><p>No records found.</p></div>`;
  return `<div class="table-wrap"><table class="db-table">
    <thead><tr>${cols.map(c=>`<th>${c.replaceAll('_',' ')}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td>${r[c]??''}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

// ── UTILS ────────────────────────────────────────────────────────
function v(id){ return (document.getElementById(id)||{}).value?.trim()||''; }

function toast(msg,type){
  const t=document.getElementById('_toast'); if(t) t.remove();
  const el=document.createElement('div'); el.id='_toast';
  const c={ok:['#f0fdf4','#bbf7d0','#16a34a'],err:['#fef2f2','#fecaca','#dc2626'],info:['#fff8f0','rgba(224,112,32,0.4)','#e07020']}[type]||['#fff8f0','rgba(224,112,32,0.4)','#e07020'];
  el.style.cssText=`position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;padding:.85rem 1.3rem;border-radius:10px;font-size:.86rem;font-family:'Nunito',sans-serif;font-weight:700;max-width:340px;background:${c[0]};border:1.5px solid ${c[1]};color:${c[2]};box-shadow:0 8px 24px rgba(224,112,32,0.18);animation:slIn .3s ease`;
  el.textContent=msg;
  if(!document.getElementById('_tst')){const s=document.createElement('style');s.id='_tst';s.textContent='@keyframes slIn{from{transform:translateX(20px);opacity:0}to{transform:translateX(0);opacity:1}}';document.head.appendChild(s);}
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),4000);
}

// ── INIT ─────────────────────────────────────────────────────────
window.addEventListener('load', injectImages);
