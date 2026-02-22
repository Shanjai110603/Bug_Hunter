import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ScannerRegistry } from '../../../src/services/ScannerRegistry';
import { IScanner, ScanContext } from '../../../src/shared/interfaces';
import { Finding } from '../../../src/shared/types';

// Mock Settings Service to avoid storage dependency
vi.mock('../../../src/shared/settings', () => ({
    SettingsService: {
        get: vi.fn().mockResolvedValue({
            enabledScanners: ['mock_scanner']
        })
    }
}));

describe('ScannerRegistry', () => {
    let mockScanner: IScanner;
    let mockContext: ScanContext;

    beforeEach(() => {
        // Reset Registry
        (ScannerRegistry as any).clear();

        mockScanner = {
            id: 'mock_scanner',
            name: 'Mock Scanner',
            description: 'Test',
            enabled: true,
            version: '1.0.0',
            scan: vi.fn().mockResolvedValue([])
        };

        mockContext = {
            url: 'https://example.com',
            origin: 'https://example.com'
        };
    });

    it('should register a scanner successfully', () => {
        ScannerRegistry.register(mockScanner);
        const scanner = ScannerRegistry.getScanner('mock_scanner');
        expect(scanner).toBeDefined();
        expect(scanner?.id).toBe('mock_scanner');
    });

    it('should run registered and enabled scanners', async () => {
        ScannerRegistry.register(mockScanner);
        await ScannerRegistry.runAll(mockContext);

        expect(mockScanner.scan).toHaveBeenCalledWith(mockContext);
    });

    it('should handle scanner errors gracefully', async () => {
        const errorScanner = {
            ...mockScanner,
            id: 'mock_error_scanner',
            scan: vi.fn().mockRejectedValue(new Error('Scan Failed'))
        };

        // We need to mock settings to enable this new ID
        const { SettingsService } = await import('../../../src/shared/settings');
        (SettingsService.get as any).mockResolvedValue({
            enabledScanners: ['mock_scanner', 'mock_error_scanner']
        });

        ScannerRegistry.register(errorScanner);

        // Should not throw
        await expect(ScannerRegistry.runAll(mockContext)).resolves.toBeDefined();
    });
});
