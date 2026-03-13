import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { DeepDOM } from '../utils/shadow_dom';
import { Entropy } from '../../utils/entropy';
import { v4 as uuidv4 } from 'uuid';

export class JSAnalyzer implements IScanner {
    id = 'js_analysis';
    name = 'Secrets & JS Analyzer';
    description = 'Scans JavaScript for hardcoded secrets, API keys, and obfuscation.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const scripts = DeepDOM.getAllScripts(context.document || document);

        scripts.forEach(script => {
            const content = script.innerHTML || script.getAttribute('src') || '';
            if (!content) return;

            // 1. Check for Secrets
            Rules.Secrets.forEach(secret => {
                const match = content.match(secret.regex);
                if (match) {
                    // Entropy Validation for generic keys
                    // If the secret type is "Generic API Key" or similar, we check entropy.
                    // For specific patterns (like AWS AKIA...), regex is usually enough.
                    // Here we apply a basic check: if the captured group is high entropy.

                    const captured = match[1] || match[0];
                    const entropy = Entropy.calculate(captured);

                    // Heuristic: If it looks like a key (long, random), it should have high entropy.
                    // Short false positives (like "password123") have low entropy.
                    const isHighEntropy = entropy > 3.0; // Adjusted threshold

                    if (isHighEntropy || secret.name.includes("AWS")) { // Always trust robust regexes
                        findings.push({
                            id: uuidv4(),
                            type: 'SECRET',
                            title: `Potential Secret Exposed: ${secret.name}`,
                            description: `Found a potential hardcoded secret matching pattern for ${secret.name}. Entropy Score: ${entropy.toFixed(2)}`,
                            severity: 'CRITICAL',
                            score: 50,
                            url: context.url,
                            codeSnippet: match[0],
                            timestamp: Date.now(),
                            visible: true,
                            confidenceScore: isHighEntropy ? 80 : 50,
                            impactScore: 9,
                            complianceRisk: 3, // Critical credential leak
                            validationState: 'PENDING',
                            remediation: '**Do not commit secrets to code.** Use environment variables or a secrets manager. Rotate this credential immediately.',
                            references: ['https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html']
                        });
                    }
                }
            });

            // 2. Check for Obfuscation (Entropy/Length Heuristic)
            if (!script.src && content.length > 500 && !content.includes(' ')) {
                const entropy = Entropy.calculate(content);
                if (entropy > 5.0) { // High entropy for code block usually means packed/encrypted
                    findings.push({
                        id: uuidv4(),
                        type: 'JS_RISK',
                        title: `Obfuscated/Packed Script Detected`,
                        description: `Detected a script block with high entropy (${entropy.toFixed(2)}) or packing characteristics. This is common in malware or protection scripts.`,
                        severity: 'LOW',
                        score: 10,
                        url: context.url,
                        codeSnippet: content.slice(0, 50) + '...',
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 60,
                        impactScore: 4,
                        complianceRisk: 0,
                        validationState: 'PENDING'
                    });
                }
            }
        });

        return findings;
    }
}
