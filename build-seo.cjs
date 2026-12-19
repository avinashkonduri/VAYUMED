const fs = require("node:fs");
const products = require("./assets/catalogue.js");
const base = "https://www.vayumed.com/";
const read = file => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const esc = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const pathFor = p => (p.slug || p.id) + ".html";
const links = products.map(p => `<a href="${pathFor(p)}">${esc(p.title)}</a>`).join("\n                ");
const template = read("product.html");
const urls = [];
function page(file, title, description, p) {
  const home = file === "index.html";
  const legacy = file === "product.html";
  const url = base + (home ? "" : file);
  const photo = p ? "assets/equipment/" + p.id + ".jpg" : "assets/home-care.jpg";
  const alt = p ? "Example equipment for " + p.title : "One person holding another's hand";
  let html = p ? template : read(file);
  const org = { "@type":"Organization", "@id":base+"#organization", name:"VAYUMED", url:base,
    logo:base+"assets/vayumed-logo.png", telephone:"+919989271777" };
  const website = { "@type":"WebSite", "@id":base+"#site", name:"VAYUMED", url:base,
    publisher:{"@id":org["@id"]}, inLanguage:"en-IN" };
  const current = { "@type":file==="equipment.html" ? "CollectionPage" : "WebPage",
    "@id":url+"#page", url, name:title, description, inLanguage:"en-IN",
    isPartOf:{"@id":website["@id"]}, publisher:{"@id":org["@id"]} };
  const graph = [org,website,current];
  if (!home && !legacy) {
    const crumbs = [["Home",base],["Equipment",base+"equipment.html"]];
    if (p) crumbs.push([p.title,url]);
    current.breadcrumb = {"@type":"BreadcrumbList", itemListElement:crumbs.map(([name,item],i) =>
      ({"@type":"ListItem",position:i+1,name,item}))};
  }
  if (p) {
    current.mainEntity = {"@type":"Service",name:p.title+" rental and sales",
      serviceType:p.category,provider:{"@id":org["@id"]},url,description,image:base+photo};
    html = html.replace('id="detailCrumb">Details', 'id="detailCrumb">'+esc(p.title))
      .replace(/<!-- detail -->[\s\S]*?<!-- \/detail -->/, `<div id="productDetail" data-id="${p.id}" class="product-detail">
                    <div>
                        <img class="detail-photo" src="${photo}" alt="${esc(alt)}" width="900" height="650" fetchpriority="high">
                        <p class="detail-note">Example photo. The model and accessories available from VAYUMED may differ.</p>
                    </div>
                    <div class="detail-copy">
                        <p class="eyebrow">${esc(p.category.toUpperCase())}</p>
                        <h1>${esc(p.title)}</h1>
                        <p class="detail-desc">${esc(description)}</p>
                        <h2>Before you enquire</h2>
                        <p class="detail-desc">${esc(p.tip)}</p>
                        <div id="detailGateHint" class="gate-hint">
                            <p>Enter your contact details to view model options and enquire on WhatsApp.</p>
                            <button class="btn btn-primary open-gate">View options</button>
                        </div>
                        <div class="protected-content locked">
                            <h2>Models and options</h2>
                            <div class="variant-list"></div>
                            <h2>Check availability on WhatsApp</h2>
                            <div class="detail-actions">
                                <button class="btn btn-primary" id="rentalEnquiry">Ask about renting</button>
                                <button class="btn btn-outline-dark" id="salesEnquiry">Ask about buying</button>
                            </div>
                        </div>
                        <div class="detail-actions">
                            <a class="btn btn-outline-dark" href="tel:+919989271777">Call us</a>
                            <a class="text-link" href="equipment.html">All equipment &rarr;</a>
                        </div>
                        <p class="detail-note">For general information only. Consult your healthcare professional about equipment suitability and use.</p>
                    </div>
                </div>`);
  } else if (!legacy) {
    current.mainEntity = {"@type":"ItemList", name:"Medical equipment categories",
      itemListElement:products.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.title,url:base+pathFor(item)}))};
    html = html.replace(/<!-- categories -->[\s\S]*?<!-- \/categories -->/, `<!-- categories -->
            <nav class="category-links" aria-label="Equipment categories">
                ${links}
            </nav>
            <!-- /categories -->`);
  }
  if (!legacy) urls.push(url);
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<meta name="robots" content="${legacy ? "noindex,follow" : "index,follow,max-image-preview:large"}">`,
    '<meta name="theme-color" content="#082f49">',
  ];
  if (!legacy) {
    tags.push(`<link rel="canonical" href="${url}">`);
    const social = {"og:site_name":"VAYUMED","og:locale":"en_IN","og:type":"website","og:url":url,
      "og:title":title,"og:description":description,"og:image":base+photo,"og:image:alt":alt,
      "twitter:card":"summary_large_image","twitter:title":title,"twitter:description":description,
      "twitter:image":base+photo,"twitter:image:alt":alt};
    for (const [key,value] of Object.entries(social))
      tags.push(`<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${esc(value)}">`);
    tags.push(`<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@graph":graph}).replaceAll("<","\\u003c")}</script>`);
  }
  html = html.replace(/<!-- seo -->[\s\S]*?<!-- \/seo -->/, "<!-- seo -->\n    "+tags.join("\n    ")+"\n    <!-- /seo -->");
  fs.writeFileSync(file,html);
}
page("index.html","Medical Equipment Rental & Sales for Home Care | VAYUMED",
  "Rent or buy medical equipment for home care. Explore oxygen equipment, CPAP machines, wheelchairs and hospital beds with setup support from VAYUMED.");
page("equipment.html","Medical Equipment Catalogue for Rent or Purchase | VAYUMED",
  "Browse respiratory equipment, mobility aids, hospital beds and patient monitors. Compare models and contact VAYUMED for rental and purchase prices.");
page("product.html","Find Medical Equipment | VAYUMED","Find medical equipment for rental or purchase in the VAYUMED catalogue.");
for (const p of products) page(pathFor(p),p.seo,p.desc,p);
fs.writeFileSync("robots.txt", "User-agent: *\nAllow: /\nSitemap: "+base+"sitemap.xml\n");
fs.writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url=>"  <url><loc>"+url+"</loc></url>").join("\n")}
</urlset>
`);
