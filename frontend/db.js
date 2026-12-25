// ================================================================
// DATABASE  – localStorage-backed (persists across sessions)
// ================================================================
const DB = {
  _apiBase(){
    return window.location.protocol === 'file:' ? 'http://localhost:8000' : window.location.origin;
  },
  async _json(path, opts={}){
    const res = await fetch(this._apiBase()+path, {
      headers:{'Content-Type':'application/json'},
      ...opts
    });
    if(!res.ok) throw new Error('Database API error: '+res.status);
    return res.json();
  },

  async getMissing(temple){
    const qs = temple ? '?temple='+encodeURIComponent(temple) : '';
    const data = await this._json('/api/missing'+qs);
    return (data.missing||[]).map(r=>({
      id:r.id, temple:r.temple, status:r.status, name:r.name, age:r.age,
      gender:r.gender, parentName:r.parent_name, relation:r.relation,
      contact:r.contact, lastSeen:r.last_seen, details:r.details,
      photo:r.photo, reportedOn:r.reported_on, reportedBy:r.reported_by
    }));
  },
  async addMissing(rec){
    const data = await this._json('/api/missing', {method:'POST', body:JSON.stringify(rec)});
    return data.id;
  },
  async markFound(id){
    return this._json('/api/missing/'+encodeURIComponent(id)+'/found', {method:'POST', body:'{}'});
  },

  async addBooking(b){
    const data = await this._json('/api/bookings', {method:'POST', body:JSON.stringify(b)});
    return data;
  },
  async getBookings(temple){
    const qs = temple ? '?temple='+encodeURIComponent(temple) : '';
    const data = await this._json('/api/bookings'+qs);
    return data.bookings||[];
  },

  async addComplaint(c){
    const data = await this._json('/api/complaints', {method:'POST', body:JSON.stringify(c)});
    return data.id;
  },
  async getComplaints(temple){
    const qs = temple ? '?temple='+encodeURIComponent(temple) : '';
    const data = await this._json('/api/complaints'+qs);
    return data.complaints||[];
  },
  async getDatabase(temple){
    const qs = temple ? '?temple='+encodeURIComponent(temple) : '';
    return this._json('/api/database'+qs);
  },

  addSession(s){
    this._json('/api/sessions', {method:'POST', body:JSON.stringify(s)}).catch(console.error);
  },

  seed(){}
};

