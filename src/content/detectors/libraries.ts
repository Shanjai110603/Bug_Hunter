import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class LibraryScanner implements IScanner {
    id = 'vuln_libs';
    name = 'Vulnerable Library Detector';
    description = 'Checks for outdated JavaScript libraries with known CVEs.';
    enabled = true;

    // Simplified database of signatures (In prod, this would be a larger external JSON)
    private signatures = [
        { name: 'jQuery', regex: /jquery[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['1.6', '1.7', '1.8', '1.9', '2.0', '2.1'], cve: 'CVE-2015-9251' },
        { name: 'AngularJS', regex: /angular[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['1.0', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6'], cve: 'CVE-2017-18214' },
        { name: 'Bootstrap', regex: /bootstrap[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['3.0', '3.1', '3.2', '3.3'], cve: 'CVE-2019-8331' },
        { name: 'Lodash', regex: /lodash[/-]([0-9]+\.[0-9]+\.[0-9]+)/i, vulnerable: ['3', '4.17.10', '4.17.11'], cve: 'CVE-2019-10744' }
    ];

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const html = context.document?.documentElement.innerHTML || '';

        // Check 1: Scan Source (HTML content for script tags with version numbers)
        this.signatures.forEach(sig => {
            const match = html.match(sig.regex);

            if (match && match[1]) {
                const version = match[1];
                const isVuln = sig.vulnerable.some(v => version.startsWith(v));

                if (isVuln) {
                    findings.push({
                        id: uuidv4(),
                        type: 'VULN_LIB',
                        title: `Vulnerable Library: ${sig.name} v${version}`,
                        description: `Identified outdated version of ${sig.name} which is known to be vulnerable.`,
                        severity: 'HIGH',
                        score: 40,
                        url: context.url,
                        codeSnippet: `Found signature: ${match[0]}`,
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 90,
                        impactScore: 6,
                        complianceRisk: 2, // Known CVE
                        validationState: 'PENDING'
                    });
                }
            }
        });

        // Check 2: Runtime Analysis (Checking window objects - requires context to be window, which it isn't here in isolation)
        // Note: Accessing window globals from content script is possible via 'unsafeWindow' or script injection.
        // For MV3 content scripts, direct access to page JS variables is restricted.
        // We rely on DOM text scanning for this implementation to remain pure.

        return findings;
    }
}
