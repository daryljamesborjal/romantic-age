# Work Pages Architecture Map

This map describes the existing Astro architecture for the three shared literary work pages. It is a read-only guide for future redesign tasks.

## Relevant file tree

```text
src/
├── pages/
│   ├── daffodils.astro                 # /daffodils route; Wordsworth poem page
│   ├── annabel-lee.astro               # /annabel-lee route; Poe poem page
│   └── cask-of-amontillado.astro       # /cask-of-amontillado route; Poe story page
├── layouts/
│   ├── BaseLayout.astro                # HTML shell, global CSS, site nav, theme and motion preferences
│   ├── PoemLayout.astro                # Wraps a work route with BaseLayout and its theme class
│   └── WorkLayout.astro                # Shared reader, image strip, author section and data-driven study sections
├── components/
│   ├── content/
│   │   ├── ScrollReader.astro          # Renders the poem stanzas or story paragraphs
│   │   ├── ContentBody.astro            # Renders paragraph, list and reference blocks
│   │   └── ContentSection.astro         # Generic native details/summary disclosure; not used by WorkLayout
│   └── shared/
│       ├── SectionChips.astro           # Sticky in-page section links, active state and smooth navigation
│       ├── NextWork.astro               # “Continue to …” link block
│       └── ThemeToggle.astro             # Reusable appearance/music switch markup
├── data/
│   ├── works.js                         # Ordered book catalog used to calculate the next work
│   └── works/
│       ├── daffodils.js                 # Wordsworth work text, section data and metadata
│       ├── annabel-lee.js               # Poe work text, section data and metadata
│       └── cask-of-amontillado.js       # Poe story text, section data and metadata
├── scripts/
│   └── work-hero-animations.ts          # Shared work-hero animation setup
└── styles/
    ├── global.css                       # Theme tokens, work-page styles and global motion rules
    └── scroll-reader.css                # Reading panel and poem/story typography

public/
└── images/
    ├── content/                         # Author portraits used by the Author section
    └── paintings/                       # Hero paintings and three gallery paintings per work
```

## Route and component flow

Each route imports one work object from `src/data/works/`, wraps its themed hero and `<WorkLayout work={work} />` in `PoemLayout`, and invokes `work-hero-animations.ts` for the hero. `PoemLayout` passes its `themeClass` to `BaseLayout` as the main element's class. `BaseLayout` imports `global.css`.

`WorkLayout.astro` is shared across all three routes. It renders the text with `ScrollReader`, then a three-image `work-gallery-strip`, then an article containing the Author section and a loop over the remaining work sections. The Author section is currently inline markup in `WorkLayout.astro`; there is no standalone `AuthorSection.astro` component in the repository. The old generic `ContentSection.astro` exists, but the work layout does not use it.

The section loop is data-driven rather than one component per section. It uses specialized markup for Context (`work-glance`), Summary (`summaryItems`), Themes, Symbols and Conventions. Other sections, including Analysis and Today/Resonance, use `ContentBody.astro`. References are handled separately so the conclusion and expandable source list can be rendered.

## Where the content lives and its data shape

Academic content is in JavaScript data objects under `src/data/works/`, not in frontmatter or Markdown. Each work object has metadata (`id`, `title`, `author`, `year`, `tagline`, `label`, `textTitle`), `text`, `sections`, `authorTimeline` and `contextGlance`.

- `text` is the literary text. For *Daffodils* and *Annabel Lee*, it is an array of stanza arrays; each stanza contains its original lines. For *The Cask of Amontillado*, it is a story paragraph array.
- `sections` is an ordered array of section objects. Common fields include `id`, `heading`, `preview`, `body` and `chipLabel`. `body` contains typed blocks such as `{ type: "paragraph", text }`, `{ type: "list", items, ordered }`, or `{ type: "references", items }`.
- Specialized section data includes `summaryItems` on Summary, `conventionItems` and optional `dramaNote` on Conventions, and source blocks on References.
- `authorTimeline` is an array of `{ year, text }` entries. `contextGlance` is an array of `{ label, value }` entries.

Example from `src/data/works/daffodils.js` (the source text is retained verbatim):

```js
{
  id: "context",
  heading: "Time, Era, and Societal Context",
  preview: "English Romanticism reacted against formal, ornate poetic diction and favored natural, accessible speech.",
  body: [{
    type: "list",
    items: [{
      label: "Literary movement",
      text: "English Romanticism, which reacted against the formal, ornate poetic diction of the 18th century. In the preface to *Lyrical Ballads*, Wordsworth argued poetry should use \"the real language of men\" — natural, accessible speech rather than performed elegance."
    }],
    ordered: false
  }],
  chipLabel: "Context"
}
```

## Section order and IDs

All three `sections` arrays currently use this order and these IDs:

