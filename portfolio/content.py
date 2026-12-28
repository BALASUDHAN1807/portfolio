"""Every word on the website. Change a text here and publish: the page follows."""
import re

SITE = "https://portfolio-balasudhan.vercel.app/"
GITHUB = "https://github.com/BALASUDHAN1807"
LINKEDIN = "https://www.linkedin.com/in/rbalasudhan"

TITLE = "Balasudhan R, AI and machine learning developer"
SUMMARY = (
    "Portfolio of Balasudhan R, computer science student at SRM. Nine working projects in AI, machine learning "
    "and software, each with a live demo, code and measured results."
)
SHARE = "I build AI that has to prove itself. Nine working projects, each with a live demo."

# The big name. "gap" leaves room for my head.
NAME = "BALASUDHAN"
GAP_AFTER = 4

# Menu: words and the section each one opens
MENU = [("Home", "top"), ("About", "about"), ("Work", "echogesture"), ("Wins", "wins"), ("Skills", "skills"), ("Contact", "contact")]

LEAD = "I build AI that has to prove itself."
NOW = "Computer science at SRM, class of 2028. Open to internships."
HINT = "Move your mouse. I'm watching."
PROOF = [
    ("9", "projects you can open right now"),
    ("84.1%", "of American signs read correctly by EchoGesture"),
    ("1", "hackathon award, among 30+ teams"),
]

ABOUT = "A project nobody can open is only a draft."
ABOUT_TEXT = [
    "So I finish things. I pick a problem that annoys me, build something that solves it, measure it honestly, and put it where people can use it.",
    "I'm an AI and machine learning engineer in the making. I've shipped a quality-control system for chips and a sign-language coach that runs inside the browser. Right now I'm looking for lung disease in CT scans.",
    "That's me, working.",
]

# Year on the dial, label, what, details
JOURNEY = [
    (2024.5, "2024", "Started computer science", "B.Tech at SRM Institute of Science and Technology, Kattankulathur. CGPA 8.34 out of 10 so far."),
    (2026.45, "2026", "Full-stack intern", "Tamizhan Skills, RISE program. Training and project work with MongoDB, Express, React and Node.js."),
    (2026.7, "Sep 2026", "Best Implementation Award", "Iridescence 1.0, 36 hours, more than 30 teams. We built CAREER//ZERO."),
    (2026.96, "Dec 2026", "Winter research intern", "Machine Vision Intelligence Lab, SRM. Finding lung disease in CT scans with deep learning, in a team of two."),
    (2028.4, "2028", "Graduating", "Before then I want an internship where something real has to be built."),
]

# The three big projects. number is the measured result, story explains how it was built.
WORK = [
    dict(
        id="echogesture",
        right=False,
        word="Sign",
        name="EchoGesture",
        text="Watches you sign a word in American or Indian Sign Language and tells you if you got it right. The video never leaves your device.",
        number=84.1,
        unit="%",
        about="of 258 real test videos read correctly, 100 American words",
        demo="https://echogesture.vercel.app",
        code="https://github.com/BALASUDHAN1807/echogesture",
        slow=False,
        shot="echogesture.webp",
        alt="EchoGesture confirming the sign for Help, with a drawing of the hands' path",
        story=[
            ("Problem", "People who learn sign language mostly practise alone. Nobody tells them if a sign was right."),
            ("Solution", "MediaPipe turns each camera picture into body and hand points. A small network, trained from scratch, reads those points and names the word. The American model is 1.7 MB and the Indian one 1.4 MB, so they run in the browser, even offline."),
            ("Hard part", "The browser had to give the same answers as the Python model, so the app was checked on the same test videos."),
            ("Indian Sign Language", "151 words. 91% of 498 test videos were read correctly, but the same few signers are probably in the training videos too, so expect less for new people."),
            ("Limits", "It knows single words, not sentences, and no Indian Sign Language teacher has checked the words yet. When it isn't sure, it says so."),
        ],
        tools="Python, PyTorch, ONNX, MediaPipe, JavaScript",
    ),
    dict(
        id="wafersense",
        right=True,
        word="Inspect",
        name="WaferSense AI",
        text="Looks at a chip package, finds and measures each defect, then decides: pass, rework or scrap.",
        number=95.1,
        unit="%",
        about="of 307 computer-generated test parts judged correctly",
        demo="https://semiconductor-qc.vercel.app",
        code="https://github.com/BALASUDHAN1807/WaferSense-AI",
        slow=False,
        shot="wafersense.webp",
        alt="WaferSense AI dashboard with inspected chip packages and their results",
        story=[
            ("Problem", "A tiny crack or missing pin can ruin a chip, and checking parts by eye is slow and tiring."),
            ("Solution", "One model finds every package in the picture, a second outlines its defects. The system measures each defect in millimetres and applies clear rules for the decision."),
            ("Hard part", "Training needs exact outlines of every defect, so the training pictures are generated in code. The idea was then tested on real photographs from the public MVTec dataset, where defect detection scored 0.948 AUROC."),
            ("Limits", "On real photos the pass, rework or scrap decision was right 86.7% of the time. Only 40 of those photos show defects, so that number could move by about ten points."),
        ],
        tools="Python, YOLO11, U-Net, PyTorch, FastAPI, Streamlit, SQLite",
    ),
    dict(
        id="climatepred",
        right=False,
        word="Predict",
        name="ClimatePred AI",
        text="Predicts tomorrow's highest temperature for six cities in Tamil Nadu and explains why. Built by a team of five.",
        number=1.0,
        unit=" °C",
        about="average error on 20 months the model had never seen",
        demo="https://climatepred-ai.onrender.com",
        code="https://github.com/BALASUDHAN1807/CLIMATEPRED-X",
        slow=True,
        shot="climatepred.webp",
        alt="ClimatePred AI predicting 30.4 degrees for Chennai, next to the recorded 31.5",
        story=[
            ("Problem", "City heat is a health risk, and a forecast is more useful when people can see what drives it."),
            ("Solution", "Several kinds of model were compared on ten years of NASA weather data. The best one, XGBoost, runs in the app, and SHAP shows which readings pushed each answer up or down."),
            ("Hard part", "Weather data makes cheating easy. The test period comes strictly after the training period, and the model was also tested on cities it had never seen. It beat \"same as today\" in all six."),
            ("Limits", "\"Same as today\" is already only 1.14 °C off, so the gain is real but small. This is a student project, not an official forecast."),
        ],
        tools="Python, XGBoost, scikit-learn, SHAP, Gradio",
    ),
]

