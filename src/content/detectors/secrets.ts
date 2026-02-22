import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class SecretsScanner implements IScanner {
    id = 'secrets';
    name = 'Secrets & Tokens Scanner';
    description = 'Scans the DOM and scripts for exposed API keys, tokens, and secrets.';
    enabled = true;

    // Regex patterns for common secrets. 
    // Note: These are heuristic and may produce false positives.
    private patterns = [
        { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/g, severity: 'CRITICAL' },
        { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/g, severity: 'HIGH' },
        { name: 'Generic API Key', regex: /api_key\s*[:=]\s*['"]([a-zA-Z0-9]{20,})['"]/g, severity: 'MEDIUM' },
        { name: 'Stripe Publishable Key', regex: /pk_live_[0-9a-zA-Z]{24}/g, severity: 'HIGH' },
        { name: 'Stripe Secret Key', regex: /sk_live_[0-9a-zA-Z]{24}/g, severity: 'CRITICAL' },
        { name: 'GitHub Personal Access Token', regex: /ghp_[0-9a-zA-Z]{36}/g, severity: 'CRITICAL' },
        { name: 'Slack Bot Token', regex: /xoxb-[0-9]{11}-[0-9]{11}-[0-9a-zA-Z]{24}/g, severity: 'CRITICAL' },
        { name: 'Slack User Token', regex: /xoxp-[0-9]{11}-[0-9]{11}-[0-9a-zA-Z]{24}/g, severity: 'HIGH' },
        { name: 'Private Key Block', regex: /-----BEGIN PRIVATE KEY-----/g, severity: 'CRITICAL' }
    ];

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const content = document.documentElement.outerHTML;

        // Skip scanning if content is too massive to avoid freezing? 
        // For now, simple regex scan.

        this.patterns.forEach(pattern => {
            const matches = content.matchAll(pattern.regex);
            for (const match of matches) {
                // Determine snippet (masked)
                const fullMatch = match[0];
                const snippet = fullMatch.length > 50 ? fullMatch.substring(0, 50) + '...' : fullMatch;

                findings.push({
                    id: uuidv4(),
                    type: 'SECRET',
                    title: `Exposed ${pattern.name}`,
                    description: `Found potential ${pattern.name} in page source.`,
                    severity: pattern.severity as any,
                    score: pattern.severity === 'CRITICAL' ? 90 : 60,
                    url: context.url,
                    codeSnippet: snippet,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 90, // Regex based
                    impactScore: pattern.severity === 'CRITICAL' ? 10 : 7,
                    complianceRisk: 3, // Credential Leak
                    validationState: 'PENDING',
                    remediation: 'Rotated this key immediately and ensure it is not hardcoded in client-side code.'
                });
            }
        });

        return findings;
    }
}
