# Swastha — by ArogyaKosh

> **Your lifetime health record.** A personal health tracking app designed for Nepali users to log hospital visits, track medical expenses, manage appointments, and understand their health patterns over time.

---

## 🌐 Live Demo

**[swastha.live →](https://yourusername.github.io/swastha)**

---

## 📱 Features

### Core
- **Visit Tracking** — Log past hospital visits with doctor, diagnosis, cost, and medicines
- **Appointments** — Schedule upcoming visits with date and time reminders
- **Visit Detail** — Full breakdown of each visit with delete support
- **Today's Reminder** — Appointment strip on home and visits page for same-day alerts

### Insights & Stats
- **Health Insight Card** — Dynamic, data-driven tips on home screen (spending trends, checkup reminders, visit streaks, top hospitals)
- **Stats Page** — Monthly spending bar chart, top hospitals ranked, common diagnoses, appointment count
- **Lifetime Awareness** — Total visits + total spending shown prominently to encourage healthier choices

### Profile
- **Personal Info** — Name, email, phone, blood group, date of birth
- **Health Summary** — Visits, lifetime spending, and unique medicines at a glance

### UX
- **Toast Notifications** — Smooth slide-up toasts replace all browser alerts
- **Custom Confirm Dialog** — Native-feel sheet for destructive actions (delete, sign out)
- **Tap-to-cycle Insights** — Multiple insights available on the home card, cycle with one tap

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript (Vanilla) |
| Storage | localStorage |
| Design | Custom silver/gray glass UI — designed in Figma |
| Hosting | GitHub Pages |

---

## 🗂 Project Structure

```
swastha/
├── index.html      # All pages (SPA — single HTML file)
├── style.css       # All styles
├── app.js          # All logic
└── README.md
```

Single-file SPA architecture — no build tools, no dependencies, no framework. Runs directly in any browser.

---

## 🚀 Running Locally

```bash
git clone https://github.com/yourusername/swastha.git
cd swastha
# Open index.html in your browser — that's it.
```

No npm install. No build step. Just open the file.

---

## 🗺 Roadmap

- [ ] Page transition animations
- [ ] Animated stat counters on home load
- [ ] Health streak / consistency score
- [ ] Edit visit (currently view + delete only)
- [ ] Camera / OCR — scan bills and prescriptions (Google ML Kit)
- [ ] Firebase backend — replace localStorage with real auth + cloud storage
- [ ] React rewrite — migrate from vanilla JS to React
- [ ] React Native + Expo — Android & iOS app
- [ ] Google Play launch 🚀

---

## 💡 Motivation

Most health apps are built for Western users with insurance systems. Nepali users pay out of pocket, visit multiple hospitals, and have no single place to see their lifetime health spending or history.

Swastha solves that — one place for every visit, every bill, every appointment. The lifetime spending view exists specifically to make people aware of their health costs and motivate better preventive care.

---

## 👤 Author

**Rishu** — CSIT student, building real things while learning.

- GitHub: [rishumandal](https://github.com/rishumandal)

---

## 📄 License

MIT — free to use, fork, and build on.
