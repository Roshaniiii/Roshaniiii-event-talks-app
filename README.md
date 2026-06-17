# BigQuery Release Notes Explorer

A premium, dark-themed dashboard built using Python Flask and plain vanilla HTML, CSS, and JavaScript. This application fetches official Google Cloud BigQuery release notes live, splits the updates into distinct category items (e.g., Features, Announcements, Issues, Deprecations), allows filtering and searching, and enables you to draft and share tweets on X (Twitter) for any specific update.

## Project Structure

*   **[`app.py`](file:///C:/Users/rg076/agy-cli-projects/bq-release-notes/app.py)**: Python Flask server that handles the backend feed parsing and exports structured JSON notes.
*   **[`templates/index.html`](file:///C:/Users/rg076/agy-cli-projects/bq-release-notes/templates/index.html)**: Main dashboard page designed with premium layout elements and modular views.
*   **[`static/css/style.css`](file:///C:/Users/rg076/agy-cli-projects/bq-release-notes/static/css/style.css)**: Custom premium dark-theme styling, featuring glassmorphism, responsive grids, and subtle micro-animations.
*   **[`static/js/main.js`](file:///C:/Users/rg076/agy-cli-projects/bq-release-notes/static/js/main.js)**: Client-side logic for fetching, rendering, search filtering, and composing customizable tweets.

## Features

1.  **Live Fetching**: Gets the latest release updates directly from the official Google Cloud BigQuery Atom feed.
2.  **Item Splitting**: Parses dates and divides the multi-heading updates of a single day into distinct feature/announcement/issue items for granular readability.
3.  **Advanced Search & Filter**:
    *   Dynamic full-text search across entry descriptions, types, and dates.
    *   Interactive pill filters to narrow updates down to *Features*, *Announcements*, *Issues*, *Changed*, or *Deprecated*.
4.  **X (Twitter) Sharing**:
    *   Clicking **"Tweet Update"** on any card opens a custom composability draft editor.
    *   Includes a character limit checker (280 limit) and auto-generates tags/links.
    *   Triggers Twitter's Web Intent to post.
5.  **Clean Loading & Empty States**: Fully animated loaders, sync indicator lights, and error fallbacks.

## Running the Application

The server has already been started for you. If you need to run it again, execute the following command:

```bash
py app.py
```

Open your browser and navigate to:
**[http://127.0.0.1:5000](http://127.0.0.1:5000)**
