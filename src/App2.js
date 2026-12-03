import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import './style.css';

/* ===== 1. CONFIG: paste your Firebase config + choose admin login ===== */
const app = initializeApp({
  apiKey: 'AIzaSyA5Z-Ne9_tULpzUHsMFyak9S-O_l_8UFCE',
  authDomain: 'skybook-e7752.firebaseapp.com',
  projectId: 'skybook-e7752',
  appId: '1:779116272659:web:efed90a57ce4e68324f3e6'
});
const auth = getAuth(app);

const ADMIN_EMAIL = 'admin@skybook.in', ADMIN_PASS = 'Admin@12345';
const HELP_EMAIL = 'priyanshukumar1009rr@gmail.com';

/* ===== 2. DATA ===== */
const AIRPORTS = [
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi International Airport' },
  { code: 'BOM', city: 'Mumbai (Bombay)', name: 'Chhatrapati Shivaji Maharaj International Airport' },
  { code: 'BLR', city: 'Bengaluru', name: 'Kempegowda International Airport' },
  { code: 'IXD', city: 'Prayagraj', name: 'Prayagraj Airport (Bamrauli)' },
  { code: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi International Airport' },
  { code: 'CCU', city: 'Kolkata (Calcutta)', name: 'Netaji Subhas Chandra Bose International Airport' }
];
const AIRLINES = ['Yeti', 'Sanskriti', 'AirBhoomi', 'Timerz'];
const HOURS = [6, 10, 14, 19];
const HOLD_MS = 300000, CONC = 0.25, BIZ = 2.4;
const MEALS = { 'No meal': 0, 'Veg meal': 250, 'Non-veg meal': 300, 'Jain meal': 250, 'Snack box': 150 };
const ROWS = 12, COLS = ['A', 'B', 'C', 'D', 'E', 'F'], ALLSEATS = [];
for (let r = 1; r <= ROWS; r++) COLS.forEach(c => ALLSEATS.push(r + c));
const ap = c => AIRPORTS.find(a => a.code === c);
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const plus = (s, n) => { const d = s ? new Date(s + 'T00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); };
const when = f => new Date(f.date + 'T00:00').getTime() + f.dep * 6e4;
const esc = s => String(s).replace(/</g, '&lt;');
const rng = s => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2654435761); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) % 10000 / 10000; }; };

function flightsFor(f, t, date) {
  const rt = rng([f, t].sort().join('')), base = 2800 + rt() * 3500, dur = 80 + Math.floor(rt() * 120);
  const wk = [0, 6].includes(new Date(date + 'T00:00').getDay()) ? 1.12 : 1;
  return AIRLINES.map((al, i) => {
    const g = rng(f + t + date + i), dep = HOURS[i] * 60 + Math.floor(g() * 5) * 10;
    return { id: `${f}${t}${date}${i}`, f, t, date, airline: al, no: al.slice(0, 2).toUpperCase() + (100 + Math.floor(g() * 800)), dep, dur, price: Math.round(base * (0.85 + g() * 0.5) * wk / 10) * 10 };
  });
}

/* ===== 3. STORE ===== */
const EMPTY = { seats: {}, holds: {}, bookings: [], cancelled: [], customFlights: [] };
const DB = {
  get: () => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem('skybook2')) }; } catch { return { ...EMPTY }; } },
  set: d => localStorage.setItem('skybook2', JSON.stringify(d))
};
const live = (f, t, date, d) => {
  const db = d || DB.get();
  const auto = flightsFor(f, t, date);
  const custom = db.customFlights.filter(x => x.f === f && x.t === t && x.date === date);
  return [...auto, ...custom].filter(x => !db.cancelled.includes(x.id)).sort((a, b) => a.dep - b.dep);
};

function clean(d) { const n = Date.now(); for (const k in d.holds) if (d.holds[k].exp < n) delete d.holds[k]; return d; }
function seatState(d, fid, seat, uid) {
  const k = fid + seat;
  if (d.seats[k] || rng(k)() < 0.25) return 'bk';
  const h = d.holds[k];
  return h && h.exp > Date.now() ? (h.uid === uid ? 'mine' : 'hd') : 'free';
}

