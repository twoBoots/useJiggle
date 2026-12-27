# Product Guidelines

## Brand Voice & Tone
- **Tone**: Clear, pragmatic, developer-friendly, and deterministic.
- **Prose Style**: Concise and unambiguous. Focus on actionable examples, exact sensor semantics, and predictable edge-case behavior.

## Developer & User Experience Principles
- **VueUse-Idiomatic API**: Follow VueUse composable conventions (reactive `Ref`/`MaybeRefOrGetter` options where helpful, clean destructurable return objects, automatic `tryOnScopeDispose` cleanup).
- **SSR & Graceful Degradation**: Never throw when `window` or `DeviceMotionEvent` is unavailable; expose explicit support/permission state so consumers can render appropriate UI.
- **Tunable & Predictable Defaults**: Sensible out-of-the-box thresholds that distinguish intentional phone jiggling from normal walking/handling, while exposing clear options for customization.
- **Clarity over Cleverness**: Keep signal-processing math readable, well-documented, and covered by deterministic unit tests.

## Documentation & Markdown Standards
- Use GitHub Flavored Markdown.
- Ensure relative links between documents are valid and clickable.
- Document public composable options, return values, and browser permission requirements with TypeScript types and JSDoc.
- Structure complex signal-processing flows or state machines with tables and Mermaid diagrams where beneficial.
