export interface AppSettings {
    enabledScanners: string[];
    excludedDomains: string[];
    riskThreshold: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    autoScan: boolean;
    userMode: 'BEGINNER' | 'PRO';
    heatmapEnabled: boolean;
    integrations: {
        webhookUrl?: string;
        jiraBaseUrl?: string;
    };
    aiConfig: {
        provider: 'GEMINI' | 'OPENAI' | 'LOCAL';
        apiKey?: string;
        localUrl?: string; // e.g. http://localhost:11434/v1/chat/completions
        modelName?: string; // e.g. gemini-pro, gpt-4, llama2
    };
}

export const DEFAULT_SETTINGS: AppSettings = {
    enabledScanners: [
        'dom_xss', 'secrets', 'idor', 'api_discovery', 'headers_audit', 'storage_audit',
        'tech_stack', 'jwt', 'comments', 'debug', 'reflection_scanner', 'cloud',
        'link_health', 'console_errors', 'form_qa', 'content_qa', 'custom_rules',
        'storage_privacy', 'fingerprint', 'js_analysis', 'libraries',
        'open_redirect', 'cors', 'postmessage', 'prototype_pollution',
        'ssrf', 'crlf', 'path_traversal', 'clickjack', 'subdomain_takeover', 'sensitive_data'
    ],
    excludedDomains: [],
    riskThreshold: 'LOW',
    autoScan: true,
    userMode: 'BEGINNER',
    heatmapEnabled: false,
    integrations: {},
    aiConfig: {
        provider: 'GEMINI',
        apiKey: '',
        localUrl: 'http://localhost:11434/v1/chat/completions',
        modelName: 'gemini-pro'
    }
};

export const SettingsService = {
    async get(): Promise<AppSettings> {
        const data = await chrome.storage.local.get('settings');
        return (data.settings as AppSettings) || DEFAULT_SETTINGS;
    },

    async save(settings: AppSettings): Promise<void> {
        await chrome.storage.local.set({ settings });
    },

    async update(partial: Partial<AppSettings>): Promise<void> {
        const current = await this.get();
        await this.save({ ...current, ...partial });
    },

    async isScannerEnabled(scannerId: string): Promise<boolean> {
        const settings = await this.get();
        return settings.enabledScanners.includes(scannerId);
    }
};
