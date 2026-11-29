# VOICE DOST — AI-Powered Indian Grocery Delivery Platform

**VOICE DOST** is a full-stack, multilingual AI grocery shopping and 10-minute delivery web application built with React, TypeScript, Tailwind CSS, Express, Gemini AI (`@google/genai`), Firebase Firestore/Authentication, and Google Maps Platform.

## Key Features

- **Indian Brand Grocery Catalog (₹ INR)**: 38+ everyday Indian grocery products across 9 fresh categories with transparent MRP savings, wishlist, and instant cart updates.
- **AI Assistant Product Collector → Live Location → Payment Link**: Speak or tap to collect groceries in 6 Indian languages (English, हिन्दी, తెలుగు, தமிழ், ಕನ್ನಡ, मराठी), lock live GPS delivery coordinates, auto-place orders, and generate instant UPI & shareable payment links.
- **Order Placed Customer Call**: Automatically places an interactive AI voice confirmation call (in the customer's language) plus a 1-tap `tel:` direct call action whenever an order is placed.
- **Live Bike Delivery Map & Red-Badge Alerts**: Real-time animated bike route tracker when orders move to `Out for Delivery`, paired with a header notification bell badge.
- **Dost Points Loyalty Rewards**: Earn 1 Dost Point per ₹10 spent, track tier progress, redeem points for ₹25–₹350 discount vouchers, and apply vouchers directly at checkout.
- **Phone Number OTP, Gmail & Account Switching**: Sign in with Phone OTP, Gmail, or link both on one account, and switch accounts seamlessly.
- **Cloud & Cross-Tab App Sync**: Automatically syncs shopping cart, preferences, Dost Points, wishlist, and orders across browser tabs and across devices via Firebase Cloud Firestore.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend & AI**: Express (`server.ts`), Google Gemini (`@google/genai`)
- **Cloud & Maps**: Firebase Auth (Google + Phone OTP), Cloud Firestore, Google Maps Platform

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm start
```

## Live App & Deployment

Launch the app locally on `http://localhost:3000` or share the deployed Live App URL directly from the **Live App & GitHub** bar in the footer.
