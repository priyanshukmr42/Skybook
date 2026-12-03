import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const airports = [
  { city: 'New Delhi', code: 'DEL', airport: 'Indira Gandhi International Airport' },
  { city: 'Mumbai', code: 'BOM', airport: 'Chhatrapati Shivaji Maharaj International Airport' },
  { city: 'Bengaluru', code: 'BLR', airport: 'Kempegowda International Airport' },
  { city: 'Hyderabad', code: 'HYD', airport: 'Rajiv Gandhi International Airport' },
  { city: 'Chennai', code: 'MAA', airport: 'Chennai International Airport' },
  { city: 'Kolkata', code: 'CCU', airport: 'Netaji Subhas Chandra Bose International Airport' },
  { city: 'Lucknow', code: 'LKO', airport: 'Chaudhary Charan Singh International Airport' },
  { city: 'Pune', code: 'PNQ', airport: 'Pune Airport' },
  { city: 'Goa', code: 'GOI', airport: 'Manohar International Airport' },
  { city: 'Jaipur', code: 'JAI', airport: 'Jaipur International Airport' },
  { city: 'Kochi', code: 'COK', airport: 'Cochin International Airport' },
  { city: 'Ahmedabad', code: 'AMD', airport: 'Sardar Vallabhbhai Patel International Airport' }
];

