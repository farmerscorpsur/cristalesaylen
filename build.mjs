// Arma una página HTML por sección a partir de index.html, más sitemap.xml y robots.txt.
// Se edita index.html y después se corre: node build.mjs
// Si cambia el dominio, alcanza con tocar SITE.
import fs from 'node:fs';

const SITE = 'https://cristalesaylen.pages.dev/';
const src = fs.readFileSync('index.html', 'utf8');

const a = src.indexOf('const $=i=>document.getElementById(i);\nconst fmt'), b = src.indexOf('/* router */');
if (a < 0 || b < a) throw new Error('No encuentro el código de las páginas en index.html');
const { P, SV, SEO, NAV, PICS, svPage, zoom, u } = new Function('matchMedia', 'document', 'window', 'function tess' + src.split('function tess')[1].split('\n')[0] + '\n' +
  src.slice(a, b).replace(/^function tess.*$/m, '') + '\nreturn {P,SV,SEO,NAV,PICS,svPage,zoom,u}')(() => ({ matches: false }), {}, {});

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const put = (h, tag, v) => { const o = `<!--${tag}-->`, c = `<!--/${tag}-->`, i = h.indexOf(o), j = h.indexOf(c); if (i < 0 || j < i) throw new Error('Falta la marca ' + tag); return h.slice(0, i + o.length) + v + h.slice(j); };
const abs = (k) => SITE + (k === 'inicio' ? '' : k);
const ZONAS = ['Lomas de Zamora', 'Banfield', 'Temperley', 'Turdera', 'Adrogué', 'Remedios de Escalada', 'Lanús', 'Lanús Este'];
const negocio = {
  '@type': 'HomeAndConstructionBusiness', '@id': SITE + '#negocio', name: 'Cristales Aylén', alternateName: ['Cristales Aylen', 'Vidriería Cristales Aylén'],
  description: SEO.inicio[1], url: SITE, telephone: '+54 11 4245-3200', email: 'miguelnayar@hotmail.com', foundingDate: '1999',
  image: SITE + 'img/og/inicio.jpg', logo: SITE + 'assets/brand/logos/cristales-aylen-icon-color.svg',
  address: { '@type': 'PostalAddress', streetAddress: 'Colombres 917', addressLocality: 'Lomas de Zamora', addressRegion: 'Buenos Aires', addressCountry: 'AR' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+54 9 11 6462-5899', availableLanguage: 'es', areaServed: 'AR' },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '15:00' }, { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '09:00', closes: '12:00' }],
  areaServed: ZONAS.map((name) => ({ '@type': 'Place', name })), sameAs: ['https://www.instagram.com/cristalesaylen/'],
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Servicios de vidriería', itemListElement: SV.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.t, url: abs(s.id) } })) },
};
const nombre = (k) => SV.find((s) => s.id === k)?.t || NAV.find((n) => n[0] === k)?.[1] || { zonas: 'Zonas', cotizar: 'Pedir presupuesto' }[k];

const keys = Object.keys(SEO);
for (const k of [...Object.keys(P), ...SV.map((s) => s.id)]) if (!SEO[k]) throw new Error('Falta el título de ' + k);
for (const k of keys) {
  const sv = SV.find((s) => s.id === k), [t, d] = SEO[k];
  const og = `${SITE}img/og/${sv ? k : 'inicio'}.jpg`;
  const graph = [negocio];
  if (k !== 'inicio') graph.push({ '@type': 'BreadcrumbList', itemListElement: [['Inicio', abs('inicio')], ...(sv ? [['Servicios', abs('servicios')]] : []), [nombre(k), abs(k)]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  if (sv) graph.push({ '@type': 'Service', name: sv.t, serviceType: sv.t, description: sv.intro, url: abs(k), image: og, provider: { '@id': SITE + '#negocio' }, areaServed: negocio.areaServed });
  const head = `
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${abs(k)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cristales Aylén">
<meta property="og:locale" content="es_AR">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:url" content="${abs(k)}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
`;
  let body = sv ? svPage(sv) : P[k]();
  if (k === 'obras') body = body.replace('id="gal"></div>', () => `id="gal">${PICS.map((p) => zoom(p.n)).join('')}</div>`);
  let h = put(src, 'seo', head);
  h = put(h, 'app', body);
  h = put(h, 'nav', NAV.map(([n, l]) => `<li><a href="${u(n)}" data-n="${n}">${l}</a></li>`).join(''));
  h = put(h, 'fsv', SV.slice(0, 7).map((s) => `<li><a href="${u(s.id)}">${s.t}</a></li>`).join(''));
  h = h.replace(/<main id="app"[^>]*>/, `<main id="app" tabindex="-1" data-k="${k}">`);
  fs.writeFileSync(k === 'inicio' ? 'index.html' : k + '.html', h);
}
const hoy = new Date().toISOString().slice(0, 10);
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${keys.map((k) => `<url><loc>${abs(k)}</loc><lastmod>${hoy}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(keys.length + ' páginas');
