import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class PathTraversalScanner implements IScanner {
    id = 'path_traversal';
    name = 'Path Traversal Scanner';
    description = 'Detects path traversal / LFI indicators in URL parameters, forms, and page content.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const url = context.url;
        const doc = context.document || document;

        // 1. Check URL parameters for path traversal patterns
        Rules.PathTraversal.forEach(rule => {
            if (rule.regex.test(url)) {
                findings.push({
                    id: uuidv4(),
                    type: 'PATH_TRAVERSAL',
                    title: `Path Traversal: ${rule.name}`,
                    description: `URL contains a path traversal pattern (${rule.name}). An attacker may be able to read arbitrary files on the server (e.g., /etc/passwd, web.config).`,
                    severity: 'HIGH',
                    score: 45,
                    url: context.url,
                    codeSnippet: url.slice(0, 200),
                    remediation: '**Fix:**\n- Never use user input directly in file system paths.\n- Use allowlists for permitted file names.\n- Normalize paths and reject `..` sequences.\n- Run the application with least-privilege file system permissions.',
                    references: ['https://owasp.org/www-community/attacks/Path_Traversal'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 80,
                    impactScore: 8,
                    complianceRisk: 2,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Check for directory listing signatures in page content
        const html = doc.documentElement.outerHTML;
        const dirListingPatterns = [
            { regex: /Index of\s*\//i, name: 'Apache Directory Listing' },
            { regex: /\[To Parent Directory\]/i, name: 'IIS Directory Listing' },
            { regex: /<title>Directory listing for/i, name: 'Python Directory Listing' },
            { regex: /Directory Listing For/i, name: 'Generic Directory Listing' }
        ];

        dirListingPatterns.forEach(pattern => {
            if (pattern.regex.test(html)) {
                findings.push({
                    id: uuidv4(),
                    type: 'PATH_TRAVERSAL',
                    title: `Directory Listing Exposed: ${pattern.name}`,
                    description: `The page appears to expose a directory listing (${pattern.name}). This reveals the server's file structure, aiding further attacks like LFI or information disclosure.`,
                    severity: 'MEDIUM',
                    score: 30,
                    url: context.url,
                    remediation: '**Fix:** Disable directory listing in your web server configuration (e.g., `Options -Indexes` in Apache, remove `autoindex` in Nginx).',
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 90,
                    impactScore: 4,
                    complianceRisk: 1,
                    validationState: 'PENDING'
                });
            }
        });

        // 3. Check forms for file/path/template input fields
        const forms = Array.from(doc.querySelectorAll('form'));
        forms.forEach(form => {
            const fileInputs = Array.from(form.querySelectorAll(
                'input[name*="file"], input[name*="path"], input[name*="template"], input[name*="page"], input[name*="include"], input[name*="dir"], input[name*="folder"]'
            ));
            fileInputs.forEach(input => {
                const inputEl = input as HTMLInputElement;
                if (inputEl.type !== 'file') { // Exclude actual file upload fields
                    findings.push({
                        id: uuidv4(),
                        type: 'PATH_TRAVERSAL',
                        title: 'Form Input Accepting File Paths',
                        description: `Found form input (name="${inputEl.name}") that may accept file paths. If server-side code uses this to read files, path traversal is possible.`,
                        severity: 'LOW',
                        score: 15,
                        url: context.url,
                        codeSnippet: form.outerHTML.slice(0, 200),
                        timestamp: Date.now(),
                        visible: true,
                        confidenceScore: 40,
                        impactScore: 4,
                        complianceRisk: 0,
                        validationState: 'PENDING'
                    });
                }
            });
        });

        return findings;
    }
}
