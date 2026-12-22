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
js/boot.js          Adds the "js" class to <html> before the first paint
js/language.js      Language buttons, shared by the main page and the devlog
js/main.js          Behavior of the main page
js/devlog.js        Project filter of the devlog
img/                Images (covers of the project cards are SVG, JPG or PNG; cover-*-phone.jpg is for small screens)
comanda/            Comanda, ordering system (its own README, tests and database)
agenda/             Agenda, appointment booking (its own README, tests and database)
```

## Projects

Each project is a flip card in the `#projects` section of `index.html`: a front (cover and title) and a back (text, tags and one link). To add a project:

1. Put the cover in `img/` and add a `.cover-<name>` rule in `css/styles.css`.
2. Copy one `.card` block, change its text (Spanish in the HTML, English in `data-en`, Japanese in `data-ja`) and its link.
3. Update the project counter (`data-end` of the first `.counter`).
4. Add a devlog entry with the same `data-project` value used by its filter button.

Current projects: Tradición Gourmet, Backrooms, Kotoba no Mura, Última Marea (an unfinished prototype, linked to its GitHub repository because it has no web page), Comanda and Agenda.

## Routes

Each section of the main page has an English address:

| Section    | Address     |
|------------|-------------|
| Top        | `#home`     |
| Story      | `#story`    |
| Skills     | `#skills`   |
| Projects   | `#projects` |
| Services   | `#services` |
| Journey    | `#journey`  |
| Dreams     | `#dreams`   |
| Contact    | `#contact`  |

How routes are protected (`js/main.js`):

- Only the addresses in the table are valid. Any other one (`#anything`) is removed from the URL, the page goes back to the top and a short message is shown.
- Old Spanish addresses (`#suenos`, `#contacto`, ...) are translated to the new ones, so old shared links keep working.
- Paths that do not exist (`/anything`) are answered by `404.html`.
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
