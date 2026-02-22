import type { IScanner, ScanContext } from '../../types/interfaces';
import { type Finding } from '../../types';
import { Rules } from '../../config/rules';
import { DeepDOM } from '../utils/shadow_dom';
import { v4 as uuidv4 } from 'uuid';

export class DOMXSSScanner implements IScanner {
    id = 'dom_xss';
    name = 'DOM XSS Scanner';
    description = 'Scans for dangerous XSS sinks in scripts and event handlers (including Shadow DOM).';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const scripts = DeepDOM.getAllScripts(context.document || document);

        // 1. Check Scripts (Existing)
        scripts.forEach((script) => {
            const content = script.innerHTML;
            if (!content) return;

            Rules.Sinks.forEach((sink) => {
                if (sink.regex.test(content)) {
                    findings.push({
                        id: uuidv4(),
                        type: 'DOM_XSS',
                        title: `Potential XSS Sink: ${sink.name}`,
                        description: `Detected dangerous sink usage '${sink.name}' in inline script.`,
                        severity: 'HIGH',
                        score: 30,
                        url: context.url,
                        sink: sink.name,
                        codeSnippet: content.slice(0, 200),
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 80, // High confidence for regex match on known sink
                        impactScore: 7, // High impact for XSS
                        complianceRisk: 0,
                        validationState: 'PENDING'
                    });
                }
            });
        });

        // 2. Check HTML Attributes (Hrefs, Event Handlers) - NEW
        const dangerousAttributes = ['href', 'src', 'data', 'action', 'formaction'];
        const eventAttributes = ['onload', 'onerror', 'onmouseover', 'onclick', 'onfocus'];

        // Helper to check elements
        const checkElement = (el: Element) => {
            // Check JavaScript URIs
            dangerousAttributes.forEach(attr => {
                if (el.hasAttribute(attr)) {
                    const val = el.getAttribute(attr) || '';
                    if (val.trim().toLowerCase().startsWith('javascript:')) {
                        findings.push({
                            id: uuidv4(),
                            type: 'DOM_XSS',
                            title: `XSS in Attribute: ${attr}`,
                            description: `Found 'javascript:' URI in '${attr}' attribute.`,
                            severity: 'HIGH',
                            score: 40,
                            url: context.url,
                            codeSnippet: `<${el.tagName.toLowerCase()} ${attr}="${val.slice(0, 50)}"...>`,
                            timestamp: Date.now(),
                            visible: true,
                            confidenceScore: 90,
                            impactScore: 7,
                            complianceRisk: 0,
                            validationState: 'PENDING'
                        });
                    }
                }
            });

            // Check Dangerous Event Handlers
            eventAttributes.forEach(attr => {
                if (el.hasAttribute(attr)) {
                    const val = el.getAttribute(attr) || '';
                    // Heuristic: suspicious if it contains alerting or sink-like patterns
                    if (/alert\(|prompt\(|eval\(|document\.cookie/.test(val)) {
                        findings.push({
                            id: uuidv4(),
                            type: 'DOM_XSS',
                            title: `Suspicious Event Handler: ${attr}`,
                            description: `Found suspicious code in '${attr}' event handler.`,
                            severity: 'MEDIUM',
                            score: 25,
                            url: context.url,
                            codeSnippet: `<${el.tagName.toLowerCase()} ${attr}="${val.slice(0, 50)}"...>`,
                            timestamp: Date.now(),
                            visible: true,
                            confidenceScore: 90,
                            impactScore: 7,
                            complianceRisk: 0,
                            validationState: 'PENDING'
                        });
                    }
                }
            });
        };

        // Scan all elements for attributes (expensive? maybe limit to A, IMG, IFRAME, FORM, SVG)
        const relevantTags = 'a, img, iframe, form, svg, body, input';
        // For Shadow DOM support, we might need DeepDOM to return ALL elements depending on implementation.
        // For now, let's just querySelectorAll on the main doc + assume DeepDOM handles scripts. 
        // Ideally DeepDOM should have querySelectorAll equivalent.

        document.querySelectorAll(relevantTags).forEach(checkElement);


        return findings;
    }
}
