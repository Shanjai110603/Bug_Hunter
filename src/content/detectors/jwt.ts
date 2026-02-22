import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class JWTScanner implements IScanner {
    id = 'jwt_inspector';
    name = 'JWT Inspector';
    description = 'Analyzes JSON Web Tokens for configuration weaknesses (alg:none, sensitive data).';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const potentialTokens = this.findJWTCandidates(context);

        potentialTokens.forEach(token => {
            const analysis = this.analyzeToken(token.value);
            if (analysis) {
                findings.push({
                    id: uuidv4(),
                    type: 'JWT_ISSUE',
                    title: analysis.title,
                    description: analysis.description,
                    severity: analysis.severity as any,
                    score: analysis.score,
                    url: context.url,
                    codeSnippet: token.value.substring(0, 50) + "...",
                    sink: token.source,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 9,
                    complianceRisk: 3, // Auth Bypass
                    validationState: 'PENDING'
                });
            }
        });

        return findings;
    }

    private findJWTCandidates(_context: ScanContext): { source: string, value: string }[] {
        const tokens: { source: string, value: string }[] = [];
        // Regex for JWT: eyJ... . eyJ... . ...
        const jwtRegex = /eyJ[a-zA-Z0-9-_]+\.eyJ[a-zA-Z0-9-_]+\.[a-zA-Z0-9-_]+/g;

        // 1. Search in Local/Session Storage (simulated access as we are in content script)
        // Note: Content scripts can access localStorage of the page.
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key) {
                    const val = localStorage.getItem(key) || '';
                    if (val.match(jwtRegex)) {
                        tokens.push({ source: `localStorage[${key}]`, value: val });
                    }
                }
            }
        } catch (e) { /* ignore */ }

        try {
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                if (key) {
                    const val = sessionStorage.getItem(key) || '';
                    if (val.match(jwtRegex)) {
                        tokens.push({ source: `sessionStorage[${key}]`, value: val });
                    }
                }
            }
        } catch (e) { /* ignore */ }

        // 2. Search Cookies
        if (document.cookie) {
            const cookies = document.cookie.split(';');
            cookies.forEach(c => {
                if (c.match(jwtRegex)) {
                    // Extract value part
                    const parts = c.split('=');
                    if (parts.length > 1) {
                        const val = parts.slice(1).join('=');
                        if (val.match(jwtRegex)) {
                            tokens.push({ source: `Cookie: ${parts[0].trim()}`, value: val.trim() });
                        }
                    }
                }
            });
        }

        return tokens;
    }

    private analyzeToken(token: string): { title: string, description: string, severity: string, score: number } | null {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) return null;

            const header = JSON.parse(atob(parts[0]));
            // const payload = JSON.parse(atob(parts[1])); // Can analyze payload for PII later

            // Check 1: None Algorithm
            if (header.alg && header.alg.toLowerCase() === 'none') {
                return {
                    title: 'Weak JWT: None Algorithm',
                    description: 'The JWT uses the "none" algorithm, allowing anyone to forge tokens.',
                    severity: 'CRITICAL',
                    score: 90
                };
            }

            // Check 2: Weak HMAC? (Hard to detect without cracking, but we can flag usage)
            // Ideally we check if it is signed or not.

            return null; // Return null if no obvious flaws found
        } catch (e) {
            return null;
        }
    }
}
