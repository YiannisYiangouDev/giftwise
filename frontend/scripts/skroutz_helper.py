"""Unified Skroutz helper for GiftWise — called by Next.js API routes."""
import sys, json, re, cloudscraper, urllib.request, os

action = sys.argv[1]  # "search" or "fetch"
query_or_url = sys.argv[2]

FLARESOLVERR_URL = os.environ.get("FLARESOLVERR_URL", "http://localhost:8191")

def fetch_with_flaresolverr(url):
    try:
        req = urllib.request.Request(
            f"{FLARESOLVERR_URL}/v1",
            data=json.dumps({
                "cmd": "request.get",
                "url": url,
                "maxTimeout": 30000
            }).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        with urllib.request.urlopen(req, timeout=35) as response:
            if response.getcode() == 200:
                data = json.loads(response.read().decode('utf-8'))
                if data.get("status") == "ok":
                    return data["solution"]["response"]
    except Exception:
        pass
    return None

s = cloudscraper.create_scraper()

if action == "search":
    html = None
    try:
        r = s.get(f"https://www.skroutz.cy/search?keyphrase={query_or_url}", timeout=15)
        if r.status_code == 200:
            html = r.text
    except Exception:
        pass

    if not html:
        html = fetch_with_flaresolverr(f"https://www.skroutz.cy/search?keyphrase={query_or_url}")

    if html:
        results = []
        seen = set()
        for m in re.finditer(r'<a[^>]*title="([^"]+)"[^>]*href="(/s/(\d+)/([^"?]+)\.html)', html):
            title, url_path, pid, slug = m[1], m[2], m[3], m[4]
            base = url_path.split("?")[0]
            if base in seen: continue
            seen.add(base)
            name = title.strip()[:200]
            full_url = f"https://www.skroutz.cy{base}"
            # Extract product image from nearby <img> tag
            chunk = html[max(0, m.start()-1500):m.end()+3000]
            img_m = re.search(r'<img[^>]+src="(https?://[^"]+)"[^>]*>', chunk)
            image_url = img_m[1] if img_m else None
            results.append({
                "name": name,
                "url": full_url,
                "price": None,
                "image_url": image_url,
                "store": "Skroutz.cy",
            })
            if len(results) >= 10:
                break
        if results:
            print(json.dumps(results))
            sys.exit(0)
    # Fallback
    print(json.dumps([{"name": query_or_url, "url": "", "price": None, "image_url": None, "store": "Manual"}]))
    sys.exit(0)

elif action == "fetch":
    html = None
    try:
        r = s.get(query_or_url, timeout=15)
        if r.status_code == 200:
            html = r.text
    except Exception:
        pass

    if not html:
        html = fetch_with_flaresolverr(query_or_url)

    if not html:
        print(json.dumps({"name": None, "price": None, "image_url": None}))
        sys.exit(0)

    name = None
    price = None
    image_url = None
    m = re.search(r"<title[^>]*>([^<]+)</title>", html)
    if m:
        name = m[1].strip().replace("\n", " ").split("|")[0].split("\u2013")[0].strip()[:200]
    m = re.search(r'<meta[^>]+property="product:price:amount"[^>]+content="([\d.]+)"', html)
    if m: price = float(m[1])
    if not price:
        m = re.search(r'"price"\s*:\s*"?([\d.]+)"?', html)
        if m: price = float(m[1])
    # Extract product image
    img_m = re.search(r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', html)
    if not img_m:
        img_m = re.search(r'<img[^>]+(?:id|class|data-testid)="[^"]*(?:main|product|primary)[^"]*"[^>]+src="([^"]+)"', html)
    if img_m:
        image_url = img_m[1]
    print(json.dumps({"name": name, "price": price, "image_url": image_url}))
    sys.exit(0)

else:
    print(json.dumps({"error": f"unknown action: {action}"}))
    sys.exit(1)
