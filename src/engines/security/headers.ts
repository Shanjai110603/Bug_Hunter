import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

import { ScopeManager } from '../../services/scope/scopeManager';

export class HeaderAnalyzer implements IScanner {
    id = 'headers_audit';
    name = 'Security Header Analyzer';
    description = 'Analyzes HTTP response headers for missing security configurations (CSP, HSTS, etc).';
    enabled = true;

    // This scanner is unique: it relies on data collected via webRequest API.
    // In a full implementation, we'd use a shared state or event listener.
    // For this prototype, we'll demonstrate the "Active Scan" logic stub.
    // Real implementation requires background listener linkage.

    async scan(_context: ScanContext): Promise<Finding[]> {
        // In the background context, we can't easily "scan" a URL retrospectively without fetching it again 
        // OR using cached headers from recent requests.
        // This is a placeholder for the logic that would normally run in `onHeadersReceived`.
        return [];
    }

    // This method is called by the background script to start listening
    start(addFinding: (f: Finding) => void): void {
        chrome.webRequest.onHeadersReceived.addListener(
            (details) => {
                if (details.type !== 'main_frame') return;

                // Enforce Scope
                if (!ScopeManager.isAllowed(details.url)) return;

                const headers = details.responseHeaders || [];
                const findings: Finding[] = [];

                // Check 1: CSP Analysis
                const csp = getHeader(headers, 'Content-Security-Policy');
                if (!csp || !csp.value) {
                    findings.push(createFinding(details.url, 'Missing CSP', 'Content-Security-Policy header is missing. This leaves the site vulnerable to XSS.', 'HIGH'));
                } else {
                    // Deep CSP Analysis using Rules
                    Rules.Headers.CSP.forEach(rule => {
                        if (rule.regex.test(csp.value || '')) {
                            findings.push(createFinding(details.url, `Weak CSP: ${rule.name}`, rule.desc, rule.severity as any));
                        }
                    });
                }

                // Check 2: Dynamic Missing Headers
                Rules.Headers.Missing.forEach(headerRule => {
                    if (!getHeader(headers, headerRule.name)) {
                        // HSTS condition check
                        if (headerRule.name === 'Strict-Transport-Security' && !details.url.startsWith('https')) return;

                        findings.push(createFinding(details.url, `Missing ${headerRule.name}`, headerRule.desc, headerRule.severity as any));
                    }
                });

                findings.forEach(addFinding);
                return {}; // Explicitly return empty object (BlockingResponse) or undefined
            },
            { urls: ["<all_urls>"] },
            ["responseHeaders"]
        );
    }
}

function getHeader(headers: chrome.webRequest.HttpHeader[], name: string) {
    return headers.find(h => h.name.toLowerCase() === name.toLowerCase());
}

function createFinding(url: string, title: string, desc: string, severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'): Finding {
    return {
        id: uuidv4(),
        type: 'HEADER_MISSING',
        title,
        description: desc,
        severity,
        score: severity === 'HIGH' ? 30 : 10,
        url,
        timestamp: Date.now(),
        visible: true,
        confidenceScore: 100,
        impactScore: severity === 'HIGH' ? 7 : 3,
        complianceRisk: 1,
        validationState: 'PENDING'
    };
}
