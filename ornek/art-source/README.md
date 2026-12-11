# Selected ornament references

The user selected examples 1, 4 and 6 from a reference sheet showing these images
in Aida Kuatkyzy's *Kazakh Ornaments Classification* educational dataset:

- Paired curls: [zoo_006.png](https://github.com/909meters/transfer-learning-kazakh-ornaments/blob/main/Dataset/Zoo/zoo_006.png)
- Cutout medallion: [zoo_055.png](https://github.com/909meters/transfer-learning-kazakh-ornaments/blob/main/Dataset/Zoo/zoo_055.png)
- Closed composition: [zoo_070.png](https://github.com/909meters/transfer-learning-kazakh-ornaments/blob/main/Dataset/Zoo/zoo_070.png)

`selected-ornaments.png` is a transparent three-column redraw made with image
generation using those three source images as references. Cleanup smooths the
small raster originals and slightly widens narrow strokes and openings. The
paired silhouette, medallion cutouts and closed outline are retained. These are
game adaptations; the descriptive labels are not verified historical names.

The atlas is the editable source, not a runtime download. Run
`node ornek/tools/make-ornaments.cjs` to fit its three columns into local masks.
The first tile uses one half of the paired curls; the next three show the paired
curls, the medallion and the closed ornament. Values 32 and 64 pair and rotate the preceding mask.

`high-ornaments.png` is a six-cell (three columns, two rows) transparent atlas
generated from the selected silhouettes for values 128 through 4096. It uses
broad horn curls, large openings and distinct diamond, square, cross, octagonal,
starred and rounded outlines instead of miniature copies of earlier tiles.
These are new game compositions inspired by the references, not historical
names or exact reproductions. Ranks 13–30 reuse these six large motifs with
a circle, rounded-square or octagonal frame. Each mask is composed directly
from its source motif, so detail does not grow recursively. Numbers identify
the exact value; merging briefly shows the two inputs before the final motif.
Then run `node ornek/tools/make-brand.cjs` for Android/web branding.

Both scripts accept `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` for an existing local
Playwright/Chromium installation. No network connection is needed to run them.
