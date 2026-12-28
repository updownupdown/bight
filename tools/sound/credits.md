# The sounds of Bight

Every sound is put together by a recipe in `tools/sound/` from the recordings below: cut, slowed or quickened, filtered and laid over each other. All of them were given to the public domain by the people who made them (CC0 1.0), so nobody has to be named. They are named anyway, with thanks.

Most come by way of [FSD50K](https://doi.org/10.5281/zenodo.4060432) (Fonseca, Favory, Pons, Font and Serra, Universitat Pompeu Fabra), whose lists are under CC BY 4.0, in the copy kept by [sfx-skill](https://github.com/owoevan-dev/sfx-skill). A few long ones of sea, wind, stream and night come by way of [oceans-symphony](https://github.com/penumbrias/oceans-symphony), as their makers put them on Freesound. The recordings themselves are not in this repository; `tools/sound/sources.csv` says where each one is fetched from and what it must add up to.

To make them again: `pip install numpy scipy soundfile`, have `ffmpeg` with Opus, then `python tools/sound/make.py`. The finished packs are in `src/sound/packs`.
