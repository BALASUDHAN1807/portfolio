# Portfolio

My personal website: nine projects, led by a 3D character who watches you, reacts to clicks and builds each project out of dots.

**Live:** https://portfolio-balasudhan.vercel.app

![The first screen: my name in crimson behind a hooded character with a glowing visor](assets/share.jpg)

## The problem

Recruiters give a portfolio about a minute. This one shows who I am and what I built at once, and every project has a live demo, its code and a measured result.

## What it does

- **Scroll:** the character burns away, only his visor flies across, and he forms again beside the next project
- **Dots:** 18,000 points become a hand, a chip, a map of Tamil Nadu and a trophy
- **Menu:** the camera dives into his visor and comes out in the next section
- **Write to me:** the contact page prepares your message for LinkedIn or email. Nothing is stored
- **Play:** the 8 Puzzle card is a working puzzle that A* can solve in front of you
- **Click him.** Three times, if you dare
- **Works for everyone:** without 3D, with reduced motion or on a slow phone, the full content is still there

## How it works

No framework, no build step, no backend.

| File | What it does |
|---|---|
| `index.html` | All the words. They show before any 3D loads |
| `style.css` | Colours, lettering and layout |
| `site.js` | Page transitions, headings, counters |
| `puzzle.js` | The playable 8 Puzzle: A* against BFS, running in the page |
| `character.js` | The character, lights, dots and lens effects in Three.js and GLSL |
| `assets/character.bin` | The sculpted character: an original shape made in code, compressed to 1 MB |
| `email.txt` | Contact address. It appears on the site only if the file holds one |
| `vercel.json` | Security headers |

## Run it

```
python -m http.server 8000
```

Open http://localhost:8000. Vercel publishes every push to `main`.

## Credits

[Three.js](https://threejs.org) and [Lenis](https://github.com/darkroomengineering/lenis) (MIT), fonts Anton and Barlow (SIL Open Font License), Tamil Nadu outline from [svg-maps](https://github.com/VictorCazanave/svg-maps) (CC BY 4.0).

## Author

Balasudhan R
