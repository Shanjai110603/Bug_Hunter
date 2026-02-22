


export interface ScopeConfig {
    safeMode: boolean;
    allowedDomains: string[]; // e.g., "example.com", "*.test.com"
}

const DEFAULT_SCOPE: ScopeConfig = {
    safeMode: true,
    allowedDomains: []
};

export class ScopeManager {
    private static cache: ScopeConfig | null = null;

    /**
     * Initializes the ScopeManager by loading config from storage.
     * Should be called on startup.
     */
    static async init() {
        // We'll lean on the StorageService, assuming it can retrieve generic objects.
        // If not, we might need to extend StorageService or use chrome.storage directly.
        // For now, let's use chrome.storage.local directly for this specific config 
        // to avoid circular deps if StorageService depends on this (unlikely, but safe).

        try {
            const result = await chrome.storage.local.get('scope_config') as { scope_config?: ScopeConfig };
            this.cache = result.scope_config || DEFAULT_SCOPE;
        } catch (e) {
            console.error("Failed to load scope config", e);
            this.cache = DEFAULT_SCOPE;
        }

        // Listen for changes
        chrome.storage.onChanged.addListener((changes, area) => {
            if (area === 'local' && changes.scope_config) {
                this.cache = changes.scope_config.newValue as ScopeConfig;
            }
        });
    }

    static async getConfig(): Promise<ScopeConfig> {
        if (!this.cache) {
            await this.init();
        }
        return this.cache!;
    }

    static async setConfig(config: ScopeConfig): Promise<void> {
        this.cache = config;
        await chrome.storage.local.set({ scope_config: config });
    }

    static async addDomain(domain: string): Promise<void> {
        const config = await this.getConfig();
        if (!config.allowedDomains.includes(domain)) {
            config.allowedDomains.push(domain);
            await this.setConfig(config);
        }
    }

    static async removeDomain(domain: string): Promise<void> {
        const config = await this.getConfig();
        config.allowedDomains = config.allowedDomains.filter(d => d !== domain);
        await this.setConfig(config);
    }

    /**
     * Checks if a URL is allowed to be scanned.
     * Synchronous check requires init() to have been called (which returns a promise).
     * For content scripts, we might need an async version.
     */
    static isAllowed(url: string): boolean {
        if (!this.cache) {
            console.warn("ScopeManager not initialized, defaulting to SAFE (blocking).");
            return false; // Fail safe
        }

        if (!this.cache.safeMode) {
            // If Safe Mode is OFF, we might allow everything (Risky! User must explicitly disable).
            // Per product requirements: "Default to Safe Mode ON", "Enforce scope-only testing".
            // So even if Safe Mode is technically "off" for the UI, we should probably still warn,
            // but for this implementation:
            // Safe Mode = ON -> Enforce whitelist.
            // Safe Mode = OFF -> Allow all (User beware).
            return true;
        }

        return this.isUrlInScope(url, this.cache.allowedDomains);
    }

    // Helper for wildcard matching
    private static isUrlInScope(url: string, allowedDomains: string[]): boolean {
        try {
            const hostname = new URL(url).hostname;

            return allowedDomains.some(domain => {
                // Exact match
                if (domain === hostname) return true;

                // Wildcard *.example.com match
                if (domain.startsWith('*.')) {
                    const rootDomain = domain.slice(2);
                    // Match "sub.example.com" and "example.com" (if typically desired, or just subdomains)
                    // Strict implementation: *.example.com matches a.example.com, b.a.example.com
                    // But usually not example.com itself unless specified.
                    // Let's support both: sub.root.com endsWith .root.com check
                    return hostname.endsWith('.' + rootDomain) || hostname === rootDomain;
                }

                return false;
            });
        } catch (e) {
            return false;
        }
    }

    /**
     * EXTENSION: Enforces safe mode programmatically.
     * Useful if we detect risky behavior or user resets.
     */
    static async enforceSafeMode(): Promise<void> {
        const config = await this.getConfig();
        if (!config.safeMode) {
            config.safeMode = true;
            await this.setConfig(config);
            console.log("ScopeManager: Safe Mode Enforced.");
        }
    }
}