function cancelFlight(d, cf) {
  d.cancelled.push(cf.id); let moved = 0, stuck = 0;
  d.bookings.filter(b => b.status === 'active').forEach(b => b.legs.forEach(leg => {
    if (leg.flight.id !== cf.id) return;
    let nf = null;
    for (let n = 0; n < 7 && !nf; n++) {
      const list = live(cf.f, cf.t, plus(cf.date, n), d).filter(x => n > 0 || x.dep > cf.dep).sort((a, b) => a.dep - b.dep);
      if (list.length) nf = list[0];
    }
    if (!nf) { stuck++; return; }
    const ns = [], meals = {};
    leg.seats.forEach(s => {
      delete d.seats[cf.id + s];
      const ok = x => !ns.includes(x) && seatState(d, nf.id, x, 'x') === 'free';
      const pick = ok(s) ? s : ALLSEATS.find(ok);
      d.seats[nf.id + pick] = b.pnr; ns.push(pick); meals[pick] = leg.meals[s];
    });
    leg.flight = nf; leg.seats = ns; leg.meals = meals; moved++;
    b.notice = `Your flight ${cf.no} was cancelled by the airline. You are moved to ${nf.airline} ${nf.no} on ${nf.date} at ${hm(nf.dep)}.`;
  }));
  return { moved, stuck };
}

function refundPct(b) {
  const h = (when(b.legs[0].flight) - Date.now()) / 36e5;
  return h > 72 ? 0.9 : h > 24 ? 0.7 : h > 6 ? 0.4 : h > 0 ? 0.1 : 0;
}

function downloadPass(b) {
  const rows = b.legs.flatMap(l => l.seats.map((s, si) => {
    const pass = b.passengers ? b.passengers[si] : { name: b.name };
    const pName = pass.isPet ? `${pass.name} 🐾 (Pet)` : pass.name;
    return `<div style="border:2px dashed #b8860b;border-radius:12px;padding:16px;margin:12px 0;max-width:560px"><h2>✈ ${l.flight.f} → ${l.flight.t}</h2><p><b>${esc(pName)}</b> · PNR ${b.pnr}</p><p>${l.flight.airline} ${l.flight.no} · ${l.flight.date} · Departs ${hm(l.flight.dep)} · Boarding ${hm(l.flight.dep - 40)}</p><p>Seat ${s} · ${b.cls} · Meal: ${l.meals[s] || 'No meal'}</p></div>`;
  })).join('');
  const url = URL.createObjectURL(new Blob([`<!doctype html><meta charset="utf-8"><title>Boarding pass ${b.pnr}</title><body style="font-family:sans-serif">${rows}</body>`], { type: 'text/html' }));
  const a = document.createElement('a'); a.href = url; a.download = `SkyBook-${b.pnr}.html`; a.click(); URL.revokeObjectURL(url);
}

/* ===== 4. COMPONENTS ===== */
function AuthModal({ mode, setMode, onClose, onAdmin }) {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setMsg('');
    if (mode === 'login' && email === ADMIN_EMAIL && pw === ADMIN_PASS) { onAdmin(); return onClose(); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setMsg('Enter a valid email address.');
    if (pw.length < 8) return setMsg('Password must be at least 8 characters.');
    if (mode === 'signup' && name.trim().length < 2) return setMsg('Please enter your full name.');
    setBusy(true);
    try {
      if (mode === 'login') await signInWithEmailAndPassword(auth, email, pw);
      else { const c = await createUserWithEmailAndPassword(auth, email, pw); await updateProfile(c.user, { displayName: name.trim() }); }
      onClose();
    } catch (err) { setMsg(err.code ? err.code.replace('auth/', '').replace(/-/g, ' ') : 'Something went wrong.'); }
    setBusy(false);
  }
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <form onSubmit={submit}>
          {mode === 'signup' && <label>Full name<input value={name} onChange={e => setName(e.target.value)} /></label>}
          <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" value={pw} onChange={e => setPw(e.target.value)} /></label>
          {msg && <p className="err">{msg}</p>}
          <button className="btn full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <p className="muted">{mode === 'login' ? 'New here?' : 'Have an account?'} <a href="#!" onClick={e => { e.preventDefault(); setMode(mode === 'login' ? 'signup' : 'login'); }}>{mode === 'login' ? 'Sign up' : 'Log in'}</a></p>
      </section>
    </div>
  );
}

