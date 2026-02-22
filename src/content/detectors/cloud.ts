import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class CloudScanner implements IScanner {
    id = 'cloud_leaks';
    name = 'Cloud Storage Scanner';
    description = 'Scans for exposed S3 buckets, Azure Blobs, and Google Cloud Storage URLs.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const html = context.document?.documentElement.innerHTML || '';

        Rules.CloudProviders.forEach(p => {
            const matches = html.match(p.regex);
            if (matches) {
                // Deduplicate matches
                const uniqueMatches = [...new Set(matches)];

                uniqueMatches.forEach(match => {
                    findings.push({
                        id: uuidv4(),
                        type: 'CLOUD_LEAK',
                        title: `Potential Cloud Leak: ${p.name}`,
                        description: `Found a direct reference to a cloud storage bucket/container: ${match}. Manually check if this resource is publicly writable or lists contents.`,
                        severity: 'MEDIUM', // Default to medium, requires manual verification
                        score: 20,
                        url: context.url,
                        codeSnippet: match,
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 60,
                        impactScore: 5,
                        complianceRisk: 1, // Potential data leak
                        validationState: 'PENDING'
                    });
                });
            }
        });

        return findings;
    }
}
