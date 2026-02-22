import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { DeepDOM } from '../utils/shadow_dom';
import { v4 as uuidv4 } from 'uuid';

export class IDORScanner implements IScanner {
    id = 'idor';
    name = 'IDOR Scanner';
    description = 'Analyzes URLs and links for patterns suggesting Insecure Direct Object Reference.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];

        // Check current URL
        findings.push(...this.check(context.url, "Current URL", context.url));

        // Check Links in DOM
        // We use DeepDOM to find links even inside ShadowDOM
        const elements = DeepDOM.getAllElements(context.document || document);
        const links = elements.filter(el => el.tagName.toLowerCase() === 'a') as HTMLAnchorElement[];

        links.forEach(link => {
            if (link.href) {
                findings.push(...this.check(link.href, "Discovered Link", context.url));
            }
        });

        return findings;
    }

    private check(urlToCheck: string, source: string, pageUrl: string): Finding[] {
        const results: Finding[] = [];
        Rules.IDOR.forEach(rule => {
            const match = urlToCheck.match(rule.regex);
            if (match) {
                results.push({
                    id: uuidv4(),
                    type: 'IDOR',
                    title: `Potential IDOR Indicator: ${rule.name}`,
                    description: `Found a pattern (${rule.name}) in ${source} that suggests Insecure Direct Object Reference potential.`,
                    severity: 'MEDIUM',
                    score: 20,
                    url: pageUrl,
                    codeSnippet: match[0],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 40,
                    impactScore: 5,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }
        });
        return results;
    }
}