function Booking({ b, onCancel }) {
  const pct = refundPct(b);
  return (
    <div className="booking">
      {b.notice && <p className="banner">{b.notice}</p>}
      {b.status === 'cancelled' && <p className="banner">Cancelled · Refund {inr(b.refund)}</p>}
      {b.legs.map((l, li) => l.seats.map((s, si) => {
        const pass = b.passengers ? b.passengers[si] : { name: b.name, age: '-', gender: '-' };
        const pName = pass.isPet ? `${pass.name} 🐾 (Pet)` : pass.name;
        
        return (
        <div key={li + s} className="pass-wrap">
          <div className="ticket">
            <div className="tk-head"><b>✈ SkyBook E-Ticket · {li ? 'Return' : 'Outbound'}</b><span>PNR <strong>{b.pnr}</strong></span></div>
            <div className="tk-route"><div><h2>{l.flight.f}</h2><small>{ap(l.flight.f).city}</small></div><span>→</span><div><h2>{l.flight.t}</h2><small>{ap(l.flight.t).city}</small></div></div>
            <p>{pName} (Age: {pass.age}, {pass.gender}) · Contact: {pass.contact || 'N/A'} · {l.flight.airline} {l.flight.no} · {l.flight.date} · {b.cls} · Seat {s} · {l.meals[s] || 'No meal'}</p>
          </div>
          <div className="ticket boarding">
            <div className="tk-head"><b>BOARDING PASS</b><span>{l.flight.airline} {l.flight.no}</span></div>
            <div className="bp-grid">
              <div><small>Passenger</small><b>{pName}</b></div><div><small>From</small><b>{ap(l.flight.f).name}</b></div>
              <div><small>To</small><b>{ap(l.flight.t).name}</b></div><div><small>Date</small><b>{l.flight.date}</b></div>
              <div><small>Boarding</small><b>{hm(l.flight.dep - 40)}</b></div><div><small>Departs</small><b>{hm(l.flight.dep)}</b></div>
              <div><small>Gate</small><b>{'ABCD'[l.flight.no.length % 4]}{((l.flight.dep / 10) % 20 | 0) + 1}</b></div><div><small>Seat</small><b className="seatbig">{s}</b></div>
            </div>
            <div className="barcode">{(b.pnr + s + l.flight.no).split('').map((c, i) => <i key={i} style={{ width: 2 + c.charCodeAt(0) % 4 }} />)}</div>
          </div>
        </div>)}))}
      <div className="row noprint">
        <button className="btn" onClick={() => downloadPass(b)}>⬇ Download boarding pass</button>
        <button className="btn ghost" onClick={() => window.print()}>Print</button>
        {b.status === 'active' && <button className="btn danger" onClick={() => onCancel(b)}>Cancel ticket (refund {Math.round(pct * 100)}%)</button>}
      </div>
    </div>
  );
}

const FAQS = [
  ['How much will I get back if I cancel?', 'More than 72 hours before departure: 90% refund. 24 to 72 hours: 70%. 6 to 24 hours: 40%. Under 6 hours: 10%. After departure: no refund.'],
  ['What if my flight is cancelled by the airline?', 'You are moved automatically to the next available flight on the same route, with seats and meals carried over.'],
  ['How long are my seats held during payment?', 'Seats are held for 5 minutes. If the timer runs out, they are released for other travellers.'],
  ['Who gets the 25% concession?', 'Senior citizens, persons with disability and pregnant women who upload a valid certificate. It applies to one seat and is verified at the airport.'],
  ['What is the difference between Economy and Business?', 'Business costs 2.4 times the Economy fare for the same flight and is meant for extra comfort.'],
  ['Can I add a meal later?', 'Meals are chosen per seat while booking. Contact the help centre for changes.']
];