// ================================================================
// TEMPLE META
// ================================================================
const TEMPLES = {
  somnath:{
    name:'Somnath Temple', location:'Prabhas Patan, Gir Somnath, Gujarat',
    lat:20.888, lng:70.4012,
    address:'Somnath Temple, Prabhas Patan, Veraval, Gujarat 362268',
    history:`Somnath is revered as the first and foremost of the twelve Jyotirlingas of Shiva in India. Situated on the western coast of Gujarat at Prabhas Patan, legend holds it was originally built by the Moon God Soma in gold, later rebuilt in silver by Ravana, in wood by Krishna, and in stone by Bhimadeva I.\n\nThe temple stands at the Triveni Sangam of Kapila, Hiran and Saraswati rivers meeting the Arabian Sea — one of Hinduism's most auspicious confluences. Mahmud of Ghazni plundered and demolished the temple in 1024 AD, taking away its legendary wealth. It was subsequently rebuilt and destroyed several more times before the final demolition by Aurangzeb in 1706.\n\nAfter India's independence, Sardar Vallabhbhai Patel visited the ruins and declared the temple would be rebuilt. The present magnificent Kailash Mahameru Prasada-style structure was consecrated on December 1, 1995. A Baan Stambha (arrow pillar) near the seaside bears the inscription that there is no land between this shore and Antarctica. Today, Somnath attracts over seven million pilgrims annually.`
  },
  dwaraka:{
    name:'Dwarkadhish Temple', location:'Dwarka, Gujarat',
    lat:22.2373, lng:68.9678,
    address:'Dwarkadhish Temple, Dwarka, Gujarat 361335',
    history:`Dwaraka — the "Gateway City" — is one of the Char Dhams and one of the seven moksha-giving cities of Hinduism. It is believed to be the mythical city kingdom of Lord Krishna, who established it after leaving Mathura.\n\nThe present Dwarkadhish Temple, also called Jagat Mandir, is a magnificent five-storey structure rising 78.3 metres above sea level. Its soaring spire is topped by a 52-yard flag visible from far at sea. The temple rests on 72 ornate pillars and the inner sanctum enshrines a black image of Lord Dwarkadhish — Krishna as the King of Dwarka. An inscription inside dates to approximately 574 CE.\n\nUnderwater archaeological explorations since the 1980s by the National Institute of Oceanography have revealed submerged city ruins believed to be 9,000 years old. The Gomti River meeting the Arabian Sea at Dwarka makes it a site of great ritual significance. The Janmashtami festival here is celebrated with extraordinary devotion by lakhs of pilgrims.`
  },
  ambaji:{
    name:'Ambaji Temple', location:'Ambaji, Banaskantha, Gujarat',
    lat:24.3335, lng:72.8504,
    address:'Ambaji Temple, Ambaji, Banaskantha, Gujarat 385110',
    history:`Ambaji Temple is one of the 51 Shakti Peethas — sites where parts of the divine body of Goddess Sati fell to earth. At Ambaji, it is believed that the heart of Sati fell here. Located in the Aravalli mountain ranges at the Gujarat-Rajasthan border, Ambaji is unique among Indian temples in that no idol or image of the Goddess is enshrined — instead, a Sri Yantra set with 51 gold decorations is worshipped as the living presence of Amba Mata.\n\nBhadar River, considered holy, originates from springs near the temple. Each year during the full moon of Bhadrapad, over one million pilgrims walk barefoot to Ambaji — one of India's greatest foot pilgrimages. The nearby Gabbar Hill, topped by a shrine, requires a climb of 999 steps and offers panoramic views.\n\nThe Gaekwads of Baroda patronized major renovation of the complex in the 19th century. The Navratri festival is celebrated here with grand devotional music and traditions that stretch back centuries.`
  },
  pavagadh:{
    name:'Pavagadh – Mahakali Temple', location:'Halol, Panchmahal, Gujarat',
    lat:22.4678, lng:73.5217,
    address:'Mahakali Temple, Pavagadh Hill, Halol, Panchmahal, Gujarat 389350',
    history:`The Mahakali Temple at the summit of Pavagadh Hill is one of the 51 Shakti Peethas, believed to be the site where the right toe of Goddess Sati fell. The ancient temple perched 850 metres above sea level is surrounded by the Champaner-Pavagadh Archaeological Park — a UNESCO World Heritage Site declared in 2004.\n\nThe park contains a remarkable ensemble of unexcavated archaeological, historic and living cultural heritage from the 8th to 14th centuries including prehistoric sites, Hindu capital cities, and the only pre-Mughal Islamic capital to survive virtually intact. The last Hindu ruler Patai Raval was defeated by Muzaffarid Sultan Mahmud Begada in 1484.\n\nPilgrims can ascend Pavagadh by the Udan Khatola ropeway or by climbing stone steps. The Navratri festival draws hundreds of thousands of devotees for nine nights of worship and traditional Garba dance. The site uniquely integrates Hindu tantric worship, Jain heritage and Islamic Sultanate architecture within a single protected landscape.`
  }
};

