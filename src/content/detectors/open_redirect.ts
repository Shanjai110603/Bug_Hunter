import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class OpenRedirectScanner implements IScanner {
    id = 'open_redirect';
    name = 'Open Redirect Scanner';
    description = 'Detects open redirect vulnerabilities in URL parameters, meta tags, and JavaScript redirects.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const url = context.url;
        const doc = context.document || document;

        // 1. Check URL parameters for redirect patterns
        Rules.OpenRedirect.forEach(rule => {
            if (rule.regex.test(url)) {
                findings.push({
                    id: uuidv4(),
                    type: 'OPEN_REDIRECT',
                    title: `Open Redirect: ${rule.name}`,
                    description: `URL contains a redirect parameter pointing to an external domain. An attacker could craft a malicious link to redirect users to phishing sites.`,
                    severity: 'HIGH',
                    score: 35,
                    url: context.url,
                    codeSnippet: url.slice(0, 200),
                    remediation: `**Mitigation:**\n- Validate redirect URLs against an allowlist of trusted domains.\n- Use relative paths instead of absolute URLs.\n- Never pass full URLs in redirect parameters.`,
                    references: ['https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 75,
                    impactScore: 6,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Check meta refresh tags
        const metaTags = Array.from(doc.querySelectorAll('meta[http-equiv="refresh"]'));
        metaTags.forEach(meta => {
            const content = meta.getAttribute('content') || '';
            const urlMatch = content.match(/url\s*=\s*(https?:\/\/[^\s"']+)/i);
            if (urlMatch) {
                const redirectUrl = urlMatch[1];
                try {
                    const rUrl = new URL(redirectUrl);
                    const currentOrigin = new URL(context.url).origin;
                    if (rUrl.origin !== currentOrigin) {
                        findings.push({
                            id: uuidv4(),
                            type: 'OPEN_REDIRECT',
                            title: 'Meta Refresh External Redirect',
                            description: `Found a <meta http-equiv="refresh"> tag redirecting to an external domain: ${rUrl.hostname}`,
                            severity: 'MEDIUM',
                            score: 25,
                            url: context.url,
                            codeSnippet: meta.outerHTML.slice(0, 150),
                            timestamp: Date.now(),
                            visible: true,
                            confidenceScore: 90,
                            impactScore: 5,
                            complianceRisk: 1,
                            validationState: 'PENDING'
                        });
                    }
                } catch { /* invalid URL, skip */ }
            }
        });

        // 3. Scan scripts for dynamic redirect patterns
        const scripts = Array.from(doc.querySelectorAll('script'));
        const redirectSinkPattern = /(window\.location|location\.href|location\.assign|location\.replace)\s*=\s*[^;]*(\bgetParameter\b|\burlParams\b|\bsearchParams\b|\blocation\.search\b|\blocation\.hash\b)/g;

        scripts.forEach(script => {
            const content = script.innerHTML;
            if (!content) return;
            if (redirectSinkPattern.test(content)) {
                findings.push({
                    id: uuidv4(),
                    type: 'OPEN_REDIRECT',
                    title: 'Dynamic Redirect from User Input',
                    description: 'JavaScript code sets window.location using user-controlled input (URL parameters/hash). This could allow open redirect attacks.',
                    severity: 'HIGH',
                    score: 40,
                    url: context.url,
                    codeSnippet: content.slice(0, 200),
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 70,
                    impactScore: 6,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        return findings;
    }
}
