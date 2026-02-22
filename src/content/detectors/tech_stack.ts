
import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class TechStackScanner implements IScanner {
    id = 'tech_stack';
    name = 'Tech Stack Fingerprinter';
    description = 'Identifies frameworks, libraries, and CMS used by the target.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const doc = context.document || document;

        // 1. Check Global Variables (Window properties)
        // Accessing window properties from content script can be tricky due to isolation.
        // We might need to inject a script to check strictly, but let's try basic checks
        // or check purely DOM artifacts for now to be safe/fast.
        // Actually, basic window checks often fail in isolated world.
        // We will rely on DOM signatures.

        // 2. Check Meta Tags
        const generator = doc.querySelector('meta[name="generator"]');
        if (generator) {
            findings.push({
                id: uuidv4(),
                type: 'INFO',
                title: `Tech Stack: ${generator.getAttribute('content')}`,
                description: `Detected 'generator' meta tag indicating technology stack.`,
                severity: 'INFO',
                score: 0,
                url: context.url,
                codeSnippet: generator.outerHTML,
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 100,
                impactScore: 0,
                complianceRisk: 0,
                validationState: 'PENDING'
            });
        }

        // 3. Check Script Sources
        const scripts = Array.from(doc.scripts);
        const frameworks = [
            { name: 'React', pattern: /react(\.production|\.development)?\.js/ },
            { name: 'Vue.js', pattern: /vue(\.min)?\.js/ },
            { name: 'jQuery', pattern: /jquery.*\.js/ },
            { name: 'Angular', pattern: /angular.*\.js/ },
            { name: 'Bootstrap', pattern: /bootstrap.*\.js/ },
            { name: 'Next.js', pattern: /_next\/static/ },
            { name: 'WordPress', pattern: /wp-content\/themes/ },
            { name: 'Shopify', pattern: /cdn\.shopify\.com/ }
        ];

        frameworks.forEach(fw => {
            const found = scripts.some(script => fw.pattern.test(script.src));
            if (found) {
                findings.push({
                    id: uuidv4(),
                    type: 'FRAMEWORK', // We might need to add this type or use INFO
                    title: `Framework Detected: ${fw.name}`,
                    description: `Detected signature of ${fw.name} in script sources.`,
                    severity: 'INFO',
                    score: 0,
                    url: context.url,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 0,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }
        });

        // 4. Check Specific DOM Elements (React Root, Next Data)
        if (doc.getElementById('__next')) {
            findings.push({
                id: uuidv4(),
                type: 'FRAMEWORK',
                title: `Framework Detected: Next.js`,
                description: `Found Next.js root element (#__next).`,
                severity: 'INFO',
                score: 0,
                url: context.url,
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 100,
                impactScore: 0,
                complianceRisk: 0,
                validationState: 'PENDING'
            });
        }

        return findings;
    }
}
