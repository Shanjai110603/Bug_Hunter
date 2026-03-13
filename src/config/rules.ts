export const Rules = {
    StorageKeys: /token|auth|key|secret|password|pwd|session|jwt|bearer/i,
    SensitiveCookies: /session|id|token|auth/i,
    PIIPatterns: [
        { name: 'Email', regex: /@|%40/i }
    ],
    Headers: {
        Missing: [
            { name: 'X-Frame-Options', severity: 'MEDIUM', desc: 'Page can be clickjacked.' },
            { name: 'Strict-Transport-Security', severity: 'LOW', desc: 'Strict-Transport-Security header is missing.' },
            { name: 'X-Content-Type-Options', severity: 'MEDIUM', desc: 'Missing X-Content-Type-Options allows MIME-type sniffing attacks.' },
            { name: 'Referrer-Policy', severity: 'LOW', desc: 'Missing Referrer-Policy may leak sensitive URL data to third parties.' },
            { name: 'Permissions-Policy', severity: 'LOW', desc: 'Missing Permissions-Policy allows unrestricted browser feature access.' },
            { name: 'Cross-Origin-Opener-Policy', severity: 'MEDIUM', desc: 'Missing COOP header. Page may be vulnerable to cross-origin attacks (Spectre).' },
            { name: 'Cross-Origin-Resource-Policy', severity: 'LOW', desc: 'Missing CORP header. Resources can be loaded cross-origin.' }
        ],
        CSP: [
            { name: 'unsafe-inline', regex: /'unsafe-inline'/, severity: 'HIGH', desc: 'CSP allows inline scripts, defeating most XSS protection.' },
            { name: 'unsafe-eval', regex: /'unsafe-eval'/, severity: 'MEDIUM', desc: 'CSP allows string evaluation (eval), increasing attack surface.' },
            { name: 'dangerous-schemes', regex: /(data:|filesystem:)/, severity: 'MEDIUM', desc: 'CSP allows data: or filesystem: schemes which can bypass protections.' },
            { name: 'wildcard', regex: /\*/, severity: 'LOW', desc: 'CSP uses wildcards (*), effectively allowing content from anywhere.' },
            { name: 'missing-object-src', regex: /^(?!.*object-src)/, severity: 'MEDIUM', desc: 'CSP missing object-src directive. Plugin-based attacks possible.' },
            { name: 'missing-base-uri', regex: /^(?!.*base-uri)/, severity: 'MEDIUM', desc: 'CSP missing base-uri directive. Base tag injection possible.' }
        ],
        CORS: [
            { name: 'Wildcard Origin', header: 'Access-Control-Allow-Origin', value: '*', severity: 'MEDIUM', desc: 'CORS allows any origin. Sensitive data may be exfiltrated cross-origin.' },
            { name: 'Null Origin', header: 'Access-Control-Allow-Origin', value: 'null', severity: 'HIGH', desc: 'CORS allows null origin. Sandboxed iframes can exploit this.' },
            { name: 'Credentials with Wildcard', header: 'Access-Control-Allow-Credentials', value: 'true', severity: 'HIGH', desc: 'CORS allows credentials. Combined with reflected origin, this is critical.' }
        ]
    },
    Sinks: [
        { name: 'innerHTML', regex: /innerHTML\s*=/ },
        { name: 'outerHTML', regex: /outerHTML\s*=/ },
        { name: 'document.write', regex: /document\.write\(/ },
        { name: 'document.writeln', regex: /document\.writeln\(/ },
        { name: 'eval', regex: /eval\(/ },
        { name: 'Function()', regex: /new\s+Function\s*\(/ },
        { name: 'setTimeout/Interval', regex: /(setTimeout|setInterval)\s*\(\s*['"](?!function)/ },
        { name: 'location.href', regex: /location\.href\s*=/ },
        { name: 'location.assign', regex: /location\.assign\(/ },
        { name: 'location.replace', regex: /location\.replace\(/ },
        { name: 'insertAdjacentHTML', regex: /insertAdjacentHTML\s*\(/ },
        { name: 'DOMParser', regex: /DOMParser\(\)\.parseFromString\(/ },
        { name: 'srcdoc', regex: /srcdoc\s*=/ },
        { name: 'document.domain', regex: /document\.domain\s*=/ }
    ],
    Secrets: [
        { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/ },
        { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/ },
        { name: 'Generic API Key', regex: /api[_-]?key['"]\s*[:=]\s*['"]?([a-z0-9-_]{20,})['"]?/i },
        { name: 'Private Key Block', regex: /-----BEGIN PRIVATE KEY-----/ },
        { name: 'RSA Private Key', regex: /-----BEGIN RSA PRIVATE KEY-----/ },
        { name: 'Stripe Publishable Key', regex: /pk_(live|test)_[0-9a-zA-Z]{24,}/ },
        { name: 'Stripe Secret Key', regex: /sk_(live|test)_[0-9a-zA-Z]{24,}/ },
        { name: 'GitHub Token', regex: /gh[pousr]_[A-Za-z0-9_]{36,}/ },
        { name: 'Slack Bot Token', regex: /xoxb-[0-9]{10,}-[0-9a-zA-Z]{24,}/ },
        { name: 'Slack User Token', regex: /xoxp-[0-9]{10,}-[0-9a-zA-Z]{24,}/ },
        { name: 'Twilio API Key', regex: /SK[0-9a-fA-F]{32}/ },
        { name: 'SendGrid API Key', regex: /SG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43}/ },
        { name: 'Mailgun API Key', regex: /key-[0-9a-zA-Z]{32}/ },
        { name: 'Heroku API Key', regex: /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/ },
        { name: 'Facebook Access Token', regex: /EAACEdEose0cBA[0-9A-Za-z]+/ },
        { name: 'Twitter Bearer Token', regex: /AAAAAAAAAAAAAAAAAAAAA[A-Za-z0-9%]+/ },
        { name: 'Azure Storage Key', regex: /DefaultEndpointsProtocol=https;AccountName=[^;]+;AccountKey=[A-Za-z0-9+/=]{88}/ },
        { name: 'DigitalOcean Token', regex: /dop_v1_[a-f0-9]{64}/ },
        { name: 'Shopify Access Token', regex: /shpat_[a-fA-F0-9]{32}/ },
        { name: 'Square Access Token', regex: /sq0atp-[0-9A-Za-z_-]{22}/ },
        { name: 'Telegram Bot Token', regex: /[0-9]{8,10}:[a-zA-Z0-9_-]{35}/ },
        { name: 'Discord Bot Token', regex: /[MN][A-Za-z\d]{23,}\.[\w-]{6}\.[\w-]{27}/ },
        { name: 'NPM Token', regex: /npm_[A-Za-z0-9]{36}/ },
        { name: 'Google OAuth Client Secret', regex: /GOCSPX-[a-zA-Z0-9_-]{28}/ },
        { name: 'Supabase Key', regex: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/ },
        { name: 'Firebase API Key', regex: /AIza[0-9A-Za-z\\-_]{35}/ },
        { name: 'Cloudflare API Key', regex: /[a-f0-9]{37}/ }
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
        { name: 'Generic Stack Trace', regex: /Traceback \(most recent call last\):/ },
        { name: 'ASP.NET Error', regex: /Server Error in .* Application/ },
        { name: 'PHP Error', regex: /Fatal error:.*on line [0-9]+/ },
        { name: 'Ruby on Rails', regex: /ActionController::RoutingError/ }
    ],
    IDOR: [
        { name: 'Numeric ID Parameter', regex: /[?&](id|user_id|account_id|order_id|doc_id)=[0-9]+/i },
        { name: 'UUID Parameter', regex: /[?&](id|uuid|guid)=[a-f0-9-]{36}/i },
        { name: 'File Path Parameter', regex: /[?&](file|path|doc|report)=[\/.\w]+/i },
        { name: 'API Version Pattern', regex: /\/v[0-9]+\/users\/[0-9]+/i }
    ],
    OpenRedirect: [
        { name: 'redirect param', regex: /[?&](redirect|redirect_uri|redirect_url|return|return_to|returnUrl|next|url|goto|target|destination|continue|forward|rurl|r_url)\s*=\s*(https?:\/\/|\/\/)/i },
        { name: 'meta refresh redirect', regex: /<meta[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*url\s*=\s*(https?:\/\/)/i },
        { name: 'javascript redirect param', regex: /[?&](redirect|url|next|goto)\s*=\s*javascript:/i }
    ],
    SSRF: [
        { name: 'URL Parameter', regex: /[?&](url|uri|path|dest|redirect|site|html|val|proxy|domain|callback|return|page|feed|host|port|to|out|view|dir|show|navigation|open|file|document|folder|pg|style|doc|img|source|fetch|load)\s*=\s*https?:\/\//i },
        { name: 'Internal IP in URL Param', regex: /[?&]\w+=\s*https?:\/\/(127\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.|localhost|0\.0\.0\.0)/i },
        { name: 'Cloud Metadata URL', regex: /169\.254\.169\.254|metadata\.google\.internal/i }
    ],
    PathTraversal: [
        { name: 'Dot-Dot-Slash', regex: /[?&]\w*=\s*(\.\.[\/\\]){2,}/i },
        { name: 'Encoded Traversal', regex: /[?&]\w*=.*(%2e%2e[%2f%5c]|\.\.%2f|\.\.%5c)/i },
        { name: 'File Param with Extension', regex: /[?&](file|path|template|page|include|require|document|folder|root|dir)\s*=\s*[^&]*\.(php|asp|jsp|txt|log|ini|conf|xml|yml|json|env|bak)/i },
        { name: 'Absolute Path in Param', regex: /[?&]\w*=\s*(\/etc\/|C:\\|\/var\/|\/home\/|\/tmp\/)/i }
    ],
    CRLF: [
        { name: 'CRLF in URL', regex: /(%0d%0a|%0D%0A|\r\n).*:/i },
        { name: 'Header Injection', regex: /%0[dD]%0[aA](Set-Cookie|Location|Content-Type)/i }
    ],
    PrototypePollution: [
        { name: '__proto__ in URL', regex: /[?&](__proto__|constructor\.prototype|constructor\[prototype\])\s*[=.[]/i },
        { name: '__proto__ in Code', regex: /(\[['"]__proto__['"]\]|\.\_\_proto\_\_)\s*=/g },
        { name: 'constructor.prototype', regex: /constructor\s*\.\s*prototype/g },
        { name: 'Unsafe Merge', regex: /(deepMerge|deepExtend|merge|extend|assign)\s*\(/g }
    ],
    PostMessage: [
        { name: 'Wildcard postMessage', regex: /\.postMessage\s*\([^)]*,\s*['"]\*['"]\s*\)/g },
        { name: 'Missing Origin Check', regex: /addEventListener\s*\(\s*['"]message['"][^}]*(?!origin)/g }
    ],
    SubdomainTakeover: [
        { name: 'GitHub Pages', regex: /There isn't a GitHub Pages site here/i },
        { name: 'Heroku', regex: /no\s*such\s*app|herokucdn\.com\/error-pages/i },
        { name: 'AWS S3', regex: /NoSuchBucket|The specified bucket does not exist/i },
        { name: 'Azure', regex: /404 Web Site not found|\.azurewebsites\.net.*not found/i },
        { name: 'Shopify', regex: /Sorry, this shop is currently unavailable/i },
        { name: 'Tumblr', regex: /Whatever you were looking for doesn't currently exist/i },
        { name: 'WordPress', regex: /Do you want to register .* at WordPress\.com/i },
        { name: 'Fastly', regex: /Fastly error: unknown domain/i },
        { name: 'Pantheon', regex: /404 error unknown site/i },
        { name: 'Surge.sh', regex: /project not found/i },
        { name: 'Netlify', regex: /Not Found - Request ID/i }
    ],
    SensitiveData: [
        { name: 'Credit Card (Visa)', regex: /\b4[0-9]{12}(?:[0-9]{3})?\b/ },
        { name: 'Credit Card (Mastercard)', regex: /\b5[1-5][0-9]{14}\b/ },
        { name: 'Credit Card (Amex)', regex: /\b3[47][0-9]{13}\b/ },
        { name: 'SSN', regex: /\b[0-9]{3}-[0-9]{2}-[0-9]{4}\b/ },
        { name: 'US Phone', regex: /\b(\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s][0-9]{3}[-.\s][0-9]{4}\b/ },
        { name: 'IPv4 Address (Private)', regex: /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/ },
        { name: 'Email Address', regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/ }
    ]
};