const destinations = [
  { city: 'Goa', code: 'GOI', price: '₹3,499', tag: 'Beach escapes', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=85' },
  { city: 'Srinagar', code: 'SXR', price: '₹4,299', tag: 'Mountain magic', image: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=900&q=85' },
  { city: 'Jaipur', code: 'JAI', price: '₹2,199', tag: 'Royal stories', image: 'https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=900&q=85' },
  { city: 'Kochi', code: 'COK', price: '₹3,799', tag: 'Coastal calm', image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=900&q=85' }
];

function AirportInput({ label, value, onChange, placeholder, icon }) {
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => airports.filter(a => `${a.city} ${a.code} ${a.airport}`.toLowerCase().includes(value.toLowerCase())).slice(0, 5), [value]);
  return <div className="field airport-field">
    <label>{label}</label>
    <div className="field-main"><span className="field-icon">{icon}</span><input value={value} placeholder={placeholder} onFocus={() => setOpen(true)} onChange={e => { onChange(e.target.value); setOpen(true); }} onBlur={() => setTimeout(() => setOpen(false), 150)} /></div>
    {open && value && <div className="suggestions">{filtered.length ? filtered.map(a => <button type="button" key={a.code} onMouseDown={() => { onChange(`${a.city} (${a.code})`); setOpen(false); }}><span className="suggest-code">{a.code}</span><span><b>{a.city}</b><small>{a.airport}</small></span></button>) : <p>No airport found. Try another city.</p>}</div>}
  </div>;
}

function AuthModal({ mode, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  function submit(e) {
    e.preventDefault();
    if (!emailValid) return setMessage('Please enter a valid email address, for example name@example.com.');
    if (password.length < 8) return setMessage('Password must contain at least 8 characters.');
    if (mode === 'signup' && name.trim().length < 2) return setMessage('Please enter your full name.');
    setMessage('Form validated! Account authentication will be connected in a later phase.');
  }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="auth-modal">
    <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
    <div className="brand-mark small-mark">✈</div><p className="eyebrow">WELCOME ABOARD</p><h2>{mode === 'login' ? 'Good to see you again' : 'Your next journey starts here'}</h2><p className="muted">{mode === 'login' ? 'Sign in to manage your SkyBook journeys.' : 'Create an account and make every trip simpler.'}</p>
    <form onSubmit={submit}>
      {mode === 'signup' && <label className="form-label">Full name<input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your full name" autoComplete="name" required /></label>}
      <label className="form-label">Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
      <label className="form-label">Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" required /></label>
      {message && <p className={message.startsWith('Form') ? 'form-message success' : 'form-message'}>{message}</p>}
      <button className="primary-btn full-btn" type="submit">{mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></button>
    </form><p className="legal-note">By continuing, you agree to SkyBook's Terms & Privacy Policy.</p>
  </section></div>;
}

function App() {
  const [trip, setTrip] = useState('round');
  const [from, setFrom] = useState('New Delhi (DEL)');
  const [to, setTo] = useState('Mumbai (BOM)');
  const [depart, setDepart] = useState('');
  const [ret, setRet] = useState('');
  const [passengers, setPassengers] = useState(1);
  const [travelClass, setTravelClass] = useState('Economy');
  const [auth, setAuth] = useState(null);
  const [searchMessage, setSearchMessage] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  function swap() { setFrom(to); setTo(from); }
  function searchFlights(e) {
    e.preventDefault();
    if (!from || !to || !depart) return setSearchMessage('Please fill in your departure city, destination and travel date.');
    if (from === to) return setSearchMessage('Source and destination cannot be the same.');
    if (trip === 'round' && ret && ret < depart) return setSearchMessage('Return date cannot be before departure date.');
    setSearchMessage(`Search details ready: ${from} → ${to}. Flight results will be connected in the next phase.`);
  }
  return <>
    <div className="announcement"><span>✦</span> Your journey, made simpler. Discover flights across India. <a href="#offers">Explore offers <b>→</b></a></div>
    <header className="navbar">
      <a className="logo" href="#home"><span className="logo-icon">✈</span><span>skybook<span className="logo-dot">.</span><small>FLY BEYOND ORDINARY</small></span></a>
      <button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle menu">☰</button>
      <nav className={mobileMenu ? 'nav-links show' : 'nav-links'}>
        <a className="active" href="#home" onClick={() => setMobileMenu(false)}>Home</a><a href="#search" onClick={() => setMobileMenu(false)}>Book flights</a><a href="#manage" onClick={() => setMobileMenu(false)}>Manage booking</a><a href="#checkin" onClick={() => setMobileMenu(false)}>Web check-in</a><a href="#offers" onClick={() => setMobileMenu(false)}>Offers</a><a href="#support" onClick={() => setMobileMenu(false)}>Help</a>
      </nav>
      <div className="nav-actions"><button className="login-btn" onClick={() => setAuth('login')}>Log in</button><button className="signup-btn" onClick={() => setAuth('signup')}>Sign up <span>↗</span></button></div>
    </header>

    <main>
      <section className="hero" id="home">
        <div className="hero-image"></div><div className="hero-shade"></div>
        <div className="hero-content"><div className="hero-pill"><span className="live-dot"></span> THE SKY IS YOURS TO EXPLORE</div><h1>Somewhere<br/>wonderful is <em>waiting.</em></h1><p>Find your flight. Follow your wonder.<br/>Make every journey a story worth telling.</p><a href="#search" className="hero-cta">Start exploring <span>↓</span></a></div>
        <div className="hero-side-note"><span>01 / 04</span><i></i> INDIA, FROM ABOVE</div>
        <div className="floating-stamp"><span>✦</span><b>GO<br/>PLACES.</b><small>MAKE MEMORIES.</small></div>
        <div className="hero-bottom"><span>✈ &nbsp; YOUR JOURNEY BEGINS HERE</span><span>SCROLL TO DISCOVER &nbsp; ↓</span></div>
      </section>

      <section className="booking-wrap" id="search">
        <div className="booking-heading"><div><span className="eyebrow">LET'S GET YOU THERE</span><h2>Where to next?</h2></div><div className="booking-trust"> <span>✦</span> Best fares. Clear choices. Easy journeys.</div></div>
        <div className="booking-card">
          <div className="trip-tabs">{[['one','One way'],['round','Round trip'],['multi','Multi-city']].map(([v,t]) => <button key={v} className={trip === v ? 'selected' : ''} onClick={() => setTrip(v)}>{t}</button>)}</div>
          <form onSubmit={searchFlights}>
            <div className="route-fields">
              <AirportInput label="FROM" value={from} onChange={setFrom} placeholder="Choose origin" icon="↗" />
              <button type="button" className="swap-btn" onClick={swap} aria-label="Swap origin and destination">⇄</button>
              <AirportInput label="TO" value={to} onChange={setTo} placeholder="Choose destination" icon="↙" />
              <div className="field date-field"><label>DEPARTURE</label><div className="field-main"><span className="field-icon">▦</span><input type="date" min={today} value={depart} onChange={e => setDepart(e.target.value)} required /></div></div>
              {trip === 'round' && <div className="field date-field"><label>RETURN</label><div className="field-main"><span className="field-icon">▦</span><input type="date" min={depart || today} value={ret} onChange={e => setRet(e.target.value)} /></div></div>}
              <div className="field passenger-field"><label>TRAVELLERS</label><div className="field-main"><span className="field-icon">♙</span><select value={passengers} onChange={e => setPassengers(Number(e.target.value))}>{[1,2,3,4,5,6,7,8,9].map(n => <option key={n} value={n}>{n} {n === 1 ? 'Traveller' : 'Travellers'}</option>)}</select></div></div>
              <div className="field class-field"><label>CLASS</label><div className="field-main"><span className="field-icon">✧</span><select value={travelClass} onChange={e => setTravelClass(e.target.value)}><option>Economy</option><option>Premium Economy</option><option>Business</option><option>First Class</option></select></div></div>
            </div>
            <div className="booking-bottom"><span className="fare-note">✦ &nbsp; Compare fares from India's leading airlines</span><button type="submit" className="search-btn">Search flights <span>→</span></button></div>
            {searchMessage && <p className="search-message">{searchMessage}</p>}
          </form>
        </div>
      </section>

      <section className="destinations section-pad" id="offers"><div className="section-heading"><div><span className="eyebrow">A LITTLE INSPIRATION</span><h2>India is calling.</h2><p>Fresh places. New perspectives. Your next favourite memory.</p></div><a href="#search" className="text-link">Explore all destinations <span>↗</span></a></div>
        <div className="destination-grid">{destinations.map((d,i) => <article className="destination-card" key={d.code} style={{'--delay': `${i*100}ms`}}><img src={d.image} alt={`${d.city} destination`} loading="lazy"/><div className="destination-overlay"></div><span className="destination-tag">{d.tag}</span><div className="destination-info"><div><h3>{d.city}</h3><span>{d.code} · INDIA</span></div><div className="destination-price"><small>ONE WAY FROM</small><b>{d.price}*</b></div></div></article>)}</div><p className="fine-print">*Indicative fares for inspiration only. Actual fares may vary by date and availability.</p>
      </section>

      <section className="promo-section"><div className="promo-copy"><span className="eyebrow">MORE THAN JUST A TICKET</span><h2>Good trips begin<br/>with <em>great choices.</em></h2><p>Compare airlines, check timings and discover fares that fit your plans — all in one place.</p><a href="#search" className="light-btn">Find your flight <span>→</span></a></div><div className="promo-art"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="plane-illustration">✈</div><div className="route-chip chip-one">✦ &nbsp; More choice</div><div className="route-chip chip-two">₹ &nbsp; Clear pricing</div><div className="route-chip chip-three">♡ &nbsp; Easy journeys</div></div></section>

      <section className="features section-pad"><div className="section-heading centered"><span className="eyebrow">THE SKYBOOK DIFFERENCE</span><h2>Travel, without the turbulence.</h2><p>Thoughtful tools for a smoother journey from take-off to landing.</p></div><div className="feature-grid"><article><span className="feature-icon">⌕</span><h3>Compare with clarity</h3><p>See airlines, timings, stops and fares together before you decide.</p></article><article><span className="feature-icon">₹</span><h3>Know your fare</h3><p>Understand your fare breakdown with transparent pricing in INR.</p></article><article><span className="feature-icon">♡</span><h3>Here when you need us</h3><p>Find helpful travel guidance and support at every step.</p></article></div></section>

      <section className="newsletter" id="support"><div><span className="eyebrow">A GOOD THING TO LOOK FORWARD TO</span><h2>Let inspiration land in your inbox.</h2><p>Get travel ideas and special offers from SkyBook.</p></div><form onSubmit={e => {e.preventDefault(); alert('Thanks for subscribing! Newsletter integration will be added later.');}}><input type="email" placeholder="Enter your email address" aria-label="Email address" required/><button type="submit">Keep me posted <span>→</span></button></form></section>
    </main>

    <footer className="footer" id="manage"><div className="footer-main"><div className="footer-brand"><a className="logo footer-logo" href="#home"><span className="logo-icon">✈</span><span>skybook<span className="logo-dot">.</span><small>FLY BEYOND ORDINARY</small></span></a><p>Bringing the joy back to the journey.<br/>Your next story starts with SkyBook.</p></div><div className="footer-col"><h4>EXPLORE</h4><a href="#search">Book flights</a><a href="#offers">Popular destinations</a><a href="#offers">Offers</a><a href="#search">Flight schedules</a></div><div className="footer-col"><h4>YOUR JOURNEY</h4><a href="#manage">Manage booking</a><a href="#checkin">Web check-in</a><a href="#manage">Cancellation & refunds</a><a href="#manage">Baggage information</a></div><div className="footer-col"><h4>WE'RE HERE</h4><a href="#support">Help & support</a><a href="#support">FAQs</a><a href="#support">Contact us</a><a href="#support">Travel information</a></div><div className="footer-col"><h4>ACCOUNT</h4><button onClick={() => setAuth('login')}>Log in</button><button onClick={() => setAuth('signup')}>Create account</button></div></div><div className="footer-bottom"><span>© 2026 SkyBook. Made for journeys that matter.</span><span>India · INR (₹) &nbsp; | &nbsp; Privacy &nbsp; · &nbsp; Terms</span></div></footer>
    {auth && <AuthModal mode={auth} onClose={() => setAuth(null)} />}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
