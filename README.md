# Portfolio

My personal website: nine projects, led by a moving 3D portrait of me.

**Live:** https://portfolio-balasudhan.vercel.app

![The first screen: my name in crimson letters with me in front of it](public/assets/share-film.jpg)

## The problem

Recruiters give a portfolio about a minute. This one shows who I am and what I built at once, and every project has a live demo, its code and a measured result.

## What it does

- **The 3D me:** I type, my laptop breaks into sparks, I stand up and look at you. The scroll wheel moves me, frame by frame
- **Move your mouse:** I look where you go. A click sends a shock wave through the picture
- **Scroll:** I break up into points of light and form again beside the next project, while its name storms past
- **Year dial:** my way from the first college year to graduation, turning around me
- **The door:** it opens into a room of curved screens with six more projects
- **Skill rings:** my tools travel round three rings. Drag to spin them, touch a tool to see where I used it
- **Dots:** 18,000 points become a hand, a chip, a map of Tamil Nadu and a trophy
- **Menu:** the camera dives in and comes out in the next section
- **Write to me:** the contact page prepares your message for LinkedIn or email. Nothing is stored
- **Play:** the 8 Puzzle card is a working puzzle that A* can solve in front of you
- **Works for everyone:** without 3D, with reduced motion or on a slow phone, the full content is still there

## How it works

A Flask app in Python writes the page, solves the puzzle and draws the dial. JavaScript only does what a browser can't do in Python: 3D, scrolling and touch.

```
portfolio/content.py --> app.py + templates/ --> the page --> your browser
                         app.py /api/solve   <--> the puzzle card
my film --> tools/film.py --> public/assets/film3 --> public/stage.js (3D)
```

| Python | What it does |
|---|---|
| `app.py` | The web app: the page, the puzzle solver's address and the 404 page |
| `portfolio/content.py` | Every word on the site. Change a text here and the page follows |
| `portfolio/puzzle.py` | The 8 Puzzle: A* against BFS |
| `portfolio/dial.py` | The year dial as an SVG picture |
| `portfolio/rings.py`, `icons.json` | The skill rings, and logo colours that stay readable on black |
| `tools/film.py` | Cuts me out of a film, follows my eyes and packs the frames |
| `tools/picture.py` | The same for a single picture |
| `tests/test_site.py` | 20 tests for the page, the solver, the logos and bad inputs |

| Browser | What it does |
|---|---|
| `public/stage.js`, `film.js` | The moving portrait, the dots and the lens effects in Three.js and GLSL |
| `public/scenes.js` | The words that light up, the dial's hand, the door and its room, the rings |
| `public/site.js`, `boot.js`, `puzzle.js` | Loading, menu, contact form and the puzzle board |
| `public/style.css`, `templates/` | How everything looks |

`email.txt` holds the contact address. It appears on the site only if the file holds a real one. `vercel.json` sets the security rules.

## Run it

You need Python 3.12 or newer.

```
pip install -r requirements.txt
python app.py
```

Open http://localhost:8000. Tests: `pip install pytest`, then `python -m pytest`.

Vercel publishes every push to `main`.

## Credits

The film and the pictures of me were made with Google Gemini from my own photo. The background was removed with [Robust Video Matting](https://github.com/PeterL1n/RobustVideoMatting).

[Three.js](https://threejs.org) and [Lenis](https://github.com/darkroomengineering/lenis) (MIT), fonts Anton and Barlow (SIL Open Font License), logos from [Simple Icons](https://simpleicons.org) (CC0, the logos belong to their owners), Tamil Nadu outline from [svg-maps](https://github.com/VictorCazanave/svg-maps) (CC BY 4.0).

## Author

Balasudhan R
