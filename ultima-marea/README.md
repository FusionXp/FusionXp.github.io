# Última Marea, page of the game

Static page with no build step. The game itself is in [FusionXp/ultima-marea](https://github.com/FusionXp/ultima-marea).

```
index.html          Texts in Spanish, with the English ones in data-en
css/styles.css      Styles
js/main.js          Videos and the journal that the tide erases
img/mask.webp       Torn paper edge of the scenes, used as a mask for the screenshots
video/              Scenes of the game, without sound (the effects can't be shared outside the game)
fonts/              Barlow, IM Fell Double Pica and Kalam (SIL Open Font License)
```

- The languages come from `/js/language.js`, shared with the rest of the site, so test it from the root of the portfolio: `python3 -m http.server`.
- The download button opens the latest release on GitHub. Nothing has to change here when there is a new version.
- The Content Security Policy only allows files of this site.
