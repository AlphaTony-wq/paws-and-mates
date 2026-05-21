// ─── API BASE URL (auto-detect local vs production) ───────────
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3000'
  : '';  // Sur Railway, même domaine

// ─── FIREBASE (Auth) ──────────────────────────────────────────
import { initializeApp }                            from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword,
         signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc }        from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey           : "AIzaSyCESuqC93JtZjgjt5TLfnrWhCXhMnoxJLg",
  authDomain       : "pawsandmates-9f81f.firebaseapp.com",
  projectId        : "pawsandmates-9f81f",
  storageBucket    : "pawsandmates-9f81f.firebasestorage.app",
  messagingSenderId: "904271868145",
  appId            : "1:904271868145:web:01c8314f18edfa1bde3950"
};
const fbApp = initializeApp(firebaseConfig);
const auth  = getAuth(fbApp);
const db    = getFirestore(fbApp);

// ─── HELPERS ──────────────────────────────────────────────────
async function apiFetch(path) {
  try {
    const r = await fetch(API_BASE + path);
    if (!r.ok) throw new Error(r.statusText);
    return r.json();
  } catch (e) {
    console.warn('API error:', e);
    return null;
  }
}

function starHtml(rating) {
  const r = parseFloat(rating) || 0;
  return `<span style="color:#fbbf24;font-size:.8rem">★ ${r.toFixed(1)}</span>`;
}

