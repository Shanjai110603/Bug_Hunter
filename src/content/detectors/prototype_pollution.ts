import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { DeepDOM } from '../utils/shadow_dom';
import { v4 as uuidv4 } from 'uuid';

export class PrototypePollutionScanner implements IScanner {
    id = 'prototype_pollution';
    name = 'Prototype Pollution Scanner';
    description = 'Detects prototype pollution vectors in URL parameters and JavaScript code patterns.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const url = context.url;

        // 1. Check URL parameters for __proto__ / constructor.prototype
        const urlProtoPatterns = [
            { regex: /[?&]__proto__(\[|\.|\%5B)/i, name: '__proto__ in URL query' },
            { regex: /[?&#]constructor(\[|\.|%5B)prototype/i, name: 'constructor.prototype in URL' },
            { regex: /#.*__proto__/i, name: '__proto__ in URL hash' }
        ];

        urlProtoPatterns.forEach(pattern => {
            if (pattern.regex.test(url)) {
                findings.push({
                    id: uuidv4(),
                    type: 'PROTOTYPE_POLLUTION',
                    title: 'Prototype Pollution Vector: ' + pattern.name,
                    description: 'The URL contains a prototype pollution payload (' + pattern.name + '). If the application parses query/hash parameters with a vulnerable merge function, the Object prototype can be polluted, leading to XSS or logic bugs.',
                    severity: 'HIGH',
                    score: 45,
                    url: context.url,
                    codeSnippet: url.slice(0, 200),
                    remediation: 'Use Object.create(null) for config objects. Sanitize keys: reject __proto__, constructor, prototype. Use Map instead of plain objects for user data.',
                    references: ['https://portswigger.net/web-security/prototype-pollution'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 85,
                    impactScore: 7,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Scan scripts for dangerous merge/extend patterns
        const scripts = DeepDOM.getAllScripts(context.document || document);

        scripts.forEach(script => {
            const content = script.innerHTML;
            if (!content || content.length < 20) return;

            // Check for __proto__ assignment in code
            const protoAssignPattern = /(\[['"]__proto__['"]\]|\.__proto__)\s*=/g;
            let match;
            while ((match = protoAssignPattern.exec(content)) !== null) {
                const snippet = content.substring(
                    Math.max(0, match.index - 40),
                    Math.min(content.length, match.index + match[0].length + 40)
                );
                findings.push({
                    id: uuidv4(),
                    type: 'PROTOTYPE_POLLUTION',
                    title: 'Direct __proto__ Assignment in Code',
                    description: '__proto__ property is directly assigned in JavaScript. This is a strong indicator of prototype pollution vulnerability.',
                    severity: 'HIGH',
                    score: 50,
                    url: context.url,
                    codeSnippet: snippet,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 80,
                    impactScore: 8,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }

            // Check for unsafe deep merge/extend without key filtering
            const unsafeMergePattern = /function\s+(deepMerge|deepExtend|merge|extend|deepCopy)\s*\(/g;
            while ((match = unsafeMergePattern.exec(content)) !== null) {
                const funcBody = content.substring(match.index, Math.min(content.length, match.index + 500));
                const hasProtection = /__proto__|prototype|constructor|hasOwnProperty|Object\.keys/.test(funcBody);
                if (!hasProtection) {
                    findings.push({
                        id: uuidv4(),
                        type: 'PROTOTYPE_POLLUTION',
                        title: 'Potentially Unsafe ' + match[1] + '() Function',
                        description: 'Found a custom ' + match[1] + '() function without apparent __proto__/constructor filtering. If user input reaches this function, prototype pollution is likely.',
                        severity: 'MEDIUM',
                        score: 30,
                        url: context.url,
                        codeSnippet: funcBody.slice(0, 200),
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 55,
                        impactScore: 6,
                        complianceRisk: 0,
                        validationState: 'PENDING'
                    });
                }
            }
        });

        return findings;
    }
}
