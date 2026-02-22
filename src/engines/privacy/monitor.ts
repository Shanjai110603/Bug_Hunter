import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import { StorageService } from '../../services/storage';

export class PrivacyMonitor {
    private seenTrackers = new Set<string>();
    private seenCookies = new Set<string>();

    private trackerPatterns = [
        { name: 'Google Analytics', regex: /(google-analytics\.com|ga\.js|gtag\.js)/ },
        { name: 'Facebook Pixel', regex: /(facebook\.com\/tr|fbevents\.js)/ },
        { name: 'Hotjar', regex: /(hotjar\.com|hotjar-)/ },
        { name: 'Doubleclick', regex: /doubleclick\.net/ },
        { name: 'Criteo', regex: /criteo\.com/ },
        { name: 'Bing Ads', regex: /bat\.bing\.com/ }
    ];

    start(addFinding: (f: Finding) => void): void {
        // 1. Tracker Detection (URL based)
        chrome.webRequest.onBeforeRequest.addListener(
            (details) => {
                this.analyzeRequest(details, addFinding);
                return {};
            },
            { urls: ["<all_urls>"] },
            []
        );

        // 2. Third-Party Cookie Detection
        // Requires 'extraHeaders' to see all Set-Cookie headers in some contexts, 
        // but 'responseHeaders' is usually enough for basic checks.
        chrome.webRequest.onHeadersReceived.addListener(
            (details) => {
                this.analyzeHeaders(details, addFinding);
                return {};
            },
            { urls: ["<all_urls>"] },
            ['responseHeaders']
        );
    }

    private analyzeRequest(details: any, addFinding: (f: Finding) => void) {
        const urlStr = details.url;

        // Skip if initiated by extension
        if (details.initiator?.startsWith('chrome-extension://')) return;

        this.trackerPatterns.forEach(tracker => {
            if (tracker.regex.test(urlStr)) {
                // Deduplicate by tracker name + initiator to avoid spam
                const key = `${tracker.name}|${details.initiator}`;
                if (this.seenTrackers.has(key)) return;
                this.seenTrackers.add(key);

                addFinding({
                    id: uuidv4(),
                    type: 'PRIVACY_TRACKER', // Metric for Privacy
                    title: `Tracker Detected: ${tracker.name}`,
                    description: `Intercepted request to ${tracker.name} tracking domain.`,
                    severity: 'LOW', // Privacy issues are typically Low-Medium security risk but High Privacy risk
                    score: 10,
                    url: details.initiator || 'Unknown', // The page *causing* the tracking
                    codeSnippet: urlStr,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 2,
                    complianceRisk: 3, // GDPR/CCPA concern
                    validationState: 'PENDING'
                });
            }
        });
    }

    private analyzeHeaders(details: any, addFinding: (f: Finding) => void) {
        if (!details.responseHeaders) return;

        const setCookieHeader = details.responseHeaders.find((h: any) => h.name.toLowerCase() === 'set-cookie');
        if (!setCookieHeader || !setCookieHeader.value) return;

        // Simple check: Is initiator different from content?
        // details.initiator (e.g., https://example.com) 
        // details.url (e.g., https://tracker.com/pixel)

        try {
            const initiatorUrl = details.initiator ? new URL(details.initiator) : null;
            const requestUrl = new URL(details.url);

            if (initiatorUrl && !requestUrl.hostname.endsWith(initiatorUrl.hostname) && !initiatorUrl.hostname.endsWith(requestUrl.hostname)) {
                // Likely 3rd party
                const cookieVal = setCookieHeader.value;
                const key = `${requestUrl.hostname}|${cookieVal.split(';')[0]}`;

                if (this.seenCookies.has(key)) return;
                this.seenCookies.add(key);

                addFinding({
                    id: uuidv4(),
                    type: 'PRIVACY_COOKIE',
                    title: 'Third-Party Cookie Set',
                    description: `Domain ${requestUrl.hostname} is setting cookies while visited from ${initiatorUrl.hostname}.`,
                    severity: 'LOW',
                    score: 10,
                    url: details.initiator || 'Unknown',
                    codeSnippet: `Set-Cookie: ${cookieVal}`,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 90,
                    impactScore: 1,
                    complianceRisk: 2,
                    validationState: 'PENDING'
                });

                // Also Log Event
                StorageService.addEvent(
                    'COOKIE_CHANGE',
                    `3rd Party Cookie: ${requestUrl.hostname}`,
                    details.url,
                    { cookie: cookieVal.split(';')[0] }
                );
            }
        } catch (e) {
            // Ignore URL parse errors
        }
    }
}
