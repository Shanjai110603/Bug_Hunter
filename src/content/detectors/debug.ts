import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class DebugScanner implements IScanner {
    id = 'debug_detector';
    name = 'Debug Info Detector';
    description = 'Checks for exposed stack traces and debug mode indicators.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const bodyText = (context.document || document).body.innerText;

        Rules.DebugSignatures.forEach(sig => {
            if (sig.regex.test(bodyText)) {
                findings.push({
                    id: uuidv4(),
                    type: 'DEBUG_INFO',
                    title: `Exposed Debug Info: ${sig.name}`,
                    description: `The application appears to be running in debug mode or leaking stack traces.`,
                    severity: 'HIGH',
                    score: 50,
                    url: context.url,
                    codeSnippet: `Matched signature: ${sig.name}`,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 90,
                    impactScore: 5,
                    complianceRisk: 1, // Information Leak
                    validationState: 'PENDING'
                });
            }
        });

        return findings;
    }
}
