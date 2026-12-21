# Cedarflake Lab Landing

The landing app is a configuration-driven index for projects in this monorepo and explicitly registered adjacent GitHub repositories. Project data, site copy, derived data, and presentation are deliberately separated so that routine catalog updates do not require component changes.

Live site: [https://lab.revaea.com/](https://lab.revaea.com/)

The poster and footer link to [Revaea](https://www.revaea.com/). Hovering over the poster link or focusing it with the keyboard turns the cutout inside the letter a in sync with the link icon. The cutout stays open and keeps its coral centre. The link also works without motion.

## Architecture

```text
.
├── scripts/
│   ├── validate.ts            # Validation entrypoint
│   ├── validateCatalog.ts     # Sources, taxonomy, paths, covers, and asset-copy checks
│   ├── validateSiteConfig.ts  # Copy, IDs, locale, and repository metadata
│   ├── validateCollections.ts # Rendered membership, ordering, groups, and stats
│   ├── validateStyles.ts      # Import coverage, layers, and stylesheet ownership
│   ├── validateDeployment.ts  # Vercel schema, Corepack, and direct pnpm install
│   ├── validateDocument.ts    # Metadata, structured data, crawl assets, and document shell
│   ├── validateMarkup.ts      # Static IDs, links, ARIA, images, and headings
│   └── validateBuild.ts       # Pre-rendered HTML, canonical metadata, robots, and sitemap
└── src/
    ├── components/            # Presentation only
    ├── config/
    │   ├── projects.ts        # Project-module aggregation
    │   ├── projects/
    │   │   ├── building.ts    # Building-block catalog entries
    │   │   ├── featured.ts    # Featured showcase entries
    │   │   ├── others.ts      # Other entries and lifecycle state
    │   │   └── workbench.ts   # Workbench categories and entries
    │   ├── seo.ts             # Canonical identity, search metadata, and social preview
    │   └── site.ts            # Navigation, copy, repository metadata
    ├── lib/
    │   ├── projectCatalog.ts  # Validation, grouping, sorting, counts, source links
    │   └── seo.ts             # Metadata templates, JSON-LD, robots, and sitemap generation
    ├── styles/
    │   ├── foundation/        # Tokens, reset, typography, accessibility, motion, style readiness
    │   ├── layout/            # Site shell and reusable page-section geometry
    │   ├── components/        # Buttons, carousels, cards, headings, workbench
    │   └── pages/             # Home-page composition and page-only sections
    └── types/
        └── project.ts         # Discriminated project entry types
```

`projectCatalog` is the source of truth. The page derives section lists, the selected-project carousel, workbench groups, repository links, and header counts from it. Validation scans the established `apps`, `packages`, `workbench`, and `others` taxonomy so a new project directory cannot be omitted accidentally; only the landing index itself is excluded. Explicit external repositories remain outside that filesystem coverage. Duplicate source identities or visible titles and invalid update dates fail with a clear error.

Every project renders in exactly one section. A project with `showcase` appears in Selected projects and is excluded from its catalog or workbench section, preventing the same card from being repeated elsewhere on the page. Every rendered collection places `archived` entries after active or lifecycle-free entries. Each lifecycle group is then ordered by `updatedAt` from newest to oldest, with the title as a deterministic tie-breaker. Catalog card numbers are generated from that final order, so adding or updating a project never requires renumbering the manifest. Workbench categories retain the order declared in `src/config/projects/workbench.ts`, while the projects inside each category follow the shared update order.

`pnpm validate` checks catalog source identities and taxonomy, repository paths, public covers, declared PNG dimensions, canonical asset copies, site and SEO configuration, exclusive derived collection membership and ordering, stylesheet ownership, Vercel deployment configuration, the static document shell, structured data, crawl assets, and server-rendered markup relationships. It runs automatically before `dev` and as part of this app's existing `check` and `build` commands; no separate CI workflow is required. The build then runs `validateBuild.ts` against `dist/` so an empty app shell, unresolved SEO token, or stale robots and sitemap output cannot ship.

The Vite document plugin pre-renders the React page into `index.html` and the client hydrates that markup instead of replacing an empty root. Search crawlers and link unfurlers therefore receive the page title, project copy, links, canonical metadata, and JSON-LD in the initial response without waiting for JavaScript. A minimal inline guard keeps the root hidden until the imported readiness stylesheet applies, preventing pre-rendered content from flashing without its styles in development and production without tying visibility to hydration or a timer.

`src/styles.css` is an import-only entrypoint, ordered from low-level foundations to page-specific composition. Keep rules in the layer that owns them:

- `foundation/` must not own feature layout. It contains shared values, element defaults, accessibility helpers, and reduced-motion policy.
- `layout/` owns reusable page geometry such as the site shell and section spacing, not component appearance.
- `components/` owns each reusable UI surface together with its responsive rules. Shared card structure belongs in `components/card-shared.css`.
- `pages/` composes components for this landing page. It may position a component contextually, but must not redefine that component's base contract.

Add new imports to the matching block in `src/styles.css`; do not create cross-layer imports or return to a flat `styles/` directory.

Validation keeps `src/styles.css` import-only, requires every stylesheet to be imported exactly once, enforces the documented layer order and kebab-case filenames, and rejects nested imports. A misplaced or orphaned style file therefore fails locally instead of silently disappearing from the page.

Viewport entrance motion is opt-in through `data-reveal`. `useEntranceReveal` waits for the stylesheet readiness signal and one painted frame before observing each target, then disconnects on unmount; this preserves the initial motion state even with fast hydration or cached assets. The shared motion stylesheet owns timing and stagger values. Keep reveal effects limited to opacity and transforms so they do not shift carousel geometry. Reduced-motion users and browsers without `IntersectionObserver` receive the final visible state after styles are ready.

The Bauhaus visual study uses a white background, neutral dark-gray typography, alternating white and tinted section surfaces, and solid coral, sky-blue, and yellow geometric accents. `BauhausPoster` constructs the Lab lettering from SVG paths and aligns the letters and shapes to one baseline on entry. The L uses concentric inner and outer curves to maintain its stroke thickness through the bend, while preserving square terminals; desktop and compact artwork share the same path. The a counter uses the complete brand cutout, while b uses only its outer silhouette; both contours come from Dream Field Studio's `SHAPE_PATH`. Its compact composition keeps the circle and triangle on a shared vertical axis beside the manifesto, below the lettering. Motion finishes after the entrance; reduced-motion preferences keep the artwork static. The original Cedarflake flower remains in the header.

The solid accents use Studio's matching wordmark colors from [`gradient.py`](../../workbench/files/revaea-dreamfield-studio/gradient.py): Lab coral `#FF7675` and Ame sky blue `#75CBFF`, paired with soft yellow `#F5DC88`. Neutral gray `#555555` is shared by headings, body text, the L, the triangle, and the primary action. Selected projects uses neutral gray for its section marker and carousel controls, while individual showcase cards retain their own accents. Tools and components use a coral theme, Workbench uses sky blue, and studies and archives use yellow. Section-owned accent tokens coordinate number markers, icons, hover fills, card highlights, selection, and keyboard focus. The hero, selected projects, Workbench, and repository keep white backgrounds; tools and components mix 8% Lab coral with white, and studies and archives use 22% yellow. Number markers use 24% accent fills, except for marker 01 with an 8% gray fill and 40% gray outline, and marker 04 with 70% yellow so it stays distinct from its pale-yellow section. The large manifesto uses lighter coral `#ED6B6A`; small labels stay neutral gray. Hover feedback uses bright theme text, pale fills, and accent rules without adding text underlines; stronger theme shades are reserved for text selection and keyboard focus outlines. The hero artwork and section backgrounds use solid fills.

At widths up to 760px, the header uses a Menu disclosure containing Projects, Workbench, Repository, and GitHub. The panel floats below the header without shifting the page. Selecting a link, pressing Escape, moving focus outside the header, or clicking outside closes it. Page links move focus to their destination; Escape returns focus to the toggle. Desktop keeps the inline navigation.

Showcase carousels display multiple editorial cards at desktop widths and a single card with a visible next-card edge on mobile. Active catalog cards use nearly white surfaces with a 2% section-accent tint; archived cards stay transparent at rest so they blend into their section while retaining their borders and Archived badge. Hover and keyboard focus use the same theme-tinted fill for both states: 24% coral in tools and components, and 50% yellow in studies and archives. Marker 04 uses a separate golden outline to distinguish its edge from its yellow fill. Navigation, keyboard controls, project ordering, and independent Source and Live actions keep their existing behavior. The repository section closes the page on white with neutral gray text. Its borderless button uses 16% Lab coral at rest and 32% on hover or keyboard focus, with the shared background transition timing. The keyboard outline uses the deeper coral token. Its cropped ring uses a solid soft Lab coral, mixed locally with 68% white. A circular mask preserves the original 488px outer diameter and 64px ring width; mobile keeps the ring subdued behind the content.

Card actions and carousel arrows share the `icon-button` style in `components/button.css`: 44px targets, 20px icons, a white resting surface, and the same neutral border. Hover and keyboard focus mix 14% local accent with white; their 1px border mixes 80% accent with 20% neutral ink for a clearer edge. This keeps buttons lighter than hovered catalog cards, with the border distinguishing the interactive target. Background, border, color, and press feedback use shared 180ms interaction tokens. Disabled carousel arrows remain focusable but do not respond to hover or press, and reduced-motion preferences suppress transitions. Card surface and inset-rule transitions use the same timing.

Each showcase owns a six-digit hex `accentColor` in its project configuration. It controls the top rule, cover placeholder, title hover and focus, action hover fill and border, selection, and keyboard outline regardless of carousel ordering. Covers retain their original colors, and body copy stays neutral. Ame, Nami, and Shizuku use Studio's wordmark colors. Other themes come from each project's visual palette.

| Project              | Accent    | Source                                          |
| -------------------- | --------- | ----------------------------------------------- |
| Ame                  | `#75CBFF` | Studio Ame wordmark                             |
| Liminal Drift        | `#C3B36F` | `src/styles/common/tokens.css` accent           |
| Copilot Task Study   | `#7DD3FC` | Light-mode semantic accent                      |
| Focus Orb Playground | `#A4EFFF` | Default Aqua preset mid color                   |
| Maimai Transition    | `#F9A8D4` | `--color-accent-pink`                           |
| Shika                | `#8AA692` | Lighter adaptation of its `#4D6654` moss accent |
| Nami                 | `#9F75FF` | Studio Nami wordmark                            |
| Shizuku              | `#FF75F2` | Studio Shizuku wordmark                         |

The selected-project track shares six grid rows through subgrid: cover, metadata, title, summary, actions with tags, and note. This aligns action buttons across every card even when notes or tags wrap, while keeping notes below the actions. Empty notes share the row height established by the longest note; no fixed note height or JavaScript measurement is needed. Other carousels retain their existing layout.

Showcase covers expose an explicit loading state: successful images fade into their reserved frame, while failed images become visible immediately so alternative text is not hidden. Keep intrinsic dimensions on every cover to prevent the transition from introducing layout shift.

The [Ame cover](public/covers/ame.png) shows the [Windows gallery](https://github.com/Cedarflake/Cedarflake-Ame/tree/6858fcf7354ee5f2ebb01207a194fb9c65bb6668) in light mode. Flutter rendered the All photos view at 3840 × 2400 with a sample library of 58 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) works from The Met. The visible works are listed from left to right.

- Top row — [A Cowherd at Valhermeil, Auvers-sur-Oise](https://www.metmuseum.org/art/collection/search/437300), [Bouquet of Flowers](https://www.metmuseum.org/art/collection/search/437379), [The Calm Sea](https://www.metmuseum.org/art/collection/search/436005)
- Middle row — [Nini in the Garden (Nini Lopez)](https://www.metmuseum.org/art/collection/search/438010), [The Garden of the Tuileries on a Winter Afternoon](https://www.metmuseum.org/art/collection/search/437314), [Vase of Flowers (Pink Background)](https://www.metmuseum.org/art/collection/search/437382), [Tahitian Landscape](https://www.metmuseum.org/art/collection/search/436451)
- Bottom row — [A Ship in a Stormy Sea](https://www.metmuseum.org/art/collection/search/435570), [Bouquet of Flowers in a Vase](https://www.metmuseum.org/art/collection/search/436525), [Landscape](https://www.metmuseum.org/art/collection/search/459968)

The [Shizuku cover](public/covers/shizuku.png) shows the [R6 home screen](https://github.com/Cedarflake/Cedarflake-Shizuku/tree/0a174091cd3895a656561bbed4f17769d78795b6) in dark mode. Flutter rendered the 1200 × 750 layout at 3.2× for a 3840 × 2400 PNG. The sample library uses [CC0](https://creativecommons.org/publicdomain/zero/1.0/) paintings from The Met.

- Recently played (top to bottom) — [Red Sunset](https://www.metmuseum.org/art/collection/search/436833), [Vase of Flowers (Pink Background)](https://www.metmuseum.org/art/collection/search/437382), [The Calm Sea](https://www.metmuseum.org/art/collection/search/436005), [A Ship in a Stormy Sea](https://www.metmuseum.org/art/collection/search/435570), [The Sea](https://www.metmuseum.org/art/collection/search/436021)
- Recently added (left to right, top row first) — [Vase of Flowers (Pink Background)](https://www.metmuseum.org/art/collection/search/437382), [Landscape](https://www.metmuseum.org/art/collection/search/359362), [The Public Garden at Pontoise](https://www.metmuseum.org/art/collection/search/437301), [Bouquet of Flowers in a Vase](https://www.metmuseum.org/art/collection/search/436525)

Repository-wide brand assets remain in the root `assets/` directory. The landing app keeps deployment copies in `public/` so a Vercel project rooted at `apps/landing` is self-contained. Refresh those copies when the canonical assets change. The original wordmark and its landing-owned transparent variant remain available alongside the geometric poster. Validation checks the configured artwork dimensions and real pixel transparency, verifies canonical-copy byte identity, and requires the favicon source to remain square.

## Add a project

Add one entry to the configuration module that owns its primary `presentation`:

- [`featured.ts`](./src/config/projects/featured.ts) owns visual projects in the main project section.
- [`building.ts`](./src/config/projects/building.ts) owns compact building-block cards.
- [`workbench.ts`](./src/config/projects/workbench.ts) owns workbench categories and their projects.
- [`others.ts`](./src/config/projects/others.ts) owns the remaining compact cards.

[`src/config/projects.ts`](./src/config/projects.ts) only aggregates those modules, so routine project additions do not require editing it.

Every entry needs a unique source identity, `title`, `summary`, `kind`, and ISO `updatedAt`. Use a repository-relative `path` for projects owned by Cedarflake Lab. A catalog entry for an adjacent GitHub repository uses `repositoryUrl` instead; it must be the canonical `https://github.com/<owner>/<repository>` root without `.git`, a trailing slash, query, fragment, or nested tree path. Declare exactly one of `path` and `repositoryUrl`. The source identity is also the stable React key, while visible card numbers are derived automatically after sorting. Catalog entries declare a visible format `label` and an explicit `lifecycle` of `active` or `archived`; archived styling and the `Archived` badge are both derived from that lifecycle instead of separate presentation flags. Text values must not contain surrounding whitespace. Internal paths use portable forward slashes without empty, `.` or `..` segments; URL-sensitive characters inside a segment are encoded automatically.

Every project card retains a whole-card primary link to its GitHub Source URL, including projects that also have a Live site or Install channel. Internal entries derive that URL from `path`; external entries use their canonical `repositoryUrl`. The footer also renders a compact icon-only Source link. An optional `externalAction` adds exactly one compact icon-only link before Source; every icon link has an explicit accessible name. The primary and footer links remain independent, non-nested links so each icon can be focused and activated separately without changing the card destination. Use `kind: "live"` only for a verified canonical deployment synchronized with the owning repository README and project-owned web metadata; use `kind: "install"` only for an externally verified distribution synchronized with the project README and its owning registry or generated userscript metadata. An Install destination must identify the real installation channel rather than a source or documentation page. Workbench entries remain source-only under the current local-first presentation.

For repository-relative entries, monorepo validation requires an app Live action to have one non-empty document title and description, rejects known scaffold metadata, and requires language, a deployable favicon, a canonical URL, matching Open Graph and Twitter fields, and an explicit `robots.txt`; raw-main userscript Install actions must target a generated `.user.js` inside the owning project and match its `@downloadURL` and `@updateURL`. An external repository is not read from the Cedarflake Lab checkout, so its README, deployment, and metadata alignment must be verified against that repository before recording a Live action.

For repository-relative entries, keep the path taxonomy consistent with the entry: `app` uses `apps/`, `package` uses `packages/`, `workbench` uses `workbench/`, and `other` uses `others/`. The primary section must match that root, and a workbench project's category must match the second path segment. External repository entries currently use the compact catalog presentation and retain their product `kind` for aggregate counts. Validation rejects mismatches before they can produce incorrect groups or counts.

Add a `showcase` object when a project should appear in the selected-project carousel. A showcase needs an `accentColor` in `#RRGGBB` form, a label, tags, and a real cover image with alt text and intrinsic dimensions. Any repository-relative primary presentation and any explicitly registered external catalog project can opt in, and the carousel includes every opted-in project without a fixed card limit. Opting in promotes the project into Selected projects and removes it from its catalog or workbench section, so no project card appears twice. The carousel follows the shared lifecycle-first, then newest-first ordering. For an external repository, Landing owns the deployed cover copy; capture it from the project's actual UI or output and verify it against the owning repository before publishing it.

Put deployment-ready PNG covers in `public/covers/`. Prefer a representative project image or a 16:9 page snapshot; each showcase owns a unique cover source. Update the cover and `updatedAt` together when the visible project changes materially. Remove obsolete cover files when their project reference is removed because reused and unreferenced assets fail validation. Other formats require matching intrinsic-dimension validation before they can be added to the cover type.

No component or count changes are needed for a new project. TypeScript reports missing or incompatible fields for the selected presentation.

## Add a workbench category

Add the category once in [`src/config/projects/workbench.ts`](./src/config/projects/workbench.ts), then use its `key` on workbench project entries. The category type and rendered groups are derived automatically. Empty category text, duplicate keys, and project references to unknown categories fail validation.

## Change site copy

Read the [Landing Copy Guidelines](./docs/copy-guidelines.md) before changing this website. They define the personal-portfolio positioning, audience and scenario distinctions, examples, and review workflow.

Edit [`src/config/site.ts`](./src/config/site.ts) for the locale, time zone, navigation, headings, hero copy and artwork metadata, repository-section copy, and footer text. Project content should remain in the project manifest. The document language, project-date formatter, and deterministic title sorting all consume the shared locale configuration. Declared hero artwork dimensions are validated against the deployed PNG and drive its layout ratio. The Cedarflake Lab repository URL must be a canonical `https://github.com/<owner>/<repository>` URL with a portable Git branch name because internal catalog entries derive GitHub tree URLs from them.

## Change SEO metadata

Edit [`src/config/seo.ts`](./src/config/seo.ts) for the canonical site URL, document title, description, crawl policy, locale, theme color, repository identity, and social preview. The Vite build derives the canonical, Open Graph, Twitter, JSON-LD, `robots.txt`, and `sitemap.xml` output from this single configuration. Keep the social image in `public/` and update its declared dimensions when replacing it; validation rejects missing, escaping, or mismatched PNG assets.

## Development

From the repository root:

```sh
pnpm install
pnpm dev:landing
pnpm --filter @cedarflake/landing validate
pnpm --filter @cedarflake/landing check
pnpm --filter @cedarflake/landing build
```

For Vercel, set the project Root Directory to `apps/landing` and leave the install command as `pnpm install`.
