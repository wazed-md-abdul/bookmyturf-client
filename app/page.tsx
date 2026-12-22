"use client";
import { useState, type PointerEvent } from "react";

// Sample data. Later this comes from your Express API.
const PRICE = 1200;
const BOOKED = [18, 20];
const HOURS = [16, 17, 18, 19, 20, 21, 22];
const DAYS = ["Today", "Tomorrow", "Day after"];
const STEPS = [
  ["Pick", "Choose a day and a free hour."],
  ["Pay", "Pay online. The server checks the payment."],
  ["Play", "The owner approves and the pitch is yours."],
];
const TURFS = [
  ["Green Arena", "Mirpur", "5-a-side", 1200],
  ["Kickoff Ground", "Uttara", "7-a-side", 1800],
  ["Night Owl Turf", "Dhanmondi", "6-a-side", 1500],
] as const;
const FEATURES = [
  ["No double booking", "The server locks a slot, so two teams never get the same hour."],
  ["Verified payments", "A booking is marked paid only after the server checks it."],
  ["Owner approval", "The turf owner confirms every paid booking."],
  ["Booking history", "See your past and upcoming games with payment status."],
];
const FAQS = [
  ["How long is one slot?", "Each slot is one hour."],
  ["How do I pay?", "You pay online while booking."],
  ["What if I do not finish paying?", "An unpaid slot is released after 10 minutes."],
  ["Can I cancel?", "Yes, you can cancel your own booking from your dashboard."],
];
const ROLES = [
  ["Player", "Search turfs, book hours and see payment history."],
  ["Owner", "List turfs, approve bookings and track earnings."],
  ["Admin", "Manage users, roles and all payments."],
];

export default function Home() {
  const [day, setDay] = useState(0);
  const [hour, setHour] = useState<number | null>(null);

  // Moves the floodlight and tilts the pitch toward the pointer.
  function handleMove(e: PointerEvent<HTMLDivElement>) {
    const style = e.currentTarget.style;
    style.setProperty("--x", `${e.clientX}px`);
    style.setProperty("--y", `${e.clientY}px`);
    style.setProperty("--tilt", `${(e.clientX / window.innerWidth - 0.5) * 24}deg`);
  }

  return (
    <div className={`home ${hour !== null ? "lit" : ""}`} onPointerMove={handleMove}>
      <nav className="wrap">
        <div className="logo">BOOKMY<b>TURF</b></div>
        <a className="btn" href="/login">Sign in</a>
      </nav>

      <header className="wrap hero">
        <div>
          <h1>Your hour.<br />Your pitch.<br /><em>Lights on.</em></h1>
          <p>Book a football turf by the hour. No phone calls, no double bookings.</p>
          <div className="gap" />
          <a className="btn" href="#slots">Find a slot</a>
        </div>
        <div className="stage" aria-hidden="true">
          <div className="pitch">
            <i className="half" /><i className="circle" /><i className="box top" /><i className="box bottom" />
          </div>
          <div className="beam left" />
          <div className="beam right" />
        </div>
      </header>

      <section className="wrap board" id="slots">
        <h2>Pick your slot</h2>
        <div className="toggle">
          {DAYS.map((name, i) => (
            <button key={name} aria-pressed={day === i} onClick={() => { setDay(i); setHour(null); }}>{name}</button>
          ))}
        </div>
        <div className="slots">
          {HOURS.map((h) => {
            const taken = day === 0 && BOOKED.includes(h);
            return (
              <button key={h} className="slot" disabled={taken} aria-pressed={hour === h} onClick={() => setHour(h)}>
                {h}:00<small>{taken ? "Booked" : `৳${PRICE}`}</small>
              </button>
            );
          })}
        </div>
        <div className="foot">
          <span>{hour === null ? "Tap a time to switch on the lights" : `${DAYS[day]}, ${hour}:00 to ${hour + 1}:00, ৳${PRICE}`}</span>
          <button className="btn" disabled={hour === null}>Book this slot</button>
        </div>
      </section>

      <section className="wrap">
        <h2>Featured turfs</h2>
        <div className="cards">
          {TURFS.map(([name, area, size, price]) => (
            <article key={name}>
              <div className="thumb" />
              <h3>{name}</h3>
              <p>{area} · {size} · ৳{price}/hour</p>
              <a className="more" href="/turfs">View turfs →</a>
            </article>
          ))}
        </div>
        <h2>Why BookMyTurf</h2>
        <div className="cards">
          {FEATURES.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>

      <section className="wrap">
        <h2>How it works</h2>
        <div className="cards">
          {STEPS.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
        <h2>Built for three</h2>
        <div className="cards">
          {ROLES.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>

      <section className="wrap faq">
        <h2>Questions</h2>
        {FAQS.map(([q, answer]) => (
          <details key={q}><summary>{q}</summary><p>{answer}</p></details>
        ))}
      </section>

      <section className="wrap cta">
        <h2>Own a turf?</h2>
        <p>Create an account and ask the admin for owner access to list your ground.</p>
        <a className="btn" href="/register">Get started</a>
      </section>

      <footer className="wrap">
        <div className="logo">BOOKMY<b>TURF</b></div>
        <span><a href="/turfs">Turfs</a> · <a href="/login">Sign in</a> · <a href="#slots">Slots</a></span>
      </footer>
    </div>
  );
}
