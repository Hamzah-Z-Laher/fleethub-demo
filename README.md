# FleetHub: fleet, rental & contract manager (proof of concept)

A clickable demo for two vehicle businesses: one runs a shuttle and rental cars, the other runs rentals only.
It is plain HTML, CSS and JavaScript, with no build step and no backend. All data is dummy data saved in the browser (localStorage).

## Host on GitHub Pages
1. Create a new repository and upload `index.html`, `styles.css`, `app.js` and the `img` folder to the root.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After a minute the site will be at `https://<your-username>.github.io/<repo-name>/`.

## What the demo shows
- **Login**: select a business. Mohammed chooses **Rentals** (teal) or **Shuttle** (blue) and can switch at the top of any page. Each side has its own pages, income and reports.
- **Home**: vehicles available today, the main actions and upcoming collections and returns. The bell lists notifications.
- **New booking**: four steps: rental dates, vehicle, client, then review and confirm. Vehicles and clients are found by searching, so it suits a large fleet and client base.
- **Required items**: an ID or passport copy, driver's licence copy, signed agreement, vehicle photos and payment method are requested. Staff can continue without them after confirming, and the booking records what was skipped.
- **Availability**: see which vehicles are available for any dates, with prices and the next available date. Send a quote on WhatsApp or book straight away. The planner shows four weeks with one row per vehicle.
- **Rental history**: search by client, mobile number, ID, registration, vehicle, payment or dates. Select one date to see who had a vehicle that day, for example for a traffic fine. Results can be exported to Excel.
- **One record per rental**: payments, client details and documents, Cartrack trips for that period, inspection photos and the signed agreement.
- **Handover and return**: photos, fuel, odometer, payment, late fees, deposit refunds and new damage.
- **Changes**: extend a rental, and block dates for a service.
- **Vehicles and clients**: details, documents, live map, issues and full rental history, with caution notes for clients.
- **Shuttle trips**: record trips and payments.
- **Reports** (in the account menu): income, expenses and profit per month and per vehicle, with an Excel export.
- Light and dark mode.

## Notes for the demo
- Tap the round initial at the top right for **Reset demo data**, dark mode and sign out.
- Signing links only work in the same browser, because the demo has no server. The real version stores contracts in a database, so the customer can sign on their own phone.
- For dummy customers, WhatsApp opens without a number, so no message goes to a real person.
- The map and tracker use made-up data. The real version would read them from Cartrack.
- Car photos are from Wikimedia Commons and show similar models. Keep the credits in `img/CREDITS.md` and in the app, because the photo licences require them.
