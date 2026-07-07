# Infosys L2 Interview Guide: Vantage Point Threat Intelligence

For an L2 (Level 2 / Experienced) interview at Infosys, interviewers are looking for more than just "I wrote some code." They want to see your understanding of **System Design, Scalability, Concurrency, Security Concepts, and Architecture.**

This guide breaks down your project exactly how you should explain it to a senior engineering panel.

---

## 1. High-Level Project Explanation (The "Elevator Pitch")
**"What did you build and why?"**

> *"I engineered Vantage Point, an automated Attack Surface Management and Passive Reconnaissance framework. It solves the problem of security teams losing visibility over their massive digital footprints. The tool takes a target domain, asynchronously maps out all its subdomains and IP infrastructure, and then deploys a headless browser and historical archive scrapers to hunt for hardcoded credentials. It’s built on a decoupled architecture using a vanilla JS frontend, a FastAPI Python backend, and heavily utilizes `asyncio` and Docker for extreme performance."*

---

## 2. System Architecture Diagram

When asked to explain the data flow, use this diagram as a mental model (or draw it on a whiteboard):

```mermaid
graph TD
    User([User / Browser]) -->|Domain Input via API| FastAPI[FastAPI Server app.py]
    FastAPI -->|Spawns Background Task| Orchestrator[Async Orchestrator main.py]
    
    subgraph "Phase 1-3: Passive Recon"
        Orchestrator --> Enum[Subdomain Enum]
        Orchestrator --> SecCheck[Security Checks DNS/SSL]
        Orchestrator --> IP[IP Concentration]
    end
    
    subgraph "Phase 4-5: Concurrent Scraping"
        Orchestrator -->|Semaphore Limit 5| Playwright[Playwright Live Scraper]
        Orchestrator -->|Semaphore Limit 5| Wayback[Wayback Machine Fetcher]
    end
    
    Playwright -->|Downloads JS/APIs| ReconDir[(recon_data/ Volume)]
    Wayback -->|Downloads Old Files| ReconDir
    
    subgraph "Phase 6: Master Audit"
        Orchestrator --> Docker[Docker: TruffleHog]
        ReconDir -.->|Volume Mount| Docker
        Docker -->|JSON Stream| Parser[Master Parser]
    end
    
    Parser --> Report[(final_report.json / PDF)]
    FastAPI -.->|Polling /api/status| User
```

---

## 3. Deep Dive: Architecture & Engineering Decisions
L2 interviewers will grill you on *why* you built it this way. Here is how to defend your architectural choices:

### ⚡ Asynchronous Concurrency (`asyncio` & Semaphores)
- **The Problem:** Standard security scripts use `for` loops. Scanning 50 subdomains sequentially takes 30+ minutes because of network wait times (I/O blocking).
- **Your Solution:** You implemented Python's `asyncio.gather()` to run all 50 scans simultaneously. 
- **The L2 Flex (Crucial):** *"However, firing 50 headless browsers simultaneously would crash the server's memory. So, I implemented an `asyncio.Semaphore(5)` to mathematically throttle the concurrent threads, ensuring maximum throughput without resource exhaustion."*

### 🕸️ Headless Scraping Optimization (Playwright)
- **The Problem:** Loading 50 modern webpages takes immense bandwidth and time because of high-res images, videos, and CSS.
- **Your Solution:** You used Playwright, but you implemented **Network Interception** (`page.route`).
- **The L2 Flex:** *"Since I only cared about security intel (hardcoded API keys), I programmed the browser to intercept and abort any network requests for `image`, `media`, `stylesheet`, or `font`. By only downloading JavaScript and JSON endpoints, I reduced the timeout wait from 60 seconds down to 10 seconds, implementing a fast-fail mechanism for dead links."*

### 🐳 Dockerized Batch Processing (TruffleHog)
- **The Problem:** Running a heavy security scanner (TruffleHog) inside a Docker container for every single subdomain creates massive Docker spin-up overhead (5 seconds per container * 50 subdomains = 4 minutes wasted).
- **Your Solution:** **Bulk Batching.**
- **The L2 Flex:** *"I decoupled the scanning phase from the scraping phase. The orchestrator downloads all assets from all subdomains into one centralized `recon_data` volume. Then, it fires exactly **one** master TruffleHog container to perform Regex/Entropy analysis across the entire directory at once. This reduced the audit time from minutes to milliseconds."*

### 🎨 Decoupled Frontend & API (FastAPI)
- **The Design:** You didn't tightly couple the UI to the backend (like Django templates). You used FastAPI to create a pure REST API (`/api/analyze`).
- **The Benefit:** The vanilla JS frontend simply polls the API. This makes the system scalable—you could easily swap the frontend for a React app or a mobile app without touching the Python engine.