1. `author` — Author
2. `context` — Time, Era, and Societal Context
3. `summary` — Summary (Characters, Setting, Plot)
4. `analysis` — Analysis (Salient Points)
5. `themes` — Major Themes and Motifs
6. `symbols` — Major Symbols
7. `conventions` — Important Conventions
8. `resonance` — How the Text Resonates Today
9. `references` — References and Conclusion

The literary text is not a `sections` entry. `WorkLayout` exposes it as the `text` anchor, with chip text `Poem` for stanza-array works and `Story` for the Cask. The navigation label for `resonance` is `Today`; the navigation label for `references` is `Sources`. Thus “poem”, “today” and “sources” are presentation labels/anchors rather than section IDs in the data.

## Image strip and portraits

`WorkLayout.astro` derives an artwork prefix from the work ID and renders `/images/paintings/{prefix}-art-1.jpg`, `-art-2.jpg`, and `-art-3.jpg` in `.work-gallery-strip`. `global.css` frames the images and turns the strip into a horizontal snap scroller on narrow screens. The hero artwork is also selected by work-specific classes in `global.css`.

The Author section chooses `/images/content/wordsworth.jpg` for Daffodils and `/images/content/poe.jpg` for both Poe works. Its biography is taken from the `author` section's paragraph block; the last name is derived from `work.author` unless explicitly supplied on a work object. There is no separately imported AuthorSection component.

## Theme tokens and work-specific color

`BaseLayout.astro` applies `data-theme="light"` or `data-theme="dark"` to the root `<html>`. It restores `romantic-age-theme` from `localStorage`; if there is no stored choice, it uses `prefers-color-scheme`. `ThemeToggle.astro` supplies the switch input, while BaseLayout handles persistence and updates the root attribute.

`global.css` defines shared tokens on `:root` and `:root[data-theme="light"|"dark"]`, including `--bg-color`, `--text-color`, `--card-bg`, `--border-color` and `--color-accent`. Work routes add their own class to `<main>`:

- `.annabel-lee-theme` defines the midnight blue/pale silver palette using `--al-*` tokens and work text/accent/border/focus values.
- `.cask-theme` defines the dark wine/catacomb palette using `--cask-*` tokens, including gold accents.
- `.daffodils-theme` defines the countryside palette using `--daff-*` tokens, including green text/accent values.

Light and dark overrides for work themes also live in `global.css`. `.work-content` maps each theme's tokens to shared `--work-*` variables, allowing the shared sections to inherit per-work color without duplicated markup.

## Fonts

There are no `@font-face`, Google Fonts imports, or font downloads in the shared work layout. `global.css` uses Georgia with Times New Roman/serif fallbacks as the root reading face. Small labels and interface controls use the system UI stack. `scroll-reader.css` also declares Georgia/Times/serif for reading text.

## Reduce Motion

The footer's `#motion-toggle` button is managed by `BaseLayout.astro`. The setting is persisted under `romantic-age-reduce-motion`; without an explicit saved choice, the site follows `prefers-reduced-motion`. Enabling it adds `reduce-motion-active` to the root `<html>`, updates `aria-pressed`, and dispatches `motion-preference-change`. `global.css` has both `@media (prefers-reduced-motion: reduce)` rules and `html.reduce-motion-active` overrides. Scripts such as `WorkLayout` also check the media query and root class before starting scroll animations.

## Section navigation

`SectionChips.astro` receives an `items` array created in `WorkLayout.astro`: the text link first, followed by one link per section. It filters invalid entries, uses each section ID as the anchor, scrolls to headings, updates `aria-current` from scroll position, and keeps the active link in view. Smooth scrolling is disabled when either the OS preference or `reduce-motion-active` requests reduced motion. Its CSS and sticky offset are in `global.css`.

## Next work navigation

`src/data/works.js` is the ordered catalog used by `WorkLayout.astro`. The shared layout finds the current work by ID and chooses `(catalogIndex + 1) % works.length`, so the order cycles Annabel Lee → The Cask of Amontillado → Daffodils → Annabel Lee. It passes the next work's title and `href` to `NextWork.astro`; the page-specific theme variant is also passed for the accent styling.

## Risks and redesign considerations

- Academic source text, poem line breaks, and story paragraph boundaries live in data and should not be paraphrased during presentation changes.
- `sections` mixes common block content with special fields (`summaryItems`, convention data and references). A redesign must preserve all special cases or their academic content can silently disappear.
- `ContentBody` converts a small inline Markdown subset (`**bold**`, `*italic*`) to HTML after escaping the source text. Any replacement renderer should retain escaping and formatting behavior.
- The current Author section is inline in `WorkLayout`, despite the expectation of a recent `AuthorSection` component. Verify the repository before assuming such a component exists.
- SectionChips requires stable IDs, especially the special `text` anchor, `resonance`/Today mapping and `references`/Sources mapping.
- Work-specific palettes are attached to page-level theme classes and then adapted to `--work-*`; new redesign styles need to preserve those shared tokens in both color themes.
- Reduced motion is a combined system preference and saved site preference. Animations must respect both the media query and `html.reduce-motion-active`.
- The gallery and horizontal timeline intentionally scroll within their own regions on small screens; redesigns should avoid creating page-level horizontal overflow or hiding access to content.

