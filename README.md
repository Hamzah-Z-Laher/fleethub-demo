# FleetHub: fleet, rental & contract manager (proof of concept)

A clickable demo for two vehicle businesses: one runs a shuttle and rental cars, the other runs rentals only.
It is plain HTML, CSS and JavaScript, with no build step and no backend. All data is dummy data saved in the browser (localStorage).

## Host on GitHub Pages
1. Create a new repository and upload `index.html`, `styles.css`, `app.js` and the `img` folder to the root.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, then click Save.
3. After a minute the site will be at `https://<your-username>.github.io/<repo-name>/`.

## What the demo shows
- **Login**: tap a business. Mohammed chooses **Rentals** (teal) or **Shuttle** (blue), and can switch at the top of any page. Each side has its own pages, income and reports.
- **Home**: the main buttons, what is coming up, and what needs attention.
- **Bookings**: each booking has one page with four steps: booked, signed, handed over, returned. It always shows the next thing to do.
- **Calendar**: a month view that shows how many cars go out and come back each day. Tap a day to see the details and free cars, or to book for that day. The shuttle side shows trips per day.
- **Contracts**: sent on WhatsApp or signed on the spot, then printed or saved as a PDF.
- **Hand over and return**: photos, fuel and km in one short form. Problems are added when a car comes back.
- **Cars**: photos, km, next service, licence disc, live map and problems.
- **Customers**: search by name, phone, ID number or number plate, with a warning for customers to be careful with.
- **Shuttle trips**: pick a route, check the price, done. Unpaid trips can be marked as paid.
- **Reports**: income, expenses and profit per month and per car, with a download for Excel.
- Light and dark mode.

## Notes for the demo
- Tap the round initial at the top right for **Reset demo data**, dark mode and sign out.
- Signing links only work in the same browser, because the demo has no server. The real version stores contracts in a database, so the customer can sign on their own phone.
- For dummy customers, WhatsApp opens without a number, so no message goes to a real person.
- The map and tracker use made-up data. The real version would read them from Cartrack.
- Car photos are from Wikimedia Commons and show similar models. Keep the credits in `img/CREDITS.md` and in the app, because the photo licences require them.
