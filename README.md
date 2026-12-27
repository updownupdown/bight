# Bight

A 2D raft and diving game for phones, in planning. What is here now is a **rough test of the core, in plain shapes**. It asks two questions: is one dive fun by itself, and should the phone be held upright or sideways? The look, the story and the sailing come later.

**Try it:** https://updownupdown.github.io/bight/ (made for a phone, and it can be installed)

## How it plays

- **Dive.** Tap the water at either end of the raft. A stone takes you down. One thumb slides anywhere to swim. A tap with the other takes what is ringed, and a hold lets go of the last thing on your cord.
- **Weight.** Iron drags you down and barrels lift you up. When your heart starts to beat and the dark closes in, you have only just enough breath to get up *with what you carry*. Let something go and the dark draws back.
- **Out of air.** The haul sinks. If it lands on rock or a ledge you can go back for it. If not, it is gone.
- **Light and life.** Your jar glows when you move fast. That scares the fish you could eat, and draws the hunter you would rather not meet.
- **The raft.** Drag things onto the deck or under it. It leans to where the weight is, and the water climbs its side. Floats lift from below, low iron steadies it, copper pots hold air for a longer dive, and timber at an end makes it wider.
- **Daylight.** The sun sinks while you are in the water. When it is down, it is time to sail.
- **Sail.** Tap the sail. Slide a thumb to lean against the swell, or things slide off. Each place lies deeper than the last.

On a computer: arrow keys swim, space is the other thumb (tap and hold), Enter dives, N sails, T opens the tech tree.

## The tech tree

Tap **Tech tree** on the raft or in the menu. Filled steps work in this build. Dashed ones are planned and do nothing yet. Tap a step to read what it does, what it costs you, which finds you take apart to learn it, and what it leads to.

It is plain data in `src/tech.js`, checked by `test/tech.test.mjs`. Set `SHOW_TREE` there to `false` and it is gone from the game, with nothing else changed. When a step gets built, give it `now` and `how`.

## How it's made

Plain JavaScript modules and one 2D canvas, with no framework and no images. The game never touches the drawing, so the look can be replaced whole.

| File | What it does |
| --- | --- |
| `src/things.js` | What can be hauled up, and what it weighs in and out of the water |
| `src/site.js` | Lays out a place to dive: shelves, a chasm, ledges, wrecks, life |
| `src/dive.js` | One dive: swimming, breath, weight, light, the hunter |
| `src/raft.js` | Tilt, waterline, sliding cargo |
| `src/run.js` | Dives and crossings, one after another |
| `src/tech.js` | The tech tree, as data |
| `src/treeview.js` | Shows the tree and moves it with a thumb |
| `src/draw.js` | Plain shapes. The part to throw away |
| `src/input.js`, `sound.js`, `main.js` | Thumbs, a little sound, and the loop |
| `src/bot.js` | A diver that plays by itself, to test the numbers |

```sh
npm start                  # play it locally
npm test                   # rules, and real touches at both shapes of screen
node tools/people.mjs      # how careful and reckless divers get on
node tools/voyage.mjs      # whole voyages, stowed well and badly
```

Pushing to `main` runs the tests and publishes to GitHub Pages.
