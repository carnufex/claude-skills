# Frontend profile

<!--
Read by the frontend plugin's frontend-structure skill (and the vendored Angular skills defer to it).
Facts about THIS repository only; the skill holds the method. Delete a section that does not apply: a missing section
means "use the skill's default". Never put a secret, a real identifier or an internal host name here if the repository
is public.
-->

## Parts

- Web client root: `<web/>`; framework and version: <Angular 22 | …>
- Functionality: `<web/src/app/core>`; design: `<web/src/app/design>`; shells: `<web/src/app/features>`
- Wording (translations, supported languages): `<web/src/app/texts>`; design may not import it either
- Import rule linted in: `<web/eslint.config.js>` (`no-restricted-imports` on relative paths into a part)
- Tokens become CSS by: `<web/tools/tokens.mjs>` at build

## Build rules (win over what the CLI generates)

- Lock file and install command: <`package-lock.json`, `npm ci`>
- Package source: <`.npmrc`, the organisation's mirror>; adding a package: <decision first | as any dependency>
- Outside hosts for fonts, scripts, images: <none>

## Sign-in

- Library and flow: <e.g. an OIDC library, authorisation code flow with PKCE, logout at the provider>
- Token storage: <access token in memory only; refresh token where; verifier and nonce where, removed when>
- Which requests carry the token: <`/api/` and nothing else>

## Identity and tokens

- Source of the visual identity: <the graphic manual, link or file>
- Identity tokens: `<design/tokens/identity.tokens.json>`; role tokens (light and dark): `<…/role.tokens.json>`
- Rules from the manual that bind every screen: <list: colour use, weights, styles, contrast level>
- Derived values (not in the manual) and why: <list>
- Logo files and how they are used: <where; clear space; where the complete logo appears>
- Open questions for the identity's owners: <list>
- Where the font is served from: <own origin>

## Chosen interface

<!-- Layout decisions that are made, with a pointer to the proposal and the decision record. -->
- Layout: <panel on the left, main window, centred reading column, menu at the foot>
- Where the accent colour appears (and nowhere else): <list>
- Timeline limits: <entries shown live, nodes in the folded row>
- Not settled: <list>

## Tests

- Functionality: `<command>`; end to end: `<command>`; screenshots and accessibility scan: `<command>`
- Container image the screenshot baselines are made in: <image>
- Widths and themes a design issue lists: <e.g. 360, 768, 1280; light, dark>
