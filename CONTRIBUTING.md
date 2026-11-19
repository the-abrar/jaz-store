# Contributing

Thanks for contributing to JAz Store!

## How to contribute

1. Fork the repo and create a branch from `phase5-seo`. Never push to `main`.
2. Make your changes. Keep them small and targeted.
3. Run the checks: `pnpm --filter api exec tsc --noEmit`, `pnpm --filter web exec tsc --noEmit`, `pnpm lint`, `pnpm test`.
4. Format: `pnpm format` (prettier --write).
5. Commit with a clear message. One commit per logical change.
6. Open a pull request against `phase5-seo`.

## Commit style

One commit per finished stage/task. Example: `F3: add README and Dockerfiles`.

## Tests

- `pnpm test` — unit tests (API + Web)
- `pnpm test:e2e` — Playwright E2E (requires dev servers running)

## Environment

Never commit `.env`, `api/.env`, or `api/.env.test`. Copy from the `*.example` files.

## License

MIT. By contributing you agree your contributions are licensed under MIT.
