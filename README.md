# Saffron & Ember — Food Express

A modern, animated Food Express website that works **100% locally** (even when you double-click `public/index.html` directly!) **and** also includes a zero-dependency Node.js backend (`server.js` + `data/database.json`).

**Location:** University of Agriculture Faisalabad (UAF), Sub-Campus Depalpur, Okara, Pakistan.

## Pages & Features
- **Home (`public/index.html`)**: Hero section, Services, full **32-item Menu** with local images (`public/images/`), ratings, prep times, and PKR prices across **Continental (8)**, **Desi (8)**, **Fast Food (8)**, and **Beverages (8)**, Shopping Cart, Checkout, and embedded Location Map.
- **Blogs (`public/blogs.html`)**: Featured story, 6 articles, category filter tabs, and full article reader modal.
- **Contact Us (`public/contact.html`)**: Campus contact details, FAQs, embedded map, and inquiry form that saves ticket IDs locally or to the backend.
- **Live Order Tracking (`public/track.html`)**: Enter any Order ID to follow live 5-stage progress (*Order Confirmed → Preparing in Kitchen → Quality Check & Packing → Out for Delivery → Delivered*), ETA, rider info, itemized receipt, and a **Simulate Next Stage** button.
- **Login / Signup (`public/auth.html`)**: Full account registration, login, session persistence, and Order History.

## Two Ways to Run
1. **Direct Local Mode (No Terminal Needed):** Double-click `public/index.html` in File Explorer. All 35 images load locally from `public/images/`, and Login, Signup, Contact Inquiries, Orders, and Live Order Tracking all persist in browser `localStorage` via `public/js/local-backend.js`.
2. **Node.js Server Mode (Optional):** Run:
   ```bash
   node server.js
   ```
   Then open [http://localhost:3000](http://localhost:3000) to store data in `data/database.json`.
