# Comanda

Ordering system for small restaurants: menu, cart, WhatsApp message and a panel for the owner. One system, many shops: the demo shows a chicken restaurant and a burger place, both made up.

**[Open the demo](https://fusionxp.github.io/comanda/)** · **[Open the owner panel](https://fusionxp.github.io/comanda/panel.html)**

![The two demo shops and the kitchen panel](img/preview.png)

## What it does

**Customer**

- Photo menu with one tab per section. All sections are built once, so changing takes one frame and the page does not move.
- Change of shop without loading the page again.
- Sold out products, open and closed state.
- Cart that survives a page reload.
- Delivery or pickup, cash or transfer.
- The order is saved first, then it is sent by WhatsApp with its code.

**Owner**

- Orders as kitchen tickets: new, in the kitchen, ready, finished.
- Edit products and prices, mark something as sold out, open or close the shop.
- Total sold today.

## Demo mode and real mode

| | Demo (this repository) | Real shop |
|---|---|---|
| Where data lives | Only in the visitor's browser | PostgreSQL in Supabase |
| Login | Simulated, it protects nothing | Supabase Auth |
| Who checks prices | The browser | The database |

The public demo has no server on purpose. A panel that anybody can open must not hold data of real people.

## Structure

```
index.html, panel.html    the two pages
css/                      base.css is shared, then one file per page
js/shop.js, js/panel.js   what each page does
js/config.js              settings
js/lib/                   small functions without DOM: cart, prices, messages, validation
js/ui/                    menu, cover and sparks
js/services/              demo-backend.js and supabase-backend.js have the same functions, api.js picks one
supabase/schema.sql       tables, rules and permissions
img/hero, food, story     photos of each shop
supabase/seed.sql         demo menu, made with "npm run seed"
tests/                    run with "npm test"
```

## Security

**Database**

- Tables are in a `private` schema that the public API cannot reach. The site can only call the functions in `schema.sql`. Row Level Security is also on, with no policies, as a second lock.
- The browser sends product ids and quantities, never prices. The database calculates the total.
- Every panel function checks that the user works in that shop, so an owner cannot read or change another shop by changing an id.
- Limit of 8 orders per visitor and 100 per shop every 10 minutes. The IP address is stored only as a salted hash and deleted after a day.
- Each order has a request id, so a double tap does not create two orders.
- Orders are deleted 90 days after they are created (the cleanup runs when the owner opens the panel).

**Browser**

- Strict Content-Security-Policy: no inline code, nothing loaded from other sites, Trusted Types on.
- Customer text is always inserted as text. There is no `innerHTML` in the project and a test checks it.
- The session token is kept only in memory. Reloading the page signs the owner out, and so do 30 minutes without activity.
- Login errors never say if the email exists.
- The panel does not show inside a frame of another site.

**Limits you should know**

- The WhatsApp message can be edited by the customer before sending it. The order in the panel is the one that counts.
- GitHub Pages cannot send HTTP headers, so `frame-ancestors` and HSTS settings are not available. With another hosting, add them there.
- Many people can share one IP address on a mobile network. If good customers see "too many orders", raise the limit in `create_order`.
- The tests use a local PostgreSQL and a small fake of the Supabase web server. Before using it with real customers, repeat the main steps in your own Supabase project.

## Use it for a real shop

1. Create a Supabase project. In **Authentication**, turn **off** new user sign-ups.
2. In the SQL editor run `supabase/schema.sql`. Then add your shop and products (use `seed.sql` as an example).
3. In **Authentication > Users**, add the owner with a long password. Then connect the user to the shop:
   ```sql
   insert into private.staff (user_id, shop_id)
   select id, 'your-shop' from auth.users where email = 'owner@example.com';
   ```
4. Write the project URL and the **publishable** key in `js/config.js`. Never the secret key.
5. Add the same URL to `connect-src` in the Content-Security-Policy of both pages.
6. Add your shop id to `js/boot.js` and its texts to `SHOP_TEXTS` in `js/config.js`. Colors are at the top of `css/shop.css`. Add your cover (`img/hero/your-shop.webp` and `your-shop-phone.webp`), three kitchen photos and a logo (`img/your-shop-mark.svg`).
7. Use photos of your own dishes in `img/food`. The ones in this repository are only examples.
8. Run `npm test`.

Use one Supabase project per client, so a mistake with one client never touches another.

## Development

```bash
npm install
npm start      # http://localhost:8000
npm test
npm run lint
```

## Photos and fonts

Every photo has a free license. Sources and authors are in [`credits.html`](https://fusionxp.github.io/comanda/credits.html), and the MIT texts are in `licenses/`. The photo of the whole chicken is by Evan Swigart (CC BY 2.0) and must keep its credit.

Fonts: Vollkorn, Alfa Slab One, Alegreya Sans and Rubik (SIL Open Font License, see `fonts/LICENSES.txt`).

Made by [Joel Serrano](https://fusionxp.github.io/).
