# Artwork

`play/workshop.png` is an original generated illustration of a Kazakh yurt textile
workshop, commissioned for this game. Its quiet center leaves room for the textile
decorations unlocked during play. This is stylized game art, not an ethnographic
reconstruction. The editable original was retained in the shared generated-images
workspace; the shipped PNG is self-contained.

The five local alpha masks in `play/ornaments/` reuse the user's selected Ornek
artwork. Ranks 01/02 derive from the paired-curl reference in Aida Kuatkyzy's
*Kazakh Ornaments Classification* educational dataset:
[zoo_006.png](https://github.com/909meters/transfer-learning-kazakh-ornaments/blob/main/Dataset/Zoo/zoo_006.png).
The medallions 07/08/11 are generated game adaptations of the selected family,
also informed by
[zoo_055.png](https://github.com/909meters/transfer-learning-kazakh-ornaments/blob/main/Dataset/Zoo/zoo_055.png)
and [zoo_070.png](https://github.com/909meters/transfer-learning-kazakh-ornaments/blob/main/Dataset/Zoo/zoo_070.png).
Their source atlases and fuller provenance remain in `ornek/art-source/`.

CSS composes these masks into strips, panels, cushions and rugs, keeping the large
horn shapes readable on small tiles. Names describe game stages. Merging is a game
mechanic, not a representation of traditional textile manufacturing.

`tools/make-brand.cjs` renders the paired-curl emblem into Android launcher/splash
assets and the local web icon. The bundled Nunito fonts are reused from Ornek.
