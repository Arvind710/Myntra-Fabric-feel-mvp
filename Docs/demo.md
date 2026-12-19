# Demo

[![Watch the 1-minute demo](demo/poster.jpg)](https://myntra-fabric-mvp.vercel.app/demo.mp4)

A video under a minute ([`demo/demo.mp4`](demo/demo.mp4), also served from `public/demo.mp4` so the deployed prototype hosts it): Fabric Match's lines on the wishlist, the Roadster page and its sheet, the anchor switch, the shopper switch, the Wrangler it declines, a purchase, and the next comparison using it, then how success is measured.

## Re-recording

```bash
# 1. Serve the production build locally
npm run build && npx next start -p 3200

# 2. Record: writes Docs/demo/demo.mp4 and Docs/demo/poster.jpg
uv run --with playwright==1.55.0 --with numpy --with pillow python scripts/demo/record_demo.py

# 3. Copy for the deployed site
cp Docs/demo/demo.mp4 public/demo.mp4 && cp Docs/demo/poster.jpg public/demo-poster.jpg
```

`scripts/demo/record_demo.py` follows `Docs/walkthrough.md`: in-app navigation only after the purchase, because a full page load resets the seeded world. No network and no model calls. Adapted from the App Review Pulse recorder (github.com/Arvind710/app-review-agent).
