# Butid Visual Identity 1.0

## Brand
- Name: **butid**, always lowercase in the wordmark.
- Wordmark: but in Ink, id in Brand; a subtle 16-unit gap adjustment in the 814-unit SVG; b, t and d share a slanted ascender cut. Reuse the canonical SVG on neutral surfaces.
- Headline: Many AI models, but one ID.
- Product description: One API. Endless possibilities.
- Use the brand red sparingly; never use gradients, glows or decorative AI imagery.

## Color
| Token | Hex | Use |
| --- | --- | --- |
| Brand | #D63B2B | Identity, emphasis, primary actions |
| Ink | #171717 | Headings, primary text |
| Muted | #626262 | Secondary text |
| Canvas | #F5F5F5 | Page background |
| Surface | #FFFFFF | Nodes and functional surfaces |
| Line | #E0E0E0 | Decorative separators |
| Wire | #B8B8B8 | Diagram connections |

Brand red is the current Butid repository color, pending exact Flamehold VI confirmation. Use Ink for small body text; do not rely on color alone to communicate status. Verify contrast for new components.

## Typography and layout
- System sans-serif; monospace only for technical labels and code.
- Headline weight 650, tight tracking (-0.055em); wordmark uses custom SVG paths.
- Body 16–21px; metadata 13px.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px.
- Maximum content width 1120px; desktop gutters 48px, mobile 20px.
- Corners: 8px for small surfaces, 16px for larger identity blocks.
- Use 1px separators and flat surfaces. No decorative shadows.
- Landing headline stays on one line on desktop; mobile uses two lines with a larger readable type size.

## Diagram language
Neutral model nodes, thin connecting lines, one white Butid hub with a slightly stronger neutral border and the original two-tone logo, one output. Use generic model labels until integrations are confirmed. No animation required.

## Implementation
Shared tokens live in public/styles.css. Reuse these tokens for future console and documentation interfaces; functional component states and accessibility tests must be defined as those products are built.

## Links
Text links use Ink with a subtle 1px neutral underline, offset .24em. Hover and active states use Brand red; keyboard focus uses a visible 2px Brand outline. Keep wordmark links undecorated. Use short color transitions (150ms), disabled for reduced-motion preferences. Disabled login is not a link until authentication is available.

## Secondary buttons
Use transparent backgrounds, 1px Line borders, 8px corner radius, 13px medium-weight text, and 7px by 14px padding. Hover uses Surface and Wire border; disabled buttons retain muted text without hover feedback. Reserve solid Brand fills for primary actions.

## Favicon and metadata
Use the custom b glyph on a red rounded square. Keep page title, canonical URL and social metadata aligned with the landing copy.
