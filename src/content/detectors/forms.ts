import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class FormQAScanner implements IScanner {
    id = 'form_qa';
    name = 'Form UX & Security Validator';
    version = '1.0.0';
    description = 'Audits forms for usability, accessibility, and basic security flaws';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        if (!context.document) return [];
        const findings: Finding[] = [];
        const forms = Array.from(context.document.querySelectorAll('form')).map(f => f as HTMLFormElement);

        forms.forEach((form, idx) => {
            // 1. Check for CSRF Protection (Heuristic)
            const inputs = Array.from(form.querySelectorAll('input')).map(i => i as HTMLInputElement);
            const hasHiddenToken = inputs.some(i =>
                i.type === 'hidden' &&
                (i.name.includes('csrf') || i.name.includes('token') || i.name.includes('_token'))
            );

            if (!hasHiddenToken && form.method.toLowerCase() === 'post') {
                findings.push({
                    id: uuidv4(),
                    type: 'FRAMEWORK', // Using Framework/Security type
                    title: 'Possible Missing CSRF Token',
                    description: `Form #${idx + 1} (POST) does not appear to have an anti-CSRF token.`,
                    severity: 'MEDIUM',
                    score: 15,
                    url: context.url,
                    codeSnippet: form.outerHTML.substring(0, 150),
                    remediation: 'Ensure all state-changing forms include a randomly generated anti-CSRF token.',
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 60,
                    impactScore: 5,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }

            // 2. Check for Validation Attributes
            const requiredInputs = inputs.filter(i => i.hasAttribute('required'));
            if (inputs.length > 0 && requiredInputs.length === 0) {
                findings.push({
                    id: uuidv4(),
                    type: 'INFO',
                    title: 'Missing HTML5 Validation',
                    description: `Form #${idx + 1} has inputs but none use the 'required' attribute.`,
                    severity: 'INFO',
                    score: 5,
                    url: context.url,
                    remediation: 'Use HTML5 validation attributes for better UX.',
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 100,
                    impactScore: 1,
                    complianceRisk: 0,
                    validationState: 'PENDING'
                });
            }

            // 3. Password Visibility
            const passwordFields = inputs.filter(i => i.type === 'password');
            passwordFields.forEach(pw => {
                // Check if there's a toggle? Hard to detect.
                // Check if unsafe attributes exists?
                if (pw.name === 'password' && form.method.toLowerCase() === 'get') {
                    findings.push({
                        id: uuidv4(),
                        type: 'SECRET',
                        title: 'Password in GET Request',
                        description: 'Password field found in a form using GET method. Credentials will leak in URL.',
                        severity: 'HIGH',
                        score: 30,
                        url: context.url,
                        codeSnippet: form.outerHTML.substring(0, 150),
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 100,
                        impactScore: 7,
                        complianceRisk: 2, // Credential Leak
                        validationState: 'PENDING'
                    });
                }
            });
        });

        // 4. Floating Labels Check (Heuristic)
        const inputs = Array.from(context.document.querySelectorAll('input:not([type="hidden"]):not([type="submit"])')).map(i => i as HTMLInputElement);
        inputs.forEach(input => {
            if (input.id) {
                const label = context.document?.querySelector(`label[for="${input.id}"]`);
                if (!label && !input.getAttribute('aria-label')) {
                    findings.push({
                        id: uuidv4(),
                        type: 'INFO',
                        title: 'Missing Form Label',
                        description: `Input #${input.id} has no associated <label> or aria-label.`,
                        severity: 'INFO',
                        score: 3,
                        url: context.url,
                        codeSnippet: input.outerHTML,
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 100,
                        impactScore: 1,
                        complianceRisk: 1, // Accessibility constraint
                        validationState: 'PENDING'
                    });
                }
            }
        });

        return findings;
    }
}
