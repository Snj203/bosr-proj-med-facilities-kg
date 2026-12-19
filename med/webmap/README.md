# Healthcare access in Kyrgyzstan — interactive map

**Live: https://med-fac-interactive-map.minbsanj900.workers.dev/**

A static web page (no server, no build step). Open `index.html` in a browser, or host the folder anywhere.

```
webmap/
  index.html, app.js, style.css   the page
  lib/                            Leaflet 1.9.4 (bundled, works offline)
  data/kg_grids.js                ~1 km grids: speeds, population, travel times, weighted access
  data/kg_vectors.js              borders, main roads, facilities, case studies, suggested sites
  data/kg_relief.js               offline shaded relief
```

The three `data/` files are written by section 11 of `kg_health_access.ipynb` (locally into `webmap/data/`;
on Kaggle into `webmap_data.zip` in the notebook output). To update the map, replace the `data/` folder.

The current `data/` matches the paper (revision 3): 1,476 facilities, including the five district hospitals
missing from OpenStreetMap (Kazarman, Kanysh-Kiya, Kyzyl-Suu, Bakai-Ata, Semetey). The folder is ready to
upload as is; after a redeploy, the screenshot used as Figure 1 of the paper can be retaken.

## Publish on Cloudflare Pages

**Dashboard (no tools needed)**
1. Cloudflare dashboard → *Workers & Pages* → *Create* → *Pages* → *Upload assets* (direct upload).
2. Give the project a name (it becomes `<name>.pages.dev`) and upload this `webmap` folder.
3. Deploy. To update later, open the project → *Create deployment* → upload the folder again.

**Command line (Node.js installed)**
```
npx wrangler pages deploy webmap --project-name <name>
```

All files are well under the Cloudflare Pages limit of 25 MiB per file (total ≈ 4.6 MB).

The online backgrounds (Esri Terrain / Light gray) need internet; *Relief* works offline.
Attribution: OpenStreetMap contributors (ODbL), OCHA COD-AB (CC BY-IGO), WorldPop (CC BY 4.0),
USGS GMTED2010, Esri tiles.
