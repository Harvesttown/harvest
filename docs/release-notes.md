# Release notes: week 2

The roaster app is ready for roasters to try: from logging in to reserving bags, following them from Colombia to the warehouse, and asking for bags to be sent. The admin site can now handle everything roasters ask for in the app.

Not yet on a staging server: it runs on a development machine for now (see "Not in this release").

## For roasters (the app, on iPhone, Android and the web)

- **Log in** with the email and password from your invitation. The app remembers you on your phone.
- **Lots:** every lot on offer, with its farm, altitude, SCA score, where it is (In Colombia, On the water, In AU store) and how many bags are left. Search by region, variety, process or farm, and filter by where the coffee is.
- **Lot page:** tasting notes, the journey from farm to the Adelaide warehouse with dates, and the price.
  - Choose a **fixed price** (A$/kg, locked today) or **C + differential** (fixed later).
  - Pick the number of bags. Some lots have a minimum order; when fewer bags are left than the minimum, they go together.
  - **Reserve**: the bags are held for you (48 hours, or your business's own hold length) while we confirm your contract. You can see the time left and cancel while it's held.
  - If someone reserves the bags just before you, the app says so and shows what's left.
  - **Request sample**, with an optional note.
- **My coffee:** totals for on hold, in transit, in store and delivered, plus a card for each hold and contract.
  - **Fix price:** contracts on C + differential remind you to fix the price; tap Fix to ask us.
  - **Release bags:** for coffee in the warehouse with a fixed price, ask for bags by pickup or delivery on a weekday that suits you. We confirm the day and mark them delivered once sent.
- **Account:** your business, your login, a choice of two colour themes (Harvest or Midnight), and log out.
- Works with large text sizes and screen readers.

## For the Harvesttown team (admin site)

- **Requests** (new): set the A$/kg on contracts waiting for a price fix, mark releases dispatched (or cancel them), and mark samples sent.
- **Holds:** confirm a hold to make it a contract, or cancel it.
- **Lots:** new **Minimum order (bags)** field.
- The header shows how many holds and requests are waiting.

## Not in this release

- No staging server yet: the hosted database and web addresses are still to be set up, so it hasn't been tried on a real phone against staging.
- Roasters can't cancel a release request in the app yet (the team can, in the admin site).
- No notifications or reminders: the app shows hold countdowns, but doesn't send push or email reminders (planned with notifications).
- The Documents tab is a placeholder; documents and farm photos come in week 3.
- Still to decide: who carries the exchange-rate risk on C + differential contracts until the price is fixed.
