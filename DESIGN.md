# Butid Design System 2.0

## Brand
- Name: **butid**, always lowercase in the wordmark.
- Wordmark: but in Ink, id in Brand; a subtle 16-unit gap adjustment in the 814-unit SVG; b, t and d share a slanted ascender cut. Reuse the canonical SVG on neutral surfaces.
- Headline: Many AI models, but one ID.
- Product description: A unified API for the world's leading AI models.
- Use the brand red sparingly; never use gradients, glows or decorative AI imagery.

## Color
| Token | Hex | Use |
| --- | --- | --- |
| Brand | #D63B2B | Identity, emphasis, primary actions |
| Ink | #171717 | Headings, primary text |
| Muted | #626262 | Secondary text |
| Canvas | #F6F5F3 | Page background |
| Surface | #FFFFFF | Nodes and functional surfaces |
| Line | #E0E0E0 | Decorative separators |
| Wire | #B8B8B8 | Diagram connections |

Brand red is the current Butid repository color, pending exact Flamehold VI confirmation. Use Ink for small body text; do not rely on color alone to communicate status. Verify contrast for new components.

## Typography and layout
- Geist for interface and editorial typography; Geist Mono for technical labels and code, with system fallbacks.
- Headline weight 650, tight tracking (-0.045em); wordmark uses custom SVG paths.
- Body 16–21px; metadata 13px.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px.
- Maximum content width 1200px; fluid gutters 20–48px. Desktop 12-column grid with 24px gaps; mobile 4-column grid with 12px gaps.
- Corners: 8px for small surfaces, 16px for larger identity blocks.
- Use 1px separators and flat surfaces. No decorative shadows.
- Landing headline stays on one line on desktop; mobile uses two lines with a larger readable type size.

## Diagram language
Neutral model nodes with clear outlines, subtle technical dot grid, neutral input wires and brand-red output wire, one white Butid hub with a slightly stronger neutral border and the original two-tone logo, one output. Use ChatGPT, Claude and Gemini as illustrative model-family labels; these do not establish live integration availability. No animation required.

## Implementation
Shared tokens live in public/styles.css. Reuse these tokens for future console and documentation interfaces; functional component states and accessibility tests must be defined as those products are built.

## Links
Text links use Ink with a subtle 1px neutral underline, offset .24em. Hover and active states use Brand red; keyboard focus uses a visible 2px Brand outline. Keep wordmark links undecorated. Use short color transitions (150ms), disabled for reduced-motion preferences. The home login link navigates to /login/. Authentication controls remain disabled until a backend exists.

## Secondary buttons
Use transparent backgrounds, 1px Control Line borders, 8px corner radius, 14px medium-weight text, and 10px by 18px padding and a minimum height of 44px. Hover uses Surface and Control Hover border; disabled buttons retain muted text without hover feedback. Reserve solid Brand fills for primary actions.

## Favicon and metadata
Use the custom b glyph on a red rounded square. Keep page title, canonical URL and social metadata aligned with the landing copy.

## Authentication and accessibility
- Use shared page header/footer and button classes. Login panel is 360px maximum, without a decorative card or extra copy.
- Labels remain visible; inputs are at least 52px tall and primary actions 50px tall. Use shared .control styles for inputs, selects and textareas. The disabled login preview intentionally retains the approved white surface and Control Line border; other disabled fields use the standard disabled palette. Hub Line (#CCCCCC) is decorative.
- Keyboard focus uses a 2px brand outline; respect reduced motion. Keep login controls disabled and omit credential names until secure authentication is implemented.
- Use semantic HTML and scope landing typography to the hero. Verify responsive layouts and keyboard navigation in browsers before release.

## Clear functional boundaries
Visual restraint must not reduce usability. Decorative separators use Line (#E0E0E0); interactive outlines use Control Line (#858585), including secondary buttons. Never substitute decorative borders for enabled control boundaries.

| State | Input / select / textarea | Secondary button | Primary button |
| --- | --- | --- | --- |
| Default | White, #858585 border | Transparent, #858585 border | Brand red |
| Hover | #626262 border | White, #626262 border | #B92E20 |
| Focus | 2px brand outline, inset | 2px brand outline, offset | 2px brand outline, offset |
| Active | Focus treatment | #EAEAEA surface | #A3291D |
| Disabled | #EEEEEE surface, #CCCCCC border | Same disabled palette | 65% opacity |

Use native disabled attributes for controls; aria-disabled links require prevention of navigation by the implementing feature. Keep labels visible and never use placeholder text as the only label. Shared .control height is 52px, primary button 50px, secondary button minimum 44px, radius 8px. Avoid layout shifts on focus. Respect reduced motion. Login preview is a temporary exception to disabled field appearance, not to behavior.

## Page composition 2.0
- Use explicit vertical rhythm rather than vertically centering the whole page. Desktop hero and login start 72–132px below the shared header; mobile starts at 64px.
- Display typography 36–64px desktop, 28–46px mobile; page headings 32px; body 16px; labels 14px; metadata 13px. Load Geist and Geist Mono through Google Fonts with display=swap and system fallbacks. Prefer self-hosted WOFF2 assets before production release.
- Hero copy spans the grid; architecture spans the inner ten columns, capped at 880px, on a flat white technical surface. Keep the canonical logo and existing model names; no extra headings or unsupported feature claims.
- Shared header minimum 88px desktop, 72px mobile; footer minimum 76px. Login retains its 360px form and clear control outlines.
- No new navigation destinations or functional claims until implemented. Browser visual QA remains a release requirement.