## Other pages and their dependencies

All routes use the same serif and interface font stacks; the repository does not load hosted or bundled font files. Reading and display copy uses `Georgia, "Times New Roman", serif` (or Georgia with a serif fallback). Controls, labels and utility text use the system UI stack. `BaseLayout.astro` imports `src/styles/global.css` and supplies the shared header, navigation drawer, footer, theme and motion controls. The pages below add their own scoped Astro styles and components as noted.

| Page | Route and layout | Page-specific styles/components | Fonts |
| --- | --- | --- | --- |
| Landing / library | `src/pages/index.astro` at `/`, directly in `BaseLayout.astro` | Inline page styles; `Room.astro`, `Book3D.astro`; global `src/styles/global.css` | Georgia/Times serif and system UI |
| The Age | `src/pages/romantic-age.astro` at `/romantic-age`, directly in `BaseLayout.astro` | Inline page styles; `SectionChips.astro`; global `src/styles/global.css`; content from `src/data/romantic-age.js` | Georgia/Times serif and system UI |
| Annabel Lee | `/annabel-lee` via `PoemLayout.astro` -> `BaseLayout.astro` -> `WorkLayout.astro` | Shared `src/styles/global.css`; `ScrollReader.astro` imports `src/styles/scroll-reader.css`; WorkLayout and route styles; work data in `src/data/works/annabel-lee.js` | Georgia/Times serif and system UI |
| The Cask of Amontillado | `/cask-of-amontillado` via `PoemLayout.astro` -> `BaseLayout.astro` -> `WorkLayout.astro` | Same shared work styles and components; work data in `src/data/works/cask-of-amontillado.js` | Georgia/Times serif and system UI |
| I Wandered Lonely as a Cloud | `/daffodils` via `PoemLayout.astro` -> `BaseLayout.astro` -> `WorkLayout.astro` | Same shared work styles and components; work data in `src/data/works/daffodils.js` | Georgia/Times serif and system UI |
| Arcade | `src/pages/arcade.astro` at `/arcade`, directly in `BaseLayout.astro` | Inline page styles and modal logic; game components have their own scoped styles; shared `src/styles/global.css`; background `/images/scenes/arcade-bg.jpg` | Georgia/Times serif and system UI |
| About | `src/pages/about.astro` at `/about`, directly in `BaseLayout.astro` | Inline page styles; shared `src/styles/global.css` | Georgia/Times serif and system UI |

The landing page's 3D book shelf uses ordinary anchors/navigation handled by `src/components/landing/Book3D.astro` and `src/pages/index.astro`. It currently navigates with `window.location.href` after its arrival transition. The site's header links are normal anchors. There is no `ClientRouter`, Astro View Transitions component, or `transition:persist` in the repository.

## Arcade and games

`src/pages/arcade.astro` is a four-card selection page. The cards are The Descent, Thematic Match-3, Literary Word Search, and Poetry in Bloom. Match-3 and Poetry in Bloom are locked as coming soon. The two active games mount into a dialog modal from `<template>` contents on the Arcade page:

- **The Descent** is implemented in `src/components/content/TheDescentGame.astro` with Phaser. It is currently playable, mounted by the `descent` template and `descent:mount` event; treat it as the game slated for a future rework.
- **Literary Word Search** is implemented in `src/components/content/WordSearchGame.astro`. It is the finished grid game: it generates a randomized 15x15 word search, supports pointer/touch selection, and has a victory/restart state. Arcade mounts it through a template and `word-search:mount` event after the modal has measurable dimensions.

Neither game has a standalone route or layout. They inherit Arcade's `BaseLayout` shell and `src/styles/global.css`; each component owns its game-specific scoped styles and scripts. Arcade's styles and modal controller are inline in `src/pages/arcade.astro`. Both game UIs use Georgia/serif for literary text and system UI for controls/labels. The Descent runtime imports Phaser; Word Search uses GSAP for optional effects. The game markup is removed when the modal closes, and each game has mount/unmount events to initialize and clean up its runtime.

## Background music player and persistence

The player is part of `src/layouts/BaseLayout.astro`, so it is included on the landing page, The Age, all three work pages through `PoemLayout`, Arcade, and About. `src/components/shared/ThemeToggle.astro` provides the checkbox switch markup; BaseLayout renders it in the Codex drawer as `#music-toggle`. The audio source is `/audio/theme.mp3`.

