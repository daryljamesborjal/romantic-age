## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Redesign rules
1. Read REDESIGN_MAP.md before every task. Never edit or import a file you have not opened and confirmed exists.
2. Never change, shorten, or rewrite the academic text content (summaries, analysis, sources). You may split existing text into smaller pieces, and you may add short UI labels (max 5 words) derived from the existing text.
3. Prefer improving existing files over creating duplicates. You MAY modify existing components, pages, and styles. Before editing a file that is shared (layouts, global CSS, header, footer, music player, Reduce Motion toggle), check in REDESIGN_MAP.md which pages use it, and make sure the change does not alter or break those other pages. Scope work-page styling under [data-work] or rd- prefixed classes so it cannot leak into The Age, Arcade, About, or the landing page. Create new files only for genuinely new features, using the rd- prefix and src/components/redesign/ or src/styles/redesign/.
4. One shared component per section, used by all three work pages. Per-work look comes from the existing theme classes on <main> (.daffodils-theme, .annabel-lee-theme, .cask-theme) and the shared --work-* tokens in global.css. Do not add a separate data-work attribute. Every new style must work in both data-theme="light" and data-theme="dark".
5. No boxed/carded sections. Sections sit directly on the page background. Thin rules, frames, and layered images are fine; rounded grey panels are not.
6. Every animation must be disabled when the user prefers reduced motion OR the site's Reduce Motion toggle is on.
7. Mobile-first: every section must look intentional at 360px width. No horizontal page scroll. No visible scrollbars inside sections.
8. Accessibility: interactive things are <button> or <a>, keyboard-usable, visible focus ring, aria-expanded/aria-pressed where relevant, images have alt text, body text contrast at least 4.5:1.
9. No new frameworks or heavy libraries. Plain CSS + vanilla JS (small inline <script> in components is fine). No three.js.
10. After each task run `npm run build` and fix any errors before finishing. Report which files you created/changed.
11. Never modify the Arcade games, the background music player, or the landing page library unless the task explicitly names them.
12. Across full page navigation, the background music must keep its on/off state and resume near its previous position. While playing, save `howl.seek()` and a timestamp to `sessionStorage` every second and on `pagehide`/`visibilitychange`; when enabled on load, account for elapsed time modulo track duration, seek before playing, and fade volume from 0 to 0.2 over about 600 ms. Keep the autoplay retry on the first pointer or keyboard gesture. Verify this by navigating between pages with music enabled.
13. After each task, open every page listed in REDESIGN_MAP.md (landing, The Age, the three works, Arcade, each existing game, About) in the dev server and confirm they still load with no console errors. List any page you could not verify.
