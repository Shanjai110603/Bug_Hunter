import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class SourceMapScanner implements IScanner {
    id = 'sourcemap_leak';
    name = 'Source Map Detector';
    description = 'Checks for publicly accessible source map files (.map) which expose source code.';
    enabled = true;

    // Cache to avoid re-checking same URLs
    private checkedUrls = new Set<string>();

    async scan(_context: ScanContext): Promise<Finding[]> {
        return []; // Passive background scanner
    }

    start(addFinding: (f: Finding) => void): void {
        chrome.webRequest.onCompleted.addListener(
            (details) => {
                if (details.type === 'script' && details.url.endsWith('.js')) {
                    this.checkSourceMap(details.url, addFinding);
                }
            },
            { urls: ["<all_urls>"] }
        );
    }

    private async checkSourceMap(jsUrl: string, addFinding: (f: Finding) => void) {
        if (this.checkedUrls.has(jsUrl)) return;
        this.checkedUrls.add(jsUrl);

        const mapUrl = jsUrl + '.map';
        try {
            // We use fetch here (allowed in background service worker)
            const response = await fetch(mapUrl, { method: 'HEAD' });
            if (response.ok && response.status === 200) {
                addFinding({
                    id: uuidv4(),
                    type: 'SOURCEMAP',
                    title: 'Source Map Exposed',
                    description: `A source map file was found at ${mapUrl}. This allows attackers to reconstruct the original source code.`,
                    severity: 'LOW', // Info/Low as it is not a direct exploit, but intelligence
                    score: 10,
                    url: jsUrl,
                    remediation: 'Ensure server configuration denies access to .map files in production, or do not upload them.',
                    references: ['https://cwe.mitre.org/data/definitions/540.html'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 1,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }
        } catch (e) {
            // Ignore fetch errors (404 etc)
        }
    }
}
