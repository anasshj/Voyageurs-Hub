import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Car,
  CarFront,
  Clock3,
  Edit3,
  Image,
  Instagram,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  Navigation,
  Search,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import './styles.css';

const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api')
).replace(/\/$/, '');
const LOGO_MARK_URL = '/image.png';
const MAX_TRIP_IMAGE_BYTES = 5 * 1024 * 1024;
const chauffeurTransportTypes = ['Voiture', 'Van', 'Minibus', 'Bus'];
const rentalCarTypes = ['Economique', 'Citadine', 'Berline', 'SUV', 'Van', 'Luxe'];
const moroccanPhonePattern = /^(?:\+212|0)[5-7][0-9]{8}$/;
const tenDigitPhonePattern = /^[0-9]{10}$/;
const emptyTrip = {
  placeName: '',
  price: '',
  availableSeats: '',
  departureDate: '',
  durationDays: '',
  description: '',
  imageUrl: '',
};
const emptyRegisterForm = {
  firstName: '',
  lastName: '',
  birthDate: '',
  address: '',
  phone: '',
  email: '',
  password: '',
};
const inquiryStatuses = ['Nouvelle', 'Contacte', 'Confirmee', 'Annulee'];

function App() {
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem('voyageursHubSession');
    if (!saved) {
      return null;
    }

    const parsed = JSON.parse(saved);
    return parsed?.token ? parsed : null;
  });
  const [activeClientView, setActiveClientView] = useState('trips');

  useEffect(() => {
    if (session) {
      localStorage.setItem('voyageursHubSession', JSON.stringify(session));
    } else {
      localStorage.removeItem('voyageursHubSession');
    }
  }, [session]);

  if (!session) {
    return (
      <main className="public-shell">
        <AuthPage onLogin={setSession} />
        <ContactFooter />
      </main>
    );
  }

  const isClientArea = session.role !== 'admin';

  return (
    <main className={`app-shell${isClientArea ? ' client-app-shell' : ' admin-app-shell'}`}>
      {isClientArea && (
        <video className="client-background-video" autoPlay muted loop playsInline aria-hidden="true">
          <source src="/videos/client-background.mp4" type="video/mp4" />
        </video>
      )}
      <TopBar
        session={session}
        onLogout={() => setSession(null)}
        activeClientView={activeClientView}
        onClientViewChange={setActiveClientView}
      />
      {session.role === 'admin' ? <AdminDashboard /> : <ClientArea session={session} activeClientView={activeClientView} setActiveClientView={setActiveClientView} />}
      {isClientArea && <ContactFooter />}
    </main>
  );
}

function TopBar({ session, onLogout, activeClientView, onClientViewChange }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isServiceMenuOpen, setIsServiceMenuOpen] = useState(false);
  const isClientArea = session.role !== 'admin';
  const clientViews = [
    { id: 'trips', label: 'Sorties', icon: MapPin },
    { id: 'chauffeur', label: 'Chauffeur', icon: Car },
    { id: 'carRental', label: 'Location voiture', icon: CarFront },
    { id: 'valet', label: 'Voiturier', icon: KeyRound },
    { id: 'customTrip', label: 'Voyage personnalise', icon: Ticket },
    { id: 'feedback', label: 'Avis', icon: Star },
  ];

  useEffect(() => {
    const updateHeaderState = () => setIsScrolled(window.scrollY > 8);

    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    return () => window.removeEventListener('scroll', updateHeaderState);
  }, []);

  return (
    <header className={`topbar${isScrolled ? ' is-stuck' : ''}`}>
      <div className="brand-lockup">
        <img className="app-logo" src={LOGO_MARK_URL} alt="Voyageurs Hub" />
        <div className="brand-copy">
          <BrandWordmark compact />
          {/* <h1>{session.role === 'admin' ? 'Espace administrateur' : 'Espace client'}</h1> */}
        </div>
      </div>
      {isClientArea && (
        <nav className={`header-service-nav${isServiceMenuOpen ? ' is-open' : ''}`} aria-label="Services client">
          {clientViews.map((view) => {
            const Icon = view.icon;

            return (
              <button
                key={view.id}
                className={activeClientView === view.id ? 'active' : ''}
                onClick={() => {
                  onClientViewChange(view.id);
                  setIsServiceMenuOpen(false);
                }}
              >
                <Icon size={17} />
                {view.label}
              </button>
            );
          })}
        </nav>
      )}
      <div className="session-box">
        <span>{session.firstName} {session.lastName}</span>
        {isClientArea && (
          <button
            className="mobile-service-toggle"
            type="button"
            aria-label="Afficher les services"
            aria-expanded={isServiceMenuOpen}
            onClick={() => setIsServiceMenuOpen((current) => !current)}
          >
            ...
          </button>
        )}
        <button className="icon-button" onClick={onLogout} aria-label="Deconnexion" title="Deconnexion">
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState(null);
  const [message, setMessage] = useState('');
  const [reviews, setReviews] = useState([]);
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState(emptyRegisterForm);

  useEffect(() => {
    api('/reviews').then((result) => {
      if (!result.error) setReviews(result.data);
    });
  }, []);

  useEffect(() => {
    if (reviews.length <= 1) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveReviewIndex((current) => (current + 1) % reviews.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [reviews.length]);

  const activeReview = reviews[activeReviewIndex];

  function openAuth(nextMode) {
    setMessage('');
    setMode(nextMode);
  }

  function closeAuth() {
    setMessage('');
    setMode(null);
  }

  async function submitLogin(event) {
    event.preventDefault();
    setMessage('');
    if (!isValidEmail(loginForm.email)) {
      setMessage('Adresse mail invalide. Exemple attendu: nom@example.com.');
      return;
    }

    if (!loginForm.password.trim()) {
      setMessage('Le mot de passe est obligatoire.');
      return;
    }

    const result = await api('/auth/login', 'POST', loginForm);
    if (result.error) {
      setMessage(result.message || 'Mail ou mot de passe incorrect.');
      return;
    }
    onLogin(result.data);
  }

  async function submitRegister(event) {
    event.preventDefault();
    setMessage('');
    const validation = validateRegisterForm(registerForm);
    if (validation) {
      setMessage(validation);
      return;
    }

    const result = await api('/auth/register', 'POST', registerForm);
    if (result.error) {
      setMessage(result.message || 'Inscription impossible.');
      return;
    }
    setLoginForm({ email: registerForm.email.trim().toLowerCase(), password: '' });
    setRegisterForm(emptyRegisterForm);
    setMode('login');
    setMessage(result.data?.message || 'Compte cree. Connectez-vous avec votre adresse mail et votre mot de passe.');
  }

  return (
    <div className="auth-page">
      <section className="brand-panel">
        <video className="brand-background-video" autoPlay muted loop playsInline aria-hidden="true">
          <source src="/videos/client-background.mp4" type="video/mp4" />
        </video>
        <header className="home-auth-header" aria-label="Accueil Voyageurs Hub">
          <img className="home-auth-logo" src={LOGO_MARK_URL} alt="Voyageurs Hub" />
          <div className="home-auth-actions" aria-label="Acces compte">
            <button className="home-auth-button" onClick={() => openAuth('login')}>Connexion</button>
            <button className="home-auth-button primary" onClick={() => openAuth('register')}>Inscription</button>
          </div>
        </header>
        <div className="brand-content">
          <h1 className="hero-statement">
            Let Your Journey Begin With <span>Voyageurs Hub</span>
          </h1>
          <div className="brand-divider" aria-hidden="true"><span /></div>
          <p className="hero-subtitle">
            Curated Experiences, Authentic Connections, Your Gateway to the Maghreb
          </p>
          <p>
            Private & Group Tours | Berber Village Stays | Desert Expeditions
          </p>
          <div className="brand-highlights" aria-label="Avantages Voyageurs Hub">
            <span className="desktop-highlight"><BadgeCheck size={18} /> Offres verifiees</span>
            <span className="desktop-highlight"><Ticket size={18} /> Prix reduits</span>
            <span className="desktop-highlight"><Clock3 size={18} /> Depart rapide</span>
            <span className="mobile-highlight"><BadgeCheck size={18} /> Circuits sur mesure</span>
            <span className="mobile-highlight"><Clock3 size={18} /> Assistance reactive</span>
          </div>
          {activeReview && (
            <article className="login-review-card" key={activeReview.id}>
              <div className="login-review-stars" aria-label={`${activeReview.rating} etoiles`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} size={16} fill={index < activeReview.rating ? 'currentColor' : 'none'} />
                ))}
              </div>
              <p>{activeReview.message}</p>
              <strong>{activeReview.firstName} {activeReview.lastName}</strong>
            </article>
          )}
        </div>
      </section>

      {mode && (
        <div className="auth-modal" role="presentation" onMouseDown={closeAuth}>
          <section className="auth-panel" role="dialog" aria-modal="true" aria-label={mode === 'login' ? 'Connexion' : 'Inscription'} onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close-button" onClick={closeAuth} aria-label="Fermer" title="Fermer">
              <X size={20} />
            </button>
            <div className="auth-kicker">
              <img className="auth-logo" src={LOGO_MARK_URL} alt="" aria-hidden="true" />
              <Sparkles size={18} />
              <span>{mode === 'login' ? 'Bon retour parmi nous' : 'Votre prochaine escapade commence ici'}</span>
            </div>
            <div className="tabs" role="tablist">
              <button className={mode === 'login' ? 'active' : ''} onClick={() => openAuth('login')}>Connexion</button>
              <button className={mode === 'register' ? 'active' : ''} onClick={() => openAuth('register')}>Inscription</button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={submitLogin} className="form">
                <h2>Se connecter</h2>
                <label>
                  Adresse mail
                  <input type="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} placeholder="nom@example.com" required />
                </label>
                <label>
                  Mot de passe
                  <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
                </label>
                <button className="primary-button">Entrer</button>
              </form>
            ) : (
              <form onSubmit={submitRegister} className="form">
                <h2>Creer un compte</h2>
                <div className="two-columns">
                  <label>
                    Prenom
                    <input value={registerForm.firstName} onChange={(e) => setRegisterForm({ ...registerForm, firstName: e.target.value })} required />
                  </label>
                  <label>
                    Nom
                    <input value={registerForm.lastName} onChange={(e) => setRegisterForm({ ...registerForm, lastName: e.target.value })} required />
                  </label>
                </div>
                <label>
                  Date de naissance
                  <input type="date" value={registerForm.birthDate} onChange={(e) => setRegisterForm({ ...registerForm, birthDate: e.target.value })} required />
                </label>
                <label>
                  Adresse
                  <input value={registerForm.address} onChange={(e) => setRegisterForm({ ...registerForm, address: e.target.value })} required />
                </label>
                <label>
                  Telephone
                  <input type="tel" value={registerForm.phone} onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })} placeholder="0612345678" required />
                </label>
                <label>
                  Adresse mail
                  <input type="email" value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} placeholder="nom@example.com" required />
                </label>
                <label>
                  Mot de passe
                  <input type="password" minLength="6" value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} required />
                </label>
                <button className="primary-button">S'inscrire</button>
              </form>
            )}

            {message && <p className="message">{message}</p>}
          </section>
        </div>
      )}
    </div>
  );
}

