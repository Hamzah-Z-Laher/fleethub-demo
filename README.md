# FleetHub: fleet, rental & contract manager (proof of concept)

A clickable demo for two vehicle businesses: one runs a shuttle and rental cars, the other runs rentals only.
It is plain HTML, CSS and JavaScript, with no build step and no backend. All data is dummy data saved in the browser (localStorage).

## Host on GitHub Pages
1. Create a new repository and upload `index.html`, `styles.css`, `app.js` and the `img` folder to the root.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After a minute the site will be at `https://<your-username>.github.io/<repo-name>/`.

## What the demo shows
- **Login**: select a business. Mohammed chooses **Rentals** (teal) or **Shuttle** (blue) and can switch at the top of any page. Each side has its own pages, income and reports.
- **Home**: what is available, on rental and due today, the main actions, the week's schedule and vehicles ready to rent. The bell lists notifications and the search icon finds any client, vehicle or rental.
- **Bookings**: check availability and send a quote, book in four steps, change or cancel a booking, and record a no-show. Collection and return have a date and a time.
- **During a rental**: extend it, replace the vehicle, or add charges such as traffic fines, fuel, damage and tolls.
- **Handover and return**: fuel, odometer and payment at handover, plus vehicle photos at return. Late and early returns, refuelling and damage can be charged at return.
- **Payments**: cash, EFT or card, part payments, refunds, corrections and WhatsApp reminders.
- **Checks**: every form is checked, for example South African ID numbers, mobile numbers, duplicate clients and registrations, licence expiry, odometer readings and dates. Required items can only be skipped after confirming, and this is recorded.
- **Activity**: every booking keeps a log with the date and time of each step.
- **PDF downloads**: rental agreement, invoice, inspection report, quotation, rental history and monthly report.
- **Rental history**: search by client, mobile number, ID, registration, vehicle, payment or dates. Select one date to see who had a vehicle that day.
- **Vehicles**: details, live map, issues, service and licence disc renewals, and blocked dates. Vehicles can be edited or removed, and their history is kept.
- **Clients**: details, documents, rental history and caution notes.
- **Shuttle trips** and **Reports** (in the account menu), with Excel exports.
- Light and dark mode. Dates are shown as dd/mm/yyyy.

## Notes for the demo
- Tap the round initial at the top right for **Reset demo data**, dark mode and sign out.
- Signing links only work in the same browser, because the demo has no server. The real version stores contracts in a database, so the customer can sign on their own phone.
- For dummy customers, WhatsApp opens without a number, so no message goes to a real person.
- The map and tracker use made-up data. The real version would read them from Cartrack.
- Car photos are from Wikimedia Commons and show similar models. Keep the credits in `img/CREDITS.md` and in the app, because the photo licences require them.