BaseLayout imports `Howl` from `howler` and creates a looping, preloaded Howl at volume `0.2`. On toggle change, its handler writes the on/off preference to `localStorage` under `romantic-age-background-music`, then calls `play()` or `pause()`. On page initialization, it restores the checkbox from that key and attempts to resume if enabled; it also retries playback on the first pointer or keyboard gesture to accommodate browser autoplay restrictions.

The saved preference persists across full page navigation through `localStorage`. The audio instance itself is **not** persisted: there is no Astro client router, view-transition setup, or persisted layout in this repo, so a normal anchor or `window.location.href` navigation loads a new document, tears down the current Howl and creates another. Therefore the on/off choice is restored, but uninterrupted playback across navigation is not guaranteed. This is a known architectural risk relative to the continuity requirement in Redesign rule 12; verify playback behavior after any navigation/layout/link changes rather than assuming the localStorage preference keeps the current audio stream alive.

The music toggle's appearance is styled in `ThemeToggle.astro` and shared drawer styling in `src/styles/global.css`; BaseLayout owns the audio logic. Its display font uses the site's existing system UI stack; the player adds no fonts.

## Shared dependency checklist for future redesigns

- `BaseLayout.astro` and `global.css` are shared by every route above. Changes to its header, footer, music, theme or motion logic can affect all pages.
- `PoemLayout.astro`, `WorkLayout.astro`, `ScrollReader.astro`, and `scroll-reader.css` are shared by all three literary works only.
- Arcade games are mounted only on `/arcade`; they do not use a separate layout. Avoid changing them unless a task explicitly names Arcade or a game.
- The landing library is isolated to `/` plus its `Room` and `Book3D` components, though it shares BaseLayout and global CSS.
- The Age and About use BaseLayout/global CSS but keep most page styles inline in their route files.
- There are no external font imports or `@font-face` declarations to preserve.

## References and credits page

The `/references` route is implemented in `src/pages/references.astro` and uses the shared `BaseLayout` plus page-scoped `src/styles/redesign/references.css`. It presents the Romantic Age bibliography, the references extracted from each work's own data file, and image credits from `src/data/age-credits.js`. Work sources are read from the `references` blocks in `src/data/works/annabel-lee.js`, `src/data/works/cask-of-amontillado.js`, and `src/data/works/daffodils.js`; these source entries may be adjusted later. The Age page's Catalogue wall links to `/references` and no longer lists bibliography or image credits inline.

## THE AGE PAGE

The /romantic-age route is in src/pages/romantic-age.astro, rendered directly by BaseLayout.astro. The page imports SectionChips.astro and content from src/data/romantic-age.js. Its main element carries romantic-age-shell age-page; page styles live in src/styles/redesign/age.css and are rooted under .age-page. The hero background is /images/scenes/age-hero.jpg.

### Section order and data mapping

1. at-a-glance ? romanticAge.atAGlance (label, value).
2. overview ? romanticAge.overview paragraphs.
3. timeline ? romanticAge.timeline entries (year, title, text; optional image, focus).
4. ideas ? romanticAge.coreIdeas (term, icon, summary, text; optional image, focus).
5. britain-america ? romanticAge.britishVsAmerican.british, .american, and .shared.
6. voices ? romanticAge.keyVoices (name, initials, years, country, text; optional portrait, focus).
7. why-it-matters ? romanticAge.whyItMatters paragraphs.
8. sources ? romanticAge.references.

The hero title, kicker, subtitle and read-time label are page markup; the subtitle and read-time value come from romanticAge.subtitle and romanticAge.readTime. Section chips link to overview, timeline, ideas, britain-america, voices, why-it-matters, and sources.

Gallery frames for artworks in the Ideas room use `Frame`'s `natural` sizing so the full artwork remains visible at its source ratio. Only portraits of people use fixed ratios with `focus`.

### Page scripts and style tokens

The page script contains: (1) IntersectionObserver reveal and reduced-motion handling for section reveals; (2) responsive timeline selection, showing an inline event detail on phones and a shared detail panel on wider screens; (3) expandable core-idea accordion; (4) keyboard-operable Britain/America tabs on phones, with both panels shown as regions on wider screens; and (5) the native sources <details> toggle, which updates its summary label and aria-expanded. SectionChips.astro separately owns the section navigation and scroll spy.

The page stylesheet defines --age-paper, --age-ink, --age-muted, --age-gold, and --age-rule on .age-page, with light/dark overrides. It also consumes global --bg-color and --section-chips-top.

Age artwork is under public/images/age/{timeline,ideas,portraits}. src/data/age-credits.js has one blank metadata record for each mapped artwork path.
