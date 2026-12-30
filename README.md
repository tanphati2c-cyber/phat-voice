# ngotanphat.com

Static site on GitHub Pages (custom domain in `CNAME`). English at `/en/`, Vietnamese at `/vi/`.

- Text: `src/strings.json` · Credits: `src/data.json` · Metro script and booking email: `src/metro.json`
- After editing anything in `src/`, run `node src/build.mjs` and commit the regenerated `en/index.html` and `vi/index.html`.
- Preview locally: `npx serve .` then open `/en/`.

## Testimonials and marketplace links (`src/data.json`)

- `testimonials`: empty on purpose. The "What producers say" block appears only when this list has entries. Add only real quotes the person has approved for publication, with their name and company:
  `{"quote_vi": "...", "quote_en": "...", "name": "...", "role_vi": "...", "role_en": "...", "company": "..."}`
- `platforms`: a link shows under the contact details only when `"live": true`. Both stay `false` until the profile there matches the site (Upwork: after the 17/12 rewrite is applied; Fiverr: after the gig is published).
