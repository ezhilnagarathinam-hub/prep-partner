# Modern portal style refresh

## Outcome
Restyle the administrator, preparation-manager, student, and sign-in screens around the uploaded reference’s bright, clinical dashboard look, adapted for exam preparation.

## Work
- Use a cool light-gray canvas, crisp white surfaces, restrained borders and shadows, and balanced lime, coral, teal, and blue status colors.
- Replace the dark sidebars and purple-heavy gradients with a lighter, calmer dashboard frame and clearer active navigation.
- Improve typography and metric presentation for compact, scannable information while preserving the existing workflows and content.
- Refine shared cards, buttons, forms, charts, and mobile layouts; keep motion subtle and respect reduced-motion preferences.

## Technical details
- Update global semantic CSS tokens, the Tailwind theme, shared layout/UI primitives, and the auth screen where global styles are insufficient.
- Load any external fonts through document head links, not CSS URL imports.
- Validate sign-in and representative signed-in screens at desktop and mobile sizes; make no data or workflow changes.