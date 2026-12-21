# IDLE REEF

![A coral reef on a black screen, with a triggerfish, two butterflyfish, a seahorse and a shoal](media/card.png)

An ode to the underwater screen saver of 1998. The best thing that computer
did, it did when you left the room: you came back and there was a reef where
the spreadsheet used to be. Then you touched the mouse and it was over.

This is that reef, and it keeps the old rule. **It only comes if you do
nothing.** The longer you do nothing, the better the company. Any key, click,
touch or nudge of the mouse ends it.

![Fish crossing the reef](media/reef.gif)

## How to do nothing

1. Open the page. A small preview runs in *Display Properties*.
2. Leave the mouse alone for a minute, or press **Preview** (or **Stop**, on
   the taskbar) to begin at once in full screen.
3. Wait. The first fish comes right away. The others need more nothing.
4. When you give in, the computer tells you how long you lasted and how far
   away the next visitor was.

Whoever you met is kept in **Visitors**, with your longest nothing. The rest
stay as silhouettes.

| Seconds of nothing | Visitor |
| ---: | --- |
| 2 | Blue-blotch butterflyfish |
| 14 | Chevron butterflyfish |
| 30 | Queen triggerfish |
| 50 | Shoal of anthias |
| 75 | Seahorse |
| 110 | Spotted ray |
| 160 | Moon jelly |
| 230 | Dolphin |
| 330 | Sea turtle |
| 600 | Someone very large |

The sea goes quiet a little before the last one. Time only counts while the
page is on screen.

## Settings

- **Wait**: minutes of nothing before the reef starts by itself, 1 to 60.
- **Colors**: 256 Colors, High Color (16 bit) or True Color. The first two
  dither every frame down to what a display of the time could show.
- **Sound of water**: a low hum, bubbles, and one song. Browsers allow sound
  only after you have clicked something on the page.

## Run it locally

No build and no dependencies, only a static server:

```bash
python3 -m http.server 9213
```

Then open http://localhost:9213.

## How it is made

There are no image or audio files in the reef. Everything is computed when
the page opens.

- **Sculpting** (`src/sculpt.js`). Each coral or fish is drawn as a flat white
  shape. The distance from every pixel to the edge becomes a height, noise
  adds the texture, the slope becomes a normal, and one flash light from the
  upper left does the rest. That gives the look of a photo cut out on black.
- **Swimming** (`src/world.js`). A fish is a flat card bent column by column.
  Each column has its own angle, so a tail that swings toward you gets shorter
  and taller. Dolphin and whale beat up and down, the ray ripples its wings,
  the turtle rows. They swim in bursts and glides.
- **Display**. 480 lines, at most 30 frames a second, with an ordered dither.

| File | What it holds |
| --- | --- |
| `src/sculpt.js` | noise, shapes, light |
| `src/reef.js` | the two banks of coral |
| `src/fauna.js` | the ten visitors |
| `src/world.js` | who comes and when, swimming, bubbles, dither |
| `src/sound.js` | hum, bubbles, song |
| `src/main.js`, `src/shell.css` | the computer around it |

To meet someone early while working on the code, open the console during the
reef and run `reef.skip(590)`. It counts as cheating.

## Names and marks

A tribute, not a recreation. The reef, the animals, the icons and the sounds
are original, and nothing was copied or traced from the screen saver that
inspired it. Not affiliated with Microsoft.
