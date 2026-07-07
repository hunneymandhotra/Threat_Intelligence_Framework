export interface SubdomainInfo {
  name: string;
  ip: string;
  server: string;
  status: number;
  risk: string;
}

export interface EmailRecord {
  value: string;
  isSecure: boolean;
}

export interface EmailSecurityInfo {
  spf: EmailRecord;
  dmarc: EmailRecord;
  dkim: EmailRecord;
}

export interface ExposureInfo {
  path: string;
  type: string;
  snippet: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
}

export interface ThreatIntelReport {
  domain: string;
  riskScore: number;
  subdomains: SubdomainInfo[];
  emailSecurity: EmailSecurityInfo;
  exposures: ExposureInfo[];
  emailRiskCount: number;
}

function getDomainHash(domain: string): number {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = domain.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function generateReport(domain: string): ThreatIntelReport {
  const normalizedDomain = domain.trim().toLowerCase() || 'target.com';
  const hash = getDomainHash(normalizedDomain);

  // Deterministic risk score: base score between 35 and 90
  const riskScore = 35 + (hash % 56); 

  // Deterministic Subdomains
  const subdomains: SubdomainInfo[] = [
    { 
      name: `www.${normalizedDomain}`, 
      ip: `104.21.5.${(hash % 250) + 1}`, 
      server: 'Cloudflare', 
      status: 200, 
      risk: 'N/A' 
    },
    { 
      name: `api.${normalizedDomain}`, 
      ip: `34.201.32.${((hash + 1) % 250) + 1}`, 
      server: 'AWS EC2', 
      status: 200, 
      risk: 'N/A' 
    },
    { 
      name: `dev.${normalizedDomain}`, 
      ip: `192.168.1.${((hash + 2) % 250) + 1}`, 
      server: 'Nginx/1.18.0', 
      status: 401, 
      risk: 'Auth Required' 
    },
    { 
      name: `staging.${normalizedDomain}`, 
      ip: `13.235.12.${((hash + 3) % 250) + 1}`, 
      server: 'Apache/2.4', 
      status: (hash % 3 === 0) ? 403 : 200, 
      risk: (hash % 3 === 0) ? 'Exposed JS & Config' : 'Exposed JS' 
    },
    { 
      name: `vpn.${normalizedDomain}`, 
      ip: `45.76.12.${((hash + 4) % 250) + 1}`, 
      server: 'OpenVPN', 
      status: (hash % 2 === 0) ? 403 : 200, 
      risk: (hash % 2 === 0) ? 'Open Port' : 'N/A' 
    }
  ];

  // If hash is odd, add a jira subdomain
  if (hash % 2 !== 0) {
    subdomains.push({
      name: `jira.${normalizedDomain}`,
      ip: `104.22.10.${((hash + 5) % 250) + 1}`,
      server: 'Tomcat',
      status: 200,
      risk: 'Outdated Version'
    });
  }

  // Deterministic Email Security
  const emailOptions = [
    {
      spf: { value: '"v=spf1 include:_spf.google.com ~all"', isSecure: true },
      dmarc: { value: 'No DMARC record found', isSecure: false },
      dkim: { value: 'Configured Correctly', isSecure: true }
    },
    {
      spf: { value: '"v=spf1 a mx ?all"', isSecure: false },
      dmarc: { value: '"v=DMARC1; p=none;"', isSecure: false },
      dkim: { value: 'Configured Correctly', isSecure: true }
    },
    {
      spf: { value: '"v=spf1 include:mailgun.org ~all"', isSecure: true },
      dmarc: { value: '"v=DMARC1; p=reject; pct=100;"', isSecure: true },
      dkim: { value: 'Misconfigured (Syntax Error)', isSecure: false }
    },
    {
      spf: { value: '"v=spf1 ip4:192.168.0.1/24 -all"', isSecure: true },
      dmarc: { value: '"v=DMARC1; p=quarantine;"', isSecure: true },
      dkim: { value: 'Configured Correctly', isSecure: true }
    }
  ];
  
  const emailSecurity = emailOptions[hash % emailOptions.length];
  const emailRiskCount = 
    (!emailSecurity.spf.isSecure ? 1 : 0) + 
    (!emailSecurity.dmarc.isSecure ? 1 : 0) + 
    (!emailSecurity.dkim.isSecure ? 1 : 0);

  // Deterministic Exposures
  const allExposures: ExposureInfo[] = [
    { 
      path: `https://api.${normalizedDomain}/v1/users`, 
      type: 'Internal Metadata Leaked', 
      snippet: '{"internal_db":"postgres://user:pass@db:5432..."}', 
      severity: 'Critical' 
    },
    { 
      path: `https://www.${normalizedDomain}/assets/js/main.bundle.js`, 
      type: 'Hardcoded API Key', 
      snippet: 'const stripe_key = "pk_test_51Iq..."', 
      severity: 'High' 
    },
    { 
      path: `https://dev.${normalizedDomain}/.env.backup`, 
      type: 'Exposed Env File', 
      snippet: 'AWS_ACCESS_KEY_ID=AKIAIOSFODNN7...', 
      severity: 'Critical' 
    },
    { 
      path: `https://staging.${normalizedDomain}/api/graphql`, 
      type: 'Introspection Enabled', 
      snippet: 'schema { query: Query mutation: Mutation }', 
      severity: 'Medium' 
    }
  ];

  // Pick exposures based on hash (1 to 3 exposures)
  const count = (hash % 3) + 1;
  const exposures: ExposureInfo[] = [];
  for (let i = 0; i < count; i++) {
    exposures.push(allExposures[(hash + i) % allExposures.length]);
  }

  return {
    domain: normalizedDomain,
    riskScore,
    subdomains,
    emailSecurity,
    exposures,
    emailRiskCount
  };
}
