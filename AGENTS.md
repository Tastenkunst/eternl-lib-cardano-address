# Contributing to @eternl/cardano-address

Keep the package standalone, with public dependencies and a single root export.
Keep derivation, account ownership, payment destinations and wallet policy out of
this library. Use synthetic data for new fixtures and record provenance in NOTICE.

- Use Node.js 24 and the pinned pnpm version. Run `pnpm install --frozen-lockfile`,
  `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm llms:check` and `pnpm test:package`.
- Keep the ESM and CommonJS entry points compatible. Check network tags, Byron
  protocol magic and the distinction between parsing and recipient validation.
- Use two spaces, aligned imports, single quotes and semicolon-free TypeScript.
- Generate the index with `pnpm llms:generate`. Add a Changeset for each release
  change and keep the changelog specific to this library.
- Use at least two sentences in commit messages. Leave npm publication to a human.