function AdminDashboard() {
  const [trips, setTrips] = useState([]);
  const [clients, setClients] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState(emptyTrip);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [activeAdminView, setActiveAdminView] = useState('trips');
  const imageInputRef = useRef(null);

  useEffect(() => {
    loadAdminData();
  }, []);

  const adminStats = useMemo(() => {
    const seats = trips.reduce((total, trip) => total + Number(trip.availableSeats || 0), 0);
    const prices = trips.map((trip) => Number(trip.price)).filter((price) => Number.isFinite(price));

    return {
      trips: trips.length,
      clients: clients.length,
      inquiries: inquiries.length,
      reviews: reviews.length,
      seats,
      bestPrice: prices.length ? Math.min(...prices) : 0,
    };
  }, [clients, inquiries, reviews, trips]);
  const customInquiries = useMemo(() => inquiries.filter((inquiry) => inquiry.tripName.startsWith('Voyage personnalise')), [inquiries]);
  const chauffeurInquiries = useMemo(() => inquiries.filter((inquiry) => inquiry.tripName.startsWith('Service chauffeur')), [inquiries]);
  const valetInquiries = useMemo(() => inquiries.filter((inquiry) => inquiry.tripName.startsWith('Service voiturier')), [inquiries]);
  const carRentalInquiries = useMemo(() => inquiries.filter((inquiry) => inquiry.tripName.startsWith('Location voiture')), [inquiries]);
  const tripInquiries = useMemo(() => inquiries.filter((inquiry) => (
    !inquiry.tripName.startsWith('Voyage personnalise') &&
    !inquiry.tripName.startsWith('Service chauffeur') &&
    !inquiry.tripName.startsWith('Service voiturier') &&
    !inquiry.tripName.startsWith('Location voiture')
  )), [inquiries]);
  const adminViews = [
    { id: 'trips', label: 'Sorties', icon: MapPin },
    { id: 'tripInquiries', label: 'Demandes sorties', icon: Mail },
    { id: 'customInquiries', label: 'Voyages personnalises', icon: Ticket },
    { id: 'chauffeurInquiries', label: 'Services chauffeur', icon: Car },
    { id: 'carRentalInquiries', label: 'Locations voiture', icon: CarFront },
    { id: 'valetInquiries', label: 'Services voiturier', icon: KeyRound },
    { id: 'reviews', label: 'Avis clients', icon: Star },
    { id: 'clients', label: 'Clients', icon: Users },
  ];

  async function loadAdminData() {
    const [tripResult, clientResult, inquiryResult, reviewResult] = await Promise.all([api('/trips'), api('/clients'), api('/inquiries'), api('/reviews/admin')]);
    if (!tripResult.error) setTrips(tripResult.data);
    if (!clientResult.error) setClients(clientResult.data);
    if (!inquiryResult.error) setInquiries(inquiryResult.data);
    if (!reviewResult.error) setReviews(reviewResult.data);
  }

  async function saveTrip(event) {
    event.preventDefault();
    setNotice('');
    const payload = {
      ...form,
      price: Number(form.price),
      availableSeats: Number(form.availableSeats),
      durationDays: Number(form.durationDays),
    };
    const result = editingId
      ? await api(`/trips/${editingId}`, 'PUT', payload)
      : await api('/trips', 'POST', payload);

    if (result.error) {
      setNotice(result.message || 'La sortie n a pas pu etre sauvegardee.');
      return;
    }

    setForm(emptyTrip);
    setEditingId(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
    setNotice('Sortie sauvegardee.');
    loadAdminData();
  }

  function openAddTripForm() {
    setEditingId(null);
    setForm(emptyTrip);
    setNotice('');
    setActiveAdminView('form');
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  }

  function editTrip(trip) {
    setEditingId(trip.id);
    setForm({
      placeName: trip.placeName,
      price: trip.price,
      availableSeats: trip.availableSeats,
      departureDate: trip.departureDate,
      durationDays: trip.durationDays,
      description: trip.description,
      imageUrl: trip.imageUrl,
    });
    setActiveAdminView('form');
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  }

  function handleTripImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setNotice('Veuillez choisir un fichier image.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_TRIP_IMAGE_BYTES) {
      setNotice("L'image doit faire moins de 5 Mo.");
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, imageUrl: reader.result }));
      setNotice('');
    };
    reader.onerror = () => {
      setNotice("L'image n'a pas pu etre chargee.");
      event.target.value = '';
    };
    reader.readAsDataURL(file);
  }

  async function deleteTrip(id) {
    await api(`/trips/${id}`, 'DELETE');
    loadAdminData();
  }

  async function deleteClient(id) {
    await api(`/clients/${id}`, 'DELETE');
    loadAdminData();
  }

  async function deleteInquiry(id) {
    await api(`/inquiries/${id}`, 'DELETE');
    loadAdminData();
  }

  async function updateInquiryStatus(id, status) {
    const result = await api(`/inquiries/${id}/status`, 'PATCH', { status });
    if (!result.error) {
      setInquiries((current) => current.map((inquiry) => (
        inquiry.id === id ? result.data : inquiry
      )));
    }
  }

  async function updateReviewPublishState(id, isPublished) {
    const result = await api(`/reviews/${id}/publish`, 'PATCH', { isPublished });
    if (!result.error) {
      setReviews((current) => current.map((review) => (
        review.id === id ? result.data : review
      )));
    }
  }

  async function deleteReview(id) {
    await api(`/reviews/${id}`, 'DELETE');
    loadAdminData();
  }

  return (
    <div className="dashboard-grid">
      <section className="admin-overview">
        <article>
          <MapPin size={20} />
          <span>{adminStats.trips}</span>
          <p>Sorties actives</p>
        </article>
        <article>
          <Users size={20} />
          <span>{adminStats.clients}</span>
          <p>Clients inscrits</p>
        </article>
        <article>
          <Ticket size={20} />
          <span>{adminStats.inquiries}</span>
          <p>Demandes client</p>
        </article>
        <article>
          <Star size={20} />
          <span>{adminStats.reviews}</span>
          <p>Avis clients</p>
        </article>
      </section>

      <nav className="admin-nav" aria-label="Navigation admin">
        {adminViews.map((view) => {
          const Icon = view.icon;

          return (
            <button
              key={view.id}
              className={activeAdminView === view.id ? 'active' : ''}
              onClick={() => setActiveAdminView(view.id)}
            >
              <Icon size={18} />
              {view.label}
            </button>
          );
        })}
      </nav>

      {activeAdminView === 'tripInquiries' && (
      <section className="work-panel wide">
        <div className="section-title">
          <Mail size={20} />
          <h2>Demandes sorties</h2>
        </div>
        <div className="admin-list">
          {tripInquiries.map((inquiry) => (
            <article key={inquiry.id} className="admin-row inquiry-row">
              <div>
                <h3>{inquiry.firstName} {inquiry.lastName}</h3>
                <p>{inquiry.tripName || 'Sortie demandee'} - {formatDateTime(inquiry.createdAt)}</p>
                <p>{inquiry.message}</p>
                <div className="inquiry-status-control">
                  <span className={`status-badge ${getStatusClass(inquiry.status)}`}>{formatStatus(inquiry.status)}</span>
                  <select value={normalizeStatus(inquiry.status)} onChange={(event) => updateInquiryStatus(inquiry.id, event.target.value)} aria-label="Statut de la demande">
                    {inquiryStatuses.map((status) => (
                      <option key={status} value={status}>{formatStatus(status)}</option>
                    ))}
                  </select>
                </div>
                <span><Phone size={15} /> {inquiry.phone}</span>
                <span><Mail size={15} /> {inquiry.email}</span>
              </div>
              <button className="icon-button danger" onClick={() => deleteInquiry(inquiry.id)} aria-label="Supprimer demande" title="Supprimer demande">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {tripInquiries.length === 0 && <p className="empty-state">Aucune demande de sortie pour le moment.</p>}
        </div>
      </section>
      )}

      {activeAdminView === 'customInquiries' && (
      <section className="work-panel wide">
        <div className="section-title">
          <MapPin size={20} />
          <h2>Voyages personnalises</h2>
        </div>
        <div className="admin-list">
          {customInquiries.map((inquiry) => (
            <article key={inquiry.id} className="admin-row inquiry-row">
              <div>
                <h3>{inquiry.firstName} {inquiry.lastName}</h3>
                <p>{inquiry.tripName} - {formatDateTime(inquiry.createdAt)}</p>
                <p>{inquiry.message}</p>
                <div className="inquiry-status-control">
                  <span className={`status-badge ${getStatusClass(inquiry.status)}`}>{formatStatus(inquiry.status)}</span>
                  <select value={normalizeStatus(inquiry.status)} onChange={(event) => updateInquiryStatus(inquiry.id, event.target.value)} aria-label="Statut de la demande personnalisee">
                    {inquiryStatuses.map((status) => (
                      <option key={status} value={status}>{formatStatus(status)}</option>
                    ))}
                  </select>
                </div>
                <span><Mail size={15} /> {inquiry.email}</span>
              </div>
              <button className="icon-button danger" onClick={() => deleteInquiry(inquiry.id)} aria-label="Supprimer demande personnalisee" title="Supprimer demande personnalisee">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {customInquiries.length === 0 && <p className="empty-state">Aucune demande de voyage personnalise pour le moment.</p>}
        </div>
      </section>
      )}

      {activeAdminView === 'chauffeurInquiries' && (
      <section className="work-panel wide">
        <div className="section-title">
          <Car size={20} />
          <h2>Services chauffeur</h2>
        </div>
        <div className="admin-list">
          {chauffeurInquiries.map((inquiry) => (
            <article key={inquiry.id} className="admin-row inquiry-row">
              <div>
                <h3>{inquiry.firstName} {inquiry.lastName}</h3>
                <p>{inquiry.tripName} - {formatDateTime(inquiry.createdAt)}</p>
                <p>{inquiry.message}</p>
                <div className="inquiry-status-control">
                  <span className={`status-badge ${getStatusClass(inquiry.status)}`}>{formatStatus(inquiry.status)}</span>
                  <select value={normalizeStatus(inquiry.status)} onChange={(event) => updateInquiryStatus(inquiry.id, event.target.value)} aria-label="Statut de la demande chauffeur">
                    {inquiryStatuses.map((status) => (
                      <option key={status} value={status}>{formatStatus(status)}</option>
                    ))}
                  </select>
                </div>
                <span><Phone size={15} /> {inquiry.phone}</span>
                <span><Mail size={15} /> {inquiry.email}</span>
              </div>
              <button className="icon-button danger" onClick={() => deleteInquiry(inquiry.id)} aria-label="Supprimer demande chauffeur" title="Supprimer demande chauffeur">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {chauffeurInquiries.length === 0 && <p className="empty-state">Aucune demande de service chauffeur pour le moment.</p>}
        </div>
      </section>
      )}

      {activeAdminView === 'carRentalInquiries' && (
      <section className="work-panel wide">
        <div className="section-title">
          <CarFront size={20} />
          <h2>Locations voiture</h2>
        </div>
        <div className="admin-list">
          {carRentalInquiries.map((inquiry) => (
            <article key={inquiry.id} className="admin-row inquiry-row">
              <div>
                <h3>{inquiry.firstName} {inquiry.lastName}</h3>
                <p>{inquiry.tripName} - {formatDateTime(inquiry.createdAt)}</p>
                <p>{inquiry.message}</p>
                <div className="inquiry-status-control">
                  <span className={`status-badge ${getStatusClass(inquiry.status)}`}>{formatStatus(inquiry.status)}</span>
                  <select value={normalizeStatus(inquiry.status)} onChange={(event) => updateInquiryStatus(inquiry.id, event.target.value)} aria-label="Statut de la demande location voiture">
                    {inquiryStatuses.map((status) => (
                      <option key={status} value={status}>{formatStatus(status)}</option>
                    ))}
                  </select>
                </div>
                <span><Phone size={15} /> {inquiry.phone}</span>
                <span><Mail size={15} /> {inquiry.email}</span>
              </div>
              <button className="icon-button danger" onClick={() => deleteInquiry(inquiry.id)} aria-label="Supprimer demande location voiture" title="Supprimer demande location voiture">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {carRentalInquiries.length === 0 && <p className="empty-state">Aucune demande de location de voiture pour le moment.</p>}
        </div>
      </section>
      )}

      {activeAdminView === 'valetInquiries' && (
      <section className="work-panel wide">
        <div className="section-title">
          <KeyRound size={20} />
          <h2>Services voiturier</h2>
        </div>
        <div className="admin-list">
          {valetInquiries.map((inquiry) => (
            <article key={inquiry.id} className="admin-row inquiry-row">
              <div>
                <h3>{inquiry.firstName} {inquiry.lastName}</h3>
                <p>{inquiry.tripName} - {formatDateTime(inquiry.createdAt)}</p>
                <p>{inquiry.message}</p>
                <div className="inquiry-status-control">
                  <span className={`status-badge ${getStatusClass(inquiry.status)}`}>{formatStatus(inquiry.status)}</span>
                  <select value={normalizeStatus(inquiry.status)} onChange={(event) => updateInquiryStatus(inquiry.id, event.target.value)} aria-label="Statut de la demande voiturier">
                    {inquiryStatuses.map((status) => (
                      <option key={status} value={status}>{formatStatus(status)}</option>
                    ))}
                  </select>
                </div>
                <span><Phone size={15} /> {inquiry.phone}</span>
                <span><Mail size={15} /> {inquiry.email}</span>
              </div>
              <button className="icon-button danger" onClick={() => deleteInquiry(inquiry.id)} aria-label="Supprimer demande voiturier" title="Supprimer demande voiturier">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {valetInquiries.length === 0 && <p className="empty-state">Aucune demande de service voiturier pour le moment.</p>}
        </div>
      </section>
      )}

      {activeAdminView === 'form' && (
      <section className="work-panel">
        <div className="section-title">
          <Plus size={20} />
          <h2>{editingId ? 'Modifier une sortie' : 'Ajouter une sortie'}</h2>
        </div>
        <form className="form compact" onSubmit={saveTrip}>
          <label>
            Nom de la place
            <input value={form.placeName} onChange={(e) => setForm({ ...form, placeName: e.target.value })} required />
          </label>
          <div className="two-columns">
            <label>
              Prix MAD
              <input type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </label>
            <label>
              Places
              <input type="number" min="0" value={form.availableSeats} onChange={(e) => setForm({ ...form, availableSeats: e.target.value })} required />
            </label>
          </div>
          <label>
            Date de sortie
            <input type="date" value={form.departureDate} onChange={(e) => setForm({ ...form, departureDate: e.target.value })} required />
          </label>
          <label>
            Nombre de jours
            <input type="number" min="1" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} required />
          </label>
          <label className="file-upload-control">
            Photo
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleTripImageUpload}
              required={!form.imageUrl}
            />
            <span className="file-upload-meta">
              {form.imageUrl ? 'Image prete a etre envoyee au serveur' : 'Choisir une image depuis votre ordinateur'}
            </span>
          </label>
          <div className="image-preview">
            {form.imageUrl ? (
              <img src={form.imageUrl} alt="Apercu de la sortie" />
            ) : (
              <div>
                <Image size={22} />
                <span>Apercu de la photo</span>
              </div>
            )}
          </div>
          <label>
            Description
            <textarea rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </label>
          <div className="actions">
            <button className="primary-button">{editingId ? 'Modifier' : 'Ajouter'}</button>
            {editingId && <button type="button" className="secondary-button" onClick={() => { setEditingId(null); setForm(emptyTrip); if (imageInputRef.current) imageInputRef.current.value = ''; }}>Annuler</button>}
          </div>
          {notice && <p className="message">{notice}</p>}
        </form>
      </section>
      )}

      {activeAdminView === 'reviews' && (
      <section className="work-panel wide">
        <div className="section-title">
          <Star size={20} />
          <h2>Avis clients</h2>
        </div>
        <div className="admin-list">
          {reviews.map((review) => (
            <article key={review.id} className={`admin-row review-row${review.isPublished ? '' : ' muted'}`}>
              <div>
                <h3>{review.firstName} {review.lastName}</h3>
                <div className="review-stars" aria-label={`${review.rating} etoiles`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} size={16} fill={index < review.rating ? 'currentColor' : 'none'} />
                  ))}
                </div>
                <p>{review.message}</p>
                <span className={`status-badge ${review.isPublished ? 'confirmed' : 'cancelled'}`}>
                  {review.isPublished ? 'Publie' : 'Masque'}
                </span>
                <span>{formatDateTime(review.createdAt)}</span>
              </div>
              <button
                className="secondary-button compact-button"
                onClick={() => updateReviewPublishState(review.id, !review.isPublished)}
              >
                {review.isPublished ? 'Masquer' : 'Publier'}
              </button>
              <button className="icon-button danger" onClick={() => deleteReview(review.id)} aria-label="Supprimer avis" title="Supprimer avis">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {reviews.length === 0 && <p className="empty-state">Aucun avis client pour le moment.</p>}
        </div>
      </section>
      )}

      {activeAdminView === 'trips' && (
      <section className="work-panel wide trips-panel">
        <div className="section-title">
          <MapPin size={20} />
          <h2>Sorties</h2>
        </div>
        <div className="admin-list">
          {trips.map((trip) => (
            <article key={trip.id} className="admin-row">
              <img src={trip.imageUrl} alt={trip.placeName} />
              <div>
                <h3>{trip.placeName}</h3>
                <p>{formatTripDate(trip)} - {trip.price} MAD - {trip.availableSeats} places - {formatDuration(trip.durationDays)}</p>
              </div>
              <button className="icon-button" onClick={() => editTrip(trip)} aria-label="Modifier" title="Modifier"><Edit3 size={18} /></button>
              <button className="icon-button danger" onClick={() => deleteTrip(trip.id)} aria-label="Supprimer" title="Supprimer"><Trash2 size={18} /></button>
            </article>
          ))}
          {trips.length === 0 && <p className="empty-state">Aucune sortie publiee pour le moment.</p>}
        </div>
        <button className="floating-add-button" onClick={openAddTripForm} aria-label="Ajouter une sortie" title="Ajouter une sortie">
          <Plus size={26} />
        </button>
      </section>
      )}

      {activeAdminView === 'clients' && (
      <section className="work-panel wide">
        <div className="section-title">
          <Users size={20} />
          <h2>Clients</h2>
        </div>
        <div className="client-table">
          {clients.map((client) => (
            <article key={client.id} className="client-row">
              <div>
                <strong>{client.firstName} {client.lastName}</strong>
                <span><Mail size={15} /> {client.email}</span>
                <span><Phone size={15} /> {client.phone || 'Telephone non renseigne'}</span>
                <span><CalendarDays size={15} /> {formatDate(client.birthDate)}</span>
              </div>
              <button className="icon-button danger" onClick={() => deleteClient(client.id)} aria-label="Supprimer client" title="Supprimer client">
                <Trash2 size={18} />
              </button>
            </article>
          ))}
          {clients.length === 0 && <p className="empty-state">Aucun client inscrit pour le moment.</p>}
        </div>
      </section>
      )}

    </div>
  );
}

function ClientArea({ session, activeClientView, setActiveClientView }) {
  const dateInputRef = useRef(null);
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState('');
  const [customTrip, setCustomTrip] = useState({
    city: '',
    needType: 'transport',
    details: '',
  });
  const [customTripNotice, setCustomTripNotice] = useState('');
  const [chauffeurService, setChauffeurService] = useState({
    transportType: 'Voiture',
    departure: '',
    destination: '',
    phone: '',
    details: '',
  });
  const [chauffeurNotice, setChauffeurNotice] = useState('');
  const [carRentalService, setCarRentalService] = useState({
    carType: 'Economique',
    pickupLocation: '',
    returnLocation: '',
    startDate: '',
    endDate: '',
    withDriver: 'Sans chauffeur',
    phone: '',
    details: '',
  });
  const [carRentalNotice, setCarRentalNotice] = useState('');
  const [valetService, setValetService] = useState({
    placeType: 'Hotel',
    arrivalPlace: '',
    arrivalDateTime: '',
    phone: '',
    details: '',
  });
  const [valetNotice, setValetNotice] = useState('');
  const [inquiry, setInquiry] = useState({
    firstName: session.firstName,
    lastName: session.lastName,
    phone: '',
    email: session.email,
    message: '',
  });
  const [inquiryNotice, setInquiryNotice] = useState('');

  useEffect(() => {
    api('/trips').then((result) => {
      if (!result.error) setTrips(result.data);
    });
  }, []);

  useEffect(() => {
    if (activeClientView !== 'trips') {
      setSelectedTrip(null);
    }
  }, [activeClientView]);

  const activeTrip = useMemo(() => trips.find((trip) => trip.id === selectedTrip?.id) || selectedTrip, [selectedTrip, trips]);
  const featuredTrip = useMemo(() => {
    return [...trips].sort((first, second) => Number(first.price) - Number(second.price))[0];
  }, [trips]);
  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      const matchesSearch = `${trip.placeName} ${trip.description}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDate = !selectedDate || trip.departureDate === selectedDate;

      return matchesSearch && matchesDate;
    });
  }, [searchTerm, selectedDate, trips]);
  function openTrip(trip) {
    setActiveClientView('trips');
    setSelectedTrip(trip);
    setInquiryNotice('');
    setInquiry((current) => ({
      ...current,
      message: `Bonjour, je souhaite recevoir plus d'informations pour la sortie ${trip.placeName}.`,
    }));
  }

  async function submitInquiry(event) {
    event.preventDefault();
    setInquiryNotice('');
    if (!isValidMoroccanPhone(inquiry.phone)) {
      setInquiryNotice('Telephone invalide. Utilisez un numero marocain comme 0612345678 ou +212612345678.');
      return;
    }

    if (!isValidEmail(inquiry.email)) {
      setInquiryNotice('Adresse mail invalide. Exemple attendu: nom@example.com.');
      return;
    }

    const result = await api('/inquiries', 'POST', {
      userId: session.id,
      tripId: activeTrip?.id,
      tripName: activeTrip?.placeName || '',
      ...inquiry,
    });

    if (result.error) {
      setInquiryNotice(result.message || "La demande n'a pas pu etre envoyee.");
      return;
    }

    setInquiryNotice('Votre demande est envoyee. Elle est maintenant visible dans l espace admin.');
  }

  async function submitFeedback(event) {
    event.preventDefault();
    setFeedbackNotice('');
    const result = await api('/reviews', 'POST', {
      userId: session.id,
      rating,
      message: feedback,
    });

    if (result.error) {
      setFeedbackNotice(result.message || "L'avis n'a pas pu etre envoye.");
      return;
    }

    setFeedbackNotice("Merci pour votre avis. Il s'affichera sur la page de connexion.");
    setRating(0);
    setFeedback('');
  }

  async function submitCustomTrip(event) {
    event.preventDefault();
    setCustomTripNotice('');
    const result = await api('/inquiries', 'POST', {
      userId: session.id,
      tripId: null,
      tripName: `Voyage personnalise - ${customTrip.city}`,
      firstName: session.firstName,
      lastName: session.lastName,
      phone: 'Non renseigne',
      email: session.email,
      message: `Ville souhaitee: ${customTrip.city}. Besoin: ${formatNeedType(customTrip.needType)}. Details: ${customTrip.details}`,
    });

    if (result.error) {
      setCustomTripNotice(result.message || "La demande de voyage personnalise n'a pas pu etre envoyee.");
      return;
    }

    setCustomTripNotice('Votre demande de voyage personnalise est envoyee. Elle est maintenant visible dans l espace admin.');
    setCustomTrip({ city: '', needType: 'transport', details: '' });
  }

  function useCurrentLocationForDeparture() {
    setChauffeurNotice('');
    if (!navigator.geolocation) {
      setChauffeurNotice("La geolocalisation n'est pas disponible sur ce navigateur.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const locationUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
        setChauffeurService((current) => ({ ...current, departure: locationUrl }));
      },
      () => setChauffeurNotice("Impossible de recuperer votre position. Vous pouvez saisir le lieu manuellement."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function submitChauffeurService(event) {
    event.preventDefault();
    setChauffeurNotice('');

    if (!tenDigitPhonePattern.test(chauffeurService.phone)) {
      setChauffeurNotice('Telephone invalide. Utilisez exactement 10 chiffres, sans lettres.');
      return;
    }

    const result = await api('/inquiries', 'POST', {
      userId: session.id,
      tripId: null,
      tripName: `Service chauffeur - ${chauffeurService.transportType}`,
      firstName: session.firstName,
      lastName: session.lastName,
      phone: chauffeurService.phone,
      email: session.email,
      message: `Moyen de transport: ${chauffeurService.transportType}. Depart: ${chauffeurService.departure}. Destination: ${chauffeurService.destination}. Details: ${chauffeurService.details || 'Non renseignes'}`,
    });

    if (result.error) {
      setChauffeurNotice(result.message || "La demande de service chauffeur n'a pas pu etre envoyee.");
      return;
    }

    setChauffeurNotice('Votre demande de service chauffeur est envoyee. Elle est maintenant visible dans l espace admin.');
    setChauffeurService({ transportType: 'Voiture', departure: '', destination: '', phone: '', details: '' });
  }

  async function submitCarRentalService(event) {
    event.preventDefault();
    setCarRentalNotice('');

    if (!tenDigitPhonePattern.test(carRentalService.phone)) {
      setCarRentalNotice('Telephone invalide. Utilisez exactement 10 chiffres, sans lettres.');
      return;
    }

    if (carRentalService.endDate < carRentalService.startDate) {
      setCarRentalNotice('La date de retour doit etre apres la date de debut.');
      return;
    }

    const result = await api('/inquiries', 'POST', {
      userId: session.id,
      tripId: null,
      tripName: `Location voiture - ${carRentalService.carType}`,
      firstName: session.firstName,
      lastName: session.lastName,
      phone: carRentalService.phone,
      email: session.email,
      message: `Type de voiture: ${carRentalService.carType}. Debut: ${carRentalService.startDate}. Retour: ${carRentalService.endDate}. Prise en charge: ${carRentalService.pickupLocation}. Retour du vehicule: ${carRentalService.returnLocation}. Option: ${carRentalService.withDriver}. Details: ${carRentalService.details || 'Non renseignes'}`,
    });

    if (result.error) {
      setCarRentalNotice(result.message || "La demande de location de voiture n'a pas pu etre envoyee.");
      return;
    }

    setCarRentalNotice('Votre demande de location de voiture est envoyee. Elle est maintenant visible dans l espace admin.');
    setCarRentalService({
      carType: 'Economique',
      pickupLocation: '',
      returnLocation: '',
      startDate: '',
      endDate: '',
      withDriver: 'Sans chauffeur',
      phone: '',
      details: '',
    });
  }

  async function submitValetService(event) {
    event.preventDefault();
    setValetNotice('');

    if (!tenDigitPhonePattern.test(valetService.phone)) {
      setValetNotice('Telephone invalide. Utilisez exactement 10 chiffres, sans lettres.');
      return;
    }

    const result = await api('/inquiries', 'POST', {
      userId: session.id,
      tripId: null,
      tripName: `Service voiturier - ${valetService.placeType}`,
      firstName: session.firstName,
      lastName: session.lastName,
      phone: valetService.phone,
      email: session.email,
      message: `Lieu: ${valetService.arrivalPlace}. Date et heure d'arrivee: ${valetService.arrivalDateTime}. Type de lieu: ${valetService.placeType}. Details: ${valetService.details || 'Non renseignes'}`,
    });

    if (result.error) {
      setValetNotice(result.message || "La demande de service voiturier n'a pas pu etre envoyee.");
      return;
    }

    setValetNotice('Votre demande de service voiturier est envoyee. Elle est maintenant visible dans l espace admin.');
    setValetService({ placeType: 'Hotel', arrivalPlace: '', arrivalDateTime: '', phone: '', details: '' });
  }

  function openDatePicker() {
    dateInputRef.current?.showPicker?.();
  }

  if (activeTrip) {
    return (
      <div className="client-layout">
        <button className="back-button" onClick={() => setSelectedTrip(null)}>
          <ArrowLeft size={18} />
          Retour aux sorties
        </button>
        <section className="trip-details detail-page">
          <img src={activeTrip.imageUrl} alt={activeTrip.placeName} />
          <div>
            <p className="eyebrow">Detail de la sortie</p>
            <h2>{activeTrip.placeName}</h2>
            <p>{activeTrip.description}</p>
            <div className="detail-stats">
              <span>{activeTrip.price} MAD</span>
              <span><CalendarDays size={16} /> {formatTripDate(activeTrip)}</span>
              <span>{formatDuration(activeTrip.durationDays)}</span>
              <span>{activeTrip.availableSeats} places disponibles</span>
            </div>
          </div>
        </section>
        <section className="inquiry-panel">
          <div className="section-title">
            <Mail size={20} />
            <h2>Renseignement pour cette sortie</h2>
          </div>
          <form className="form compact" onSubmit={submitInquiry}>
            <div className="two-columns">
              <label>
                Prenom
                <input value={inquiry.firstName} onChange={(e) => setInquiry({ ...inquiry, firstName: e.target.value })} required />
              </label>
              <label>
                Nom
                <input value={inquiry.lastName} onChange={(e) => setInquiry({ ...inquiry, lastName: e.target.value })} required />
              </label>
            </div>
            <div className="two-columns">
              <label>
                Telephone
                <input type="tel" value={inquiry.phone} onChange={(e) => setInquiry({ ...inquiry, phone: e.target.value })} placeholder="0612345678" required />
              </label>
              <label>
                Adresse mail
                <input type="email" value={inquiry.email} onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })} placeholder="nom@example.com" required />
              </label>
            </div>
            <label>
              Message
              <textarea rows="4" value={inquiry.message} onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })} required />
            </label>
            <button className="primary-button">Envoyer la demande</button>
            {inquiryNotice && <p className="success-message">{inquiryNotice}</p>}
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="client-layout">
      <section className="welcome-band client-hero">
        <div>
          <h2>Bonjour {session.firstName}, choisissez votre service</h2>
        </div>
        {featuredTrip && (
          <button className="featured-trip" onClick={() => openTrip(featuredTrip)}>
            <span>Meilleure offre</span>
            <strong>{featuredTrip.placeName}</strong>
            <small>{formatTripDate(featuredTrip)} - {featuredTrip.price} MAD</small>
          </button>
        )}
      </section>

      {activeClientView === 'trips' && (
      <>
      <section className="discovery-bar" aria-label="Recherche de sorties">
        <label className="search-field">
          <Search size={18} />
          <input
            placeholder="Rechercher une destination"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </label>
        <label className="calendar-field" onClick={openDatePicker}>
          <CalendarDays size={18} stroke='#65736f' />
          <span className={`calendar-value${selectedDate ? '' : ' is-placeholder'}`}>
            {selectedDate ? formatDate(selectedDate) : 'jj/mm/aaaa'}
          </span>
          <input
            ref={dateInputRef}
            type="date"
            value={selectedDate}
            onClick={openDatePicker}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Choisir une date de sortie"
          />
        </label>
        <button className="clear-date-button" onClick={() => setSelectedDate('')}>
          Tout
        </button>
      </section>

      <section className="trip-grid">
        {filteredTrips.map((trip) => (
          <button key={trip.id} className="trip-card" onClick={() => openTrip(trip)}>
            <img src={trip.imageUrl} alt={trip.placeName} />
            <em>{trip.availableSeats} places</em>
            <span>{trip.placeName}</span>
            <strong>{formatTripDate(trip)} - {trip.price} MAD</strong>
          </button>
        ))}
        {filteredTrips.length === 0 && <p className="empty-state">Aucune sortie ne correspond a cette date.</p>}
      </section>
      </>
      )}

      {activeClientView === 'feedback' && (
        <section className="experience-panel client-service-panel">
          <div className="section-title">
            <Star size={20} />
            <h2>Votre avis sur nos services</h2>
          </div>
          <form className="form compact" onSubmit={submitFeedback}>
            <div className="rating-stars" role="radiogroup" aria-label="Note du service">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={value <= rating ? 'active' : ''}
                  onClick={() => setRating(value)}
                  aria-label={`${value} etoile${value > 1 ? 's' : ''}`}
                >
                  <Star size={26} />
                </button>
              ))}
            </div>
            <label>
              Votre commentaire
              <textarea
                rows="4"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Partagez votre experience avec Voyageurs Hub"
                required
              />
            </label>
            <button className="primary-button" disabled={rating === 0}>Envoyer l'avis</button>
            {feedbackNotice && <p className="success-message">{feedbackNotice}</p>}
          </form>
        </section>
      )}

      {activeClientView === 'customTrip' && (
        <section className="experience-panel client-service-panel">
          <div className="section-title">
            <MapPin size={20} />
            <h2>Voyage personnalise</h2>
          </div>
          <form className="form compact" onSubmit={submitCustomTrip}>
            <label>
              Ville souhaitee
              <input
                value={customTrip.city}
                onChange={(e) => setCustomTrip({ ...customTrip, city: e.target.value })}
                placeholder="Exemple: Agadir, Tanger, Chefchaouen"
                required
              />
            </label>
            <label>
              Besoin principal
              <select value={customTrip.needType} onChange={(e) => setCustomTrip({ ...customTrip, needType: e.target.value })}>
                <option value="transport">Juste le transport</option>
                <option value="places">Suggerer les lieux a visiter</option>
                <option value="complete">Transport + programme complet</option>
              </select>
            </label>
            <label>
              Details
              <textarea
                rows="4"
                value={customTrip.details}
                onChange={(e) => setCustomTrip({ ...customTrip, details: e.target.value })}
                placeholder="Nombre de personnes, date souhaitee, budget, preferences..."
                required
              />
            </label>
            <button className="primary-button">Demander une proposition</button>
            {customTripNotice && <p className="success-message">{customTripNotice}</p>}
          </form>
        </section>
      )}

      {activeClientView === 'chauffeur' && (
        <section className="experience-panel client-service-panel">
          <div className="section-title">
            <Car size={20} />
            <h2>Service chauffeur</h2>
          </div>
          <form className="form compact" onSubmit={submitChauffeurService}>
            <label>
              Moyen de transport
              <select value={chauffeurService.transportType} onChange={(e) => setChauffeurService({ ...chauffeurService, transportType: e.target.value })}>
                {chauffeurTransportTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </label>
            <label>
              Lieu de depart
              <div className="map-input-row">
                <input
                  value={chauffeurService.departure}
                  onChange={(e) => setChauffeurService({ ...chauffeurService, departure: e.target.value })}
                  placeholder="Adresse ou position Google Maps"
                  required
                />
                <button type="button" className="icon-button" onClick={useCurrentLocationForDeparture} aria-label="Utiliser ma position" title="Utiliser ma position">
                  <Navigation size={18} />
                </button>
              </div>
            </label>
            <label>
              Destination
              <input
                value={chauffeurService.destination}
                onChange={(e) => setChauffeurService({ ...chauffeurService, destination: e.target.value })}
                placeholder="Adresse de destination"
                required
              />
            </label>
            <label>
              Telephone
              <input
                type="tel"
                inputMode="numeric"
                maxLength="10"
                pattern="[0-9]{10}"
                value={chauffeurService.phone}
                onChange={(e) => setChauffeurService({ ...chauffeurService, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="0612345678"
                required
              />
            </label>
            <label>
              Details
              <textarea
                rows="3"
                value={chauffeurService.details}
                onChange={(e) => setChauffeurService({ ...chauffeurService, details: e.target.value })}
                placeholder="Heure souhaitee, nombre de passagers, bagages..."
              />
            </label>
            <button className="primary-button">Demander un chauffeur</button>
            {chauffeurNotice && <p className="success-message">{chauffeurNotice}</p>}
          </form>
        </section>
      )}

      {activeClientView === 'carRental' && (
        <section className="experience-panel client-service-panel">
          <div className="section-title">
            <CarFront size={20} />
            <h2>Location de voiture</h2>
          </div>
          <div className="service-explainer">
            <p>Choisissez le type de vehicule, le lieu de prise en charge et la duree de location. Notre equipe confirme la disponibilite, les conditions et le tarif avant validation.</p>
            <ol>
              <li>Vous indiquez vos dates et le type de voiture souhaite.</li>
              <li>Nous verifions la disponibilite et les options possibles.</li>
              <li>Vous recevez la confirmation avec les details de prise en charge.</li>
              <li>Le vehicule est prepare pour votre depart.</li>
            </ol>
          </div>
          <form className="form compact" onSubmit={submitCarRentalService}>
            <div className="two-columns">
              <label>
                Type de voiture
                <select value={carRentalService.carType} onChange={(e) => setCarRentalService({ ...carRentalService, carType: e.target.value })}>
                  {rentalCarTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label>
                Option
                <select value={carRentalService.withDriver} onChange={(e) => setCarRentalService({ ...carRentalService, withDriver: e.target.value })}>
                  <option value="Sans chauffeur">Sans chauffeur</option>
                  <option value="Avec chauffeur">Avec chauffeur</option>
                </select>
              </label>
            </div>
            <div className="two-columns">
              <label>
                Date de debut
                <input
                  type="date"
                  value={carRentalService.startDate}
                  onChange={(e) => setCarRentalService({ ...carRentalService, startDate: e.target.value })}
                  required
                />
              </label>
              <label>
                Date de retour
                <input
                  type="date"
                  value={carRentalService.endDate}
                  onChange={(e) => setCarRentalService({ ...carRentalService, endDate: e.target.value })}
                  required
                />
              </label>
            </div>
            <label>
              Lieu de prise en charge
              <input
                value={carRentalService.pickupLocation}
                onChange={(e) => setCarRentalService({ ...carRentalService, pickupLocation: e.target.value })}
                placeholder="Aeroport, hotel, agence, adresse..."
                required
              />
            </label>
            <label>
              Lieu de retour
              <input
                value={carRentalService.returnLocation}
                onChange={(e) => setCarRentalService({ ...carRentalService, returnLocation: e.target.value })}
                placeholder="Même lieu ou autre adresse"
                required
              />
            </label>
            <label>
              Telephone
              <input
                type="tel"
                inputMode="numeric"
                maxLength="10"
                pattern="[0-9]{10}"
                value={carRentalService.phone}
                onChange={(e) => setCarRentalService({ ...carRentalService, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="0612345678"
                required
              />
            </label>
            <label>
              Details
              <textarea
                rows="3"
                value={carRentalService.details}
                onChange={(e) => setCarRentalService({ ...carRentalService, details: e.target.value })}
                placeholder="Nombre de passagers, siege bebe, boite automatique, assurance, bagages..."
              />
            </label>
            <button className="primary-button">Demander une location</button>
            {carRentalNotice && <p className="success-message">{carRentalNotice}</p>}
          </form>
        </section>
      )}

      {activeClientView === 'valet' && (
        <section className="experience-panel client-service-panel">
          <div className="section-title">
            <KeyRound size={20} />
            <h2>Service voiturier</h2>
          </div>
          <div className="service-explainer">
            <p>Un voiturier prend en charge votre vehicule a votre arrivee dans un hotel, restaurant, aeroport, evenement ou centre commercial.</p>
            <ol>
              <li>Vous arrivez a l'entree du lieu.</li>
              <li>Vous remettez les cles au voiturier.</li>
              <li>Le voiturier gare votre voiture dans un parking securise.</li>
              <li>Au depart, vous recuperez votre voiture aupres du voiturier.</li>
            </ol>
          </div>
          <form className="form compact" onSubmit={submitValetService}>
            <label>
              Type de lieu
              <select value={valetService.placeType} onChange={(e) => setValetService({ ...valetService, placeType: e.target.value })}>
                <option value="Hotel">Hotel</option>
                <option value="Restaurant">Restaurant</option>
                <option value="Aeroport">Aeroport</option>
                <option value="Evenement">Evenement</option>
                <option value="Centre commercial">Centre commercial</option>
                <option value="Autre lieu">Autre lieu</option>
              </select>
            </label>
            <label>
              Lieu d'arrivee
              <input
                value={valetService.arrivalPlace}
                onChange={(e) => setValetService({ ...valetService, arrivalPlace: e.target.value })}
                placeholder="Nom du lieu ou adresse"
                required
              />
            </label>
            <label>
              Date et heure d'arrivee
              <input
                type="datetime-local"
                value={valetService.arrivalDateTime}
                onChange={(e) => setValetService({ ...valetService, arrivalDateTime: e.target.value })}
                required
              />
            </label>
            <label>
              Telephone
              <input
                type="tel"
                inputMode="numeric"
                maxLength="10"
                pattern="[0-9]{10}"
                value={valetService.phone}
                onChange={(e) => setValetService({ ...valetService, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="0612345678"
                required
              />
            </label>
            <label>
              Details
              <textarea
                rows="3"
                value={valetService.details}
                onChange={(e) => setValetService({ ...valetService, details: e.target.value })}
                placeholder="Heure de depart estimee, modele du vehicule, consignes..."
              />
            </label>
            <button className="primary-button">Demander un voiturier</button>
            {valetNotice && <p className="success-message">{valetNotice}</p>}
          </form>
        </section>
      )}
    </div>
  );
}

function ContactFooter() {
  return (
    <footer className="contact-footer">
      <div className="footer-brand">
        <img className="footer-logo" src={LOGO_MARK_URL} alt="Voyageurs Hub" />
        <div className="brand-copy">
          <BrandWordmark compact />
          <p className="eyebrow">Contact Us</p>
        </div>
      </div>
      <nav className="contact-links" aria-label="Contacts Voyageurs Hub">
        <a href="https://wa.me/212708289447" target="_blank" rel="noreferrer">
          <Phone size={18} />
          +212 708-289447
        </a>
        <a href="https://mail.google.com/mail/?view=cm&fs=1&to=voyageurs.hub.1%40gmail.com" target="_blank" rel="noreferrer">
          <Mail size={18} />
          voyageurs.hub.1@gmail.com
        </a>
        <a className="address-link" href="https://www.google.com/maps/search/?api=1&query=Voyageurs%20Hub%20Marrakech%20Maroc" target="_blank" rel="noreferrer">
          <MapPin size={18} />
          <span>Avenue Mohammed V, Marrakech</span>
        </a>
        <a className="social-link" href="https://www.instagram.com/voyageurshub?igsh=bmZkOXlqdjc4ZW81" target="_blank" rel="noreferrer" aria-label="Instagram">
          <Instagram size={18} />
        </a>
      </nav>
    </footer>
  );
}

function BrandWordmark({ compact = false }) {
  return (
    <div className={`brand-wordmark${compact ? ' compact' : ''}`} aria-label="Voyageurs Hub">
      <span className="brand-title">Voyageurs Hub</span>
      <span className="brand-subtitle">SARL</span>
    </div>
  );
}

async function api(path, method = 'GET', body) {
  try {
    const savedSession = localStorage.getItem('voyageursHubSession');
    const token = savedSession ? JSON.parse(savedSession)?.token : null;
    const headers = {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (response.status === 204) {
      return { data: null };
    }

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
      return { error: true, message: data?.message };
    }

    return { data };
  } catch {
    return { error: true, message: 'Serveur indisponible.' };
  }
}

function formatDate(value) {
  if (!value) return 'Date a definir';
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date a definir';
  }

  return new Intl.DateTimeFormat('fr-FR').format(date);
}

function formatTripDate(trip) {
  return formatDate(trip?.departureDate);
}

function formatDateTime(value) {
  if (!value) return 'Date a definir';
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date a definir';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function formatDuration(days) {
  return Number(days) > 1 ? `${days} jours` : '1 jour';
}

function formatNeedType(value) {
  const labels = {
    transport: 'Juste le transport',
    places: 'Suggerer les lieux a visiter',
    complete: 'Transport + programme complet',
  };

  return labels[value] || value;
}

function validateRegisterForm(form) {
  if (!form.firstName.trim() || !form.lastName.trim()) {
    return 'Le prenom et le nom sont obligatoires.';
  }

  if (!form.birthDate) {
    return 'La date de naissance est obligatoire.';
  }

  const birthDate = new Date(form.birthDate);
  const minimumBirthDate = new Date();
  minimumBirthDate.setFullYear(minimumBirthDate.getFullYear() - 12);
  if (Number.isNaN(birthDate.getTime()) || birthDate > minimumBirthDate) {
    return "La date de naissance n'est pas valide. Le client doit avoir au moins 12 ans.";
  }

  if (!form.address.trim()) {
    return "L'adresse est obligatoire.";
  }

  if (!isValidMoroccanPhone(form.phone)) {
    return 'Telephone invalide. Utilisez un numero marocain comme 0612345678 ou +212612345678.';
  }

  if (!isValidEmail(form.email)) {
    return 'Adresse mail invalide. Exemple attendu: nom@example.com.';
  }

  if (!form.password.trim()) {
    return 'Le mot de passe est obligatoire.';
  }

  if (form.password.length < 6) {
    return 'Le mot de passe doit contenir au moins 6 caracteres.';
  }

  return '';
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function normalizePhone(value) {
  return value.trim().replace(/[\s.-]/g, '');
}

function isValidMoroccanPhone(value) {
  return moroccanPhonePattern.test(normalizePhone(value));
}

function formatStatus(value) {
  const labels = {
    Nouvelle: 'Nouvelle',
    Contacte: 'Contacte',
    Confirmee: 'Confirmee',
    Annulee: 'Annulee',
  };

  return labels[value] || 'Nouvelle';
}

function getStatusClass(value) {
  const classes = {
    Nouvelle: 'new',
    Contacte: 'contacted',
    Confirmee: 'confirmed',
    Annulee: 'cancelled',
  };

  return classes[value] || 'new';
}

function normalizeStatus(value) {
  const aliases = {
    New: 'Nouvelle',
    'Contacté': 'Contacte',
    'Confirmée': 'Confirmee',
    'Annulée': 'Annulee',
  };

  return aliases[value] || value || 'Nouvelle';
}

createRoot(document.getElementById('root')).render(<App />);
