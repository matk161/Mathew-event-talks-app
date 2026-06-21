import os
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request
from datetime import datetime

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for release notes to speed up page loads and avoid excessive hits
cache = {
    "data": None,
    "last_fetched": None
}

def clean_html_and_split_updates(entry):
    """
    Parses entry HTML content and splits it into individual updates by H3 tags.
    """
    content_html = entry.get("content", [{}])[0].get("value", "")
    if not content_html:
        content_html = entry.get("summary", "")
        
    if not content_html:
        return []
        
    soup = BeautifulSoup(content_html, "html.parser")
    updates = []
    
    # Find all h3 tags, which indicate categories like Feature, Announcement, Issue, Change, Breaking
    h3_tags = soup.find_all("h3")
    
    entry_date = entry.get("title", "Unknown Date")
    entry_updated = entry.get("updated", "")
    entry_link = entry.get("link", "")
    entry_id = entry.get("id", "")
    
    if not h3_tags:
        # Fallback if there are no H3 elements
        text_content = soup.get_text(separator=" ").strip()
        updates.append({
            "id": f"{entry_id}-0",
            "date": entry_date,
            "updated": entry_updated,
            "link": entry_link,
            "type": "Update",
            "html": str(soup),
            "text": text_content
        })
        return updates
        
    for idx, h3 in enumerate(h3_tags):
        update_type = h3.get_text().strip()
        
        # Collect sibling elements until the next h3
        sibling_html = []
        sibling_text_parts = []
        
        curr = h3.next_sibling
        while curr and curr.name != "h3":
            if curr.name:  # it's a tag
                # Make all links open in a new tab
                for a in curr.find_all("a", href=True):
                    a["target"] = "_blank"
                    a["rel"] = "noopener noreferrer"
                sibling_html.append(str(curr))
                sibling_text_parts.append(curr.get_text(separator=" ").strip())
            elif isinstance(curr, str) and curr.strip():  # it's text
                sibling_html.append(curr.strip())
                sibling_text_parts.append(curr.strip())
            curr = curr.next_sibling
            
        html_content = "".join(sibling_html).strip()
        text_content = " ".join(sibling_text_parts).strip()
        
        # Clean double spaces or newline artifacts from text for better Tweet drafting
        text_content = " ".join(text_content.split())
        
        updates.append({
            "id": f"{entry_id}-{idx}",
            "date": entry_date,
            "updated": entry_updated,
            "link": entry_link,
            "type": update_type,
            "html": html_content,
            "text": text_content
        })
        
    return updates

def fetch_and_parse_feed():
    try:
        # Use headers to resemble browser headers
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        feed = feedparser.parse(response.content)
        
        all_updates = []
        for entry in feed.entries:
            all_updates.extend(clean_html_and_split_updates(entry))
            
        cache["data"] = all_updates
        cache["last_fetched"] = datetime.now().isoformat()
        return True, all_updates
    except Exception as e:
        print(f"Error fetching or parsing feed: {e}")
        return False, str(e)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def api_releases():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    
    if force_refresh or cache["data"] is None:
        success, result = fetch_and_parse_feed()
        if not success:
            return jsonify({
                "success": False,
                "error": result,
                "data": cache["data"],  # Fallback to cache if request fails
                "last_fetched": cache["last_fetched"]
            }), 500
            
    return jsonify({
        "success": True,
        "data": cache["data"],
        "last_fetched": cache["last_fetched"]
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
