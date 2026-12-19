# Shubham Kumar · Portfolio

Personal portfolio: open-source contributions, projects, competitive programming and education.

Live: https://raishubham.tech

## Structure

A static page, `index.html`, with no build step: a deep-space theme with a canvas starfield, a solar-system hero whose planets link to each section, 3D skill orbits, a milestones constellation, glass panels and light and dark modes. The canvases live in `js/space.js`.

Coding stats: Codeforces loads live in the browser from its public API. LeetCode and CodeChef don't accept browser requests from other sites, so `api/stats.js` (a Vercel Function) fetches both profiles on the server, and Vercel caches the answer for six hours. `js/coding.js` renders them and falls back to a dated snapshot if a site is unreachable. Fonts load from Google Fonts and organization logos from GitHub.

- **Open source:** one tile per organization (logo and merged-PR count). Selecting a tile opens a panel with its pull requests. Edit the `PRS`, `ORGS` and `FEATURED` data in the script.
- **Projects:** 3D cards built from the `PROJECTS` list, each with an illustration in `img/projects/`; selecting one opens its details.
- **Resume:** `Shubham_Kumar_Resume.pdf` is printed from `resume-source.html` (not deployed). To update it, edit the HTML and run Chrome headless with `--print-to-pdf`.
- **Themes:** light and dark mode follow the device setting, and the nav toggle saves a choice in the browser.

## Update

Edit `index.html` and push to `main`. Vercel redeploys automatically.

To preview locally, open `index.html` in a browser.
