import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding, CustomRule } from '../../types';
import { StorageService } from '../../services/storage';
import { v4 as uuidv4 } from 'uuid';

export class CustomRuleScanner implements IScanner {
    id = 'custom_rules';
    name = 'Custom Rules Engine';
    version = '1.0.0';
    description = 'Scans for user-defined regex patterns.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        if (!context.document) return [];

        try {
            const state = await StorageService.getState();
            const rules = state.customRules.filter((r: CustomRule) => r.enabled);

            if (rules.length === 0) return [];

            const findings: Finding[] = [];
            const textContent = context.document.body.innerText;
            const htmlContent = context.document.documentElement.outerHTML;

            for (const rule of rules) {
                try {
                    const regex = new RegExp(rule.regex, 'gi');
                    // Check text content first (faster, safer)
                    let matches = textContent.match(regex);

                    // If no text matches, check HTML (for hidden inputs, comments, etc)
                    if (!matches) {
                        matches = htmlContent.match(regex);
                    }

                    if (matches && matches.length > 0) {
                        // Dedup matches
                        const uniqueMatches = [...new Set(matches)].slice(0, 5); // Limit to 5 snippets

                        uniqueMatches.forEach(match => {
                            findings.push({
                                id: uuidv4(),
                                type: 'CUSTOM_RULE',
                                title: `Custom Rule: ${rule.name}`,
                                description: rule.description,
                                severity: rule.severity,
                                score: rule.severity === 'HIGH' || rule.severity === 'CRITICAL' ? 20 : 5,
                                url: context.url,
                                codeSnippet: match.substring(0, 100),
                                timestamp: Date.now(),
                                visible: true,
                                confidenceScore: 100,
                                impactScore: rule.severity === 'HIGH' ? 7 : 3,
                                complianceRisk: 0,
                                validationState: 'PENDING'
                            });
                        });
                    }
                } catch (err) {
                    console.error(`Invalid Regex for rule ${rule.name}:`, err);
                }
            }

            return findings;
        } catch (e) {
            console.error("Custom Rule Scan Failed", e);
            return [];
        }
    }
}
