import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Entropy } from '../../utils/entropy';
import { v4 as uuidv4 } from 'uuid';

export class CommentScanner implements IScanner {
    id = 'comment_intel';
    name = 'Comment Intelligence';
    description = 'Scans HTML comments for potential leakage of sensitive information or technical debt.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const root = context.document || document;

        // DeepDOM.getAllElements returns Elements, but we need Comment nodes which are mixed in childNodes.
        // TreeWalker is best.

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
        while (walker.nextNode()) {
            const comment = walker.currentNode as Comment;
            const content = comment.textContent || '';

            // Check for sensitivities
            // Check for sensitivies
            // High Value: Password/Secret assignments
            // Regex to capture the value: password = "VALUE"
            const assignmentMatch = content.match(/(password|key|secret|token)\s*[:=]\s*['"]?([^'"\s]+)['"]? /i);

            if (assignmentMatch && assignmentMatch[2]) {
                const value = assignmentMatch[2];
                // Check entropy to differentiate "password = TODO" from "password = 8d9as8d9..."
                if (Entropy.isHighEntropy(value, 3.0) || value.length > 10) {
                    findings.push(this.createFinding(content, 'Potential Hardcoded Secret in Comment', 'HIGH', 40, context.url));
                }
            }

            // Lower Value: Keywords without clear assignment
            else if (/(password|key|secret|credential|token|auth)/i.test(content)) {
                // Info only unless it looks suspicious
                findings.push(this.createFinding(content, 'Sensitive Keyword in Comment', 'LOW', 10, context.url));
            }

            else if (/(todo|fixme|hack|temp|internal)/i.test(content)) {
                findings.push(this.createFinding(content, 'Technical Debt or Info Leak', 'INFO', 0, context.url));
            } else if (/(http:\/\/|https:\/\/)/i.test(content)) {
                // Internal URL check could go here
                findings.push(this.createFinding(content, 'URL in Comment', 'INFO', 0, context.url));
            }
        }

        return findings;
    }

    private createFinding(snippet: string, title: string, severity: 'HIGH' | 'LOW' | 'INFO', score: number, url: string): Finding {
        return {
            id: uuidv4(),
            type: 'COMMENT_INTEL',
            title,
            description: `Found interesting content in HTML parsing comments: "${snippet.substring(0, 30)}..."`,
            severity: severity as any,
            score,
            url,
            codeSnippet: `<!-- ${snippet.substring(0, 100)} -->`,
            timestamp: Date.now(),
            visible: true,
            confidenceScore: 50, // Context dependent
            impactScore: severity === 'HIGH' ? 7 : (severity === 'LOW' ? 3 : 1),
            complianceRisk: severity === 'HIGH' ? 2 : 0,
            validationState: 'PENDING'
        };
    }
}
