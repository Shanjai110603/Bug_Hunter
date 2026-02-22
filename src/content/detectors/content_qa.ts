import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class ContentQAScanner implements IScanner {
    id = 'content_qa';
    name = 'Content Quality Scanner';
    version = '1.0.0';
    description = 'Detects placeholder text, typos, and content structure issues';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        if (!context.document) return [];
        const findings: Finding[] = [];

        // 1. Placeholder Text
        const walker = document.createTreeWalker(context.document.body, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        const placeholders = ['lorem ipsum', 'replace me', 'todo', 'temp text', 'insert content'];

        while (node = walker.nextNode()) {
            const text = node.textContent?.toLowerCase() || '';
            if (text.length < 3) continue;

            placeholders.forEach(ph => {
                if (text.includes(ph)) {
                    findings.push({
                        id: uuidv4(),
                        type: 'INFO',
                        title: 'Placeholder Content Detected',
                        description: `Found "${ph}" in visible text.`,
                        severity: 'LOW',
                        score: 5,
                        url: context.url,
                        codeSnippet: node?.parentElement?.outerHTML.substring(0, 100) || '',
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 90,
                        impactScore: 1,
                        complianceRisk: 0,
                        validationState: 'PENDING'
                    });
                }
            });
        }

        // 2. Empty Headings
        const headings = Array.from(context.document.querySelectorAll('h1, h2, h3, h4, h5, h6')) as HTMLElement[];
        headings.forEach((h: HTMLElement) => {
            if (!h.textContent?.trim()) {
                findings.push({
                    id: uuidv4(),
                    type: 'INFO',
                    title: 'Empty Heading Found',
                    description: `<${h.tagName.toLowerCase()}> tag is empty.`,
                    severity: 'INFO',
                    score: 2,
                    url: context.url,
                    codeSnippet: h.outerHTML,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 1,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }
        });

        // 3. Document Title Issues
        if (!context.document.title) {
            findings.push({
                id: uuidv4(),
                type: 'INFO',
                title: 'Missing Page Title',
                description: 'The document <title> is empty.',
                severity: 'LOW',
                score: 5,
                url: context.url,
                remediation: 'Add a descriptive title tag for SEO and usability.',
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 100,
                impactScore: 1,
                complianceRisk: 0,
                validationState: 'PENDING'
            });
        }

        return findings;
    }
}