---

## 4. Explaining the Security Concepts

1. **Passive OSINT:** You query Certificate Transparency logs (`crt.sh`) and HackerTarget. It's "passive" because you never touch the target's servers directly, preventing detection.
2. **IP Concentration Analysis:** You resolve IPs to identify if a subdomain is hiding behind a CDN (like Cloudflare) or if it's exposing its true Origin IP (which is a massive security risk).
3. **Email Security (DNS):** You check `TXT` and `MX` records for SPF, DKIM, and DMARC. If DMARC is set to `p=none` instead of `p=reject`, the domain is vulnerable to email spoofing/phishing.
4. **Secret Entropy:** Explain how TruffleHog doesn't just look for words like `password=`; it uses mathematical "Shannon Entropy" to detect highly randomized strings that look like AWS or Stripe API keys.

---

## 5. Countering Questions & Answers (L2 Grill Session)

An L2 panel will try to poke holes in your design to see how you handle pressure. Use these answers to counter them:

**Q1: Why did you use `asyncio` instead of Python `multiprocessing` or `threading`?**
> **Answer:** "Since 95% of OSINT scanning is I/O-bound (waiting for HTTP requests to crt.sh, waiting for Playwright to load a page, waiting for Wayback CDX), multiprocessing would be overkill and consume too much CPU context-switching. Traditional threading is limited by Python's GIL. `asyncio` runs on a single thread and uses an event loop to handle thousands of non-blocking I/O tasks efficiently, making it the mathematically perfect choice for high-volume network recon."

**Q2: What happens if a domain has 10,000 subdomains? Won't your Semaphore just queue them up forever?**
> **Answer:** "A semaphore prevents the system from crashing, but you're right, 10,000 targets processed 5 at a time on one machine is too slow. To scale this, I would decouple the `asyncio` loop entirely and push the 10,000 targets into a distributed message broker like **RabbitMQ** or **Celery**, allowing a horizontal fleet of worker nodes (e.g., 50 Docker containers) to process the queue simultaneously."

**Q3: How do you handle Playwright memory leaks if a browser hangs indefinitely?**
> **Answer:** "I implemented a strict **Fast-Fail timeout**. The `page.goto()` method is hardcapped at 10 seconds. If a subdomain is dead or hanging, Playwright catches the `TimeoutError`, gracefully closes the browser context via the `finally` block, and instantly skips to the next subdomain. This ensures no zombie browser processes are left holding RAM."

**Q4: Why did you run TruffleHog inside a Docker container instead of just installing the Python library?**
> **Answer:** "The official TruffleHog V3 is written in Go, not Python. Using the Dockerized version guarantees that I have the absolute latest entropy algorithms and regex patterns without managing Go binary dependencies on the host OS. By volume-mounting my scraped data into the container, it remains perfectly isolated, portable, and CI/CD ready."

**Q5: How do you prevent your scraper from getting IP-blocked by Cloudflare or WAFs?**
> **Answer:** "For historical data, I dynamically rate-limit my requests to the Wayback Machine API (dropping from 10,000 results to 500 if the target list is huge) to respect Archive.org's throttle limits. For live scraping, because we use a real Playwright Chromium browser rather than basic `requests`, we inherently bypass simple bot protections since we execute JavaScript and render a legitimate DOM."

**Q6: Why did you choose FastAPI over Flask or Django?**
> **Answer:** "FastAPI has native support for asynchronous programming (`async/await`), which was mandatory for my `asyncio` orchestrator. Django and Flask (historically) are synchronous by default and would require celery workers just to prevent blocking the main thread. FastAPI also automatically generates OpenAPI/Swagger documentation, making frontend integration significantly faster."

---

## 6. Future Work & Scalability (The "Hired" Question)
At the end of an L2 interview, they will ask: *"How would you scale this for an enterprise like Infosys?"*
Pitch these exact features:

1. **Message Queues:** Integrate Celery/RabbitMQ for distributed scanning across horizontal worker nodes.
2. **WebSockets:** Upgrade the FastAPI endpoint to stream real-time terminal logs to the dashboard using WebSockets instead of HTTP polling.
3. **Graph Databases:** Use Neo4j to visually map relationships (Domain -> IP -> AS Number) instead of flat JSON files.
4. **Continuous Diffing:** Implement a Postgres DB and a daily Cron Job to compare yesterday's footprint to today's, alerting on new subdomains.
