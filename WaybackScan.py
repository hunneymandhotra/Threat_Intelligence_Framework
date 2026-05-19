#!/usr/bin/env python3
"""
WAYBACK MACHINE SECURITY SCANNER
Fetches historical assets from Wayback Machine and scans for leaked secrets.

Changes from original:
- main() no longer has hardcoded targets
- scan_wayback() is importable by orchestrator
- Added better error handling and comments
"""

import asyncio
import os
import httpx
import subprocess
import json
import re

RESULTS_DIR = "recon_data"

# TRUFFLEHOG LOGIC MOVED TO MAIN ORCHESTRATOR


# ========== WAYBACK CDX FETCHER ==========
async def get_wayback_urls(subdomain, total_targets=1):
    """
    Queries Wayback Machine CDX API for historical URLs.
    CDX = Capture inDex — archive.org's search API for crawled pages.
    
    We look for .js, .json, .xml, .env etc. from years past.
    Old files often have API keys that devs forgot to rotate!
    """
    print(f"    [CDX] Querying Wayback Machine for {subdomain}...")
    wayback_urls = []

    patterns = [
        f"{subdomain}/*",
        f"*.{subdomain}/*",
        f"www.{subdomain}/*"
    ]

    limit_val = 500 if total_targets > 10 else 10000

    for pattern in patterns:
        cdx_url = (
            f"https://web.archive.org/cdx/search/cdx?"
            f"url={pattern}&"
            f"output=json&"
            f"fl=original,timestamp&"
            f"collapse=urlkey&"
            f"filter=statuscode:200&"
            f"limit={limit_val}"
        )

        print(f"    [CDX] Trying pattern: {pattern}")

        async with httpx.AsyncClient(verify=True, timeout=60.0) as client:
            try:
                response = await client.get(cdx_url)

                if response.status_code == 200:
                    data = response.json()

                    if len(data) > 1:
                        print(f"    [CDX] Found {len(data)-1} archived URLs")

                        for row in data[1:]:  # Skip header row
                            original_url = row[0]
                            timestamp = row[1]

                            if any(ext in original_url.lower() for ext in
                                   ['.js', '.json', '.xml', '.env', '.config', '.yml', '.yaml']):
                                archive_url = f"https://web.archive.org/web/{timestamp}id_/{original_url}"
                                wayback_urls.append(archive_url)

                        if wayback_urls:
                            break

            except Exception as e:
                print(f"    [CDX] Error for {pattern}: {str(e)[:60]}")
                continue

    unique_urls = list(set(wayback_urls))
    print(f"    [CDX] Unique historical assets found: {len(unique_urls)}")
    return unique_urls


# ========== ASSET DOWNLOADER ==========
async def download_wayback_asset(client, url, subdomain):
    """Downloads a single historical asset from Wayback Machine"""
    try:
        clean_url = re.sub(r'https?://web\.archive\.org/web/\d+id_/', '', url)
        clean_name = clean_url.split("/")[-1].split("?")[0]

        if not clean_name or len(clean_name) > 80:
            ext = "js" if ".js" in clean_url else "json" if ".json" in clean_url else "txt"
            clean_name = f"wayback_{abs(hash(url)) % 1000000}.{ext}"

        sub_path = os.path.join(RESULTS_DIR, subdomain, "wayback")
        os.makedirs(sub_path, exist_ok=True)
        file_path = os.path.join(sub_path, clean_name)

        if os.path.exists(file_path):
            return file_path  # Skip already downloaded

        resp = await client.get(url, timeout=30.0, follow_redirects=True)

        if resp.status_code == 200:
            content = resp.content

            if len(content) < 100:
                return None

            if b"Wayback Machine has not archived that URL" in content:
                return None

            with open(file_path, "wb") as f:
                f.write(content)
            return file_path

    except Exception:
        return None


# ========== WAYBACK SCANNER ==========
async def scan_wayback(subdomain, total_targets=1):
    """
    Main function — fetches and scans historical assets.
    Called by orchestrator with a subdomain string.
    """
    print(f"\n{'='*60}")
    print(f"PHASE 5: WAYBACK SCAN — {subdomain}")
    print('='*60)

    historical_urls = await get_wayback_urls(subdomain, total_targets)

    if not historical_urls:
        print(f"\n  [INFO] No historical assets found for {subdomain}")
        return

    print(f"\n  [DOWNLOAD] Downloading {len(historical_urls)} historical assets...")

    downloaded_count = 0
    async with httpx.AsyncClient(verify=True, timeout=30.0) as client:
        batch_size = 20
        for i in range(0, len(historical_urls), batch_size):
            batch = historical_urls[i:i + batch_size]
            batch_num = i // batch_size + 1
            total_batches = (len(historical_urls) - 1) // batch_size + 1

            print(f"    [BATCH {batch_num}/{total_batches}] Processing {len(batch)} files...")

            tasks = [download_wayback_asset(client, url, subdomain) for url in batch]
            results = await asyncio.gather(*tasks)

            downloaded_count += sum(1 for r in results if r is not None)

            if i + batch_size < len(historical_urls):
                await asyncio.sleep(2)  # Rate limit — be polite to archive.org

    print(f"\n  [DOWNLOAD] Saved {downloaded_count}/{len(historical_urls)} wayback files")

    print(f"\n  [DOWNLOAD] Saved {downloaded_count}/{len(historical_urls)} wayback files")


# ========== STANDALONE TEST ==========
async def main():
    """
    Standalone test — edit targets to test this file alone.
    When used via orchestrator (main.py), this block is NOT called.
    """
    targets = ["example.com"]  # ← Edit for standalone testing

    os.makedirs(RESULTS_DIR, exist_ok=True)
    for target in targets:
        await scan_wayback(target)


if __name__ == "__main__":
    asyncio.run(main())