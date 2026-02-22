import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LinkHealthScanner } from '../../../src/content/modules/link_health';
import type { ScanContext } from '../../../src/shared/interfaces';

describe('LinkHealthScanner', () => {
    let scanner: LinkHealthScanner;
    let mockContext: ScanContext;

    beforeEach(() => {
        scanner = new LinkHealthScanner();
        // Mock DOM with links
        document.body.innerHTML = `
            <a href="https://example.com/valid">Valid Link</a>
            <a href="https://example.com/broken">Broken Link</a>
            <a href="https://external.com">External Link</a>
        `;

        mockContext = {
            url: 'https://example.com',
            origin: 'https://example.com',
            document: document
        };

        // Reset Fetch Mock
        (global.fetch as any).mockReset();
    });

    it('should identify 404 links as findings', async () => {
        // Mock 200 OK for valid
        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('valid')) return Promise.resolve({ status: 200 });
            if (url.includes('broken')) return Promise.resolve({ status: 404 });
            return Promise.resolve({ status: 200 });
        });

        const findings = await scanner.scan(mockContext);

        // Should find 1 broken link
        expect(findings).toHaveLength(1);
        expect(findings[0].description).toContain('status code 404');
        expect(findings[0].severity).toBe('LOW');
    });

    it('should ignore external links by default', async () => {
        const findings = await scanner.scan(mockContext);
        // The scanner implementation filters for `href.startsWith(context.origin)`
        // So external.com should be ignored and not even fetched
        const calls = (global.fetch as any).mock.calls;
        const fetchedUrls = calls.map((c: any) => c[0]);

        expect(fetchedUrls).not.toContain('https://external.com');
    });
});
