# FusionXp portfolio

Personal portfolio of Joel Serrano: games, apps and services. Static site (HTML, CSS and JavaScript), no backend, published with GitHub Pages at https://fusionxp.github.io/.

The page content is in Spanish, English and Japanese (the devlog is in Spanish and English). The code, file names and documentation are written in English.

## Structure

```
index.html          Main page
404.html            Page shown for any address that does not exist
devlog/index.html   Development log
css/styles.css      Styles of the main page (colors and fonts are CSS variables)
css/devlog.css      Styles of the devlog
css/404.css         Styles of the 404 page
css/game.css        Styles of the mini-game
js/boot.js          Adds the "js" class to <html> before the first paint
js/language.js      Language buttons, shared by all the pages
js/main.js          Behavior of the main page
js/devlog.js        Project filter of the devlog
js/game/            Sakura Ronin, the mini-game of the main page and the 404 page
img/                Images (covers of the project cards are SVG, JPG or PNG; cover-*-phone.jpg is for small screens)
comanda/            Comanda, ordering system (its own README, tests and database)
agenda/             Agenda, appointment booking (its own README, tests and database)
ultima-marea/       Page of the game Última Marea (Spanish and English, uses /js/language.js)
```

## Projects

Each project is a flip card in the `#projects` section of `index.html`: a front (cover and title) and a back (text, tags and one link). To add a project:

1. Put the cover in `img/` and add a `.cover-<name>` rule in `css/styles.css`.
2. Copy one `.card` block, change its text (Spanish in the HTML, English in `data-en`, Japanese in `data-ja`) and its link.
3. Update the project counter (`data-end` of the first `.counter`).
4. Add a devlog entry with the same `data-project` value used by its filter button.

Current projects: Tradición Gourmet, Backrooms, Kotoba no Mura, Última Marea, Comanda and Agenda.

## Mini-game

Sakura Ronin is a small runner: jump over the lanterns, slash the rest, and slash petals in a row to raise the combo. It is plain JavaScript modules, with no libraries, images or sound files.

```
js/game/start.js     Puts the game in the #ronin-game element
js/game/game.js      Buttons, keys, touch, pause, score, record and the main loop
js/game/world.js     Rules only: movement, obstacles, hits and points (no drawing, no page)
js/game/painter.js   Draws the world, the particles and the effects
js/game/sprites.js   Pixel art written as text
js/game/scenery.js   Backgrounds: sunset, night and dawn
js/game/sound.js     Music and effects made with Web Audio
js/game/texts.js     Texts in Spanish, English and Japanese, and the ranks
```

- **Controls:** `Space`, `↑` or `W` jump (twice for a double jump), `X`, `J`, `→` or click slash, `P` or `Escape` pause. On a touch screen the left half jumps and the right half slashes.
- The keys are used only while a game is running, so they never block the page. The game pauses alone when it leaves the screen or the window loses focus.
- The record (`ronin-record`) and the sound choice (`ronin-sound`) are kept in `localStorage`. Nothing is sent anywhere.
- With reduced motion there is no screen shake and the start screen does not move.
- To change the difficulty, edit the constants at the top of `world.js`.

## Routes

Each section of the main page has an English address:

| Section    | Address     |
|------------|-------------|
| Top        | `#home`     |
| Story      | `#story`    |
| Skills     | `#skills`   |
| Projects   | `#projects` |
| Mini-game  | `#play`     |
| Services   | `#services` |
| Journey    | `#journey`  |
| Dreams     | `#dreams`   |
| Contact    | `#contact`  |

How routes are protected (`js/main.js`):

- Only the addresses in the table are valid. Any other one (`#anything`) is removed from the URL, the page goes back to the top and a short message is shown.
- Old Spanish addresses (`#suenos`, `#contacto`, ...) are translated to the new ones, so old shared links keep working.
- Paths that do not exist (`/anything`) are answered by `404.html`, which also has the mini-game.
- Only two query values are accepted: `?sent=yes`, sent back by the contact form service, and `?lang=es`, `?lang=en` or `?lang=ja`. Any other value is ignored.

## Security

GitHub Pages cannot send HTTP headers, so the policy is set with a `<meta>` tag in each page.

- **Content Security Policy:** scripts only from this site, styles only from this site and Google Fonts, forms only to this site and `formsubmit.co`, no plugins and no frames. There are no inline scripts, no inline event handlers (`onclick`) and no inline styles in the HTML.
- **External links** that open in a new tab use `rel="noopener noreferrer"`.
- **Referrer policy:** `strict-origin-when-cross-origin`.
- **Form:** every field has `maxlength`, a hidden honeypot field catches simple bots, and the server of the form service does the real validation. The form is not a login and stores nothing on this site.
- **No secrets** in the code. The email address is public on purpose.
- `innerHTML` is used only to swap the Spanish, English and Japanese texts written in the HTML itself (`data-en`, `data-ja`). Never put visitor text in those attributes.

## Behavior notes

- **Languages:** the first language is the one in the link (`?lang=en`), then the last choice (saved in `localStorage`), then the language of the browser. Visitors with any other language see English. A text without translation stays in Spanish.
- **Translated attributes:** `placeholder`, `aria-label` and `alt` use `data-en-ph`, `data-en-label` and `data-en-alt` (and the same with `ja`).
- **Contact form draft:** what the visitor types is kept in `sessionStorage` until the message is sent, so a page reload does not erase it.
- **Menu:** the link of the section on screen is underlined (`aria-current`).
- **Accessibility:** keyboard focus is visible, the quote window traps focus and closes with `Escape`, icons have text labels, and animations stop when the visitor asks the system for reduced motion.
- **Without JavaScript** all the content is visible, only the animations are missing.

## How to run it locally

No build step. Serve the folder with any static server, for example:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## How to publish

Upload the files to the `main` branch of the `fusionxp.github.io` repository. GitHub Pages publishes the change in about a minute.

## Conventions

- Code, comments, file names and documentation in English.
- Visible texts in Spanish, with English in `data-en` and Japanese in `data-ja`.
- Colors and the pixel font live in the `:root` block at the top of each CSS file.
- Constants (timings, thresholds, route names) are at the top of `js/main.js`.
