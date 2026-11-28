import React, { useEffect, useMemo, useState } from "react";
import {
  MapPin, CalendarDays, Wallet, Plus, Compass, Sparkles,
  MessageCircle, Trash2, Plane, Map, Send, X, CheckCircle2
} from "lucide-react";

const API = "http://localhost:5000/api";
const money = n => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(Number(n || 0));
const today = new Date().toISOString().slice(0, 10);

export default function App() {
  const [trips, setTrips] = useState([]);
  const [trip, setTrip] = useState(null);
  const [config, setConfig] = useState({});
  const [tab, setTab] = useState("overview");
  const [showActivity, setShowActivity] = useState(false);
  const [showDestination, setShowDestination] = useState(false);
  const [showTrip, setShowTrip] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [chat, setChat] = useState([{
    role: "assistant",
    text: "Hi! I'm your travel assistant. Ask me about planning, packing, or organizing your trip."
  }]);
  const [message, setMessage] = useState("");
  const [activity, setActivity] = useState({
    title: "", date: today, time: "09:00", location: "",
    estimatedCost: "", actualCost: "", notes: ""
  });
  const [destination, setDestination] = useState({
    name: "", address: "", rating: "4.5", notes: ""
  });
  const [tripForm, setTripForm] = useState({
    name: "", destination: "", startDate: today, endDate: today, budget: "20000"
  });
  const [generator, setGenerator] = useState({ days: 3, interests: "sightseeing" });
  const [generated, setGenerated] = useState(null);

  async function request(path, options = {}) {
    const res = await fetch(`${API}${path}`, {
      headers: { "Content-Type": "application/json" }, ...options
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Something went wrong");
    return data;
  }

  useEffect(() => {
    request("/config").then(setConfig).catch(() => {});
    request("/trips").then(data => {
      setTrips(data);
      setTrip(data[0] || null);
    }).catch(e => setToast(e.message));
  }, []);

  const summary = trip?.budgetSummary || {
    budget: 0, estimated: 0, actual: 0, remaining: 0, percentUsed: 0
  };
  const sortedActivities = useMemo(() =>
    [...(trip?.activities || [])].sort((a, b) =>
      `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
    ), [trip]);

  async function createTrip(e) {
    e.preventDefault();
    try {
      const data = await request("/trips", {
        method: "POST", body: JSON.stringify(tripForm)
      });
      setTrips(old => [data, ...old]);
      setTrip(data);
      setShowTrip(false);
      setToast("Trip created successfully");
    } catch (e) { setToast(e.message); }
  }

  async function addActivity(e) {
    e.preventDefault();
    try {
      const data = await request(`/trips/${trip._id}/activities`, {
        method: "POST", body: JSON.stringify(activity)
      });
      setTrip(data);
      setTrips(old => old.map(t => t._id === data._id ? data : t));
      setShowActivity(false);
      setActivity({
        title: "", date: today, time: "09:00", location: "",
        estimatedCost: "", actualCost: "", notes: ""
      });
      setToast("Activity added");
    } catch (e) { setToast(e.message); }
  }

  async function updateActual(item, value) {
    try {
      const data = await request(
        `/trips/${trip._id}/activities/${item._id}`,
        { method: "PATCH", body: JSON.stringify({ actualCost: Number(value) }) }
      );
      setTrip(data);
      setTrips(old => old.map(t => t._id === data._id ? data : t));
    } catch (e) { setToast(e.message); }
  }

  async function deleteActivity(item) {
    try {
      const data = await request(
        `/trips/${trip._id}/activities/${item._id}`,
        { method: "DELETE" }
      );
      setTrip(data);
      setTrips(old => old.map(t => t._id === data._id ? data : t));
    } catch (e) { setToast(e.message); }
  }

  async function addDestination(e) {
    e.preventDefault();
    try {
      const data = await request(`/trips/${trip._id}/destinations`, {
        method: "POST", body: JSON.stringify(destination)
      });
      setTrip(data);
      setTrips(old => old.map(t => t._id === data._id ? data : t));
      setShowDestination(false);
      setDestination({ name: "", address: "", rating: "4.5", notes: "" });
      setToast("Destination saved");
    } catch (e) { setToast(e.message); }
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!message.trim()) return;
    const text = message;
    setChat(old => [...old, { role: "user", text }]);
    setMessage("");
    try {
      const data = await request("/assistant/chat", {
        method: "POST",
        body: JSON.stringify({ message: text, destination: trip?.destination })
      });
      setChat(old => [...old, { role: "assistant", text: data.reply }]);
    } catch {
      setChat(old => [...old, {
        role: "assistant", text: "I couldn't reach the assistant. Please try again."
      }]);
    }
  }

  async function generatePlan(e) {
    e.preventDefault();
    try {
      const data = await request("/assistant/itinerary", {
        method: "POST",
        body: JSON.stringify({ destination: trip.destination, ...generator })
      });
      setGenerated(data);
    } catch (e) { setToast(e.message); }
  }

  if (!trip) return (
    <div className="empty">
      <div className="brand-mark"><Compass /></div>
      <h1>Plan your next escape.</h1>
      <p>Create a trip to organize destinations, activities and your budget.</p>
      <button className="primary" onClick={() => setShowTrip(true)}>
        <Plus size={17} /> Create your first trip
      </button>
      {showTrip && <Modal title="Create a trip" onClose={() => setShowTrip(false)}>
        <TripForm form={tripForm} setForm={setTripForm} onSubmit={createTrip} />
      </Modal>}
    </div>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Compass size={21} /></div><span>wayfarer</span></div>
        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}><Map size={18} />Trip overview</button>
        <button className={`nav-item ${tab === "itinerary" ? "active" : ""}`} onClick={() => setTab("itinerary")}><CalendarDays size={18} />Itinerary</button>
        <button className={`nav-item ${tab === "destinations" ? "active" : ""}`} onClick={() => setTab("destinations")}><MapPin size={18} />Destinations</button>
        <div className="side-label trips-label">YOUR TRIPS <button onClick={() => setShowTrip(true)}><Plus size={15} /></button></div>
        {trips.map(t => <button key={t._id} className={`trip-link ${trip._id === t._id ? "selected" : ""}`} onClick={() => setTrip(t)}><span className="trip-dot" /><span>{t.name}</span></button>)}
        <div className="sidebar-bottom"><div className="avatar">SD</div><div><b>Saniya Dogra</b><small>Travel enthusiast</small></div></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">My trips <span>/</span> <b>{trip.name}</b></div>
          <div className="top-actions">
            <span className="saved"><CheckCircle2 size={14} />All changes saved</span>
            <button className="icon-btn" onClick={() => setAssistantOpen(true)}><MessageCircle size={18} /></button>
            <div className="avatar small">SD</div>
          </div>
        </header>

        <section className="welcome">
          <div>
            <div className="eyebrow"><Plane size={14} /> YOUR NEXT ADVENTURE</div>
            <h1>{trip.destination}</h1>
            <p><CalendarDays size={15} /> {trip.startDate} — {trip.endDate} <span className="bullet">•</span> {trip.activities.length} planned activities</p>
          </div>
          <button className="primary" onClick={() => setShowActivity(true)}><Plus size={17} />Add activity</button>
        </section>

        <section className="budget-card">
          <div className="budget-head">
            <div><div className="card-kicker"><Wallet size={15} /> TRIP BUDGET</div><div className="budget-amount">{money(summary.actual)}<span> of {money(summary.budget)} spent</span></div></div>
            <div className="budget-percent">{summary.percentUsed}%<small>used</small></div>
          </div>
          <div className="progress"><div style={{ width: `${summary.percentUsed}%` }} /></div>
          <div className="budget-stats">
            <div><span className="legend actual" />Actual spend <b>{money(summary.actual)}</b></div>
            <div><span className="legend estimate" />Estimated <b>{money(summary.estimated)}</b></div>
            <div><span className="legend remaining" />Remaining <b>{money(summary.remaining)}</b></div>
          </div>
        </section>

        <div className="content-grid">
          <section className="left-column">
            {tab === "overview" && <>
              <div className="section-heading"><div><h2>Trip overview</h2><p>Your plans at a glance</p></div><button className="text-btn" onClick={() => setTab("itinerary")}>View itinerary →</button></div>
              <MapPanel trip={trip} config={config} />
              <div className="section-heading destination-heading"><div><h2>Destinations</h2><p>Places you want to explore</p></div><button className="outline-btn" onClick={() => setShowDestination(true)}><Plus size={15} />Add place</button></div>
              <DestinationList destinations={trip.destinations} />
            </>}
            {tab === "itinerary" && <>
              <div className="section-heading"><div><h2>Your itinerary</h2><p>Activities in chronological order</p></div><button className="primary compact" onClick={() => setShowActivity(true)}><Plus size={15} />Add activity</button></div>
              <Timeline activities={sortedActivities} onDelete={deleteActivity} onActual={updateActual} />
            </>}
            {tab === "destinations" && <>
              <div className="section-heading"><div><h2>Saved destinations</h2><p>Your places and notes</p></div><button className="primary compact" onClick={() => setShowDestination(true)}><Plus size={15} />Add place</button></div>
              <DestinationList destinations={trip.destinations} />
            </>}
          </section>

          <aside className="right-column">
            <div className="side-card">
              <div className="section-heading"><div><h3>Quick insights</h3><p>Budget snapshot</p></div><span className="sparkle"><Sparkles size={16} /></span></div>
              <div className="insight-row"><span>Estimated total</span><b>{money(summary.estimated)}</b></div>
              <div className="insight-row"><span>Actual spending</span><b>{money(summary.actual)}</b></div>
              <div className="insight-row"><span>Budget left</span><b className={summary.remaining < 0 ? "over" : ""}>{money(summary.remaining)}</b></div>
              {summary.remaining < 0 && <div className="warning">You're over budget. Consider adjusting upcoming activities.</div>}
            </div>
            <div className="side-card assistant-card">
              <div className="assistant-icon"><Sparkles size={18} /></div>
              <h3>Travel smarter with AI</h3>
              <p>Get ideas, answers and a personalized itinerary for your trip.</p>
              <button className="primary full" onClick={() => setAssistantOpen(true)}>Ask travel assistant <span>→</span></button>
            </div>
            <div className="side-card generator-card">
              <div className="section-heading"><div><h3>Smart itinerary</h3><p>Generate a quick day plan</p></div></div>
              <form onSubmit={generatePlan}>
                <label>Number of days</label>
                <input type="number" min="1" max="7" value={generator.days} onChange={e => setGenerator({ ...generator, days: e.target.value })} />
                <label>Interests</label>
                <select value={generator.interests} onChange={e => setGenerator({ ...generator, interests: e.target.value })}>
                  <option value="sightseeing">Sightseeing</option><option value="food">Food</option><option value="adventure">Adventure</option><option value="culture">Culture</option><option value="nature">Nature</option>
                </select>
                <button className="outline-btn full" type="submit"><Sparkles size={15} />Generate plan</button>
              </form>
              {generated && <div className="generated">{generated.plan.map(day => <div key={day.day}><b>Day {day.day}</b>{day.activities.map(item => <p key={item.time}><small>{item.time}</small> {item.title}</p>)}</div>)}</div>}
            </div>
          </aside>
        </div>
      </main>

      {showTrip && <Modal title="Create a trip" onClose={() => setShowTrip(false)}><TripForm form={tripForm} setForm={setTripForm} onSubmit={createTrip} /></Modal>}

      {showActivity && <Modal title="Add an activity" onClose={() => setShowActivity(false)}>
        <form className="form" onSubmit={addActivity}>
          <label>Activity name *</label><input required value={activity.title} onChange={e => setActivity({ ...activity, title: e.target.value })} placeholder="e.g. Shikara ride" />
          <div className="form-row"><div><label>Date *</label><input type="date" required value={activity.date} onChange={e => setActivity({ ...activity, date: e.target.value })} /></div><div><label>Time</label><input type="time" value={activity.time} onChange={e => setActivity({ ...activity, time: e.target.value })} /></div></div>
          <label>Location</label><input value={activity.location} onChange={e => setActivity({ ...activity, location: e.target.value })} placeholder="Where is it?" />
          <div className="form-row"><div><label>Estimated cost (₹)</label><input type="number" min="0" value={activity.estimatedCost} onChange={e => setActivity({ ...activity, estimatedCost: e.target.value })} /></div><div><label>Actual cost (₹)</label><input type="number" min="0" value={activity.actualCost} onChange={e => setActivity({ ...activity, actualCost: e.target.value })} /></div></div>
          <label>Notes</label><textarea value={activity.notes} onChange={e => setActivity({ ...activity, notes: e.target.value })} />
          <button className="primary full">Save activity</button>
        </form>
      </Modal>}

      {showDestination && <Modal title="Add a destination" onClose={() => setShowDestination(false)}>
        <form className="form" onSubmit={addDestination}>
          <label>Place name *</label><input required value={destination.name} onChange={e => setDestination({ ...destination, name: e.target.value })} placeholder="e.g. Dal Lake" />
          <label>Address</label><input value={destination.address} onChange={e => setDestination({ ...destination, address: e.target.value })} placeholder="City, region" />
          <label>Rating (0–5)</label><input type="number" min="0" max="5" step=".1" value={destination.rating} onChange={e => setDestination({ ...destination, rating: e.target.value })} />
          <label>Personal notes</label><textarea value={destination.notes} onChange={e => setDestination({ ...destination, notes: e.target.value })} />
          <button className="primary full">Save destination</button>
        </form>
      </Modal>}

      {assistantOpen && <div className="chat-overlay"><div className="chat-panel">
        <div className="chat-head"><div><div className="assistant-icon"><Sparkles size={17} /></div><b>Travel assistant</b><small>Planning companion</small></div><button className="icon-btn" onClick={() => setAssistantOpen(false)}><X /></button></div>
        <div className="chat-messages">{chat.map((item, i) => <div key={i} className={`bubble ${item.role}`}>{item.text}</div>)}</div>
        <form className="chat-input" onSubmit={sendMessage}><input value={message} onChange={e => setMessage(e.target.value)} placeholder="Ask anything about your trip..." /><button className="primary" aria-label="Send"><Send size={16} /></button></form>
        <small className="demo-note">Demo assistant · Connect an LLM API for live AI responses</small>
      </div></div>}

      {toast && <div className="toast" onClick={() => setToast("")}>{toast} <X size={14} /></div>}
    </div>
  );
}

function MapPanel({ trip, config }) {
  const query = encodeURIComponent(trip.destination);
  return <div className="map-panel">
    {config.googleMapsEnabled ? <iframe title="Trip map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps/embed/v1/place?key=${config.googleMapsKey}&q=${query}`} /> :
      <div className="map-placeholder"><div className="map-grid" /><div className="map-pin"><MapPin size={25} /></div><div className="map-caption"><b>{trip.destination}</b><span>Map preview · Add a Google Maps API key to enable the live map</span></div><div className="map-chip"><MapPin size={13} />Destination</div></div>}
  </div>;
}

function DestinationList({ destinations = [] }) {
  if (!destinations.length) return <div className="empty-inline"><MapPin /><b>No destinations yet</b><span>Add places you'd like to visit.</span></div>;
  return <div className="destination-list">{destinations.map((d, i) => <div className="destination-card" key={d._id || i}>
    <div className={`place-art art-${i % 3}`}><MapPin size={22} /></div>
    <div className="place-info"><b>{d.name}</b><span>{d.address || "Address not added"}</span><div className="rating">★ {Number(d.rating || 0).toFixed(1)} <span>·</span> {d.notes || "No notes yet"}</div></div>
  </div>)}</div>;
}

function Timeline({ activities, onDelete, onActual }) {
  if (!activities.length) return <div className="empty-inline"><CalendarDays /><b>Your itinerary is empty</b><span>Add your first activity to start planning.</span></div>;
  return <div className="timeline">{activities.map(item => <div className="timeline-item" key={item._id}>
    <div className="timeline-time">{new Date(item.date + "T00:00:00").toLocaleDateString("en", { month: "short", day: "numeric" })}<b>{item.time}</b></div>
    <div className="timeline-line"><span /></div>
    <div className="activity-card"><div className="activity-top"><div><h3>{item.title}</h3><p><MapPin size={13} />{item.location || "Location not specified"}</p></div><button className="delete-btn" onClick={() => onDelete(item)} aria-label="Delete activity"><Trash2 size={15} /></button></div>
      {item.notes && <p className="activity-notes">{item.notes}</p>}
      <div className="cost-row"><div><small>Estimated</small><b>{money(item.estimatedCost)}</b></div><div><small>Actual cost</small><input aria-label="Actual cost" type="number" min="0" value={item.actualCost ?? 0} onChange={e => onActual(item, e.target.value)} /></div></div>
    </div>
  </div>)}</div>;
}

function Modal({ title, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={e => e.stopPropagation()}>
    <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X size={18} /></button></div>{children}
  </div></div>;
}

function TripForm({ form, setForm, onSubmit }) {
  return <form className="form" onSubmit={onSubmit}>
    <label>Trip name *</label><input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kashmir getaway" />
    <label>Destination *</label><input required value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} placeholder="e.g. Srinagar, Kashmir" />
    <div className="form-row"><div><label>Start date *</label><input required type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></div><div><label>End date *</label><input required type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></div></div>
    <label>Total trip budget (₹)</label><input type="number" min="0" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} />
    <button className="primary full">Create trip</button>
  </form>;
}
