import type { IScanner, IScannerRegistry, ScanContext } from '../types/interfaces';
import { SettingsService } from '../services/settings';
import type { Finding } from '../types';

class Registry implements IScannerRegistry {
    private scanners: Map<string, IScanner> = new Map();

    register(scanner: IScanner): void {
        if (this.scanners.has(scanner.id)) {
            console.warn(`Scanner with ID ${scanner.id} is already registered.`);
            return;
        }
        this.scanners.set(scanner.id, scanner);
        console.log(`Scanner registered: ${scanner.name} (${scanner.id})`);
    }

    getScanner(id: string): IScanner | undefined {
        return this.scanners.get(id);
    }

    getAllScanners(): IScanner[] {
        return Array.from(this.scanners.values());
    }

    clear(): void {
        this.scanners.clear();
    }

    async runAll(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const settings = await SettingsService.get();

        const promises = Array.from(this.scanners.values()).map(async (scanner) => {
            // Check if scanner is enabled globally in code OR enabled in user settings
            const isEnabledInSettings = settings.enabledScanners.includes(scanner.id);

            if (scanner.enabled && isEnabledInSettings) {
                try {
                    console.log(`Running scanner: ${scanner.name}`);
                    const results = await this.runWithTimeout(scanner, context);
                    findings.push(...results);

                    // Yield to main thread to prevent UI freeze
                    await new Promise(r => setTimeout(r, 0));
                } catch (error) {
                    console.error(`Error running scanner ${scanner.name}:`, error);
                }
            } else {
                console.log(`Scanner skipped: ${scanner.name}`);
            }
        });

        await Promise.all(promises);
        return findings;
    }

    private async runWithTimeout(scanner: IScanner, context: ScanContext): Promise<Finding[]> {
        const timeout = 5000; // 5s timeout per scanner
        return Promise.race([
            scanner.scan(context),
            new Promise<Finding[]>((resolve) => setTimeout(() => {
                console.warn(`Scanner ${scanner.name} timed out`);
                resolve([]);
            }, timeout))
        ]);
    }
}

export const ScannerRegistry = new Registry();
