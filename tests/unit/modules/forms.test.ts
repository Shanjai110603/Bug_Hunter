import { describe, it, expect, beforeEach } from 'vitest';
import { FormQAScanner } from '../../../src/content/modules/forms';
import type { ScanContext } from '../../../src/shared/interfaces';

describe('FormQAScanner', () => {
    let scanner: FormQAScanner;
    let mockContext: ScanContext;

    beforeEach(() => {
        scanner = new FormQAScanner();
        mockContext = {
            url: 'https://example.com/login',
            origin: 'https://example.com',
            document: document
        };
    });

    it('should detect missing CSRF tokens in POST forms', async () => {
        document.body.innerHTML = `
            <form method="POST" action="/login">
                <input type="text" name="username">
                <input type="password" name="password">
                <button type="submit">Login</button>
            </form>
        `;

        const findings = await scanner.scan(mockContext);

        expect(findings).toHaveLength(2); // Missing CSRF + Missing Labels
        const csrfFinding = findings.find(f => f.title.includes('CSRF'));
        expect(csrfFinding).toBeDefined();
        expect(csrfFinding?.severity).toBe('MEDIUM');
    });

    it('should NOT flag forms with hidden token inputs', async () => {
        document.body.innerHTML = `
            <form method="POST" action="/login">
                <input type="hidden" name="csrf_token" value="12345">
                <input type="text" name="username" aria-label="User">
                <button type="submit">Login</button>
            </form>
        `;

        const findings = await scanner.scan(mockContext);
        const csrfFinding = findings.find(f => f.title.includes('CSRF'));
        expect(csrfFinding).toBeUndefined();
    });

    it('should detect passwords transmitted via GET', async () => {
        document.body.innerHTML = `
            <form method="GET" action="/search">
                <input type="password" name="password">
            </form>
        `;

        const findings = await scanner.scan(mockContext);
        const pwFinding = findings.find(f => f.title.includes('Password in GET'));
        expect(pwFinding).toBeDefined();
        expect(pwFinding?.severity).toBe('HIGH');
    });
});
