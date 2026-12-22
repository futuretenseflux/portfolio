# portfolio

Static site, one HTML file per page. No framework.

```
index.html              home
work/<project>/         one page per project
src/style.css           all styling
src/charts/             figures, drawn as SVG at the width of the page
src/data/scaling.json   scores and fitted curves for the scaling study
```

```bash
npm install
npm run dev
npm run deploy   # builds and publishes dist/ to GitHub Pages
```
