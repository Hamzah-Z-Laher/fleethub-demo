# FleetHub: fleet, rental & contract manager (proof of concept)

A clickable demo for two vehicle businesses: one runs a shuttle and rental cars, the other runs rentals only.
It is plain HTML, CSS and JavaScript, with no build step and no backend. All data is dummy data saved in the browser (localStorage).

## Host on GitHub Pages
1. Create a new repository and upload `index.html`, `styles.css` and `app.js` to the root.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After a minute the site will be at `https://<your-username>.github.io/<repo-name>/`.

## What the demo shows
- **Two separate businesses**, picked at login, each seeing only its own data (multi-tenant).
- **Dashboard**: income, cars on rent, utilisation, open issues, pickups and returns, alerts for licence disc expiry and services due, and an activity feed.
- **Vehicles**: a record per car with odometer history, inspections and photos, rentals or trips, issues, expenses, and a demo tracker map.
- **Check-out and check-in inspections**: photos from the phone camera, odometer, fuel level and damage notes.
- **Customers**: searchable by name, phone, ID number or plate. Each has a rental history and documents, and problem customers can be flagged.
- **Contracts and e-signing**: send by WhatsApp or link. The customer signs on their phone, and the contract keeps an audit trail and can be printed or saved as PDF.
- **Issues board**: open, in progress and resolved.
- **Shuttle trip log** (Mohammed's account only).
- **Monthly reports** per car or for the whole fleet, with a 6-month chart and CSV export.

## Notes for the demo
- Use **Reset demo data** in the sidebar to start fresh.
- Signing links only work in the same browser, because the demo has no server. The real version stores contracts in a database, so the customer can sign on their own phone.
- For dummy customers, "Send via WhatsApp" opens WhatsApp without a number, so no message goes to a real person.
