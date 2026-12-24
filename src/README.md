# Exhibidor 3D

Fuente de `assets/vidrios.js`. Para recompilar:

    npm i three@0.170.0 esbuild
    npx esbuild src/vidrios.js --bundle --minify --format=iife --target=es2020 --outfile=assets/vidrios.js
