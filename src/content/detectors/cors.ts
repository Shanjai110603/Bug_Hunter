import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class CORSScanner implements IScanner {
    id = 'cors';
    name = 'CORS Misconfiguration Scanner';
    description = 'Detects CORS misconfigurations by testing origin reflection and checking for dangerous Access-Control headers.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];

        try {
            // 1. Test if the origin is reflected (dangerous CORS)
            const testOrigin = 'https://evil-attacker.com';
            const response = await fetch(context.url, {
                method: 'HEAD',
                mode: 'cors',
                credentials: 'omit',
                headers: { 'Origin': testOrigin }
            }).catch(() => null);

            if (response) {
                const acao = response.headers.get('Access-Control-Allow-Origin');
                const acac = response.headers.get('Access-Control-Allow-Credentials');

                if (acao === '*') {
                    findings.push({
                        id: uuidv4(),
                        type: 'CORS_MISCONFIG',
                        title: 'CORS: Wildcard Origin Allowed',
                        description: 'The server responds with `Access-Control-Allow-Origin: *`, allowing any website to read responses. If sensitive data is returned, it can be exfiltrated.',
                        severity: 'MEDIUM',
                        score: 25,
                        url: context.url,
                        remediation: '**Fix:** Replace wildcard `*` with specific trusted origins. Never use `*` with `Access-Control-Allow-Credentials: true`.',
                        references: ['https://portswigger.net/web-security/cors'],
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 95,
                        impactScore: 5,
                        complianceRisk: 1,
                        validationState: 'PENDING'
                    });
                }

                if (acao === testOrigin) {
                    const severity = acac === 'true' ? 'CRITICAL' : 'HIGH';
                    findings.push({
                        id: uuidv4(),
                        type: 'CORS_MISCONFIG',
                        title: `CORS: Origin Reflection Detected${acac === 'true' ? ' + Credentials' : ''}`,
                        description: `The server reflects the Origin header in Access-Control-Allow-Origin. ${acac === 'true' ? '**Combined with Allow-Credentials: true, this is CRITICAL. Any origin can steal authenticated data.**' : 'An attacker could read cross-origin responses from this endpoint.'}`,
                        severity: severity,
                        score: severity === 'CRITICAL' ? 80 : 50,
                        url: context.url,
                        remediation: '**Fix:** Validate the Origin header against a strict allowlist. Never reflect arbitrary origins.',
                        references: ['https://portswigger.net/web-security/cors/access-control-allow-origin'],
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 95,
                        impactScore: severity === 'CRITICAL' ? 10 : 7,
                        complianceRisk: 2,
                        validationState: 'PENDING'
                    });
                }

                if (acao === 'null') {
                    findings.push({
                        id: uuidv4(),
                        type: 'CORS_MISCONFIG',
                        title: 'CORS: Null Origin Allowed',
                        description: 'The server allows `null` origin. Sandboxed iframes and redirects send `null` origin, making this exploitable.',
                        severity: 'HIGH',
                        score: 40,
                        url: context.url,
                        remediation: '**Fix:** Never whitelist the `null` origin. Validate against specific trusted domains.',
                        references: ['https://portswigger.net/web-security/cors'],
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 90,
                        impactScore: 7,
                        complianceRisk: 2,
                        validationState: 'PENDING'
                    });
                }
            }
        } catch {
            // Fetch failed (expected for pages with strict CSP), skip silently
        }

        return findings;
    }
}
