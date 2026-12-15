# FleetHub: fleet, rental & contract manager (proof of concept)

A clickable demo for two vehicle businesses: one runs a shuttle and rental cars, the other runs rentals only.
It is plain HTML, CSS and JavaScript, with no build step and no backend. All data is dummy data saved in the browser (localStorage).

## Host on GitHub Pages
1. Create a new repository and upload `index.html`, `styles.css` and `app.js` to the root.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After a minute the site will be at `https://<your-username>.github.io/<repo-name>/`.

## What the demo shows
- **Two separate businesses**, picked at login, each seeing only its own data.
- **Dashboard**: income this month, cars on rent, open issues, pickups and returns for the week, and alerts.
- **Vehicles**: a page per car with check-out and check-in photos, odometer, fuel, rental history and issues.
- **Rentals & contracts**: book a car, send the contract on WhatsApp, and the customer signs on their phone.
- **Customers**: searchable by name, phone, ID number or plate, with documents and rental history.
- **Issues**: reported during check-in when a car comes back, linked to the car and the customer, and marked as sorted once handled.
- **Cartrack (dummy data)**: a live map of all cars, plus a Tracker tab per car with location, speed, km driven today, odometer, alerts (speeding, leaving the province) and today's trips. At check-in the odometer is pre-filled from the tracker.
- **Monthly reports**: income, expenses and profit per car, with a 6-month chart and CSV export.
- **Shuttle trip log**: Mohammed's account only.
- Light and dark mode.

## Notes for the demo
- Use **Reset demo data** in the sidebar to start fresh.
- Signing links only work in the same browser, because the demo has no server. The real version stores contracts in a database, so the customer can sign on their own phone.
- For dummy customers, "Send via WhatsApp" opens WhatsApp without a number, so no message goes to a real person.
