from fastapi import FastAPI, BackgroundTasks, Request
from fastapi.responses import FileResponse, JSONResponse
import uuid
import os
from main import run_full_scan
from ipconc2 import analyze_infrastructure

app = FastAPI()

jobs_db = {}

def process_scan_results(report, domain):
    formatted_subdomains = []
    
    # 1. Attack Surface / Subdomains
    ip_results = report.get('phases', {}).get('3_ip_concentration', {})
    clusters = ip_results.get('clusters', {})
    for ip, subs in clusters.items():
        infra_type, method = analyze_infrastructure(subs[0], ip)
        for sub in subs:
            formatted_subdomains.append({
                'name': sub,
                'ip': ip,
                'server': f"{infra_type} ({method})",
                'status': 200
            })

    # 2. Security Checks
    security = report.get('phases', {}).get('2_security_checks', {})
    dns_records = security.get('dns', {})
    ssl_cert = security.get('ssl', {})
    dnssec = security.get('dnssec', {})
    
    mx_value = ', '.join(dns_records.get('MX', [])) if dns_records.get('MX') else 'No MX records'
    
    email_security = {
        'reg': {'value': ssl_cert.get('issuer', 'Unknown Registrar'), 'isSecure': ssl_cert.get('valid', False)},
        'mx': {'value': mx_value, 'isSecure': bool(dns_records.get('MX'))},
        'dnssec': {'value': dnssec.get('note', 'Unknown'), 'isSecure': dnssec.get('enabled', False)}
    }
    
    email_risk_count = (0 if email_security['reg']['isSecure'] else 1) + \
                       (0 if email_security['mx']['isSecure'] else 1) + \
                       (0 if email_security['dnssec']['isSecure'] else 1)

    # 3. Exposures
    exposures = []
    master_leaks = f"recon_data/{domain}/master_leaks_found.txt"
    
    if os.path.exists(master_leaks):
        with open(master_leaks, 'r') as f:
            content = f.read().split('-'*30)
            for block in content:
                block = block.strip()
                if not block or block.startswith('---'):
                    continue
                
                lines = block.split('\n')
                exp = {'path': 'Unknown', 'type': 'Unknown', 'snippet': 'Unknown', 'severity': 'High'}
                for line in lines:
                    if line.startswith('FILE'):
                        exp['path'] = line.split(':', 1)[1].strip()
                    elif line.startswith('DETECTOR'):
                        exp['type'] = line.split(':', 1)[1].strip()
                    elif line.startswith('SECRET'):
                        exp['snippet'] = line.split(':', 1)[1].strip()
                    
                exposures.append(exp)

    return {
        'subdomains': formatted_subdomains,
        'emailSecurity': email_security,
        'emailRiskCount': email_risk_count,
        'exposures': exposures
    }

async def background_scan_task(job_id: str, domain: str):
    jobs_db[job_id]['status'] = 'running'
    jobs_db[job_id]['progress'] = f"[*] Starting full scan for {domain}..."
    
    try:
        # Run the actual scan
        jobs_db[job_id]['progress'] = "[*] Running Phase 1-5: Full Enumeration & Deep Scanning..."
        report = await run_full_scan(domain)
        
        jobs_db[job_id]['progress'] = "[*] Formatting final results..."
        
        final_data = process_scan_results(report, domain)
        jobs_db[job_id]['status'] = 'completed'
        jobs_db[job_id]['progress'] = "[+] Analysis complete."
        jobs_db[job_id]['result'] = final_data
        
    except Exception as e:
        jobs_db[job_id]['status'] = 'failed'
        jobs_db[job_id]['progress'] = f"[ERROR] Scan failed: {str(e)}"
        jobs_db[job_id]['error'] = str(e)


@app.post('/api/analyze')
async def analyze(request: Request, background_tasks: BackgroundTasks):
    data = await request.json()
    domain = data.get('domain')
    
    if not domain:
        return JSONResponse({'error': 'Domain is required'}, status_code=400)
        
    job_id = str(uuid.uuid4())
    jobs_db[job_id] = {
        'status': 'pending',
        'progress': '[*] Initializing analysis engine...',
        'result': None
    }
    
    background_tasks.add_task(background_scan_task, job_id, domain)
    
    return {'job_id': job_id}

@app.get('/api/status/{job_id}')
def get_status(job_id: str):
    if job_id not in jobs_db:
        return JSONResponse({'error': 'Job not found'}, status_code=404)
        
    return jobs_db[job_id]

# Serve static files at the root
@app.get('/')
def read_index():
    return FileResponse('index.html')

@app.get('/{filename}')
def read_file(filename: str):
    if os.path.exists(filename):
        return FileResponse(filename)
    return JSONResponse({'error': 'Not found'}, status_code=404)

if __name__ == '__main__':
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=5001, reload=True)
