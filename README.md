# Portfolio

My personal website: nine projects, led by a moving 3D portrait of me.

**Live:** https://portfolio-balasudhan.vercel.app

![The first screen: my name in crimson letters with me in front of it](assets/share-3d.jpg)

## The problem

Recruiters give a portfolio about a minute. This one shows who I am and what I built at once, and every project has a live demo, its code and a measured result.

## What it does

- **The 3D me:** I type, my laptop breaks into sparks, I stand up and look at you. The scroll wheel moves me, frame by frame
- **Move your mouse:** I look where you go. A click sends a shock wave through the picture
- **Scroll:** I break up into points of light and form again beside the next project, while its name storms past
- **Year dial:** my way from the first college year to graduation, turning around me
- **The door:** it opens into a room of curved screens with six more projects
- **Skill balls:** they fall, pile up, and can be pushed, picked up and thrown
- **Dots:** 18,000 points become a hand, a chip, a map of Tamil Nadu and a trophy
- **Menu:** the camera dives in and comes out in the next section
- **Write to me:** the contact page prepares your message for LinkedIn or email. Nothing is stored
- **Play:** the 8 Puzzle card is a working puzzle that A* can solve in front of you
- **Works for everyone:** without 3D, with reduced motion or on a slow phone, the full content is still there

## How it works

No framework, no build step, no backend.

| File | What it does |
|---|---|
| `index.html` | All the words. They show before any 3D loads |
| `style.css` | Colours, lettering and layout |
| `site.js` | Page transitions, headings, counters |
| `scenes.js` | The words that light up, the year dial, the door and its room, the skill balls |
| `boot.js` | Closes the curtain while the 3D loads. It opens after four seconds at the latest |
| `puzzle.js` | The playable 8 Puzzle: A* against BFS, running in the page |
| `stage.js` | The portrait in the scene, the points of light he forms from, the red light, dots and lens effects in Three.js and GLSL |
| `film.js` | Plays the portrait: 179 frames without background, decoded just before they are needed |
| `assets/film-*.bin`, `film.json` | The frames (6 MB), and where my eyes are in each one, so I stay steady while the camera moves |
| `email.txt` | Contact address. It appears on the site only if the file holds one |
| `vercel.json` | Security headers |

## Run it

```
python -m http.server 8000
```

Open http://localhost:8000. Vercel publishes every push to `main`.

## Credits

The moving portrait was made with Google Gemini from my own photo. The background was removed with [Robust Video Matting](https://github.com/PeterL1n/RobustVideoMatting).

[Three.js](https://threejs.org) and [Lenis](https://github.com/darkroomengineering/lenis) (MIT), fonts Anton and Barlow (SIL Open Font License), Tamil Nadu outline from [svg-maps](https://github.com/VictorCazanave/svg-maps) (CC BY 4.0).

## Author

Balasudhan R
