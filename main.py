#!/usr/bin/env python3
"""
THREAT INTELLIGENCE SYSTEM — MAIN ORCHESTRATOR
College Project

Run this file to start a full scan:
    python main.py

Pipeline:
    1. You enter a domain name
    2. Subdomain enumeration (crt.sh + HackerTarget)
    3. Security checks (DNS, SSL, DMARC, SPF, Headers)
    4. IP Concentration Analysis (find exposed servers)
    5. Live Site Scanner (crawl + TruffleHog)
    6. Wayback Machine Scanner (historical files + TruffleHog)
    7. Final summary report
"""

import asyncio
import os
import json
import datetime
import subprocess
import re

# ── Import all modules ────────────────────────────────────────────
from subdomain_enum import enumerate_subdomains
from security_checks import run_security_checks
from ipconc2 import run_ip_concentration
from LiveScan import scan_live_site
from WaybackScan import scan_wayback

RESULTS_DIR = "recon_data"

# Max subdomains to deep-scan (keeps it fast for demo/college)
MAX_DEEP_SCAN_TARGETS = 5


# ========== BANNER ==========
def print_banner():
    print("""
╔══════════════════════════════════════════════════════════════╗
║          THREAT INTELLIGENCE SYSTEM — v1.0                   ║
║          College Project | Bug Bounty Recon Tool             ║
╠══════════════════════════════════════════════════════════════╣
║  Phase 1 → Subdomain Enumeration                             ║
║  Phase 2 → Security Checks (DNS/SSL/DMARC/SPF/Headers)       ║
║  Phase 3 → IP Concentration Analysis                         ║
║  Phase 4 → Live Site Secret Scanner (TruffleHog)             ║
║  Phase 5 → Wayback Machine Secret Scanner (TruffleHog)       ║
╚══════════════════════════════════════════════════════════════╝
    """)


# ========== CONTEXT EXTRACTION ==========
def extract_context(file_path, secret):
    """Extracts the variable/key name before a secret"""
    try:
        with open(file_path, 'r', errors='ignore') as f:
            content = f.read()
            pattern = rf'([a-zA-Z0-9_\-\.]{{2,40}})[\s\=\:\"\'\>]{{1,10}}{re.escape(secret)}'
            match = re.search(pattern, content)
            return match.group(1).strip() if match else "CONTEXT_NOT_FOUND"
    except Exception:
        return "ERROR"

# ========== MASTER TRUFFLEHOG AUDIT ==========
def run_master_security_audit(domain):
    """Runs a single bulk TruffleHog scan over all downloaded assets for the entire domain"""
    host_project_path = os.environ.get('HOST_PROJECT_PATH', os.getcwd())
    
    target_dir = os.path.abspath(os.path.join(RESULTS_DIR, domain))
    config_file = os.path.abspath("config.yaml")
    leak_file = os.path.join(RESULTS_DIR, domain, "master_leaks_found.txt")
    
    host_target_dir = os.path.join(host_project_path, RESULTS_DIR, domain)
    host_config_file = os.path.join(host_project_path, "config.yaml")

    if not os.path.exists(target_dir):
        print(f"\n[ERROR] Directory not found for master audit: {target_dir}")
        return

    print(f"\n{'='*60}")
    print(f"PHASE 6: MASTER SECURITY AUDIT")
    print('='*60)
    print("  [AUDIT] Scanning all downloaded assets for secrets in bulk...")

    if os.path.exists(config_file):
        cmd = [
            "docker", "run", "--rm",
            "-v", f"{host_target_dir}:/pwd",
            "-v", f"{host_config_file}:/config.yaml",
            "trufflesecurity/trufflehog:latest",
            "filesystem", "/pwd", "--config=/config.yaml", "--json", "--no-update"
        ]
    else:
        cmd = [
            "docker", "run", "--rm",
            "-v", f"{host_target_dir}:/pwd",
            "trufflesecurity/trufflehog:latest",
            "filesystem", "/pwd", "--json", "--no-update"
        ]

    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=300)

        if proc.stdout:
            lines = [line for line in proc.stdout.strip().split('\n') if line.strip()]

            if len(lines) == 0:
                print("  [INFO] No secrets detected in the master audit")
                return

            print(f"  [FOUND] {len(lines)} potential secrets detected across all assets!")

            with open(leak_file, "w") as f:
                f.write(f"--- MASTER LEAK REPORT: {domain} ---\n\n")

                for line in lines:
                    try:
                        item = json.loads(line)
                        secret = item.get('Raw', 'NO_SECRET')
                        detector = item.get('DetectorName', 'UNKNOWN')

                        source_metadata = item.get('SourceMetadata', {})
                        data = source_metadata.get('Data', {})
                        filesystem = data.get('Filesystem', {})
                        container_file = filesystem.get('file', '')

                        local_filename = container_file.replace('/pwd/', '') if container_file else 'UNKNOWN'
                        full_local_path = os.path.join(target_dir, local_filename)

                        context_key = extract_context(full_local_path, secret)

                        f.write(f"KEY_NAME : {context_key}\n")
                        f.write(f"DETECTOR : {detector}\n")
                        f.write(f"FILE     : {local_filename}\n")
                        f.write(f"SECRET   : {secret}\n")
                        f.write("-" * 30 + "\n")
                    except Exception:
                        continue

            print(f"  [SUCCESS] Master report saved: {leak_file}")
        else:
            print("  [INFO] TruffleHog returned no output — no secrets found")

    except subprocess.TimeoutExpired:
        print("  [ERROR] TruffleHog timed out after 300s")
    except FileNotFoundError:
        print("  [ERROR] Docker not found — is Docker running?")
    except Exception as e:
        print(f"  [ERROR] Audit failed: {e}")


