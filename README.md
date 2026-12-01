# ngotanphat.com

Static site on GitHub Pages (custom domain in `CNAME`). English at `/en/`, Vietnamese at `/vi/`.

- Text: `src/strings.json` · Credits: `src/data.json` · Metro script and booking email: `src/metro.json`
- After editing anything in `src/`, run `node src/build.mjs` and commit the regenerated `en/index.html` and `vi/index.html`.
- Preview locally: `npx serve .` then open `/en/`.
