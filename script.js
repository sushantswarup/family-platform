function toggleMenu(){document.getElementById('mobileMenu').classList.toggle('show')}
function scrollToSection(id){document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}
function openModal(type){
 const modal=document.getElementById('modal'), content=document.getElementById('modalContent');
 const title=type==='login'?'Welcome back':type==='signup'?'Join Family':type==='help'?'Tell us what you need':'Request help';
 content.innerHTML=`<h2>${title}</h2><p>${type==='login'?'Log in to continue with Family.':'Tell us a little about what you need. This demo form is ready to connect to your backend.'}</p>
 <form class="form" onsubmit="submitDemo(event)">${type==='login'?'<input type="email" placeholder="Email address" required><input type="password" placeholder="Password" required>':'<input type="text" placeholder="Your name" required><input type="tel" placeholder="Phone number" required><select required><option value="">What do you need?</option><option>Hospital companion</option><option>Elderly assistance</option><option>Medicine & errands</option><option>Ride & driver help</option><option>Home assistance</option><option>Companionship</option></select><textarea rows="3" placeholder="Tell us anything important"></textarea>'}<button class="btn btn-primary" type="submit">${type==='login'?'Log in':'Continue'} →</button></form>`;
 modal.classList.add('show'); document.body.style.overflow='hidden';
}
function submitDemo(e){e.preventDefault();document.getElementById('modalContent').innerHTML='<div class="success"><div class="success-icon">✓</div><h2>You're on our list.</h2><p>Thanks for reaching out to Family. We’ll be in touch soon.</p><button class="btn btn-primary" onclick="closeModal()">Done</button></div>'}
function closeModal(e){if(!e||e.target.id==='modal'){document.getElementById('modal').classList.remove('show');document.body.style.overflow=''}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()})
