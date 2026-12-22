# Bayes Drafter

An interactive page for working through Bayes' rule: enter hypotheses, priors and evidence, and see the posterior worked out step by step, with a probability tree (either way round), an icon array or area square, and a to-scale Venn diagram.

There is nothing to install or build: open `index.html` in a browser. Problems you make are saved in that browser. To host it on GitHub Pages, go to Settings → Pages, choose "Deploy from a branch", and pick the branch and the `/ (root)` folder.

## Files

- `index.html`: page structure
- `css/styles.css`: styles, light and dark
- `js/bayes.js`: the maths, reading typed numbers, and number formatting (no page code)
- `js/app.js`: the interface and the textbook examples
- `tests/bayes.test.js`: tests for `js/bayes.js`; run with `node --test`

## Assumptions behind the maths

- Hypotheses are exclusive and cover every possibility; the last prior is whatever is left over from 1.
- With several pieces of evidence, each is assumed independent of the others once you know which hypothesis is true.
- Numbers are calculated at full precision and rounded only for display (three significant figures). `≈` marks a division of rounded counts that does not give exactly the answer shown.
