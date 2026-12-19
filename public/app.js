const API='/api';let token=localStorage.getItem('family_token'),me=null,currentService='';const $=s=>document.querySelector(s);async function api(p,o={}){o.headers={...(o.headers||{}),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})};const r=await fetch(API+p,o),d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}function setToken(t){token=t;localStorage.setItem('family_token',t)}function logout(){localStorage.removeItem('family_token');location.reload()}async function loadMe(){if(!token)return;try{me=await api('/me');renderAuth()}catch{logout()}}function renderAuth(){const a=document.querySelector('.nav-actions');if(a&&me)a.innerHTML=`<span class="welcome">Hi, ${me.name.split(' ')[0]}</span><button class="btn btn-ghost" onclick="openDashboard()">Dashboard</button><button class="btn btn-primary" onclick="logout()">Log out</button>`}function openModalRaw(h){$('#modalContent').innerHTML=h;$('#modal').classList.add('open')}function closeModal(){$('#modal')?.classList.remove('open')}function authModal(mode='signup'){const s=mode==='signup';openModalRaw(`<span class="section-kicker">${s?'JOIN FAMILY':'WELCOME BACK'}</span><h2>${s?'Create your Family account':'Log in to Family'}</h2><form id="authForm" class="form-grid">${s?'<input name="name" placeholder="Full name" required>':''}<input name="email" type="email" placeholder="Email" required>${s?'<input name="phone" placeholder="Phone number"><select name="role"><option value="customer">I need help</option><option value="helper">I want to become a helper</option></select>':''}<input name="password" type="password" placeholder="Password" required><button class="btn btn-primary btn-large" type="button" onclick="${s?'register()':'login()'}">${s?'Create account':'Log in'} →</button></form>`)}async function register(){const data=Object.fromEntries(new FormData($('#authForm')));try{const d=await api('/auth/register',{method:'POST',body:JSON.stringify(data)});setToken(d.token);me=d.user;closeModal();renderAuth();alert('Welcome to Family!')}catch(e){alert(e.message)}}async function login(){const data=Object.fromEntries(new FormData($('#authForm')));try{const d=await api('/auth/login',{method:'POST',body:JSON.stringify(data)});setToken(d.token);me=d.user;closeModal();renderAuth()}catch(e){alert(e.message)}}function requestModal(service=''){currentService=service;
  if(!token)return authModal();

  const services = [
    'Hospital companion',
    'Elderly assistance',
    'Medicine & errands',
    'Ride & driver help',
    'Home assistance',
    'Just be there',
    'Airport assistance'
  ];

  openModalRaw(`
    <span class="section-kicker">REQUEST HELP</span>
    <h2>Tell us what you need.</h2>

    <div class="form-grid">
      <div>
        <strong>How long do you need help?</strong>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:10px">
          <label><input type="radio" name="duration" value="1" checked> 1 Hour</label>
          <label><input type="radio" name="duration" value="3"> 3 Hours</label>
          <label><input type="radio" name="duration" value="6"> 6 Hours</label>
          <label><input type="radio" name="duration" value="12"> 12 Hours</label>
        </div>
      </div>

      <input id="requestAddress" placeholder="Location / address">
      <input id="requestTime" type="datetime-local">
      <textarea id="requestDescription" placeholder="Tell us anything important"></textarea>

      <button class="btn btn-primary btn-large" onclick="requestHelp()">
        Request Family →
      </button>
    </div>
  `);
}

async function requestHelp(){
  try{
    const payload={
      service:currentService,
      address:$('#requestAddress').value,
      scheduled_at:$('#requestTime').value,
      description:$('#requestDescription').value,
      duration_hours:Number(document.querySelector('input[name="duration"]:checked')?.value||1)
    };

    const b=await api('/bookings',{
      method:'POST',
      body:JSON.stringify(payload)
    });

    closeModal();
    alert('Request #'+b.id+' created.');
    openDashboard();

    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(async p=>{
        try{
          await api('/bookings/'+b.id,{
            method:'PATCH',
            body:JSON.stringify({
              lat:p.coords.latitude,
              lng:p.coords.longitude
            })
          });
        }catch(e){}
      },()=>{},{
        enableHighAccuracy:true,
        timeout:10000,
        maximumAge:60000
      });
    }
  }catch(e){
    alert(e.message);
  }
}
async function openDashboard(){
  if(me?.role==='helper') return openHelperDashboard();

  const bs=await api('/bookings');
  openModalRaw(`<span class="section-kicker">YOUR FAMLLY</span><h2>Dashboard</h2>
  <div class="dash-actions"><button class="btn btn-primary" onclick="requestModal()">+ New request</button></div>
  <div class="booking-list">${bs.length?bs.map(b=>`<div class="booking">
    <div><strong>#${b.id} · ${b.service}</strong>
    <small>${b.scheduled_at||'Flexible timing'} · ${b.duration_hours||1} Hour${(b.duration_hours||1)>1?'s':''} · ${b.address||'Location shared when requested'}</small>
    ${b.helper_name?`<small>Helper: ${b.helper_name}</small>`:''}</div>
    <span class="pill">${b.status}</span>
  </div>`).join(''):'<p>No requests yet. Start by asking for help.</p>'}</div>`)
}

async function openHelperDashboard(){
  const bs=await api('/bookings');
  const pending=bs.filter(b=>b.status==='pending'&&!b.helper_id);

  openModalRaw(`<span class="section-kicker">HELPER DASHBOARD</span><h2>Available requests</h2>
  <div class="booking-list">${pending.length?pending.map(b=>`<div class="booking">
    <div>
      <strong>#${b.id} · ${b.service}</strong>
      <small>${b.scheduled_at||'Flexible timing'} · ${b.duration_hours||1} Hour${(b.duration_hours||1)>1?'s':''}</small>
      <small>${b.address||'Location not provided'}</small>
      <small>${b.description||'No additional notes'}</small>
    </div>
    <button class="btn btn-primary" onclick="acceptBooking(${b.id})">Accept</button>
  </div>`).join(''):'<p>No available requests right now.</p>'}</div>`)
}

async function acceptBooking(id){
  try{
    await api('/bookings/'+id,{
      method:'PATCH',
      body:JSON.stringify({
        helper_id:me.id,
        status:'accepted'
      })
    });
    alert('Request accepted successfully.');
    openHelperDashboard();
  }catch(e){
    alert(e.message);
  }
}

window.openModal=t=>t==='login'?authModal('login'):t==='signup'?authModal('signup'):requestModal();window.closeModal=closeModal;window.openDashboard=openDashboard;window.openHelperDashboard=openHelperDashboard;window.acceptBooking=acceptBooking;window.logout=logout;window.authModal=authModal;window.requestModal=requestModal;window.register=register;window.login=login;window.requestHelp=requestHelp;window.toggleMenu=()=>document.querySelector('#mobileMenu')?.classList.toggle('open');window.scrollToSection=id=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'});loadMe();
