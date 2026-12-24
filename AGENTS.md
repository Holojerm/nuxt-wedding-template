# nuxt-wedding-template

A wedding website on Cloudflare Workers: Nuxt 4, NuxtUI, D1 for the guest list. All product code
is the `wedding` layer in `layers/wedding/`; the rest of the repo is a thin shell that wires it
to Cloudflare. This repo is the layer's source of truth.

- **Content** for a couple is one typed file, `layers/wedding/weddings/<slug>.ts`, registered in
  `weddings/index.ts`. Photos go in `public/weddings/<slug>/`.
- **Read first:** `layers/wedding/README.md` (operations), `SPEC.md` (product), `DESIGN.md`
  (design system; change a value there before changing `wedding.css`).
- Host seams the layer needs: `server/utils/rate-limit.ts` (D1 counter),
  `server/utils/public-routes.ts` (no-op, as there are no sessions), `app/composables/useSeo.ts`.
- Event ids are stored with every RSVP. Never rename one after invitations go out.
- The engine stays free of any one couple's names, domains or venue. Those belong in `weddings/`.
- Email is off until `NUXT_WEDDING_EMAIL_API_KEY` and `NUXT_WEDDING_EMAIL_FROM` are set as Worker
  secrets. See `layers/wedding/README.md › Email`.

## Commands

```bash
bun run dev           # then open http://localhost:3000/?wedding=mayatheo
bun run test          # engine tests, in workerd against a real D1
bun run ci            # typecheck + test + build: the gate, which runs on every pull request
bun run deploy        # by hand: ci, then deploy:ci (remote D1 migrations, then wrangler deploy)
bun run map <slug>    # after changing a position in a wedding's guide: redraws its Nearby map
bun run db:generate   # after a schema change
```

Use bun, not npm. Merging to `main` deploys the demo: Cloudflare Workers Builds (the owner's
personal account, Worker `nuxt-wedding-template`) runs `bun run build`, then `bun run deploy:ci`,
on `main` only, without re-running the gate the merge queue already passed. Its check on the
merged commit is `Workers Builds: nuxt-wedding-template`. No other branch builds there, so
nothing from a pull request or a fork runs with Cloudflare credentials. `bun run deploy` still
deploys by hand.

## Pull requests

- Open as a draft and run `gh pr ready` after the last push. Once the check `gate`
  (`.github/workflows/ci.yml`) is green, the owner's pull requests queue themselves and Mergify
  squash-merges them (`.mergify.yml`). Nobody merges by hand.
- A pull request from anyone else runs the gate once the owner approves the run, and merges only
  when the owner queues it.
- The repository is public: the workflow stays on GitHub-hosted runners, with a read-only token
  and no secrets. The deploy credentials live only in Workers Builds, which builds `main` alone.
