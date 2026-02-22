import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class APIDiscovery implements IScanner {
    id = 'api_discovery';
    name = 'API Discovery Engine';
    description = 'Passively monitors network traffic to identify API endpoints and potential information leakage.';
    enabled = true;

    private seenEndpoints = new Set<string>();

    async scan(_context: ScanContext): Promise<Finding[]> {
        return []; // Passive only
    }

    start(addFinding: (f: Finding) => void): void {
        chrome.webRequest.onBeforeRequest.addListener(
            (details) => {
                if (details.type === 'xmlhttprequest' || (details.type as string) === 'fetch') {
                    this.analyzeRequest(details as any, addFinding);
                }
                return {};
            },
            { urls: ["<all_urls>"] },
            ["requestBody"]
        );
    }

    private analyzeRequest(details: chrome.webRequest.WebRequestDetails, addFinding: (f: Finding) => void) {
        const url = new URL(details.url);
        const path = url.pathname;
        const key = `${details.method}:${path}`;

        if (this.seenEndpoints.has(key)) return;
        this.seenEndpoints.add(key);

        // 1. Detect PII in URL
        Rules.PIIPatterns.forEach(pii => {
            if (pii.regex.test(details.url)) {
                addFinding({
                    id: uuidv4(),
                    type: 'API_EXPOSURE',
                    title: 'Email in URL Parameters',
                    description: 'Detected email address passed in URL parameters. This is a privacy risk.',
                    severity: 'MEDIUM',
                    score: 20,
                    url: details.url,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 90,
                    impactScore: 5,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Report New API Endpoint found
        // Use a simpler notification for discovered APIs
        addFinding({
            id: uuidv4(),
            type: 'INFO',
            title: `API Endpoint Discovered: ${details.method} ${path}`,
            description: `Identified a new API interaction.`,
            severity: 'LOW',
            score: 0,
            url: details.url,
            visible: true,
            timestamp: Date.now(),
            confidenceScore: 100,
            impactScore: 0,
            complianceRisk: 0,
            validationState: 'PENDING'
        });
    }
}
