import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class StorageScanner implements IScanner {
    id = 'storage_audit';
    name = 'Storage & Cookie Analyzer';
    description = 'Inspects LocalStorage, SessionStorage, and Cookies for sensitive data.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];

        // 1. Scan LocalStorage
        findings.push(...this.scanStorage(localStorage, 'LocalStorage', context.url));

        // 2. Scan SessionStorage
        findings.push(...this.scanStorage(sessionStorage, 'SessionStorage', context.url));

        // 3. Scan Cookies (Client-side view)
        findings.push(...this.scanCookies(document.cookie, context.url));

        return findings;
    }

    private scanStorage(storage: Storage, sourceName: string, url: string): Finding[] {
        const results: Finding[] = [];
        const SENSITIVE_KEYS = Rules.StorageKeys;

        for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i);
            if (!key) continue;
            const value = storage.getItem(key);

            if (SENSITIVE_KEYS.test(key)) {
                results.push({
                    id: uuidv4(),
                    type: 'STORAGE_RISK',
                    title: `Sensitive Data in ${sourceName}`,
                    description: `Found key '${key}' in ${sourceName} which may contain sensitive data.`,
                    severity: 'MEDIUM',
                    score: 15,
                    url: url,
                    codeSnippet: `${key}: ${value?.slice(0, 50)}...`,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 3,
                    complianceRisk: 1, // Privacy risk
                    validationState: 'PENDING'
                });
            }
        }
        return results;
    }

    private scanCookies(cookieString: string, _url: string): Finding[] {
        const results: Finding[] = [];
        if (!cookieString) return results;

        const cookies = cookieString.split(';');
        cookies.forEach(cookie => {
            const [name, _value] = cookie.trim().split('=');
            // Check for missing flags is hard client-side as document.cookie doesn't show them.
            // But we can check for sensitive names.
            const SENSITIVE_COOKIES = Rules.SensitiveCookies;
            if (SENSITIVE_COOKIES.test(name)) {
                // This is a weak check, backend header analysis is better for flags.
                // Just noting presence here.
            }
        });
        return results;
    }
}
