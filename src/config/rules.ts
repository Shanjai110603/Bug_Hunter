export const Rules = {
    StorageKeys: /token|auth|key|secret|password|pwd|session|jwt|bearer/i,
    SensitiveCookies: /session|id|token|auth/i,
    PIIPatterns: [
        { name: 'Email', regex: /@|%40/i }
    ],
    Headers: {
        Missing: [
            { name: 'X-Frame-Options', severity: 'MEDIUM', desc: 'Page can be clickjacked.' },
            { name: 'Strict-Transport-Security', severity: 'LOW', desc: 'Strict-Transport-Security header is missing.' }
        ],
        CSP: [
            { name: 'unsafe-inline', regex: /'unsafe-inline'/, severity: 'HIGH', desc: 'CSP allows inline scripts, defeating most XSS protection.' },
            { name: 'unsafe-eval', regex: /'unsafe-eval'/, severity: 'MEDIUM', desc: 'CSP allows string evaluation (eval), increasing attack surface.' },
            { name: 'dangerous-schemes', regex: /(data:|filesystem:)/, severity: 'MEDIUM', desc: 'CSP allows data: or filesystem: schemes which can bypass protections.' },
            { name: 'wildcard', regex: /\*/, severity: 'LOW', desc: 'CSP uses wildcards (*), effectively allowing content from anywhere.' }
        ]
    },
    Sinks: [
        { name: 'innerHTML', regex: /innerHTML\s*=/ },
        { name: 'document.write', regex: /document\.write\(/ },
        { name: 'eval', regex: /eval\(/ },
        { name: 'setTimeout/Internal', regex: /(setTimeout|setInterval)\s*\(\s*['"](?!function)/ }, // eval-like usage
        { name: 'location.href', regex: /location\.href\s*=/ }
    ],
    Secrets: [
        { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/ },
        { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/ },
        { name: 'Generic API Key', regex: /api[_-]?key['"]?\s*[:=]\s*['"]?([a-z0-9-_]{20,})['"]?/i },
        { name: 'Private Key Block', regex: /-----BEGIN PRIVATE KEY-----/ }
    ],
    LibrarySignatures: [
        { name: 'jQuery', regex: /jquery[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['1.6', '1.7', '1.8', '1.9', '2.0', '2.1'], cve: 'CVE-2015-9251' },
        { name: 'AngularJS', regex: /angular[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['1.0', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6'], cve: 'CVE-2017-18214' },
        { name: 'Bootstrap', regex: /bootstrap[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['3.0', '3.1', '3.2', '3.3'], cve: 'CVE-2019-8331' },
        { name: 'Lodash', regex: /lodash[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['3', '4.17.10', '4.17.11'], cve: 'CVE-2019-10744' }
    ],
    CloudProviders: [
        { name: 'AWS S3', regex: /([a-z0-9.-]+\.s3\.amazonaws\.com)|(s3:\/\/[a-z0-9.-]+)/gi, provider: 'AWS' },
        { name: 'Azure Blob', regex: /([a-z0-9]+\.blob\.core\.windows\.net)/gi, provider: 'Azure' },
        { name: 'Google Cloud Storage', regex: /([a-z0-9.-]+\.storage\.googleapis\.com)|(storage\.cloud\.google\.com\/[a-z0-9.-]+)/gi, provider: 'GCP' },
        { name: 'Google Firebase', regex: /([a-z0-9.-]+\.firebaseio\.com)/gi, provider: 'Firebase' }
    ],
    DebugSignatures: [
        { name: 'Laravel Debug', regex: /Whoops! There was an error/ },
        { name: 'Django Debug', regex: /Django Version:/ },
        { name: 'Flask Debug', regex: /Werkzeug Debugger/ },
        { name: 'Node/Express Stack', regex: /at .* \/node_modules\// },
        { name: 'Generic Stack Trace', regex: /Traceback \(most recent call last\):/ }
    ],
    IDOR: [
        { name: 'Numeric ID Parameter', regex: /[?&](id|user_id|account_id|order_id|doc_id)=[0-9]+/i },
        { name: 'UUID Parameter', regex: /[?&](id|uuid|guid)=[a-f0-9-]{36}/i },
        { name: 'File Path Parameter', regex: /[?&](file|path|doc|report)=[\/.\w]+/i },
        { name: 'API Version Pattern', regex: /\/v[0-9]+\/users\/[0-9]+/i }
    ]
};
