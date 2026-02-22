import type { Finding } from './index';

export interface IScanner {
    id: string;
    name: string;
    description: string;
    enabled: boolean;
    scan(context: ScanContext): Promise<Finding[]>;
}

export interface ScanContext {
    url: string;
    origin: string;
    // Optional: DOM reference (only available in content scripts)
    document?: Document;
    // Optional: Request reference (only available in network scanners)
    request?: any;
}

export interface IScannerRegistry {
    register(scanner: IScanner): void;
    getScanner(id: string): IScanner | undefined;
    getAllScanners(): IScanner[];
    runAll(context: ScanContext): Promise<Finding[]>;
}
