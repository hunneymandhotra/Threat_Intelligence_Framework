#!/usr/bin/env python3
"""
LIVE SITE SECURITY SCANNER
Crawls live websites and scans for leaked secrets using TruffleHog.

Changes from original:
- main() no longer has hardcoded targets
- scan_live_site() is importable by orchestrator
- Added better error handling
"""

import asyncio
import os
import httpx
import subprocess
import json
import re
from playwright.async_api import async_playwright

import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

RESULTS_DIR = "recon_data"


# ========== ASSET SNIFFER ==========
def asset_sniffer(request, storage_list):
    """Captures interesting assets from page requests"""
    url = request.url
    extensions = [".js", ".json", ".xml", ".env", ".config", ".yml", ".yaml"]

    if any(ext in url.lower() for ext in extensions):
        if url not in storage_list:
            storage_list.append(url)
            print(f"    [CAPTURED] {url}")


# TRUFFLEHOG LOGIC MOVED TO MAIN ORCHESTRATOR


# ========== ASSET DOWNLOADER ==========
async def download_asset(client, url, subdomain):
    """Downloads a single asset from the live site"""
    try:
        clean_name = url.split("/")[-1].split("?")[0]
        if not clean_name or len(clean_name) > 80:
            ext = "js" if ".js" in url else "json" if ".json" in url else "txt"
            clean_name = f"asset_{abs(hash(url)) % 1000000}.{ext}"

        sub_path = os.path.join(RESULTS_DIR, subdomain, "live")
        os.makedirs(sub_path, exist_ok=True)
        file_path = os.path.join(sub_path, clean_name)

        resp = await client.get(url, timeout=20.0, follow_redirects=True)

        if resp.status_code == 200 and len(resp.content) > 0:
            with open(file_path, "wb") as f:
                f.write(resp.content)
            return file_path
    except Exception:
        return None


# ========== LIVE CRAWLER ==========
async def scan_live_site(subdomain):
    """
    Main function — crawls a live website and captures assets.
    Called by orchestrator with a subdomain string.
    """
    print(f"\n{'='*60}")
    print(f"PHASE 4: LIVE SCAN — {subdomain}")
    print('='*60)

    captured_assets = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            viewport={'width': 1920, 'height': 1080},
            ignore_https_errors=True
        )
        page = await context.new_page()

        # Block heavy visual assets to speed up scan and reduce bandwidth
        await page.route("**/*", lambda route: route.abort() 
                         if route.request.resource_type in ["image", "media", "font", "stylesheet"] 
                         else route.continue_())

        page.on("request", lambda req: asset_sniffer(req, captured_assets))

        try:
            print(f"\n  [BROWSER] Navigating to https://{subdomain}...")
            # Fast-Fail timeout 10 seconds
            await page.goto(f"https://{subdomain}", wait_until="domcontentloaded", timeout=10000)

            print("  [BROWSER] Scrolling to trigger lazy-loaded assets...")
            for i in range(4):
                await page.mouse.wheel(0, (i + 1) * 800)
                await asyncio.sleep(2)

            await asyncio.sleep(5)
            print("  [BROWSER] Asset capture complete")

        except Exception as e:
            if "Timeout" in str(e):
                print(f"  [WARNING] Browser timed out after 10s. Skipping dead link: {subdomain}")
            else:
                print(f"  [WARNING] Browser issue: {e}")
            return  # Fast-Fail and exit function early
        finally:
            await browser.close()

    print(f"\n  [SUMMARY] Captured {len(captured_assets)} assets")

    if captured_assets:
        print("\n  [DOWNLOAD] Downloading captured assets...")

        async with httpx.AsyncClient(verify=False, timeout=30.0) as client:
            tasks = [download_asset(client, url, subdomain) for url in captured_assets]
            results = await asyncio.gather(*tasks)
            successful = sum(1 for r in results if r is not None)
            print(f"  [DOWNLOAD] Saved {successful}/{len(captured_assets)} files")

    else:
        print(f"\n  [WARNING] No assets captured for {subdomain}")


# ========== STANDALONE TEST ==========
async def main():
    """
    Standalone test — edit targets list to test this file alone.
    When used via orchestrator (main.py), this block is NOT called.
    """
    targets = ["example.com"]  # ← Edit for standalone testing

    os.makedirs(RESULTS_DIR, exist_ok=True)
    for target in targets:
        await scan_live_site(target)


if __name__ == "__main__":
    asyncio.run(main())