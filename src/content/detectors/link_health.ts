import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class LinkHealthScanner implements IScanner {
    id = 'link_health';
    name = 'Broken Link Checker';
    version = '1.0.0';
    description = 'Detects broken internal links (404s) and malformed URLs';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        if (!context.document) return [];
        const findings: Finding[] = [];
        // Only scan internal links to avoid CORS/Rate-limiting issues with simple fetch
        // and only check the first 25 to prevent performance impact
        const links = (Array.from(context.document.querySelectorAll('a')) as HTMLAnchorElement[])
            .filter(a => a.href && a.href.startsWith(context.origin))
            .slice(0, 25);

        for (const link of links) {
            try {
                // Yield to main thread
                await new Promise(r => setTimeout(r, 0));

                const response = await fetch(link.href, { method: 'HEAD', mode: 'cors' });
                if (response.status >= 400) {
                    findings.push({
                        id: uuidv4(),
                        type: 'INFO',
                        title: `Broken Link Detected (${response.status})`,
                        description: `Link to ${link.pathname} returned status code ${response.status}`,
                        severity: 'LOW',
                        score: 10,
                        url: context.url,
                        codeSnippet: link.outerHTML,
                        remediation: 'Check if the page exists or update the link.',
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 100,
                        impactScore: 1,
                        complianceRisk: 0,
                        validationState: 'PENDING'
                    });
                }
            } catch (error) {
                // Network error (potentially connection refused or really broken)
                findings.push({
                    id: uuidv4(),
                    type: 'INFO',
                    title: 'Unreachable Link',
                    description: `Failed to connect to ${link.href}`,
                    severity: 'LOW',
                    score: 10,
                    url: context.url,
                    codeSnippet: link.outerHTML,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 70,
                    impactScore: 1,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }
        }
        return findings;
    }
}