AWARD = dict(
    name="Best Implementation Award",
    text="Iridescence 1.0, a 36-hour hackathon by the Game Developers Community at SRM. My team built CAREER//ZERO, a game that trains students for placements.",
    number=30,
    unit="+",
    about="teams competed in September 2026",
    demo="https://balasudhan1807.github.io/CAREER-ZERO/",
    code="https://github.com/BALASUDHAN1807/CAREER-ZERO",
    also="Samsung PRISM XR Hackathon 2026, Track 2, with EchoGesture",
)

# The projects behind the door
MORE = [
    dict(
        id="kdbank",
        name="KDBank",
        text="An online bank with accounts, transfers, statements and a staff desk. The same money can't be spent twice at once, and a double click can't pay twice. No real money.",
        tools="Java 17, Servlets, JSP, MySQL, Postgres",
        demo="https://kdbank-demo.vercel.app",
        play=False,
        code="https://github.com/BALASUDHAN1807/onlinebanking",
        slow=False,
        shot="kdbank.webp",
        alt="KDBank dashboard with sample accounts and a transfer form",
    ),
    dict(
        id="careerzero",
        name="CAREER//ZERO",
        text="The hackathon winner, since rebuilt as a full game in Python. It learns which skills you are weak in, brings back what you are forgetting, and ends with a three-round mock interview.",
        tools="Python, Pygame",
        demo="https://balasudhan1807.github.io/CAREER-ZERO/",
        play=True,
        code="https://github.com/BALASUDHAN1807/CAREER-ZERO",
        slow=False,
        shot="careerzero.webp",
        alt="A boss battle in CAREER//ZERO",
    ),
    dict(
        id="campusflow",
        name="CampusFlow",
        text="A queue for college service desks. In class when your number is called? Your place is held for a while, but one absent student can never block the whole line.",
        tools="Python, Flask, PostgreSQL",
        demo="https://campusflow-fawn.vercel.app",
        play=False,
        code="https://github.com/BALASUDHAN1807/Campusflow",
        slow=False,
        shot="campusflow.webp",
        alt="CampusFlow start page",
    ),
    dict(
        id="airguardtn",
        name="AirGuard TN",
        text="Air quality now and for the next 24 hours in all 38 districts of Tamil Nadu, with health advice and alerts in English and Tamil.",
        tools="Python, Flask, Open-Meteo data",
        demo="https://airguard-sy6i.onrender.com",
        play=False,
        code="https://github.com/BALASUDHAN1807/airguard",
        slow=True,
        shot="airguard.webp",
        alt="AirGuard TN showing the air quality of each district",
    ),
    dict(
        id="smarthealthai",
        name="SmartHealth AI",
        text="Describe your symptoms and see how urgent they look. Safety rules check every AI answer, so chest pain is never called routine. It is not a diagnosis.",
        tools="Python, Flask, Groq",
        demo="https://smart-health-ai-t1l2.onrender.com",
        play=False,
        code="https://github.com/BALASUDHAN1807/smart_health_ai",
        slow=True,
        shot="smarthealth.webp",
        alt="SmartHealth AI start page",
    ),
    dict(
        id="8puzzlesolver",
        name="8 Puzzle Solver",
        text="Watch three search methods solve the same puzzle. BFS looks almost everywhere. A* goes nearly straight to the answer, and the counter shows the difference.",
        tools="Python, Flask, JavaScript",
        demo="https://8-puzzle-game-nu.vercel.app",
        play=False,
        code="https://github.com/BALASUDHAN1807/8-puzzle-game",
        slow=False,
        shot="puzzle.webp",
        alt="8 Puzzle Solver with a shuffled board and three algorithms",
    ),
]

