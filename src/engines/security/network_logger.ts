import type { NetworkRequest } from '../../types';

const MAX_LOG_SIZE = 50;

export const NetworkLogger = {
    requests: [] as NetworkRequest[],

    init() {
        chrome.webRequest.onBeforeRequest.addListener(
            (details) => {
                const type = details.type as string;
                if (type === 'xmlhttprequest' || type === 'fetch') {
                    this.logRequest(details);
                }
                return undefined;
            },
            { urls: ["<all_urls>"] },
            ["requestBody"]
        );

        // Add Headers (Separate listener as they are fired at different stages)
        chrome.webRequest.onBeforeSendHeaders.addListener(
            (details) => {
                const req = this.requests.find(r => r.id === details.requestId);
                if (req) {
                    req.requestHeaders = details.requestHeaders;
                }
                return undefined;
            },
            { urls: ["<all_urls>"] }, // Filter: "requestHeaders" extraInfoSpec is needed but requires permissions
            ["requestHeaders"]
        );
    },

    logRequest(details: any) {
        const req: NetworkRequest = {
            id: details.requestId,
            method: details.method,
            url: details.url,
            requestBody: details.requestBody,
            timestamp: Date.now()
        };

        this.requests.unshift(req);
        if (this.requests.length > MAX_LOG_SIZE) {
            this.requests.pop();
        }
    },

    getRequests() {
        return this.requests;
    }
};
