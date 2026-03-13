import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class ClickjackScanner implements IScanner {
    id = 'clickjack';
    name = 'Clickjacking Protection Scanner';
    description = 'Deep clickjacking analysis: checks for X-Frame-Options, CSP frame-ancestors, and framebusting scripts.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const doc = context.document || document;

        // 1. Check if the page can be framed (try to detect from CSP meta tags)
        const cspMeta = doc.querySelector('meta[http-equiv="Content-Security-Policy"]');
        const cspContent = cspMeta?.getAttribute('content') || '';
        const hasFrameAncestors = /frame-ancestors\s+/.test(cspContent);

        // Check X-Frame-Options via meta (rare but possible)
        const xfoMeta = doc.querySelector('meta[http-equiv="X-Frame-Options"]');

        // If no frame protection detected in client-side hints
        if (!hasFrameAncestors && !xfoMeta) {
            findings.push({
                id: uuidv4(),
                type: 'CLICKJACK',
                title: 'No Client-Side Frame Protection Detected',
                description: 'No CSP `frame-ancestors` directive or `X-Frame-Options` meta tag found. The page may be vulnerable to clickjacking if server-side headers are also missing.\n\n**Note:** Server-side headers are checked separately by the Header Analyzer engine.',
                severity: 'MEDIUM',
                score: 20,
                url: context.url,
                remediation: '**Fix:**\n- Set `X-Frame-Options: DENY` or `SAMEORIGIN` in server headers.\n- Set `Content-Security-Policy: frame-ancestors \'self\'` (preferred).\n- Both headers should be set for maximum compatibility.',
                references: ['https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html'],
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 50, // Lower confidence since we can't see server headers from content script
                impactScore: 5,
                complianceRisk: 1,
                validationState: 'PENDING'
            });
        }

        // 2. Detect weak framebusting scripts
        const scripts = Array.from(doc.querySelectorAll('script'));
        let hasFrameBusting = false;
        let weakFrameBusting = false;

        scripts.forEach(script => {
            const content = script.innerHTML;
            if (!content) return;

            // Common frame busting patterns
            const frameBustingPatterns = [
                /if\s*\(\s*(?:window\.)?top\s*!==?\s*(?:window\.)?self\s*\)/,
                /if\s*\(\s*(?:window\.)?self\s*!==?\s*(?:window\.)?top\s*\)/,
                /if\s*\(\s*(?:window\.)?parent\s*!==?\s*(?:window\.)?self\s*\)/,
                /top\.location\s*[!=]==?\s*(?:window\.)?location/,
                /top\.location\s*=\s*(?:window\.)?location/
            ];

            frameBustingPatterns.forEach(pattern => {
                if (pattern.test(content)) {
                    hasFrameBusting = true;
                    // Check if it's bypassable (common weaknesses)
                    if (/try\s*{/.test(content) || /setTimeout/.test(content)) {
                        weakFrameBusting = true;
                    }
                }
            });
        });

        if (hasFrameBusting && weakFrameBusting) {
            findings.push({
                id: uuidv4(),
                type: 'CLICKJACK',
                title: 'Weak Frame Busting Script',
                description: 'Found a JavaScript frame-busting script that uses try/catch or setTimeout, which can be bypassed by attackers using sandbox attributes or double-framing.',
                severity: 'MEDIUM',
                score: 25,
                url: context.url,
                remediation: '**Do not rely on JavaScript frame-busting alone.** Use HTTP headers:\n- `Content-Security-Policy: frame-ancestors \'self\'`\n- `X-Frame-Options: SAMEORIGIN`',
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 75,
                impactScore: 5,
                complianceRisk: 1,
                validationState: 'PENDING'
            });
        }

        // 3. Check for transparent/invisible overlays (CSS clickjacking)
        const allElements = Array.from(doc.querySelectorAll('*'));
        let suspiciousOverlays = 0;

        allElements.forEach(el => {
            const style = window.getComputedStyle(el);
            const opacity = parseFloat(style.opacity);
            const position = style.position;
            const zIndex = parseInt(style.zIndex);

            if (position === 'fixed' || position === 'absolute') {
                if (opacity < 0.1 && opacity >= 0 && zIndex > 100) {
                    suspiciousOverlays++;
                }
            }
        });

        if (suspiciousOverlays > 0) {
            findings.push({
                id: uuidv4(),
                type: 'CLICKJACK',
                title: `Suspicious Transparent Overlays (${suspiciousOverlays})`,
                description: `Found ${suspiciousOverlays} element(s) with near-zero opacity and high z-index. These could be invisible overlays used for UI redressing / clickjacking attacks.`,
                severity: 'LOW',
                score: 15,
                url: context.url,
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 40,
                impactScore: 4,
                complianceRisk: 0,
                validationState: 'PENDING'
            });
        }

        return findings;
    }
}