/* ===== 5. APP ===== */
export default function App() {
  const [user, setUser] = useState(null), [admin, setAdmin] = useState(false), [authMode, setAuthMode] = useState(null), [menu, setMenu] = useState(false);
  const [view, setView] = useState('home'), [trip, setTrip] = useState('one'), [cls, setCls] = useState('Economy');
  const [from, setFrom] = useState('DEL'), [to, setTo] = useState('BOM'), [date, setDate] = useState(plus(null, 1)), [rdate, setRdate] = useState(plus(null, 4));
  const [out, setOut] = useState(null), [ret, setRet] = useState(null), [li, setLi] = useState(0);
  const [picked, setPicked] = useState([[], []]), [meals, setMeals] = useState({});
  const [concession, setConcession] = useState('none'), [cert, setCert] = useState(null), [certMsg, setCertMsg] = useState('');
  const [failSim, setFailSim] = useState(false), [holdEnd, setHoldEnd] = useState(0), [left, setLeft] = useState(0);
  const [booking, setBooking] = useState(null), [msg, setMsg] = useState(''), [adm, setAdm] = useState({ f: 'DEL', t: 'BOM', date: plus(null, 1) });
  const [, tick] = useState(0);
  
  // Payment Modals & Methods
  const [payMethod, setPayMethod] = useState('UPI');
  const [payFailedModal, setPayFailedModal] = useState(false);
  
  // Admin custom flights
  const [newFlight, setNewFlight] = useState({ f: 'DEL', t: 'BOM', date: plus(null, 1), time: '10:00', airline: 'Yeti', no: 'YT200', price: 3500 });
  
  // Passengers
  const [passengers, setPassengers] = useState([]);
  function updatePass(idx, field, val) {
    const newP = [...passengers];
    newP[idx] = { ...newP[idx], [field]: val };
    setPassengers(newP);
  }

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    const i = setInterval(() => tick(n => n + 1), 1000), s = () => tick(n => n + 1);
    window.addEventListener('storage', s); return () => { clearInterval(i); window.removeEventListener('storage', s); };
  }, []);
  useEffect(() => {
    if (view !== 'pay') return;
    const r = Math.max(0, holdEnd - Date.now()); setLeft(r);
    if (r === 0) { release(); setMsg('Your 5 minute hold expired. Please choose seats again.'); setView('seats'); }
  });

  const uid = admin ? 'admin' : user ? user.uid : 'guest';
  const legs = [out, ret].filter(Boolean), mult = cls === 'Business' ? BIZ : 1, fare = f => f.price * mult;
  const flights = live(from, to, date), calendar = Array.from({ length: 30 }, (_, i) => { const d = plus(null, i + 1); return { d, min: Math.min(...live(from, to, d).map(x => fare(x) || x.price * mult)) }; });
  const cheapest = Math.min(...calendar.map(c => c.min));

  function release() { const d = clean(DB.get()); for (const k in d.holds) if (d.holds[k].uid === uid) delete d.holds[k]; DB.set(d); }
  function reset() { release(); setOut(null); setRet(null); setPicked([[], []]); setMeals({}); setLi(0); }
  function nav(v) { if (['pay', 'seats', 'return'].includes(view)) reset(); setView(v); setMenu(false); setMsg(''); }
  
  function choose(f, isReturn) {
    if (isReturn) { setRet(f); setLi(0); return setView('seats'); }
    reset(); setOut(f);
    if (trip === 'round') { if (!rdate || rdate < date) return setMsg('Return date cannot be before departure.'); setView('return'); } else setView('seats');
  }

  function toggle(seat) {
    const d = clean(DB.get()), cur = picked[li];
    if (seatState(d, legs[li].id, seat, uid) !== 'free' && !cur.includes(seat)) return;
    setPicked(p => p.map((a, i) => i !== li ? a : a.includes(seat) ? a.filter(x => x !== seat) : a.length < 6 ? [...a, seat] : a));
  }

  function validateCert(file) {
    setCert(null); setCertMsg('');
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) return setCertMsg('Certificate must be PDF, JPG or PNG.');
    if (file.size > 2 * 1024 * 1024) return setCertMsg('Certificate must be under 2 MB.');
    setCert(file.name); setCertMsg('Certificate accepted (subject to verification at the airport).');
  }

  function goPay() {
    if (admin) return setMsg('Admins cannot book tickets. Use a traveller account.');
    if (!user) return setAuthMode('login');
    if (!picked[0].length) return setMsg('Select at least one seat.');
    if (legs.length === 2 && picked[0].length !== picked[1].length) return setMsg('Select the same number of seats for outbound and return.');
    
    const d = clean(DB.get());
    for (let i = 0; i < legs.length; i++) for (const s of picked[i]) { const st = seatState(d, legs[i].id, s, uid); if (st === 'bk' || st === 'hd') { setPicked(p => p.map((a, j) => j === i ? a.filter(x => x !== s) : a)); return setMsg(`Seat ${s} was just taken by someone else.`); } }
    
    const exp = Date.now() + HOLD_MS;
    legs.forEach((f, i) => picked[i].forEach(s => d.holds[f.id + s] = { uid, exp }));
    
    // Setup passengers empty array
    setPassengers(picked[0].map((s, i) => passengers[i] || { name: '', age: '', gender: 'Male', contact: '', isPet: false }));
    
    DB.set(d); setHoldEnd(exp); setMsg(''); setView('pay');
  }
  
  const fares = legs.reduce((s, f, i) => s + fare(f) * picked[i].length, 0);
  const mealCost = legs.reduce((s, f, i) => s + picked[i].reduce((m, seat) => m + MEALS[meals[i + seat] || 'No meal'], 0), 0);
  const discount = concession !== 'none' && cert && out ? fare(out) * CONC : 0;
  const gst = (fares - discount + mealCost) * 0.05, total = fares - discount + mealCost + gst;

  function pay() {
    // 1. Check fail sim logic FIRST to release seats
    if (failSim) {
      release();
      setPayFailedModal(true);
      return;
    }

    // 2. Validations for Passengers
    if (passengers.some(p => !p.name.trim() || !p.age || !p.contact.trim())) {
      return setMsg('Please fill in all passenger details (Name, Age, Contact).');
    }
    if (passengers.some(p => p.age < 1 || p.age > 120)) {
      return setMsg('Age must be between 1 and 120.');
    }
    if (passengers.some(p => !/^\d{10}$/.test(p.contact))) {
      return setMsg('Contact number must be exactly 10 digits.');
    }
    
    const d = clean(DB.get());
    if (!legs.every((f, i) => picked[i].every(s => d.holds[f.id + s] && d.holds[f.id + s].uid === uid))) { setMsg('Hold lost. Choose seats again.'); return setView('seats'); }
    const pnr = Math.random().toString(36).slice(2, 8).toUpperCase();
    
    const b = { pnr, uid, name: user.displayName || user.email, cls, total, status: 'active', payMethod, concession: discount ? concession : 'none', at: Date.now(),
      legs: legs.map((f, i) => ({ flight: f, seats: picked[i], meals: Object.fromEntries(picked[i].map(s => [s, meals[i + s] || 'No meal'])) })),
      passengers
    };
    legs.forEach((f, i) => picked[i].forEach(s => { d.seats[f.id + s] = pnr; delete d.holds[f.id + s]; }));
    d.bookings.push(b); DB.set(d); setBooking(b); setOut(null); setRet(null); setPicked([[], []]); setMeals({}); setMsg(''); setView('ticket');
  }
  
  function cancelBooking(b) {
    const pct = refundPct(b), refund = b.total * pct;
    if (!window.confirm(`Cancel booking ${b.pnr}? Refund: ${inr(refund)} (${Math.round(pct * 100)}% of ${inr(b.total)}).`)) return;
    const d = DB.get(), x = d.bookings.find(k => k.pnr === b.pnr);
    x.legs.forEach(l => l.seats.forEach(s => delete d.seats[l.flight.id + s]));
    x.status = 'cancelled'; x.refund = refund; DB.set(d); setBooking(x); setMsg(`Booking cancelled. Refund of ${inr(refund)} will reach you in 5-7 days.`);
  }

  function adminCancel(f) {
    if (!window.confirm(`Cancel ${f.airline} ${f.no}? All passengers will be moved to the next flight.`)) return;
    const d = DB.get(), r = cancelFlight(d, f); DB.set(d);
    setMsg(`${f.no} cancelled. ${r.moved} booking leg(s) moved automatically${r.stuck ? `, ${r.stuck} could not be moved (no flight in 7 days)` : ''}.`);
  }

  function handleAddCustomFlight(e) {
    e.preventDefault();
    if (newFlight.f === newFlight.t) return setMsg('Origin and destination cannot be the same.');
    const d = DB.get();
    const [hh, mm] = newFlight.time.split(':').map(Number);
    const dep = hh * 60 + mm;
    const fid = `cust_${Date.now()}`;
    d.customFlights.push({
      id: fid, f: newFlight.f, t: newFlight.t, date: newFlight.date,
      airline: newFlight.airline, no: newFlight.no, dep, dur: 120, price: Number(newFlight.price)
    });
    DB.set(d);
    setMsg(`Flight ${newFlight.no} added successfully!`);
  }

  const mine = DB.get().bookings.filter(b => b.uid === uid).reverse();
  const opts = AIRPORTS.map(a => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>);

  return (
    <>
      <div className="announce">✦ 25% concession for senior citizens, PWD and expecting mothers · Help: {HELP_EMAIL}</div>
      <header className="navbar">
        <a className="logo" href="#home" onClick={() => nav('home')}>✈ skybook<span>.</span></a>
        <button className="mobile-toggle" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
        <nav className={menu ? 'nav-links show' : 'nav-links'}>
          <a href="#home" onClick={() => nav('home')}>Home</a>
          <a href="#trips" onClick={() => nav('trips')}>My trips</a>
          <a href="#faq" onClick={() => nav('faq')}>FAQs</a>
          <a href="#help" onClick={() => nav('help')}>Help centre</a>
          {admin && <a href="#admin" onClick={() => nav('admin')}>Admin</a>}
        </nav>
        <div className="nav-actions">
          {admin || user ? <><span className="muted">{admin ? 'Admin' : user.displayName || user.email}</span><button className="btn ghost" onClick={() => { signOut(auth); setAdmin(false); nav('home'); }}>Log out</button></>
            : <><button className="btn ghost" onClick={() => setAuthMode('login')}>Log in</button><button className="btn" onClick={() => setAuthMode('signup')}>Sign up</button></>}
        </div>
      </header>

      <main>
        {msg && <p className="banner" onClick={() => setMsg('')}>{msg}</p>}

        {/* Failed Payment Modal */}
        {payFailedModal && (
          <div className="modal-backdrop">
            <section className="modal">
              <h2 className="err">Payment Failed ❌</h2>
              <p>We could not process your simulated payment. Your selected seats have been automatically released for other travellers.</p>
              <button className="btn full" onClick={() => { setPayFailedModal(false); setView('seats'); }}>Choose Seats Again</button>
            </section>
          </div>
        )}

        {view === 'home' && <>
          <section className="hero"><h1>The sky is yours.</h1><p>Fly between Delhi, Mumbai, Bengaluru, Prayagraj, Hyderabad and Kolkata with Yeti, Sanskriti, AirBhoomi and Timerz.</p></section>
          <section className="card">
            <div className="pills">
              {[['one', 'One way'], ['round', 'Round trip']].map(([v, t]) => <button key={v} className={'pill' + (trip === v ? ' on' : '')} onClick={() => setTrip(v)}>{t}</button>)}
              <span className="sep" />
              {['Economy', 'Business'].map(c => <button key={c} className={'pill' + (cls === c ? ' on' : '')} onClick={() => setCls(c)}>{c}</button>)}
            </div>
            <div className="route-fields">
              <label>FROM<select value={from} onChange={e => setFrom(e.target.value)}>{opts}</select></label>
              <button className="swap" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap">⇄</button>
              <label>TO<select value={to} onChange={e => setTo(e.target.value)}>{opts}</select></label>
              <label>DEPARTURE<input type="date" min={plus(null, 0)} max={plus(null, 30)} value={date} onChange={e => setDate(e.target.value)} /></label>
              {trip === 'round' && <label>RETURN<input type="date" min={date} max={plus(null, 60)} value={rdate} onChange={e => setRdate(e.target.value)} /></label>}
            </div>
            {from === to && <p className="err">Origin and destination cannot be the same.</p>}
            <small className="muted">{ap(from).name} → {ap(to).name}</small>
          </section>
          {from !== to && <>
            <section className="card"><h3>30-day fare calendar ({cls})</h3>
              <div className="calendar">{calendar.map(c => (
                <button key={c.d} className={(c.d === date ? 'sel ' : '') + (c.min === cheapest ? 'cheap' : '')} onClick={() => setDate(c.d)}>
                  <small>{new Date(c.d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small><b>{inr(c.min)}</b></button>))}</div>
              <small className="muted">Green = cheapest day in the next 30 days.</small></section>
            <FlightList list={flights} fare={fare} label={`${ap(from).city} → ${ap(to).city} · ${date}`} onPick={f => choose(f, false)} />
          </>}
        </>}

        {view === 'return' && out && <section>
          <button className="link" onClick={() => nav('home')}>← Back</button>
          <p className="muted">Outbound: {out.airline} {out.no} on {out.date}, {inr(fare(out))}</p>
          <FlightList list={live(to, from, rdate)} fare={fare} label={`Choose return · ${ap(to).city} → ${ap(from).city} · ${rdate}`} onPick={f => choose(f, true)} />
        </section>}

        {view === 'seats' && legs.length > 0 && <section className="card">
          <button className="link" onClick={() => nav('home')}>← Back to flights</button>
          {legs.length > 1 && <div className="pills">{legs.map((f, i) => <button key={i} className={'pill' + (li === i ? ' on' : '')} onClick={() => setLi(i)}>{i ? 'Return' : 'Outbound'} ({picked[i].length})</button>)}</div>}
          <h2>{legs[li].airline} {legs[li].no} · {legs[li].f} → {legs[li].t} · {cls}</h2>
          <div className="legend"><span><i className="s free" />Free</span><span><i className="s mine" />Yours</span><span><i className="s hd" />On hold</span><span><i className="s bk" />Booked</span></div>
          <div className="plane">{Array.from({ length: ROWS }, (_, r) => (
            <div className="seat-row" key={r}>{COLS.map((c, i) => {
              const seat = (r + 1) + c, st = picked[li].includes(seat) ? 'mine' : seatState(clean(DB.get()), legs[li].id, seat, uid);
              return <React.Fragment key={seat}>{i === 3 && <em>{r + 1}</em>}<button className={'s ' + st} disabled={st === 'bk' || st === 'hd'} onClick={() => toggle(seat)}>{seat}</button></React.Fragment>;
            })}</div>))}</div>
          {picked[li].length > 0 && <div className="concession"><h3>Meals</h3>
            {picked[li].map(s => <label key={s}>Seat {s}<select value={meals[li + s] || 'No meal'} onChange={e => setMeals({ ...meals, [li + s]: e.target.value })}>{Object.entries(MEALS).map(([m, p]) => <option key={m} value={m}>{m}{p ? ` (+${inr(p)})` : ''}</option>)}</select></label>)}</div>}
          <div className="concession"><h3>Concession (25% off one seat)</h3>
            <select value={concession} onChange={e => setConcession(e.target.value)}><option value="none">No concession</option><option value="senior">Senior citizen (60+)</option><option value="pwd">Person with disability (PWD)</option><option value="pregnant">Pregnant woman</option></select>
            {concession !== 'none' && <><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => validateCert(e.target.files[0])} /><small className="muted">{certMsg || 'Upload your certificate (PDF/JPG/PNG, max 2 MB).'}</small></>}</div>
          <p>Total so far: <b>{inr(total)}</b> (fare {inr(fares)} + meals {inr(mealCost)} − concession {inr(discount)} + GST)</p>
          <button className="btn" onClick={goPay}>{user ? 'Continue to payment' : 'Log in to continue'}</button>
        </section>}

        {view === 'pay' && <section className="card">
          <h2>Payment</h2>
          
          <h3>Passenger Details</h3>
          <div className="passenger-list">
            {passengers.map((p, i) => (
              <div key={i} className="passenger-form card">
                <h4>Passenger {i + 1} (Seat: {picked[0][i]})</h4>
                <div className="route-fields">
                  <label>Name<input value={p.name} onChange={e => updatePass(i, 'name', e.target.value)} placeholder="Full Name" /></label>
                  <label>Age (1-120)<input type="number" min="1" max="120" value={p.age} onChange={e => updatePass(i, 'age', e.target.value)} placeholder="Age" /></label>
                  <label>Gender<select value={p.gender} onChange={e => updatePass(i, 'gender', e.target.value)}><option>Male</option><option>Female</option><option>Other</option></select></label>
                  <label>Contact Number<input type="tel" maxLength="10" value={p.contact} onChange={e => updatePass(i, 'contact', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10 Digits" /></label>
                </div>
                <label className="check" style={{marginTop:'10px'}}>
                  <input type="checkbox" checked={p.isPet} onChange={e => updatePass(i, 'isPet', e.target.checked)} />
                  This seat is for a Pet
                  {p.isPet && (
                    <span 
                      title="PET GUIDELINES: Must be in a carrier under 8kg. Current vaccination records required." 
                      style={{cursor:'help', marginLeft:'8px', fontSize:'1.2rem'}} 
                      onClick={() => alert('PET GUIDELINES:\n1. Pet must be in an approved carrier under 8kg.\n2. Up-to-date vaccination records required.\n3. Fit-to-fly certificate required at airport check-in.')}
                    >👁️</span>
                  )}
                </label>
              </div>
            ))}
          </div>

          <p className={'timer' + (left < 60000 ? ' low' : '')}>Seats held for {String(Math.floor(left / 60000)).padStart(2, '0')}:{String(Math.floor(left / 1000) % 60).padStart(2, '0')}</p>
          <table><tbody>
            {legs.map((f, i) => <tr key={i}><td>{f.airline} {f.no} ({f.f}→{f.t}) · {cls} × {picked[i].length}: {picked[i].join(', ')}</td><td>{inr(fare(f) * picked[i].length)}</td></tr>)}
            {mealCost > 0 && <tr><td>Meals</td><td>{inr(mealCost)}</td></tr>}
            {discount > 0 && <tr><td>Concession ({concession})</td><td>− {inr(discount)}</td></tr>}
            <tr><td>GST 5%</td><td>{inr(gst)}</td></tr><tr><th>Total</th><th>{inr(total)}</th></tr>
          </tbody></table>
          
          <h3>Select Payment Method</h3>
          <div className="pay-methods">
            {['UPI', 'Credit / Debit Card', 'Net Banking'].map(m => (
              <label key={m} className="check">
                <input type="radio" name="paymethod" checked={payMethod === m} onChange={() => setPayMethod(m)} /> {m}
              </label>
            ))}
          </div>

          <label className="check"><input type="checkbox" checked={failSim} onChange={e => setFailSim(e.target.checked)} /> Demo mode: simulate payment failure (for judges)</label>
          <div className="row"><button className="btn" onClick={pay}>Pay {inr(total)}</button><button className="btn ghost" onClick={() => { release(); setView('seats'); }}>Back</button></div>
        </section>}

        {view === 'ticket' && booking && <section><h2>{booking.status === 'active' ? 'Booking confirmed 🎉' : 'Booking'}</h2><Booking b={booking} onCancel={cancelBooking} /></section>}

        {view === 'trips' && <section><h2>My trips</h2>
          {!user ? <p>Please log in to see your trips.</p> : !mine.length ? <p>No bookings yet.</p> : mine.map(b => (
            <div className="card" key={b.pnr}><b>{b.pnr}</b> · {b.legs.map(l => `${l.flight.f}→${l.flight.t} ${l.flight.date}`).join(' | ')} · {b.cls} · {inr(b.total)} · <span className={'chip ' + b.status}>{b.status}</span>
              <br /><button className="btn ghost" onClick={() => { setBooking(b); setView('ticket'); }}>View ticket & boarding pass</button></div>))}</section>}

        {view === 'faq' && <section className="card"><h2>Frequently asked questions</h2>{FAQS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>}

        {view === 'help' && <section className="card"><h2>Help centre</h2>
          <p>We are here to help with bookings, refunds, meals, concession certificates and flight changes.</p>
          <p>Email us at <a href={`mailto:${HELP_EMAIL}`}>{HELP_EMAIL}</a> with your PNR and we will reply within 24 hours.</p>
          <ul><li>Cancellations and refunds: see the refund slabs in FAQs.</li><li>Flight cancelled by airline: you are re-booked automatically.</li><li>Payment failed: your seats stay held for 5 minutes, so retry quickly.</li></ul>
          <a className="btn" href={`mailto:${HELP_EMAIL}?subject=SkyBook%20support`}>Contact support</a></section>}

        {view === 'admin' && admin && <section className="card">
          <h2>Admin Dashboard</h2>

          <div className="admin-section">
            <h3>+ Add New Flight</h3>
            <form className="card" onSubmit={handleAddCustomFlight}>
              <div className="route-fields">
                <label>FROM<select value={newFlight.f} onChange={e=>setNewFlight({...newFlight, f: e.target.value})}>{opts}</select></label>
                <label>TO<select value={newFlight.t} onChange={e=>setNewFlight({...newFlight, t: e.target.value})}>{opts}</select></label>
                <label>DATE<input type="date" value={newFlight.date} min={plus(null, 0)} max={plus(null, 60)} onChange={e=>setNewFlight({...newFlight, date: e.target.value})} required/></label>
                <label>TIME<input type="time" value={newFlight.time} onChange={e=>setNewFlight({...newFlight, time: e.target.value})} required/></label>
                <label>AIRLINE<select value={newFlight.airline} onChange={e=>setNewFlight({...newFlight, airline: e.target.value})}>{AIRLINES.map(a=><option key={a}>{a}</option>)}</select></label>
                <label>FLIGHT NO<input value={newFlight.no} onChange={e=>setNewFlight({...newFlight, no: e.target.value})} required/></label>
                <label>BASE FARE<input type="number" min="500" value={newFlight.price} onChange={e=>setNewFlight({...newFlight, price: e.target.value})} required/></label>
              </div>
              <button className="btn" type="submit" style={{marginTop: '1rem'}}>Add Flight</button>
            </form>
          </div>

          <hr style={{margin: '2rem 0', borderColor: 'var(--line)'}}/>

          <div className="admin-section">
            <h3>Manage Existing Flights</h3>
            <div className="route-fields"><label>FROM<select value={adm.f} onChange={e => setAdm({ ...adm, f: e.target.value })}>{opts}</select></label><span />
              <label>TO<select value={adm.t} onChange={e => setAdm({ ...adm, t: e.target.value })}>{opts}</select></label>
              <label>DATE<input type="date" value={adm.date} onChange={e => setAdm({ ...adm, date: e.target.value })} /></label></div>
            
            {adm.f !== adm.t && live(adm.f, adm.t, adm.date, DB.get()).map(f => { 
              const c = DB.get().cancelled.includes(f.id), n = DB.get().bookings.filter(b => b.status === 'active' && b.legs.some(l => l.flight.id === f.id)).length; 
              return (
                <div className="card flight" key={f.id}>
                  <div><b>{f.airline} {f.no}</b><br /><small className="muted">Departs {hm(f.dep)} · {n} booking(s)</small></div>
                  <div>{c ? <span className="chip cancelled">Cancelled</span> : <span className="chip active">Operating</span>}</div>
                  <div className="fare">{!c && <button className="btn danger" onClick={() => adminCancel(f)}>Cancel flight</button>}</div>
                </div>
              ); 
            })}
          </div>

          <hr style={{margin: '2rem 0', borderColor: 'var(--line)'}}/>

          <div className="admin-section">
            <h3>All Bookings ({DB.get().bookings.length})</h3>
            <div className="tw"><table><thead><tr><th>PNR</th><th>Passenger</th><th>Route</th><th>Status</th><th>Method</th></tr></thead><tbody>{DB.get().bookings.map(b => <tr key={b.pnr}><td>{b.pnr}</td><td>{b.name}</td><td>{b.legs.map(l => l.flight.no).join(', ')}</td><td>{b.status}</td><td>{b.payMethod}</td></tr>)}</tbody></table></div>
          </div>
        </section>}
      </main>
      <footer className="footer">© SkyBook · Help: <a href={`mailto:${HELP_EMAIL}`}>{HELP_EMAIL}</a></footer>
      {authMode && <AuthModal mode={authMode} setMode={setAuthMode} onClose={() => setAuthMode(null)} onAdmin={() => { setAdmin(true); setView('admin'); }} />}
    </>
  );
}

function FlightList({ list, fare, label, onPick }) {
  return (
    <section><h3>{label}</h3>
      {!list.length && <p className="muted">No flights available.</p>}
      {list.map(f => (
        <article className="card flight" key={f.id}>
          <div><b>{f.airline}</b><br /><small className="muted">{f.no}</small></div>
          <div className="times"><div><h3>{hm(f.dep)}</h3><small>{f.f}</small></div><small>{Math.floor(f.dur / 60)}h {f.dur % 60}m · Non-stop</small><div><h3>{hm(f.dep + f.dur)}</h3><small>{f.t}</small></div></div>
          <div className="fare"><h3>{inr(fare(f))}</h3><button className="btn" onClick={() => onPick(f)}>Select</button></div>
        </article>))}
    </section>
  );
}