# ========== REPORT SAVER ==========
def save_final_report(domain, report_data):
    """
    Saves the complete scan results as a JSON file.
    Located at: recon_data/<domain>/final_report.json
    """
    domain_dir = os.path.join(RESULTS_DIR, domain)
    os.makedirs(domain_dir, exist_ok=True)

    report_file = os.path.join(domain_dir, "final_report.json")
    with open(report_file, 'w') as f:
        json.dump(report_data, f, indent=2, default=str)

    return report_file


def print_final_summary(domain, report, elapsed):
    """Prints a clean end-of-scan summary"""
    print("\n")
    print("╔══════════════════════════════════════════════════════════════╗")
    print("║                    SCAN COMPLETE                             ║")
    print("╠══════════════════════════════════════════════════════════════╣")
    print(f"║  Domain    : {domain:<48}║")
    print(f"║  Duration  : {str(elapsed).split('.')[0]:<48}║")
    print(f"║  Subdomains: {len(report.get('subdomains', [])):<48}║")

    ip_data = report.get('ip_concentration', {})
    exposed = ip_data.get('exposed_subdomains', [])
    print(f"║  Exposed   : {len(exposed)} subdomains without CDN protection{' '*(14-len(str(len(exposed))))}║")

    print("╠══════════════════════════════════════════════════════════════╣")
    print(f"║  Results saved to: recon_data/{domain}/{'':>25}║")
    print("║  Files:                                                      ║")
    print("║    - final_report.json       (full structured report)        ║")
    print("║    - master_leaks_found.txt  (unified leak report)           ║")
    print("╚══════════════════════════════════════════════════════════════╝")


