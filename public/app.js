const API='/api';let token=localStorage.getItem('family_token'),me=null,currentService='';const $=s=>document.querySelector(s);async function api(p,o={}){o.headers={...(o.headers||{}),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})};const r=await fetch(API+p,o),d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}function setToken(t){token=t;localStorage.setItem('family_token',t)}function logout(){localStorage.removeItem('family_token');location.reload()}async function loadMe(){if(!token)return;try{me=await api('/me');renderAuth()}catch{logout()}}function renderAuth(){const a=document.querySelector('.nav-actions');if(a&&me)a.innerHTML=`<span class="welcome">Hi, ${me.name.split(' ')[0]}</span>${me.role==='admin'?'<button class="btn btn-ghost" onclick="openAdminDashboard()">Admin</button>':'<button class="btn btn-ghost" onclick="openDashboard()">Dashboard</button>'}<button class="btn btn-primary" onclick="logout()">Log out</button>`}function openModalRaw(h){$('#modalContent').innerHTML=h;$('#modal').classList.add('open')}function closeModal(){$('#modal')?.classList.remove('open')}function authModal(mode='signup'){const s=mode==='signup';openModalRaw(`<span class="section-kicker">${s?'JOIN FAMILY':'WELCOME BACK'}</span><h2>${s?'Create your Family account':'Log in to Family'}</h2><form id="authForm" class="form-grid">${s?'<input name="name" placeholder="Full name" required>':''}<input name="email" type="email" placeholder="Email" required>${s?'<input name="phone" placeholder="Phone number"><select name="role" id="signupRole" onchange="toggleHelperFields()"><option value="customer">I need help</option><option value="helper">I want to become a helper</option></select><div id="helperFields" style="display:none;grid-column:1/-1;"><textarea name="bio" placeholder="Tell people a little about yourself"></textarea><input name="skills" placeholder="Services you can provide"><input name="hourly_rate" type="number" min="0" placeholder="Hourly rate (₹)" value="250"></div>':''}<input name="password" type="password" placeholder="Password" required><button class="btn btn-primary btn-large" type="button" onclick="${s?'register()':'login()'}">${s?'Create account':'Log in'} →</button></form>`)}function toggleHelperFields(){
  const role=document.querySelector('#signupRole')?.value;
  const fields=document.querySelector('#helperFields');
  if(fields) fields.style.display=role==='helper'?'grid':'none';
}

async function register(){const data=Object.fromEntries(new FormData($('#authForm')));try{const d=await api('/auth/register',{method:'POST',body:JSON.stringify(data)});setToken(d.token);me=d.user;closeModal();renderAuth();alert('Welcome to Family!')}catch(e){alert(e.message)}}async function login(){const data=Object.fromEntries(new FormData($('#authForm')));try{const d=await api('/auth/login',{method:'POST',body:JSON.stringify(data)});setToken(d.token);me=d.user;closeModal();renderAuth()}catch(e){alert(e.message)}}function requestModal(service=''){currentService=service;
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
    ${b.helper_id?`
      <div class="helper-profile">
        <strong>👤 ${b.helper_name||'Helper'}</strong>
        <small>🛡️ ${b.helper_verified?'✓ Verified':'Verification pending'}</small>
        <small>📝 ${b.helper_bio||'No bio added yet'}</small>
        <small>🛠️ ${b.helper_skills||'Services not added yet'}</small>
        <small>💰 ₹${b.helper_hourly_rate||250}/hour</small>
      </div>
    `:''}
    ${b.status==='accepted'&&b.helper_id?`<button class="btn btn-primary" onclick="openChat(${b.id})">💬 Chat with ${b.helper_name||'Helper'}</button>`:''}</div>
    <span class="pill">${b.status}</span>
  </div>`).join(''):'<p>No requests yet. Start by asking for help.</p>'}</div>`)
}