SKILLS = [
    ("Languages", [
        ("Python", "8 of the 9 projects, and this website"),
        ("Java", "KDBank. NPTEL certified"),
        ("JavaScript", "EchoGesture, 8 Puzzle Solver, the 3D here"),
        ("SQL", "KDBank, CampusFlow"),
        ("C and C++", "Foundations"),
    ]),
    ("AI and machine learning", [
        ("Computer vision, CNNs", "WaferSense AI, EchoGesture"),
        ("Anomaly detection", "WaferSense AI, on real photos"),
        ("Fine-tuning, quantization", "WaferSense AI, EchoGesture"),
        ("LLMs, generative AI", "SmartHealth AI"),
        ("NLP, Transformers, MLOps", "Also in my toolkit"),
    ]),
    ("Frameworks and libraries", [
        ("PyTorch, ONNX Runtime", "EchoGesture, WaferSense AI"),
        ("XGBoost, scikit-learn, pandas", "ClimatePred AI"),
        ("MediaPipe, OpenCV", "EchoGesture, WaferSense AI"),
        ("FastAPI, Flask, Streamlit", "WaferSense AI, CampusFlow, AirGuard TN"),
        ("TensorFlow, NumPy", "Also in my toolkit"),
    ]),
    ("Web and databases", [
        ("React, Node.js, Express", "MERN internship, hackathon build"),
        ("MongoDB", "MERN internship, hackathon build"),
        ("PostgreSQL, MySQL", "CampusFlow, KDBank"),
        ("Three.js", "The moving portrait on this page"),
    ]),
    ("Tools and deployment", [
        ("Git, GitHub", "Every project"),
        ("Vercel, Render", "Every live demo here"),
        ("Docker", "KDBank"),
        ("Linux, VS Code", "Every day"),
    ]),
]

# The three turning rings: name, logo in icons.json, where I used it
RINGS = [
    ("Languages and web", "red", [
        ("Python", "python", "8 of the 9 projects, and this website"),
        ("React", "react", "MERN internship, hackathon build"),
        ("C", "c", "Foundations"),
        ("C++", "cplusplus", "Foundations"),
        ("JavaScript", "javascript", "EchoGesture, 8 Puzzle Solver, the 3D here"),
        ("Java", "openjdk", "KDBank. NPTEL certified"),
        ("Three.js", "threedotjs", "The moving portrait on this page"),
        ("Node.js", "nodedotjs", "MERN internship, hackathon build"),
        ("HTML", "html5", "Every website here"),
    ]),
    ("AI and machine learning", "gold", [
        ("PyTorch", "pytorch", "EchoGesture, WaferSense AI"),
        ("scikit-learn", "scikitlearn", "ClimatePred AI"),
        ("YOLO11", "ultralytics", "WaferSense AI"),
        ("MediaPipe", "mediapipe", "EchoGesture"),
        ("OpenCV", "opencv", "EchoGesture, WaferSense AI"),
        ("ONNX", "onnx", "EchoGesture, WaferSense AI"),
        ("pandas", "pandas", "ClimatePred AI"),
        ("NumPy", "numpy", "ClimatePred AI"),
        ("TensorFlow", "tensorflow", "Also in my toolkit"),
    ]),
    ("Back end, data and shipping", "green", [
        ("PostgreSQL", "postgresql", "CampusFlow, KDBank"),
        ("MySQL", "mysql", "KDBank"),
        ("MongoDB", "mongodb", "MERN internship, hackathon build"),
        ("Flask", "flask", "CampusFlow, AirGuard TN, this website"),
        ("FastAPI", "fastapi", "WaferSense AI"),
        ("Docker", "docker", "KDBank"),
        ("Linux", "linux", "Every day"),
        ("Vercel", "vercel", "Most live demos here"),
        ("GitHub", "github", "Every project"),
    ]),
]

ASK = "Got something hard?"
ASK_TEXT = "Send it to me. I'm looking for internships and research where something real has to be built."
TOPICS = [("Internship", "an internship"), ("Project", "a project"), ("Hackathon", "a hackathon"), ("Other", "something else")]


def is_email(text: str) -> bool:
    return bool(re.fullmatch(r"[^\s@<>\"']+@[^\s@<>\"']+\.[^\s@<>\"']+", text))
