# Agenda

Appointment booking for a psychologist: public calendar, a private code to see or cancel the appointment, and a panel with login. The psychologist and the patients of the demo are made up.

**[Open the demo](https://fusionxp.github.io/agenda/)** · **[Open the private panel](https://fusionxp.github.io/agenda/panel.html)**

![Calendar, booking and private panel](img/preview.png)

## What it does

**Patient**

- Knows the practice first: services with prices, how the first session works and frequent questions.
- Picks a service on its card and the booking form already has it chosen.
- Sees free and taken hours for the next three weeks, always in Ecuador time.
- Books with name and phone. The reason for the visit is never asked.
- Can try a one minute breathing exercise. It respects the "reduce motion" setting.
- Gets a code to see or cancel the appointment, and a calendar file whose title is only "Cita".

**Psychologist**

- Week and day view, confirm or cancel, mark attended or missed.
- Block hours, hide patient names on the screen, delete the data of a patient.
- Activity list, to notice an access that was not hers.

Try the button "otra persona reserva esta hora antes que yo" in the demo: it shows what happens when two people want the same hour.

## Demo mode and real mode

| | Demo (this repository) | Real use |
|---|---|---|
| Where data lives | Only in the visitor's browser | PostgreSQL in Supabase |
| Login | Simulated, it protects nothing | Supabase Auth |
| Who stops double bookings | The browser | A unique index in the database |

The public demo has no server on purpose. A panel that anybody can open must not hold data of real patients.

## Structure

```
index.html, panel.html    the two pages
css/                      base.css is shared, then one file per page
js/site.js, js/panel.js   what each page does
js/config.js              settings, and the photo and text of each service
js/lib/                   small functions without DOM: dates, validation, calendar file
js/ui/                    service cards, menu and breathing exercise
js/services/              demo-backend.js and supabase-backend.js have the same functions, api.js picks one
supabase/schema.sql       tables, rules and permissions
supabase/seed.sql         example services and working hours
tests/                    run with "npm test"
```

## Security and privacy

**Database**

- Tables are in a `private` schema that the public API cannot reach. The site can only call the functions in `schema.sql`. Row Level Security is also on, with no policies, as a second lock.
- The public calendar only says if an hour is free. It does not say if it is booked or blocked, or by whom.
- A unique index makes two active appointments at the same hour impossible, even if both arrive in the same second.
- Codes are random (48 bits). After 10 attempts in 15 minutes the visitor must wait. A wrong code answers "nothing found" instead of an error, because an error would undo the count of attempts.
- The answer to a code has no name and no phone.
- Limit of 5 bookings per visitor each day. The IP address is stored only as a salted hash and deleted after two days.
- Every panel function checks that the user is in `private.staff`. An account is not enough.
- Finished appointments are deleted after 180 days and cancelled ones after 30 (the cleanup runs when the panel is opened).

**Browser**

- Strict Content-Security-Policy: no inline code, nothing loaded from other sites, Trusted Types on. No analytics.
- `no-referrer`: other sites do not learn that the visitor came from a psychology page.
- Patient text is always inserted as text. There is no `innerHTML` in the project and a test checks it.
- The session token is kept only in memory. Reloading signs out, and so do 15 minutes without activity.

**Limits you should know**

- This is an agenda, not a clinical record. Do not add notes about therapy to it.
- Health data has special protection in the law of Ecuador (LOPDP). Before using it with real patients, a professional should review the privacy notice and where the data is stored.
- GitHub Pages cannot send HTTP headers such as `frame-ancestors`. With another hosting, add them there.
- The tests use a local PostgreSQL and a small fake of the Supabase web server. Before using it with real patients, repeat the main steps in your own Supabase project.

## Use it for real

1. Create a Supabase project. In **Authentication**, turn **off** new user sign-ups and turn on two-step verification for your Supabase account.
2. In the SQL editor run `supabase/schema.sql` and then `supabase/seed.sql` with the real services and hours.
3. In **Authentication > Users**, add the psychologist with a long password. Then give her access:
   ```sql
   insert into private.staff (user_id)
   select id from auth.users where email = 'name@example.com';
   ```
4. Write the project URL and the **publishable** key in `js/config.js`. Never the secret key.
5. Add the same URL to `connect-src` in the Content-Security-Policy of both pages.
6. Change the name, texts and photos in `index.html`, and the services in `SERVICE_DETAILS` (`js/config.js`). Use a real portrait of the professional and photos of the real office. Do not publish testimonials of patients.
7. Run `npm test`.

## Development

```bash
npm install
npm start      # http://localhost:8000
npm test
npm run lint
```

## Photos and fonts

The photos are examples in the public domain (CC0). Sources are in [`credits.html`](https://fusionxp.github.io/agenda/credits.html). No photo shows a person as if she were the psychologist.

Fonts: Cormorant Garamond, Hanken Grotesk and Mrs Saint Delafield (SIL Open Font License, see `fonts/LICENSES.txt`).

Made by [Joel Serrano](https://fusionxp.github.io/).