async function openHelperDashboard(){
  const bs=await api('/bookings');
  const available=bs.filter(b=>b.status==='pending'&&!b.helper_id);
  const mine=bs.filter(b=>b.helper_id===me.id);
  const profile=await api('/helpers/'+me.id);

  openModalRaw(`
    <span class="section-kicker">HELPER DASHBOARD</span>
    <h2>Helper Dashboard</h2>

    <div class="booking" style="margin-top:20px;">
      <div>
        <strong>👤 ${profile.name}</strong>
        <small>📝 ${profile.bio||'Add a short introduction about yourself.'}</small>
        <small>🛠️ ${profile.skills||'Services not added yet'}</small>
        <small>💰 ₹${profile.hourly_rate||250}/hour</small>
      </div>
      <span class="pill">${profile.verified?'✓ Verified':'Verification pending'}</span>
    </div>
    <button class="btn btn-ghost" style="margin-top:10px;width:100%;" onclick='editHelperProfile(${JSON.stringify(profile)})'>✏️ Edit Profile</button>

    <h3 style="margin-top:32px;">Available Requests</h3>
    <div class="booking-list">
      ${available.length?available.map(b=>`
        <div class="booking">
          <div>
            <strong>#${b.id} · ${b.service}</strong>
            <small>${b.scheduled_at||'Flexible timing'} · ${b.duration_hours||1} Hour${(b.duration_hours||1)>1?'s':''}</small>
            <small>📍 ${b.address||'Location not provided'}</small>
            <small>📝 ${b.description||'No additional notes'}</small>
          </div>
          <button class="btn btn-primary" onclick="acceptBooking(${b.id})">Accept</button>
        </div>
      `).join(''):'<p>No available requests right now.</p>'}
    </div>

    <h3 style="margin-top:32px;">My Accepted Requests</h3>
    <div class="booking-list">
      ${mine.length?mine.map(b=>`
        <div class="booking">
          <div>
            <strong>#${b.id} · ${b.service}</strong>
            <small>${b.scheduled_at||'Flexible timing'} · ${b.duration_hours||1} Hour${(b.duration_hours||1)>1?'s':''}</small>
            <small>📍 ${b.address||'Location not provided'}</small>
            <small>👤 Customer: ${b.customer_name||'Customer'}</small>
            <span class="pill">${b.status}</span>
          </div>
          <button class="btn btn-primary" onclick="openChat(${b.id})">💬 Chat with Customer</button>
        </div>
      `).join(''):'<p>You have not accepted any requests yet.</p>'}
    </div>
  `);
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


async function openChat(bookingId){
  const messages=await api('/bookings/'+bookingId+'/messages');
  openModalRaw(`<span class="section-kicker">FAMLLY CHAT</span>
    <h2>Chat</h2>
    <div id="chatMessages" style="max-height:320px;overflow-y:auto;margin:16px 0;">
      ${messages.length?messages.map(m=>`<div style="margin:8px 0;"><strong>${m.sender_name}</strong><br>${m.message}</div>`).join(''):'<p>No messages yet. Say hello 👋</p>'}
    </div>
    <form id="chatForm" onsubmit="sendChatMessage(event,${bookingId})" style="display:flex;gap:8px;">
      <input id="chatInput" placeholder="Type a message..." required style="flex:1;">
      <button class="btn btn-primary" type="submit">Send</button>
    </form>`);

  if(window.chatSocket) window.chatSocket.disconnect();
  window.chatSocket=io();
  window.chatSocket.emit('join_booking',bookingId);

  window.chatSocket.on('message:new',m=>{
    if(Number(m.booking_id)!==Number(bookingId))return;
    const box=document.querySelector('#chatMessages');
    if(!box)return;
    if(box.innerText.includes('No messages yet'))box.innerHTML='';
    box.insertAdjacentHTML('beforeend',`<div style="margin:8px 0;"><strong>${m.sender_name}</strong><br>${m.message}</div>`);
    box.scrollTop=box.scrollHeight;
  });
}

async function sendChatMessage(e,bookingId){
  e.preventDefault();
  const input=document.querySelector('#chatInput');
  const message=input.value.trim();
  if(!message)return;

  window.chatSocket.emit('send_message',{
    token,
    booking_id:bookingId,
    message
  });

  input.value='';
}

window.openModal=t=>t==='login'?authModal('login'):t==='signup'?authModal('signup'):requestModal();window.closeModal=closeModal;window.openDashboard=openDashboard;window.openHelperDashboard=openHelperDashboard;window.acceptBooking=acceptBooking;window.logout=logout;window.authModal=authModal;window.requestModal=requestModal;window.register=register;window.login=login;window.requestHelp=requestHelp;window.toggleMenu=()=>document.querySelector('#mobileMenu')?.classList.toggle('open');window.scrollToSection=id=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'});loadMe();

async function editHelperProfile(profile){
  openModalRaw(`
    <span class="section-kicker">YOUR PROFILE</span>
    <h2>Edit Helper Profile</h2>

    <form id="helperProfileForm" class="form-grid" onsubmit="saveHelperProfile(event)">
      <textarea name="bio" placeholder="Tell people a little about yourself" rows="4">${profile.bio||''}</textarea>

      <input
        name="skills"
        placeholder="Services you can provide"
        value="${profile.skills||''}"
      >

      <input
        name="hourly_rate"
        type="number"
        min="0"
        placeholder="Hourly rate (₹)"
        value="${profile.hourly_rate||250}"
      >

      <button class="btn btn-primary btn-large" type="submit">
        Save Profile →
      </button>
    </form>
  `);
}

async function saveHelperProfile(e){
  e.preventDefault();

  const data=Object.fromEntries(new FormData($('#helperProfileForm')));

  try{
    await api('/helpers/me',{
      method:'PATCH',
      body:JSON.stringify(data)
    });

    alert('Profile updated successfully.');
    openHelperDashboard();
  }catch(e){
    alert(e.message);
  }
}

async function openAdminDashboard(){
  try{
    const users=await api('/admin/users');
    const helpers=users.filter(u=>u.role==='helper');

    openModalRaw(`
      <span class="section-kicker">FAMLLY ADMIN</span>
      <h2>Admin Dashboard</h2>

      <div class="booking" style="margin-top:20px;">
        <div>
          <strong>👥 Total Users</strong>
          <small>${users.length} registered users</small>
          <small>🤝 ${helpers.length} helpers</small>
        </div>
      </div>

      <h3 style="margin-top:28px;">Helper Verification</h3>

      <div class="booking-list">
        ${helpers.length?helpers.map(u=>`
          <div class="booking">
            <div>
              <strong>👤 ${u.name}</strong>
              <small>📧 ${u.email}</small>
              <small>📱 ${u.phone||'Phone not provided'}</small>
              <small>Created: ${u.created_at||'—'}</small>
            </div>

            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="pill">${u.verified?'✓ Verified':'Pending'}</span>
              <button
                class="btn ${u.verified?'btn-ghost':'btn-primary'}"
                onclick="toggleHelperVerification(${u.id},${u.verified?0:1})">
                ${u.verified?'Remove verification':'✓ Verify'}
              </button>
            </div>
          </div>
        `).join(''):'<p>No helpers registered yet.</p>'}
      </div>
    `);
  }catch(e){
    alert(e.message);
  }
}

async function toggleHelperVerification(id,verified){
  try{
    await api('/admin/users/'+id+'/verify',{
      method:'PATCH',
      body:JSON.stringify({verified:Boolean(verified)})
    });

    alert(verified?'Helper verified successfully.':'Verification removed.');
    openAdminDashboard();
  }catch(e){
    alert(e.message);
  }
}
