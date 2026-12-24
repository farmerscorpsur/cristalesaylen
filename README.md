# Cristales Aylén

Se edita solo `index.html`. Después de cada cambio, antes de subir:

    node build.mjs

Eso vuelve a armar las páginas (`mamparas.html`, `espejos.html`, etc.), `sitemap.xml` y `robots.txt`. No edites esas páginas a mano: se pisan.

- Títulos y descripciones para Google: constante `SEO` en `index.html`.
- Dominio: constante `SITE` en `build.mjs`.
- Foto para compartir de cada servicio: `img/og/<servicio>.jpg`, 1200x630.
