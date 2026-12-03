# Driver headshots

This folder holds the headshots that appear in the Formation Lap race boxes.
Until a file is here, each box shows a silhouette placeholder.

## What to add

| File name | Driver | Shows up in |
| --- | --- | --- |
| `VER.png` | Max Verstappen | 19 race boxes |
| `PER.png` | Sergio Pérez | 2 race boxes (Saudi Arabia, Azerbaijan) |
| `SAI.png` | Carlos Sainz | 1 race box (Singapore) |

- **Format:** PNG (a transparent background looks best on the coloured boxes). JPG or WebP also work if you change the extension in the data file.
- **Shape:** square, head and shoulders, face centred. The slot crops to a square with `background-size: cover`.
- **Size:** about 200 × 200 px is plenty; the slot is at most 40 px wide.
- **File names are case-sensitive** on most web servers, including GitHub Pages: `VER.png`, not `ver.png`.

## How it connects

1. The paths live in `data/season-2023.json`, under `drivers` → each driver's `"photo"` (e.g. `"images/drivers/VER.png"`).
2. `showPhotos()` in `script.js` tries to load each path. If the file exists, it fills every photo slot for that driver; if not, the placeholder stays.
3. No code changes needed: drop the files in this folder, refresh, done.

To use a different file name or folder, change the `"photo"` path in the data file.

## Champions in the Long Run card (1990 to 2025)

The black season card in The Long Run shows the champion of the selected year. It looks for
`images/drivers/CODE.png`, using these codes (the same square, head-and-shoulders format as above):

| File | Champion |
| --- | --- |
| `SEN.png` | Ayrton Senna |
| `MAN.png` | Nigel Mansell |
| `PRO.png` | Alain Prost |
| `MSC.png` | Michael Schumacher |
| `HIL.png` | Damon Hill |
| `VIL.png` | Jacques Villeneuve |
| `HAK.png` | Mika Häkkinen |
| `ALO.png` | Fernando Alonso |
| `RAI.png` | Kimi Räikkönen |
| `HAM.png` | Lewis Hamilton |
| `BUT.png` | Jenson Button |
| `VET.png` | Sebastian Vettel |
| `ROS.png` | Nico Rosberg |
| `VER.png` | Max Verstappen (also used in Formation Lap) |
| `NOR.png` | Lando Norris |

The codes live in `data/champions-1990-2025.json` (the `"code"` of each season). Any file you
don't add simply shows the silhouette.

## Before you push to GitHub

Only add photos you're allowed to use. Official F1 and team images are usually copyrighted; Wikimedia Commons photos are often free to use with attribution. If a licence asks for credit, add it to the footer in `index.html`.
