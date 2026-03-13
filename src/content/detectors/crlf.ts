import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class CRLFScanner implements IScanner {
    id = 'crlf';
    name = 'CRLF Injection Scanner';
    description = 'Detects CRLF / HTTP header injection indicators in URLs and reflected content.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const url = context.url;

        // 1. Check URL for CRLF sequences
        Rules.CRLF.forEach(rule => {
            if (rule.regex.test(url)) {
                findings.push({
                    id: uuidv4(),
                    type: 'CRLF',
                    title: `CRLF Injection: ${rule.name}`,
                    description: `URL contains CRLF characters (\\r\\n / %0D%0A). If reflected in HTTP headers, an attacker can inject arbitrary headers (Set-Cookie, Location) or split HTTP responses.`,
                    severity: 'HIGH',
                    score: 40,
                    url: context.url,
                    codeSnippet: decodeURIComponent(url).slice(0, 200),
                    remediation: '**Fix:**\n- Strip or reject `\\r` and `\\n` characters from all user input before using it in HTTP headers.\n- Use framework-provided header-setting methods that auto-sanitize.\n- URL-encode output that goes into redirect headers.',
                    references: ['https://owasp.org/www-community/vulnerabilities/CRLF_Injection'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 80,
                    impactScore: 7,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Check all links on the page for CRLF patterns
        const doc = context.document || document;
        const links = Array.from(doc.querySelectorAll('a[href]'));
        const crlfPattern = /%0[dD]%0[aA]|%0[aA]|%0[dD]/;
        const seen = new Set<string>();

        links.forEach(link => {
            const href = (link as HTMLAnchorElement).href;
            if (href && crlfPattern.test(href) && !seen.has(href)) {
                seen.add(href);
                findings.push({
                    id: uuidv4(),
                    type: 'CRLF',
                    title: 'CRLF Characters in Link',
                    description: `Found CRLF-encoded characters in a link href. This could be used for header injection if the URL is processed server-side.`,
                    severity: 'MEDIUM',
                    score: 25,
                    url: context.url,
                    codeSnippet: href.slice(0, 200),
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 70,
                    impactScore: 5,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }
        });

        // 3. Check for URL parameters reflected in Set-Cookie or Location headers
        // This is a heuristic check - look for URL params in the page that match cookie values
        const urlParams = new URLSearchParams(window.location.search);
        const cookies = document.cookie;
        urlParams.forEach((value, key) => {
            if (value.length > 3 && cookies.includes(value)) {
                findings.push({
                    id: uuidv4(),
                    type: 'CRLF',
                    title: 'URL Parameter Reflected in Cookie',
                    description: `The URL parameter '${key}' value appears in document.cookie. If the server sets cookies based on URL input without sanitization, CRLF injection may set arbitrary cookies.`,
                    severity: 'MEDIUM',
                    score: 25,
                    url: context.url,
                    codeSnippet: `Param: ${key}=${value.slice(0, 50)}`,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 50,
                    impactScore: 5,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        return findings;
    }
}
