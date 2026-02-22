import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class StoragePrivacyScanner implements IScanner {
    id = 'storage_privacy_scanner';
    name = 'Storage Privacy Scanner';
    description = 'Scans LocalStorage and SessionStorage for potential tracking identifiers and high-entropy tokens.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const trackingKeys = [
            '_ga', '_gid', // Google Analytics
            '_fbp', '_fbc', // Facebook Pixel
            'ajs_user_id', 'ajs_anonymous_id', // Segment
            'hubspotutk', // HubSpot
            'intercom-id', // Intercom
            'mixpanel' // Mixpanel
        ];

        const analyzeStorage = (storage: Storage, type: 'LocalStorage' | 'SessionStorage') => {
            for (let i = 0; i < storage.length; i++) {
                const key = storage.key(i);
                if (!key) continue;
                const value = storage.getItem(key);
                if (!value) continue;

                // 1. Check for known tracking keys
                const isKnownTracker = trackingKeys.some(tk => key.includes(tk));

                // 2. Check for high entropy (UUIDs, long random strings) -> Potential bespoke tracking ID
                // Simple heuristic: length > 20, alphanumeric, no spaces
                const isHighEntropy = value.length > 20 && /^[a-zA-Z0-9\-_]+$/.test(value) && !value.includes(' ');

                if (isKnownTracker || isHighEntropy) {
                    findings.push({
                        id: uuidv4(),
                        type: 'STORAGE_RISK', // Reusing STORAGE_RISK or PRIVACY_COOKIE? Let's use STORAGE_RISK for now as it fits.
                        title: isKnownTracker ? `Tracking ID Found: ${key}` : `High Entropy Storage Key: ${key}`,
                        description: `Found potential tracking identifier in ${type}. Key: ${key}`,
                        severity: 'INFO',
                        score: 5,
                        url: context.url,
                        codeSnippet: `${key}: ${value.substring(0, 50)}...`,
                        source: type,
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: isKnownTracker ? 100 : 60,
                        impactScore: 2,
                        complianceRisk: 2, // ePrivacy Directive / GDPR
                        validationState: 'PENDING'
                    });
                }
            }
        };

        try {
            analyzeStorage(window.localStorage, 'LocalStorage');
            analyzeStorage(window.sessionStorage, 'SessionStorage');
        } catch (e) {
            console.warn("Storage access restricted:", e);
        }

        return findings;
    }
}
