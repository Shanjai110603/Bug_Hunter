import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class ReflectionScanner implements IScanner {
    id = 'reflection_scanner';
    name = 'Reflected Input Analyzer';
    description = 'Checks if URL parameters are reflected in the DOM (Precursor to XSS).';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const urlParams = new URLSearchParams(window.location.search);

        // Iterate over all URL parameters
        urlParams.forEach((value, key) => {
            if (value.length < 3) return; // Skip very short values to reduce noise

            const regex = new RegExp(this.escapeRegExp(value), 'g');
            const html = document.documentElement.outerHTML;

            let match;
            const seenContexts = new Set<string>();

            // We need to iterate matches to check context.
            // Using exec() loop.
            while ((match = regex.exec(html)) !== null) {
                const index = match.index;
                const snippet = html.substring(Math.max(0, index - 50), Math.min(html.length, index + value.length + 50));

                // Heuristic Context Detection
                let contextType = 'HTML'; // Default
                let risk = 'MEDIUM';
                let score = 20;

                // 1. Script Context (High Risk)
                // Look for <script or inside script block indicators closely preceding
                const preceeding = html.substring(Math.max(0, index - 500), index);
                if (/<script[^>]*>[^<]*$/i.test(preceeding) && !/<\/script>/.test(preceeding.split('<script').pop() || '')) {
                    contextType = 'JavaScript';
                    risk = 'HIGH';
                    score = 50;
                }
                // 2. Attribute Context (Medium Risk)
                // Look for =' or =" preceding
                else if (/=['"]?[^'">]*$/i.test(preceeding)) {
                    contextType = 'Attribute';
                    risk = 'MEDIUM';
                    score = 30;
                }

                if (!seenContexts.has(contextType)) {
                    seenContexts.add(contextType);

                    findings.push({
                        id: uuidv4(),
                        type: 'REFLECTION',
                        title: `Reflected Input in ${contextType} Context`,
                        description: `The URL parameter '${key}' is reflected in a ${contextType} context. \n\n**Context Analysis:**\n- **Type**: ${contextType}\n- **Risk**: ${risk}`,
                        severity: risk as any,
                        score: score,
                        url: context.url,
                        codeSnippet: `...${snippet.replace(value, `[[${value}]]`)}...`, // Highlight match
                        remediation: this.getRemediation(contextType),
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: contextType === 'JavaScript' ? 80 : 60,
                        impactScore: score > 30 ? 7 : 3,
                        complianceRisk: score > 30 ? 2 : 0,
                        validationState: 'PENDING'
                    });
                }
            }
        });

        return findings;
    }

    private getRemediation(context: string): string {
        if (context === 'JavaScript') {
            return `**High Risk**: Reflection in JavaScript context is dangerous. 
- Use \`JSON.stringify()\` to safely serialize data.
- Avoid placing user input directly into \`<script>\` blocks.`;
        } else if (context === 'Attribute') {
            return `**Medium Risk**: Reflection in attribute context.
- Ensure attributes are double-quoted.
- HTML-encode the data before inserting it into attributes.`;
        } else {
            return `**Medium Risk**: Reflection in HTML context.
- Use textContent instead of innerHTML.
- HTML-encode special characters (<, >, &, ", ').`;
        }
    }

    private escapeRegExp(string: string): string {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}