# ========== MAIN SCAN PIPELINE ==========
async def run_full_scan(domain):
    """
    The full orchestrated pipeline.
    Each phase feeds data into the next.
    """
    start_time = datetime.datetime.now()
    report = {
        'domain': domain,
        'scan_started': str(start_time),
        'phases': {}
    }

    os.makedirs(RESULTS_DIR, exist_ok=True)

    # ────────────────────────────────────────────────────────────
    # PHASE 1: SUBDOMAIN ENUMERATION
    # ────────────────────────────────────────────────────────────
    subdomains = enumerate_subdomains(domain)

    if not subdomains:
        print("\n  [WARNING] No subdomains found via APIs.")
        print("  [INFO] Using root domain + www as fallback targets.")
        subdomains = [domain, f"www.{domain}"]

    report['subdomains'] = subdomains
    report['phases']['1_subdomain_enum'] = {
        'total_found': len(subdomains),
        'subdomains': subdomains
    }

    # ────────────────────────────────────────────────────────────
    # PHASE 2: SECURITY CHECKS
    # ────────────────────────────────────────────────────────────
    security_results = run_security_checks(domain)
    report['phases']['2_security_checks'] = security_results

    # ────────────────────────────────────────────────────────────
    # PHASE 3: IP CONCENTRATION
    # ────────────────────────────────────────────────────────────
    ip_results = run_ip_concentration(subdomains)

    report['phases']['3_ip_concentration'] = {
        'total_live': len(ip_results['all_live']),
        'unique_ips': len(ip_results['clusters']),
        'exposed_subdomains': ip_results['exposed'],
        'clusters': {ip: subs for ip, subs in ip_results['clusters'].items()}
    }

    # ── Decide what to deep-scan ─────────────────────────────────
    # Priority: Exposed origins first (no CDN = real server)
    # Fallback: Just use first few live subdomains
    if ip_results['exposed']:
        targets_for_deep_scan = ip_results['exposed'][:MAX_DEEP_SCAN_TARGETS]
        print(f"\n[INFO] Targeting {len(targets_for_deep_scan)} EXPOSED subdomains for deep scan")
    elif ip_results['all_live']:
        targets_for_deep_scan = ip_results['all_live'][:MAX_DEEP_SCAN_TARGETS]
        print(f"\n[INFO] No exposed origins found. Scanning first {len(targets_for_deep_scan)} live subdomains")
    else:
        targets_for_deep_scan = subdomains[:2]
        print("\n[WARNING] No live subdomains found via DNS. Trying first 2 anyway...")

    report['phases']['3_ip_concentration']['deep_scan_targets'] = targets_for_deep_scan

    # ────────────────────────────────────────────────────────────
    # PHASE 4: LIVE SITE SCANNING
    # ────────────────────────────────────────────────────────────
    print(f"\n{'='*60}")
    print(f"PHASE 4: LIVE SITE SCANNING ({len(targets_for_deep_scan)} targets)")
    print('='*60)

    sem = asyncio.Semaphore(5)

    async def run_live_with_sem(target):
        async with sem:
            try:
                print(f"\n  → Scanning: {target}")
                await scan_live_site(target)
            except Exception as e:
                print(f"  [ERROR] Live scan failed for {target}: {e}")

    live_tasks = [run_live_with_sem(t) for t in targets_for_deep_scan]
    await asyncio.gather(*live_tasks)

    # ────────────────────────────────────────────────────────────
    # PHASE 5: WAYBACK MACHINE SCANNING
    # ────────────────────────────────────────────────────────────
    print(f"\n{'='*60}")
    print(f"PHASE 5: WAYBACK MACHINE SCANNING ({len(targets_for_deep_scan)} targets)")
    print('='*60)

    async def run_wayback_with_sem(target):
        async with sem:
            try:
                print(f"\n  → Wayback scan: {target}")
                await scan_wayback(target, len(targets_for_deep_scan))
            except Exception as e:
                print(f"  [ERROR] Wayback scan failed for {target}: {e}")

    wayback_tasks = [run_wayback_with_sem(t) for t in targets_for_deep_scan]
    await asyncio.gather(*wayback_tasks)
    
    # ────────────────────────────────────────────────────────────
    # PHASE 6: MASTER SECURITY AUDIT
    # ────────────────────────────────────────────────────────────
    run_master_security_audit(domain)

    # ────────────────────────────────────────────────────────────
    # FINAL REPORT
    # ────────────────────────────────────────────────────────────
    elapsed = datetime.datetime.now() - start_time
    report['scan_completed'] = str(datetime.datetime.now())
    report['duration_seconds'] = elapsed.total_seconds()

    report_file = save_final_report(domain, report)
    print(f"\n[REPORT] Full JSON report saved: {report_file}")

    print_final_summary(domain, report, elapsed)

    return report


# ========== ENTRY POINT ==========
def main():
    print_banner()

    # ── Get target domain from user ───────────────────────────────
    print("Enter the target domain (e.g. example.com)")
    print("Do NOT include http:// or www\n")
    domain = input("  Domain: ").strip()

    # Clean input
    domain = (domain
              .replace("https://", "")
              .replace("http://", "")
              .replace("www.", "")
              .strip("/")
              .strip())

    if not domain or '.' not in domain:
        print("\n[ERROR] Invalid domain entered. Example: example.com")
        return

    print(f"\n[✓] Target confirmed: {domain}")
    print(f"[✓] Results will be saved to: {RESULTS_DIR}/{domain}/")
    print("[✓] Docker must be running for TruffleHog to work\n")

    confirm = input("Start scan? (y/n): ").strip().lower()
    if confirm != 'y':
        print("Scan cancelled.")
        return

    # ── Run the full pipeline ─────────────────────────────────────
    asyncio.run(run_full_scan(domain))


if __name__ == "__main__":
    main()