import { StorageService } from '../services/storage';
import { v4 as uuidv4 } from 'uuid';
import type { Finding } from '../types';

const API_PATTERNS = [
    /\/api\//i,
    /\/v[0-9]+\//,
    /\/graphql/i,
    /\/admin\//i
];

export const NetworkMonitor = {
    init() {
        chrome.webRequest.onBeforeRequest.addListener(
            (details) => {
                // We do not return BlockingResponse, so this is purely passive
                this.analyzeRequest(details);
                return undefined;
            },
            { urls: ["<all_urls>"] }
        );
    },

    async analyzeRequest(details: any) {
        const url = details.url;
        if (url.match(/\.(png|jpg|jpeg|gif|css|woff|woff2)$/)) return;

        for (const pattern of API_PATTERNS) {
            if (pattern.test(url)) {
                await this.report(url, "API Endpoint Detected");
                break;
            }
        }
    },

    async report(url: string, title: string) {
        const finding: Finding = {
            id: uuidv4(),
            type: 'API_EXPOSURE',
            title: title,
            description: `Discovered potential API endpoint via network traffic.`,
            severity: 'INFO',
            score: 10,
            url: url,
            timestamp: Date.now(),
            visible: true,
            confidenceScore: 80,
            impactScore: 2,
            complianceRisk: 0,
            validationState: 'PENDING'
        };
        await StorageService.addFinding(finding);
    }
};
