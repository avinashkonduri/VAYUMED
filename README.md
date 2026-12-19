# VAYUMED Medical Equipment Website

Static responsive website using HTML, custom CSS, and vanilla JavaScript.

## Pages
- `index.html` — home / category preview
- `equipment.html` — equipment tiles and search
- `product.html?id=...` — legacy link that redirects to the matching static category page

## Equipment catalog included
- Oxygen concentrators: 5 LPM, 10 LPM
- Oxygen cylinders: B Type, Jumbo
- Wheelchairs
- Beds: 2-function manual, 3-function electric, 5-function electric
- Suction machines: single jar, double jar
- BiPAP: ResMed, Philips, Oxymed, BMC
- CPAP: ResMed, Philips
- DVT compression machine
- Syringe pumps
- Patient monitors: 3-parameter, 5-parameter
- ABPM machine

## Run locally
Open `index.html` directly or use VS Code Live Server.

## Lead gate / Google Sheets
The site requires Full Name, a valid Indian mobile number, and Email before unlocking detailed model options and WhatsApp product enquiries. The unlock is saved in `sessionStorage` for the current browser tab session.

The Apps Script endpoint is configured in assets/app.js. The no-cors request cannot confirm that a lead was saved. Verify the destination sheet before launch.

Important: a client-side gate is not real security. The product metadata is shipped to the browser in JavaScript. If product details must be inaccessible before form submission, move the product data behind a backend and verify access server-side.

## SEO and publishing

Run `node build-seo.cjs` after editing assets/catalogue.js, the product.html template or shared metadata. The script updates index.html, equipment.html, product.html, the 11 category pages, robots.txt and sitemap.xml. Edit the template instead of editing generated category pages directly. Keep the HTML marker comments intact.

Publish all root HTML files, assets/, robots.txt and sitemap.xml together. The configured public origin is https://www.vayumed.com/. Serve index.html at / and redirect alternate hosts and HTTP to the canonical HTTPS host. Preserve query strings for legacy product links. Product summaries and category links are public. Model lists and product enquiry buttons use the existing form. The rental filter shares the main catalogue canonical.

After DNS and HTTPS are active, verify that each sitemap URL returns HTTP 200 and the intended page. Verify ownership in Google Search Console and submit https://www.vayumed.com/sitemap.xml. Check rendered URLs, indexing and performance after launch. Test lead delivery separately.

## Reference-inspired layout
The design uses common healthcare UX patterns: service-led hero, clear rental/purchase CTA, scannable category cards, detail pages, phone CTA and support steps. It does not copy the reference websites' text, code or proprietary design assets.
