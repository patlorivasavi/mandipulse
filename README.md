# 🌾 MandiPulse — Smart Agri-Supply Chain, Cold-Chain & Farmer Intelligence Platform

**MandiPulse** is an end-to-end agricultural intelligence, cold-chain telemetry, and farm-to-mandi optimization web platform built to minimize post-harvest spoilage, maximize farmer net profit, and enforce strict need-to-know role-based data governance across the agricultural supply chain.

---

## 🚀 Key Modules & Features

### 1. 📊 Executive Dashboard & Analytics
- **Real-Time Supply Chain Overview:** Live metrics for active crop lots, net expected profit, spoilage risk percentages, and shipment statuses.
- **Interactive Visualizations:** Dynamic charts powered by Recharts tracking mandi price trends, storage health, and regional sustainability impact.

### 2. 🌱 Crop Care & Soil Lab
- **AI-Driven Agronomic Planning:** Generates customized end-to-end cultivation plans covering sowing, fertilizers, pesticides, irrigation schedules, and harvest timelines.
- **Multimodal Diagnostics:** Supports crop and soil image analysis alongside seasonal, soil-type, and acreage inputs.
- **Multilingual Output:** Delivers actionable recommendations in **English**, **Telugu**, and **Hindi**, paired with optimal mandi suggestions.

### 3. 🚜 Farmer-to-Farmer Equipment Exchange
- **Community Sharing Hub:** Enables farmers to **rent, share, buy, or sell** agricultural equipment (Tractors, Harvesters, Sprayers & Drones, Implements, Irrigation systems, and Crates & Storage).
- **Direct Inquiries:** Built-in farmer-to-farmer inquiry messaging isolated strictly to community participants and administrators.

### 4. 🗺️ Market Intelligence & Mandi Map
- **Mandi Price Discovery:** Compares live buying prices across regional mandis to identify highest-payout destinations.
- **Spatial Corridor Mapping:** Visualizes farm-to-market routes, distances, and logistics hubs.

### 5. 💰 What-If Profit Optimizer
- **Sell vs. Store vs. Wait Simulator:** Models net profit margins by weighing current mandi rates, cold storage holding costs, transport expenses, and projected spoilage decay.

### 6. ❄️ Cold-Chain Monitor
- **Live Chamber & Bay Telemetry:** Tracks cold storage chamber temperature, humidity, bay capacity, and compressor health.
- **Edge vs. Cloud Latency Benchmarks:** Monitors fog/edge processing responsiveness for time-critical thermal verification.

### 7. 🚨 Harvest Rescue & IoT Fault Lab
- **Automated Thermal Alerts:** Detects temperature excursions in refrigerated transit trucks and triggers emergency rerouting recommendations to nearby cold storage facilities.
- **IoT Fault Injection Simulation:** Simulates sensor anomalies and emergency dispatch handoffs to test cold-chain resilience.

### 8. 🤖 Gemini AI Advisor
- **Multilingual Agri-Assistant:** Interactive AI advisor powered by **Google Gemini** providing role-aware guidance in **English, Telugu, and Hindi** with persistent conversation logs.

### 9. 🪪 Digital Shipment Passport & Sustainability Impact
- **End-to-End Traceability:** Tracks crop batches from `Harvest` → `Dispatch` → `In Transit` → `Delivered` with QR verification and cargo thermal logs.
- **Impact Metrics:** Quantifies food waste prevented, carbon savings, and farmer income uplift.

### 10. 🛡️ Administrator Governance & Role-Based Access Control (RBAC)
- **Strict Need-to-Know Data Isolation:** Enforced at both the UI layer and database level via hardened **Firestore Security Rules (`rules_version = '2'`)**:
  - **Farmer:** Accesses own crop lots, soil plans, equipment exchange, mandi payouts, profit simulator, and shipment status.
  - **Transporter:** Accesses dispatch corridors, live truck sensor telemetry, rescue rerouting alerts, and delivery handoffs (restricted from farmer financial margins).
  - **Cold Storage Operator:** Accesses chamber conditions, bay capacity, incoming rescue loads, and thermal intake verification.
  - **Administrator:** Full cross-chain oversight, live registered user directory, role approval matrix, and audit governance.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts
- **Backend & Server:** Node.js, Express (`server.ts`), TSX
- **AI Integration:** Google Gemini API (`@google/genai`)
- **Authentication & Database:** Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened RBAC security rules

---

## ⚙️ Local Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com
cd mandipulse
```

### 2. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory based on `.env.example`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Configure Firebase
1. Create a project in the [Firebase Console](https://google.com).
2. Enable **Authentication** (Google Sign-In provider) and **Cloud Firestore**.
3. Update `firebase-applet-config.json` with your Firebase web app credentials.
4. Deploy the rules from `firestore.rules` into your Firestore Rules tab.

### 5. Run the Development Server
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## 🔒 Security & Privacy
- API keys are isolated in `.env` and excluded from version control via `.gitignore`.
- All Firestore collections enforce strict schema validation, ownership checks, timestamp verification, and role-based read/write isolation.
