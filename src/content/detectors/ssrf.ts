import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class SSRFScanner implements IScanner {
    id = 'ssrf';
    name = 'SSRF Indicator Scanner';
    description = 'Detects Server-Side Request Forgery indicators: URL-accepting parameters, internal IPs, and cloud metadata URLs.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const url = context.url;
        const doc = context.document || document;

        // 1. Check URL parameters for SSRF patterns
        Rules.SSRF.forEach(rule => {
            if (rule.regex.test(url)) {
                const severity = rule.name.includes('Internal IP') || rule.name.includes('Cloud Metadata') ? 'CRITICAL' : 'MEDIUM';
                findings.push({
                    id: uuidv4(),
                    type: 'SSRF_INDICATOR',
                    title: `SSRF Indicator: ${rule.name}`,
                    description: `Detected ${rule.name} in URL parameters. If the server fetches this URL, an attacker can probe internal services, read cloud metadata, or scan internal networks.`,
                    severity: severity,
                    score: severity === 'CRITICAL' ? 70 : 30,
                    url: context.url,
                    codeSnippet: url.slice(0, 200),
                    remediation: '**Fix:**\n- Validate and sanitize all user-supplied URLs.\n- Use allowlists for destination domains.\n- Block requests to internal IP ranges (10.x, 172.16.x, 192.168.x, 127.x) and cloud metadata endpoints.\n- Use a dedicated proxy with network policies.',
                    references: ['https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: severity === 'CRITICAL' ? 90 : 60,
                    impactScore: severity === 'CRITICAL' ? 10 : 5,
                    complianceRisk: severity === 'CRITICAL' ? 3 : 1,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Check forms for URL input fields that could trigger SSRF
        const forms = Array.from(doc.querySelectorAll('form'));
        forms.forEach(form => {
            const inputs = Array.from(form.querySelectorAll('input[type="url"], input[name*="url"], input[name*="uri"], input[name*="link"], input[name*="fetch"], input[name*="load"], input[name*="proxy"]'));
            inputs.forEach(input => {
                const inputEl = input as HTMLInputElement;
                findings.push({
                    id: uuidv4(),
                    type: 'SSRF_INDICATOR',
                    title: 'SSRF: Form with URL Input',
                    description: `Found a form input (name="${inputEl.name}", type="${inputEl.type}") that accepts URLs. If the server fetches this URL, SSRF is possible.`,
                    severity: 'MEDIUM',
                    score: 20,
                    url: context.url,
                    codeSnippet: form.outerHTML.slice(0, 200),
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 50,
                    impactScore: 5,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            });
        });

        // 3. Check for links/references to cloud metadata endpoints
        const html = doc.documentElement.outerHTML;
        const metadataPattern = /169\.254\.169\.254|metadata\.google\.internal|100\.100\.100\.200/g;
        let match;
        while ((match = metadataPattern.exec(html)) !== null) {
            const snippet = html.substring(Math.max(0, match.index - 40), Math.min(html.length, match.index + 60));
            findings.push({
                id: uuidv4(),
                type: 'SSRF_INDICATOR',
                title: 'Cloud Metadata Endpoint Reference',
                description: `Found a reference to cloud metadata endpoint (${match[0]}) in the page source. This may indicate SSRF exploitation or misconfigured cloud services.`,
                severity: 'CRITICAL',
                score: 80,
                url: context.url,
                codeSnippet: snippet,
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 95,
                impactScore: 10,
                complianceRisk: 3,
                validationState: 'PENDING'
            });
        }

        return findings;
    }
}