// ─── DOM READY ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  /* ── Navigation ─────────────────────────────────── */
  const navItems   = document.querySelectorAll('.nav-item');
  const sections   = document.querySelectorAll('.view-section');
  const headerTitle = document.getElementById('header-title');
  const viewTitles = {
    match    : 'Paws & Mates',
    directory: 'Lieux & Activités',
    petbnb   : 'Garde & Hébergement',
    messages : 'Messagerie',
    health   : 'Téléconsultation',
    shop     : 'Boutique Santé'
  };

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      const view = item.dataset.view;
      sections.forEach(s => s.id === `view-${view}`
        ? s.classList.remove('hidden')
        : s.classList.add('hidden'));
      headerTitle.textContent = viewTitles[view] || 'Paws & Mates';
      if (view === 'directory') loadDirectory();
      if (view === 'health')    loadVets();
    });
  });

  /* ── AUTH ────────────────────────────────────────── */
  const authOverlay    = document.getElementById('auth-overlay');
  const profileOverlay = document.getElementById('profile-overlay');
  const mainApp        = document.getElementById('app');
  const authError      = document.getElementById('auth-error');

  const showApp   = () => { authOverlay.classList.add('hidden'); profileOverlay.classList.add('hidden'); mainApp.classList.remove('hidden'); };
  const showSetup = () => { authOverlay.classList.add('hidden'); profileOverlay.classList.remove('hidden'); };

  onAuthStateChanged(auth, async user => {
    if (user) {
      const snap = await getDoc(doc(db, 'users', user.uid)).catch(() => null);
      snap && snap.exists() ? showApp() : showSetup();
    } else {
      authOverlay.classList.remove('hidden');
      mainApp.classList.add('hidden');
    }
  });

  document.getElementById('btn-signup')?.addEventListener('click', () => {
    const e = document.getElementById('auth-email').value;
    const p = document.getElementById('auth-password').value;
    if (!e || !p) return authError.textContent = 'Remplissez tous les champs.';
    createUserWithEmailAndPassword(auth, e, p).catch(err => authError.textContent = err.message);
  });

  document.getElementById('btn-login')?.addEventListener('click', () => {
    const e = document.getElementById('auth-email').value;
    const p = document.getElementById('auth-password').value;
    if (!e || !p) return authError.textContent = 'Remplissez tous les champs.';
    signInWithEmailAndPassword(auth, e, p).catch(() => authError.textContent = 'Email ou mot de passe incorrect.');
  });

  document.getElementById('btn-save-profile')?.addEventListener('click', () => {
    const humanName = document.getElementById('profile-human-name').value;
    const petName   = document.getElementById('profile-pet-name').value;
    if (!humanName || !petName) return document.getElementById('profile-error').textContent = 'Champs obligatoires manquants.';
    const user = auth.currentUser;
    if (user) setDoc(doc(db, 'users', user.uid), {
      humanName, petName,
      petType   : document.getElementById('profile-pet-type').value,
      energy    : document.getElementById('profile-energy').value,
      activities: document.getElementById('profile-activities').value,
      bio       : document.getElementById('profile-bio').value,
      isVet     : document.getElementById('profile-is-vet').checked,
      createdAt : new Date()
    });
    showApp();
  });

  /* ── MATCHMAKER ──────────────────────────────────── */
  const profiles = [
    { name:'Max & Sophie, 26', desc:'Golden Retriever hyperactif. On cherche des copains pour courir au parc ! 🐕', img:'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=800', tags:['Canicross','Parc','Hyperactif'] },
    { name:'Luna & Thomas, 31', desc:'Petite princesse timide mais très câline. Adore les siestes au soleil. 🐈', img:'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=800', tags:['Canapé','Timide','Câlins'] },
    { name:'Rocky & Julien, 29', desc:"Bouledogue français plein d'énergie. Toujours partant pour une balade ! 🐾", img:'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&q=80&w=800', tags:['Urbain','Balade','Joueur'] }
  ];
  let curIdx = 0;
  const matchImg  = document.getElementById('match-img');
  const matchName = document.getElementById('match-name');
  const matchDesc = document.getElementById('match-desc');
  const matchTags = document.getElementById('match-tags');
  const matchCard = document.getElementById('match-card');

  function loadProfile() {
    const p = profiles[curIdx % profiles.length];
    matchImg.src        = p.img;
    matchName.textContent = p.name;
    matchDesc.textContent = p.desc;
    if (matchTags) {
      matchTags.innerHTML = p.tags.map(t => `<span class="activity-tag">${t}</span>`).join('');
    }
  }

  function nextProfile() {
    matchCard.style.cssText = 'transform:scale(.95);opacity:.4;transition:.2s';
    setTimeout(() => { curIdx++; loadProfile(); matchCard.style.cssText = 'transform:scale(1);opacity:1;transition:.2s'; }, 200);
  }
  loadProfile();
  document.getElementById('btn-like')?.addEventListener('click', nextProfile);
  document.getElementById('btn-dislike')?.addEventListener('click', nextProfile);

  /* ── PETBNB ──────────────────────────────────────── */
  const petbnbList = document.getElementById('petbnb-list');
  const petbnbs    = [
    { title:'Maison avec grand jardin clos', host:'Marie D.', price:15, tag:'Chiens acceptés', img:'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800', verified:true },
    { title:'Appartement cosy spécial chats', host:'Paul R.', price:12, tag:'Spécial Chats', img:'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&q=80&w=800', verified:false }
  ];
  const premiumOverlay = document.getElementById('premium-overlay');
  document.getElementById('btn-close-premium')?.addEventListener('click', () => premiumOverlay.classList.add('hidden'));

  petbnbs.forEach(bnb => {
    const card = document.createElement('div');
    card.className = 'glass-card';
    card.style.cssText = 'margin-bottom:15px;padding:0;overflow:hidden';
    card.innerHTML = `
      <img src="${bnb.img}" style="width:100%;height:150px;object-fit:cover">
      <div style="padding:15px">
        <div style="display:flex;justify-content:space-between;align-items:start">
          <div>
            <h3 style="margin-bottom:5px;font-size:1.1rem">${bnb.title}</h3>
            <p style="color:var(--text-muted);font-size:.9rem">Hôte: ${bnb.host}${bnb.verified ? ' ✅' : ''}</p>
          </div>
          <div style="text-align:right">
            <span style="font-weight:bold;font-size:1.2rem;color:var(--primary-dark)">${bnb.price}€</span><span style="font-size:.8rem;color:var(--text-muted)">/nuit</span>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:15px">
          <span style="background:rgba(74,222,128,.2);color:var(--primary-dark);padding:4px 10px;border-radius:12px;font-size:.8rem;font-weight:600">${bnb.tag}</span>
          <button class="primary-btn btn-contact-host" style="padding:6px 15px;font-size:.9rem">Contacter</button>
        </div>
      </div>`;
    petbnbList.appendChild(card);
  });
  document.querySelectorAll('.btn-contact-host').forEach(b => b.addEventListener('click', () => premiumOverlay.classList.remove('hidden')));

  const addPetbnbOverlay = document.getElementById('add-petbnb-overlay');
  document.getElementById('btn-add-petbnb')?.addEventListener('click',    () => addPetbnbOverlay.classList.remove('hidden'));
  document.getElementById('btn-cancel-petbnb')?.addEventListener('click', () => addPetbnbOverlay.classList.add('hidden'));
  document.getElementById('btn-submit-petbnb')?.addEventListener('click', function() {
    this.textContent = 'Publié !';
    setTimeout(() => { addPetbnbOverlay.classList.add('hidden'); this.textContent = "Publier l'annonce"; }, 1200);
  });

  /* ── DIRECTORY (API) ─────────────────────────────── */
  const directoryList = document.getElementById('directory-list');
  let directoryLoaded = false;

  async function loadDirectory() {
    if (directoryLoaded) return;
    directoryLoaded = true;
    directoryList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:30px">Chargement...</p>';

    // Filtre pays
    const countryFilter = document.getElementById('dir-country-filter')?.value || '';
    const catFilter     = document.getElementById('dir-cat-filter')?.value || '';
    let url = `${API_BASE}/api/providers?limit=30`;
    if (countryFilter) url += `&country=${encodeURIComponent(countryFilter)}`;
    if (catFilter)     url += `&category=${encodeURIComponent(catFilter)}`;

    const data = await apiFetch(url.replace(API_BASE, ''));
    directoryList.innerHTML = '';

    if (!data || !data.data.length) {
      directoryList.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:20px">Aucun résultat</p>';
      return;
    }

    data.data.forEach(p => {
      const card = document.createElement('div');
      card.className = 'glass-card list-item';
      card.style.cursor = 'pointer';
      card.innerHTML = `
        <div class="list-details" style="width:100%">
          <div style="display:flex;justify-content:space-between;align-items:start">
            <div>
              <div class="list-title">${p.name} ${p.is_premium ? '⭐' : ''}</div>
              <div class="list-subtitle">${p.city} · ${p.country}</div>
            </div>
            ${starHtml(p.rating_avg)}
          </div>
          <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
            <span class="tag" style="background:rgba(96,165,250,.2);color:#2563eb">${p.category_name}</span>
            ${p.phone ? `<a href="tel:${p.phone}" onclick="trackLead(${p.id},'call_click')" style="text-decoration:none"><span class="tag" style="background:rgba(74,222,128,.2);color:var(--primary-dark)">📞 ${p.phone}</span></a>` : ''}
            ${p.website ? `<a href="${p.website}" target="_blank" onclick="trackLead(${p.id},'website_click')" style="text-decoration:none"><span class="tag" style="background:rgba(251,191,36,.2);color:#92400e">🌐 Site web</span></a>` : ''}
          </div>
        </div>`;
      directoryList.appendChild(card);
    });
    lucide.createIcons();
  }

  // Filtres directory
  document.getElementById('dir-search-btn')?.addEventListener('click', () => { directoryLoaded = false; loadDirectory(); });
  document.getElementById('dir-country-filter')?.addEventListener('change', () => { directoryLoaded = false; loadDirectory(); });
  document.getElementById('dir-cat-filter')?.addEventListener('change', () => { directoryLoaded = false; loadDirectory(); });

  /* ── HEALTH / VETS (API) ─────────────────────────── */
  const vetList = document.getElementById('vet-list');
  let vetsLoaded = false;

  async function loadVets() {
    if (vetsLoaded) return;
    vetsLoaded = true;
    vetList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:30px">Chargement...</p>';

    const data = await apiFetch('/api/providers?category=veterinaire&limit=10');
    vetList.innerHTML = '';

    const vetImages = [
      'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300',
      'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&q=80&w=300'
    ];

    const list = (data && data.data.length) ? data.data.slice(0, 6) : [
      { name:'Dr. Sophie Martin', description:'Médecine générale & Urgences', rating_avg:4.9 },
      { name:'Dr. Thomas Leroy', description:'Comportementaliste & Nutrition', rating_avg:4.8 },
      { name:'Clinique VetCare 24/7', description:'Équipe de garde multi-spécialités', rating_avg:4.7 }
    ];

    list.forEach((v, i) => {
      const div = document.createElement('div');
      div.className = 'glass-card';
      div.style.cssText = 'margin-bottom:15px;display:flex;align-items:center;gap:15px';
      div.innerHTML = `
        <img src="${vetImages[i % vetImages.length]}" style="width:70px;height:70px;border-radius:50%;object-fit:cover;border:3px solid #10b981">
        <div style="flex:1">
          <h3 style="font-size:1.1rem;margin-bottom:2px">${v.name}</h3>
          <p style="font-size:.85rem;color:var(--text-muted);margin-bottom:5px">${v.description || v.city || ''}</p>
          ${starHtml(v.rating_avg)}
        </div>
        <button class="primary-btn btn-book-vet" style="padding:8px 12px;border-radius:20px;font-size:.85rem">RDV</button>`;
      vetList.appendChild(div);
    });

    // Agenda & Visio
    const agendaOverlay      = document.getElementById('agenda-overlay');
    const visioPaymentOverlay = document.getElementById('visio-payment-overlay');
    const visioRoomOverlay    = document.getElementById('visio-room-overlay');

    document.querySelectorAll('.btn-book-vet').forEach(b => b.addEventListener('click', () => agendaOverlay.classList.remove('hidden')));
    document.getElementById('btn-close-agenda')?.addEventListener('click', () => agendaOverlay.classList.add('hidden'));
    document.querySelectorAll('.slot-btn').forEach(b => b.addEventListener('click', () => { agendaOverlay.classList.add('hidden'); visioPaymentOverlay.classList.remove('hidden'); }));
    document.getElementById('btn-close-visio-payment')?.addEventListener('click', () => visioPaymentOverlay.classList.add('hidden'));
    document.getElementById('btn-start-visio-demo')?.addEventListener('click',    () => { visioPaymentOverlay.classList.add('hidden'); visioRoomOverlay.classList.remove('hidden'); });
    document.getElementById('btn-end-call')?.addEventListener('click',             () => visioRoomOverlay.classList.add('hidden'));

    lucide.createIcons();
  }

  /* ── MESSAGERIE ──────────────────────────────────── */
  const chatOverlay  = document.getElementById('chat-overlay');
  const chatName     = document.getElementById('chat-header-name');
  const chatMessages = document.getElementById('chat-messages');
  const msgList      = document.getElementById('messages-list');

  [{ img:'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=150', name:'Sophie & Max', last:"Ça te dit une balade au parc ?" },
   { img:'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=150', name:'Thomas & Luna', last:'Les croquettes saumon sont top !' }]
  .forEach(c => {
    const item = document.createElement('div');
    item.className = 'chat-item';
    item.innerHTML = `<img src="${c.img}" class="list-img" style="width:50px;height:50px;border-radius:50%"><div style="flex:1"><div style="font-weight:600">${c.name}</div><div style="font-size:.85rem;color:var(--text-muted)">${c.last}</div></div>`;
    item.addEventListener('click', () => {
      chatName.textContent = c.name;
      chatMessages.innerHTML = `<div class="chat-bubble received">${c.last}</div><div class="chat-bubble sent">Oh génial ! À quelle heure ?</div>`;
      chatOverlay.classList.remove('hidden');
    });
    msgList.appendChild(item);
  });
  document.getElementById('btn-close-chat')?.addEventListener('click', () => chatOverlay.classList.add('hidden'));
});

/* ── LEAD TRACKING (global) ─────────────────────── */
window.trackLead = function(providerId, leadType) {
  fetch(API_BASE + '/api/leads', {
    method : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body   : JSON.stringify({ provider_id: providerId, lead_type: leadType })
  }).catch(() => {});
};
