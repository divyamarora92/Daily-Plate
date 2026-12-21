# Daily Plate · Design system 0.1

Open Design-System.html directly. It is self-contained, including its typefaces. All data is illustrative, and no writes reach Daily Plate. The prototype limits input to 100 bowls for demonstration. Do not reuse this demo limit as a nutrition rule.

## Handoff

- tokens.json contains paired themes and shared measurements. tokens.css supplies the same variables for a plain CSS build. Import fonts.css if the project does not already provide DM Sans 400 and 700 and Fraunces 400.
- For Tailwind CSS v4, import theme.css once in the root stylesheet. Keep tokens.css, fonts.css and fonts/ beside it. If Tailwind is already imported, merge the imports and remove the duplicate. Set tailwind.cssVariables to true in the shadcn/ui components configuration. Preserve any additional sidebar tokens from that project.
- Use bg-background, text-foreground, bg-card, bg-primary, text-primary-foreground, ring-ring, border-input and font-display. Apply the dark class to the document root. Store the theme independently of account or journal data.
- screen-map.json contains one design pattern per inventory ID. The requirements field refers to Phase 01. The journeys array refers to Phase 03. A pattern assignment does not establish a working application route.
- contrast.csv contains calculated sRGB contrast ratios. Entries for chart marks and focus or input boundaries use 3.0, selected text pairs use 4.5. Decorative borders are excluded. This is not a full accessibility audit.
- daily-plate.svg is the standalone brand mark. Preserve its proportions and clear space. Keep both OFL notices with redistributed fonts.

## Integration checks

Keep the 0, null, incomplete, and estimated states distinct. Prefer neutral language for goal progress. Preserve full precision through aggregation. The sample nutrition breakdown is a fixture for interface design. Production calculations must come from reviewed sources and the Phase 04 data contract.

Verify native browser focus, keyboard access, increased text size, two-device conflict recovery, source-based nutrition, motion preferences, screen reader announcements, and theme contrast on actual devices. The guide is a design specification with interactive examples. No React components, hosted routes or server operations are installed.
