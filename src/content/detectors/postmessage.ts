import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { DeepDOM } from '../utils/shadow_dom';
import { v4 as uuidv4 } from 'uuid';

export class PostMessageScanner implements IScanner {
    id = 'postmessage';
    name = 'postMessage Abuse Scanner';
    description = 'Detects unsafe postMessage usage: missing origin validation in listeners and wildcard target origins.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const scripts = DeepDOM.getAllScripts(context.document || document);

        scripts.forEach(script => {
            const content = script.innerHTML;
            if (!content) return;

            // 1. Detect postMessage with wildcard '*' target
            const wildcardPattern = /\.postMessage\s*\([^)]*,\s*['"](\*)['"]\s*\)/g;
            let match;
            while ((match = wildcardPattern.exec(content)) !== null) {
                const snippet = content.substring(
                    Math.max(0, match.index - 30),
                    Math.min(content.length, match.index + match[0].length + 30)
                );
                findings.push({
                    id: uuidv4(),
                    type: 'POSTMESSAGE',
                    title: 'postMessage with Wildcard Target Origin',
                    description: `Code sends a postMessage with target origin \`'*'\`. Any window/iframe can receive this message, potentially leaking sensitive data.`,
                    severity: 'HIGH',
                    score: 35,
                    url: context.url,
                    codeSnippet: snippet,
                    remediation: '**Fix:** Always specify the exact target origin instead of `\'*\'`. Example: `window.postMessage(data, \'https://trusted.com\')`.',
                    references: ['https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage#security_concerns'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 90,
                    impactScore: 6,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }

            // 2. Detect message event listeners WITHOUT origin checking
            const listenerPattern = /addEventListener\s*\(\s*['"]message['"]\s*,\s*(function\s*\((\w+)\)|(\(?\w+\)?\s*=>))/g;
            while ((match = listenerPattern.exec(content)) !== null) {
                // Look ahead for origin check within 500 chars
                const handlerBody = content.substring(match.index, Math.min(content.length, match.index + 500));
                const hasOriginCheck = /\.origin\s*[!=]==?\s*['"]|origin\s*[!=]==?\s*['"]|\.source\s*[!=]==?/.test(handlerBody);

                if (!hasOriginCheck) {
                    const snippet = content.substring(
                        Math.max(0, match.index - 20),
                        Math.min(content.length, match.index + 200)
                    );
                    findings.push({
                        id: uuidv4(),
                        type: 'POSTMESSAGE',
                        title: 'postMessage Listener Missing Origin Check',
                        description: `A 'message' event listener was found without an apparent origin validation. An attacker can send messages from a malicious page and trigger actions on this page.`,
                        severity: 'HIGH',
                        score: 40,
                        url: context.url,
                        codeSnippet: snippet.slice(0, 200),
                        remediation: `**Fix:** Always validate \`event.origin\` in message handlers:\n\`\`\`js\nwindow.addEventListener('message', (e) => {\n  if (e.origin !== 'https://trusted.com') return;\n  // handle message\n});\n\`\`\``,
                        references: ['https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#postmessage'],
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 70,
                        impactScore: 7,
                        complianceRisk: 1,
                        validationState: 'PENDING'
                    });
                }
            }
        });

        return findings;
    }
}
