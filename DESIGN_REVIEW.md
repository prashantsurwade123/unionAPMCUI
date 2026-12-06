# UI design review

The application has an appropriate Marathi identity and useful content, but the public pages and operator workspace used different visual languages. Legacy Grid props also prevented dependable sizing with the installed MUI 9. The refresh follows the workspace's existing forest-green direction: calm, readable, and appropriate for an employee association and administrative portal.

| Priority | Area | Weakness and proposed change | Impact | Effort |
| --- | --- | --- | --- | --- |
| P1 | Responsive layout | Replace legacy Grid item/xs/sm/md props with size objects throughout the landing page, registration and payment forms. | Restores intended full-width mobile and multiple-column desktop layout. | Medium |
| P1 | Notices | Move news dates below titles and download actions into normal flex flow. | Long Marathi titles can wrap without colliding with metadata or actions. | Small |
| P1 | Accessibility | Add visible focus, a skip link, navigation labels, active-page semantics and 44px controls. | Easier keyboard and touch navigation. | Small |
| P2 | Palette | Unify public pages and form controls around the existing dashboard's forest green. | A coherent transition from public information to member tasks. | Small |
| P2 | Hero | Remove forced image scaling and apply responsive heights and a quieter shadow. | More of the original image remains visible; headline hierarchy is clearer. | Small |
| P2 | Navigation | Switch to the drawer below 1200px and reduce brand text size. | More room for longer navigation labels and the account controls. | Small |
| P2 | Forms | Standardize input borders, focused rings, disabled states, button height and login autocomplete. | More predictable data entry and feedback. | Small |
| P3 | Typography and cards | Use Devanagari-aware fallbacks, generous line height, restrained borders and shadows. | Better reading rhythm without a new font dependency. | Small |

## Small design system

Source of truth: src/theme.js; component sx values remain where layout requires them.

- Colors: heading #183d36; action #176b59; action hover #105343; body #203d35; secondary text #53675f; page #f3f7f5; hero #f0f5f1; surface #ffffff; border #dce6e0; error #b33232; success #24734b.
- Type: Noto Sans Devanagari, Nirmala UI, Mangal, Segoe UI, sans-serif. These use locally available fonts. Body 16px/1.75; secondary 14px/1.7; headings 700–800 weight, line height 1.4–1.5. Hero title 32px mobile/41.6px desktop.
- Spacing: retain MUI's 8px scale, with 4px half steps; card padding 20–28px; form padding 20–40px; 16–24px layout gaps. Content remains constrained to the existing lg container.
- Shape: 8px controls, 10px base radius, 16px dialogs, 20–30px large panels where existing sx specifies them.
- Elevation: borders for grouping; soft 3px/16px card shadow and 16px/40px hero shadow. No button elevation.
- States: darker green hover; 3px blue keyboard outline; green field focus halo; muted disabled controls; explicit red/green alert variants. Existing loading, error and success logic is retained. Reduced-motion preference disables transitions and animation.

## Concrete before and after

1. Layout: `<Grid item xs={12} sm={6}>` becomes `<Grid size={{ xs: 12, sm: 6 }}>`. Registration/payment fields occupy a full row on phones and two columns from 600px; hero/notices split from 900px; feature cards use one/two/four columns.
2. News: an absolutely positioned date beside a multiline headline becomes secondary text below that headline. Circular download buttons now participate in flex layout and wrap on narrow screens.
3. Hero: 1.18–1.35x forced zoom becomes an unscaled cover image with 240/340/380px responsive heights. The leading title is now an h1.
4. Navigation: compact navigation starts below 1200px instead of 900px; the active desktop link uses white text on green and exposes aria-current. The mobile menu button has an accessible name.
5. Login: a heavily elevated panel becomes a bordered, softly shaded card with 24px mobile padding, username/password autocomplete and a consistent loading indicator color.

## Boundaries and follow-up

Routes, authentication, submissions, content strings and existing placeholder actions were retained. OperatorDashboard.jsx already contained local edits and was not edited in this refresh. Theme styles also reach that workspace, except where its existing sx explicitly overrides them.

The hero/about, history/mission and notice actions should be connected to real destinations in a separate behavior change; this visual refresh deliberately preserves their current behavior. No new loading or empty-state business logic was introduced. Browser screenshots and authenticated backend testing are still needed for final visual sign-off; responsive verification here is based on the source breakpoints and current Grid API.
