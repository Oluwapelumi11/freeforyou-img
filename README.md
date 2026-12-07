# img.freeforyou.tools

Free image tools that run in the browser. No uploads, accounts or adverts.

- `npm run dev` to work on it, `npm test` and `npm run build && npm run test:browser` to check it (needs Chrome).
- Exam and visa rules are in `src/data/presets.ts`. Add one only with a link to its official source.
- `nginx-headers.conf` and `public/_headers` hold the same security policy. The browser test fails if they differ.

## Deploy (Coolify)
1. New Application, Dockerfile build pack, this repository, port 80.
2. Domain: `https://img.freeforyou.tools`.
3. In Cloudflare DNS, add `img` the same way `pdf` is set up.
