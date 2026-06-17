import re
import requests
import feedparser
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_summary_items(summary_html):
    """
    Parses the HTML summary of a feed entry and splits it by <h3> tags
    to return a list of individual release items.
    """
    # Split by <h3>...</h3> tags
    parts = re.split(r'<h3>(.*?)</h3>', summary_html)
    items = []
    
    if len(parts) > 1:
        # If the split leaves a leading element, parts starts with non-matching text.
        # Ensure we align pairs of (tag, content)
        start_idx = 1 if len(parts) % 2 == 1 else 0
        for i in range(start_idx, len(parts), 2):
            item_type = parts[i].strip()
            item_content = parts[i+1].strip() if i+1 < len(parts) else ""
            
            # Extract plain text content for tweeting, removing HTML tags
            text_content = re.sub(r'<[^>]+>', '', item_content).strip()
            text_content = re.sub(r'\s+', ' ', text_content)
            
            items.append({
                "type": item_type,
                "html_content": item_content,
                "text_content": text_content
            })
    else:
        # Fallback if no <h3> tags are present
        text_content = re.sub(r'<[^>]+>', '', summary_html).strip()
        text_content = re.sub(r'\s+', ' ', text_content)
        items.append({
            "type": "Update",
            "html_content": summary_html,
            "text_content": text_content
        })
        
    return items

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    try:
        # Fetch the feed using requests to set a user-agent and handle timeouts
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        # Parse feed data
        feed_data = feedparser.parse(response.text)
        
        notes = []
        for entry in feed_data.entries:
            summary_html = entry.get('summary', '') or entry.get('content', [{}])[0].get('value', '')
            parsed_items = parse_summary_items(summary_html)
            
            notes.append({
                "id": entry.get('id', entry.get('link', '')),
                "title": entry.get('title', 'Release Note'),
                "link": entry.get('link', ''),
                "updated": entry.get('updated', ''),
                "items": parsed_items
            })
            
        return jsonify({
            "status": "success",
            "title": feed_data.feed.get('title', 'BigQuery Release Notes'),
            "description": feed_data.feed.get('description', 'Latest updates for BigQuery'),
            "link": feed_data.feed.get('link', ''),
            "notes": notes
        })
        
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
