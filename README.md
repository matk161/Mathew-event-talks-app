# BigQuery Release Notes Viewer & Tweet Composer

A premium single-page web application that fetches Google BigQuery's official Atom release notes feed, parses the entries into granular cards, and provides a sleek dashboard to browse, search, filter, and draft Twitter/X posts with custom tone presets and live character-limit tracking.

## 🚀 Key Features

*   **Granular Parsing**: The backend splits daily feed updates by headings (e.g., separating a day's updates into individual *Feature*, *Announcement*, *Issue*, *Change*, and *Breaking* items) so you can tweet about specific updates rather than the whole day's bundle.
*   **Tweet Composer Modal**:
    *   **Tone Presets**: Formats drafts automatically in three styles:
        *   **Professional**: Serious and informative.
        *   **Casual**: High-energy with emojis.
        *   **Short**: Highly compressed snapshot.
    *   **Twitter URL Correction**: Accurately counts all URLs as exactly **23 characters** (adhering to Twitter's standard `t.co` shortening mechanism).
    *   **Interactive Character Tracker**: A visual radial progress circle chart that shifts from blue/cyan to orange (warning) at 240 characters, and red (error) at 280+ characters, disabling sharing if exceeded.
    *   **One-Click Actions**: Easily copy drafts to clipboard with toast confirmations, or click **Post to X** to open a pre-populated compose tab on X/Twitter.
*   **High-End Glassmorphic UI**: Beautiful dark-mode dashboard (`#0b0f19` theme) featuring frosted transparent elements, pulsing sync statuses, and subtle background glow spots.
*   **Fast Caching**: Responses are cached on the server side to minimize external feed fetching and to ensure fast loading times.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, `feedparser`, `BeautifulSoup4` (for HTML parsing & sanitation)
*   **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom properties, grid layouts, keyframe animations, glassmorphism), Vanilla JavaScript (ES6+ state management, async fetch API)

---

## 📂 Project Structure

```text
Mathew-event-talks-app/
├── app.py                # Flask server & feed processing script
├── requirements.txt      # Python dependencies
├── .gitignore            # Git exclusion config
├── templates/
│   └── index.html        # Main dashboard HTML template
└── static/
    ├── css/
    │   └── style.css     # Responsive glassmorphism styling & animations
    └── js/
        └── app.js        # Feed sync, search engine, modal actions, and tweet composers
```

---

## 💻 Local Installation & Setup

Follow these steps to run the application locally:

### 1. Clone the repository
```bash
git clone https://github.com/matk161/Mathew-event-talks-app.git
cd Mathew-event-talks-app
```

### 2. Set up a virtual environment (Recommended)
```bash
# On Windows:
python -m venv venv
.\venv\Scripts\activate

# On macOS/Linux:
python3 -m venv venv
source venv/bin/activate
```

### 3. Install the dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the Flask Server
```bash
python app.py
```
The server will start on **`http://localhost:5000`**.

---

## 🛡️ License

This project is open-source and available under the [MIT License](LICENSE).