// ================================================================
// CROWD DATASET GENERATION (3 years: 2023–2025)
// ================================================================
function genCrowd(temple){
  const base = {somnath:3200,dwaraka:2800,ambaji:4100,pavagadh:2600}[temple];
  const fests = {'01-14':2.1,'03-25':1.8,'04-14':1.5,'07-10':1.6,'08-19':1.9,'08-26':2.3,'09-03':2.7,'09-17':2.4,'10-02':2.3,'10-12':2.8,'10-15':2.6,'11-01':1.8,'11-15':1.6,'12-25':1.4};
  const wk  = [1.6,1.0,0.88,0.88,1.0,1.3,1.85];
  const mon = [0.78,0.83,1.0,1.08,1.04,0.88,0.93,1.12,2.4,2.0,1.0,0.88];
  const out = [];
  for(let d=new Date('2023-01-01'),end=new Date('2025-12-31'); d<=end; d.setDate(d.getDate()+1)){
    const mk=`${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const v = Math.round(base*(fests[mk]||1)*wk[d.getDay()]*mon[d.getMonth()]*(0.8+Math.random()*.4));
    out.push({
      date:d.toISOString().split('T')[0],
      day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()],
      month:d.getMonth(), dow:d.getDay(), visitors:v,
      level:v<base*.85?'Low':v<base*1.6?'Medium':'High',
      festival:!!(fests[mk]&&fests[mk]>1.5)
    });
  }
  return out;
}

const CROWD = {
  somnath:genCrowd('somnath'), dwaraka:genCrowd('dwaraka'),
  ambaji:genCrowd('ambaji'),   pavagadh:genCrowd('pavagadh')
};

function getCrowdBetween(t,from,to){ return CROWD[t].filter(r=>r.date>=from&&r.date<=to); }
function getTodayCrowd(t){
  const td = new Date().toISOString().split('T')[0];
  return CROWD[t].find(r=>r.date===td) || CROWD[t][CROWD[t].length-1];
}

// ================================================================
// ML – Linear Regression + Seasonal + Day-of-Week
// ================================================================
const ML = {
  linReg(arr){
    const n=arr.length; if(n<2) return {m:0,b:arr[0]||0};
    let sx=0,sy=0,sxy=0,sx2=0;
    arr.forEach((y,i)=>{ sx+=i;sy+=y;sxy+=i*y;sx2+=i*i; });
    const d=n*sx2-sx*sx;
    const m=d?(n*sxy-sx*sy)/d:0;
    return {m, b:(sy-m*sx)/n};
  },

  seasonalIdx(data, month){
    const byM=Array.from({length:12},(_,i)=>{
      const v=data.filter(r=>r.month===i).map(r=>r.visitors);
      return v.length?v.reduce((a,b)=>a+b,0)/v.length:1;
    });
    const avg=byM.reduce((a,b)=>a+b,0)/12;
    return avg?byM[month]/avg:1;
  },

  dowIdx(data, dow){
    const byD=Array.from({length:7},(_,i)=>{
      const v=data.filter(r=>r.dow===i).map(r=>r.visitors);
      return v.length?v.reduce((a,b)=>a+b,0)/v.length:1;
    });
    const avg=byD.reduce((a,b)=>a+b,0)/7;
    return avg?byD[dow]/avg:1;
  },

  predict(temple, daysAhead){
    const data = CROWD[temple];
    const recent = data.slice(-90).map(r=>r.visitors);
    const {m,b} = this.linReg(recent);
    const n = recent.length;
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate()+daysAhead);
    const si = this.seasonalIdx(data, targetDate.getMonth());
    const di = this.dowIdx(data, targetDate.getDay());
    const raw = b + m*(n+daysAhead);
    const final = Math.max(100, Math.round(raw * si * di));
    const base = {somnath:3200,dwaraka:2800,ambaji:4100,pavagadh:2600}[temple];
    return {
      visitors: final,
      level: final<base*.85?'Low':final<base*1.6?'Medium':'High',
      date: targetDate.toISOString().split('T')[0],
      day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][targetDate.getDay()]
    };
  },

  predict7(temple){
    return Array.from({length:7},(_,i)=>this.predict(temple,i+1));
  },

  predictDate(temple, dateStr){
    const target = new Date(dateStr);
    const today  = new Date();
    const daysAhead = Math.round((target-today)/86400000);
    return this.predict(temple, daysAhead);
  },

  // Accuracy estimate from back-testing on last 30 days
  accuracy(temple){
    const data = CROWD[temple];
    const test = data.slice(-30);
    const train = data.slice(0,-30);
    if(!train.length) return 'N/A';
    const vals = train.map(r=>r.visitors);
    const {m,b} = this.linReg(vals);
    const n = vals.length;
    let errs=0;
    test.forEach((r,i)=>{
      const pred = b+m*(n+i);
      errs += Math.abs(pred-r.visitors)/r.visitors;
    });
    const mape = errs/test.length;
    return ((1-mape)*100).toFixed(1)+'%';
  }
};

// Init DB
DB.seed();
