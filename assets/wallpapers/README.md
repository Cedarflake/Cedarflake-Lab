# Wallpapers

Download a PNG to use as a wallpaper. The three original illustrations have separate desktop and phone compositions with editable SVG artwork.

## After Hours · 花店打烊后

A black cat watches a moth while the moon blooms in a florist’s window.

[<img src="./after-hours/source/after-hours-desktop.svg" alt="After Hours desktop" width="640">](./after-hours/after-hours-desktop.png)
[<img src="./after-hours/source/after-hours-phone.svg" alt="After Hours phone" width="162">](./after-hours/after-hours-phone.png)

| Edition | Wallpaper | Editable artwork |
| --- | --- | --- |
| Desktop | [3840 × 2160 PNG](./after-hours/after-hours-desktop.png) | [Landscape SVG](./after-hours/source/after-hours-desktop.svg) |
| Phone | [2160 × 4800 PNG](./after-hours/after-hours-phone.png) | [Portrait SVG](./after-hours/source/after-hours-phone.svg) |

## Sea Mail · 海风来信

An airmail envelope catches the wind and sails alongside a flying fish.

[<img src="./sea-mail/source/sea-mail-desktop.svg" alt="Sea Mail desktop" width="640">](./sea-mail/sea-mail-desktop.png)
[<img src="./sea-mail/source/sea-mail-phone.svg" alt="Sea Mail phone" width="162">](./sea-mail/sea-mail-phone.png)

| Edition | Wallpaper | Editable artwork |
| --- | --- | --- |
| Desktop | [3840 × 2160 PNG](./sea-mail/sea-mail-desktop.png) | [Landscape SVG](./sea-mail/source/sea-mail-desktop.svg) |
| Phone | [2160 × 4800 PNG](./sea-mail/sea-mail-phone.png) | [Portrait SVG](./sea-mail/source/sea-mail-phone.svg) |

## In Bloom · 闻香

A face appears in the space between a poppy and a crown of flowers.

[<img src="./in-bloom/source/in-bloom-desktop.svg" alt="In Bloom desktop" width="640">](./in-bloom/in-bloom-desktop.png)
[<img src="./in-bloom/source/in-bloom-phone.svg" alt="In Bloom phone" width="162">](./in-bloom/in-bloom-phone.png)

| Edition | Wallpaper | Editable artwork |
| --- | --- | --- |
| Desktop | [3840 × 2160 PNG](./in-bloom/in-bloom-desktop.png) | [Landscape SVG](./in-bloom/source/in-bloom-desktop.svg) |
| Phone | [2160 × 4800 PNG](./in-bloom/in-bloom-phone.png) | [Portrait SVG](./in-bloom/source/in-bloom-phone.svg) |

## FUGENE 05 · MEGAREX

[<img src="./fugene-05/fugene-05-desktop.png" alt="Gummy bears on a pink background surrounding the FÜGENE 05 wordmark" width="640">](./fugene-05/fugene-05-desktop.png)
[<img src="./fugene-05/fugene-05-phone.png" alt="FÜGENE 05 phone wallpaper with a centered wordmark and credits near the bottom" width="162">](./fugene-05/fugene-05-phone.png)

[3840 × 2160 desktop PNG](./fugene-05/fugene-05-desktop.png) · [2160 × 4800 phone PNG](./fugene-05/fugene-05-phone.png) · [Layout and masks](./fugene-05/source/extend.mjs)

Both unofficial adaptations extend the candy arrangement, lighting and print texture using samples from the [original MRX-173 cover by MEGAREX](https://www.megarex.info/mrx-173fg). The desktop version keeps the entire square between two 840-pixel margins. The phone version centers the wordmark, softens the candy behind the clock and moves the two original credit lines near the bottom. Redistribution rights for the cover artwork need review.

## Render the original illustrations

Each `source/` SVG contains its own paths, colors, and print textures. Edit its named groups in a vector editor. The `print-texture` group controls the paper grain.

Use Node.js 22 and pnpm from the repository root. To keep the renderer separate from the workspace, install it once in a temporary directory. In PowerShell, run

```powershell
$tools = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid()))).FullName
pnpm --dir $tools add @resvg/resvg-js@2.6.2
```

Pass the directory containing the renderer's `node_modules` to the script. The first command exports the six SVG illustrations as PNGs. The second checks dimensions and compares each file with a fresh render without writing files.

```powershell
node assets/wallpapers/render.mjs $tools
node assets/wallpapers/render.mjs $tools --check
```

## Render the album wallpapers

Save the [4000 × 4000 cover JPEG](https://static.wixstatic.com/media/24b5c2_14db8e18c2f54152987989074a6e8901~mv2.jpg) outside the repository. Set `$cover` to its local path. The [extension script](./fugene-05/source/extend.mjs) runs offline. Its check compares the decoded PNG pixels with a fresh render.

```powershell
$tools = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid()))).FullName
pnpm --dir $tools add sharp@0.35.5
node assets/wallpapers/fugene-05/source/extend.mjs $tools $cover
node assets/wallpapers/fugene-05/source/extend.mjs $tools $cover --check
node assets/wallpapers/fugene-05/source/extend.mjs $tools $cover --phone
node assets/wallpapers/fugene-05/source/extend.mjs $tools $cover --phone --check
```
