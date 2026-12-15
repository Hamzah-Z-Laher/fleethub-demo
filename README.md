# FleetHub: fleet, rental & contract manager (proof of concept)

A clickable demo for two vehicle businesses: one runs a shuttle and rental cars, the other runs rentals only.
It is plain HTML, CSS and JavaScript, with no build step and no backend. All data is dummy data saved in the browser (localStorage).

## Host on GitHub Pages
1. Create a new repository and upload `index.html`, `styles.css`, `app.js` and the `img` folder to the root.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After a minute the site will be at `https://<your-username>.github.io/<repo-name>/`.

## What the demo shows
- **Login**: tap a business. Mohammed chooses **Rentals** (teal) or **Shuttle** (blue), and can switch at the top of any page. Each side has its own pages, income and reports.
- **Home**: which cars are free today, the main buttons and what is coming up. The bell shows what needs attention.
- **Rental history**: search by client, phone, ID, number plate, car, payment or dates to see who had which car and when. Pick one date to see who had a car on that day, for example for a traffic fine. Results can be downloaded for Excel.
- **One record per rental**: payment (cash, EFT or card, deposit and what is still owed), client details with ID copies, Cartrack trips for that period, photos and the signed contract.
- **Bookings**: pick the dates a caller wants and see which cars are free, what they cost and when the others are free again. Send the prices on WhatsApp or book straight away. The planner shows four weeks with one row per car.
- **Changes**: let a client keep a car longer, charge late days on return, and block dates for a service.
- **Contracts**: sent on WhatsApp or signed on the spot, then printed or saved as a PDF.
- **Hand over and return**: photos, fuel, km and payment in one short form. Problems are added when a car comes back.
- **Cars**: photos, km, next service, licence disc, live map, problems and who had the car.
- **Clients**: details, documents and every rental, with a warning for clients to be careful with.
- **Shuttle trips**: pick a route, check the price, choose how it was paid, done.
- **Reports** (in the account menu): income, expenses and profit per month and per car, with a download for Excel.
- Light and dark mode.

## Notes for the demo
- Tap the round initial at the top right for **Reset demo data**, dark mode and sign out.
- Signing links only work in the same browser, because the demo has no server. The real version stores contracts in a database, so the customer can sign on their own phone.
- For dummy customers, WhatsApp opens without a number, so no message goes to a real person.
- The map and tracker use made-up data. The real version would read them from Cartrack.
- Car photos are from Wikimedia Commons and show similar models. Keep the credits in `img/CREDITS.md` and in the app, because the photo licences require them.
