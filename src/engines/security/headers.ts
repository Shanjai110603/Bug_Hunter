import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';
import { ScopeManager } from '../../services/scope/scopeManager';

export class HeaderAnalyzer implements IScanner {
    id = 'headers_audit';
    name = 'Security Header Analyzer';
    description = 'Analyzes HTTP response headers for missing security configurations (CSP, HSTS, CORS, Permissions-Policy, etc).';
    enabled = true;

    async scan(_context: ScanContext): Promise<Finding[]> {
        return [];
    }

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
                    Rules.Headers.CSP.forEach(rule => {
                        if (rule.regex.test(csp.value || '')) {
                            findings.push(createFinding(details.url, 'Weak CSP: ' + rule.name, rule.desc, rule.severity as any));
                        }
                    });
                }

                // Check 2: Dynamic Missing Headers (expanded from 2 to 7)
                Rules.Headers.Missing.forEach(headerRule => {
                    if (!getHeader(headers, headerRule.name)) {
                        // HSTS condition check
                        if (headerRule.name === 'Strict-Transport-Security' && !details.url.startsWith('https')) return;
                        findings.push(createFinding(details.url, 'Missing ' + headerRule.name, headerRule.desc, headerRule.severity as any));
                    }
                });

                // Check 3: CORS Header Analysis (NEW)
                const acao = getHeader(headers, 'Access-Control-Allow-Origin');
                const acac = getHeader(headers, 'Access-Control-Allow-Credentials');

                if (acao && acao.value === '*') {
                    if (acac && acac.value === 'true') {
                        findings.push(createFinding(
                            details.url,
                            'CORS: Wildcard + Credentials',
                            'Access-Control-Allow-Origin is * with Allow-Credentials: true. This is a CRITICAL misconfiguration that browsers block, but indicates a server-side logic flaw.',
                            'CRITICAL'
                        ));
                    } else {
                        findings.push(createFinding(
                            details.url,
                            'CORS: Wildcard Origin',
                            'Access-Control-Allow-Origin: * allows any site to read responses. If sensitive data is returned, it can be exfiltrated.',
                            'MEDIUM'
                        ));
                    }
                }

                if (acao && acao.value === 'null') {
                    findings.push(createFinding(
                        details.url,
                        'CORS: Null Origin Allowed',
                        'Access-Control-Allow-Origin allows null origin. Sandboxed iframes and redirected requests send null origin and can exploit this.',
                        'HIGH'
                    ));
                }

                // Check 4: X-Content-Type-Options value check
                const xcto = getHeader(headers, 'X-Content-Type-Options');
                if (xcto && xcto.value && xcto.value.toLowerCase() !== 'nosniff') {
                    findings.push(createFinding(
                        details.url,
                        'Incorrect X-Content-Type-Options',
                        'X-Content-Type-Options is set but not to "nosniff". The only valid value is "nosniff".',
                        'LOW'
                    ));
                }

                // Check 5: Permissive Referrer-Policy
                const rp = getHeader(headers, 'Referrer-Policy');
                if (rp && rp.value) {
                    const permissive = ['unsafe-url', 'no-referrer-when-downgrade'];
                    if (permissive.includes(rp.value.toLowerCase())) {
                        findings.push(createFinding(
                            details.url,
                            'Permissive Referrer-Policy: ' + rp.value,
                            'Referrer-Policy is set to ' + rp.value + ' which may leak sensitive URL data to third parties.',
                            'MEDIUM'
                        ));
                    }
                }

                findings.forEach(addFinding);
                return {};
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
        score: severity === 'CRITICAL' ? 80 : severity === 'HIGH' ? 30 : 10,
        url,
        timestamp: Date.now(),
        visible: true,
        confidenceScore: 100,
        impactScore: severity === 'CRITICAL' ? 10 : severity === 'HIGH' ? 7 : 3,
        complianceRisk: 1,
        validationState: 'PENDING'
    };
}
