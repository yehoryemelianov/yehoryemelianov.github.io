# Yehor Yemelianov — Personal Site & CV

A one-page CV site built with plain HTML, CSS and vanilla JavaScript (no dependencies).

## What's on the page
- **Hero:** name, focus area, availability, links to the PDF CV, email (click to copy), GitHub and LinkedIn.
- **About & availability:** short summary, role type, work status, languages.
- **Experience:** research internship at Poznań University of Technology, plus earlier work.
- **Projects & coursework:** Edge AI human-detection benchmark (thesis), PoE Craft Helper, selected coursework.
- **Skills:** AI/CV, programming, hardware & systems.
- **Interests:** edge hardware tinkering and what I'm currently exploring.
- **Contact:** email and LinkedIn.

## Features
- Light / dark theme (follows the system setting, remembers your choice).
- **Save PDF** button prints the page as a clean CV: interactive parts are hidden, the phone number and full contact line appear, and a GDPR/RODO consent clause is added at the bottom.
- Respects the "reduce motion" system setting.
- Hosting files: `404.html`, `robots.txt`, `sitemap.xml`, `.htaccess` (Apache/cPanel) and `_headers` (Cloudflare Pages / Netlify).

## Before publishing
- Replace `your-domain.com` in `sitemap.xml` with the real domain, and uncomment the `Sitemap:` line in `robots.txt`.
- Keep `assets/Yehor_Yemelianov_CV.pdf` in sync with the page content.
- Optional: replace the `YY` initials avatar with a photo (`<img src="assets/avatar.jpg" alt="Yehor Yemelianov" />`).

## Run locally
```
python -m http.server 8000
```
Then open http://localhost:8000.
