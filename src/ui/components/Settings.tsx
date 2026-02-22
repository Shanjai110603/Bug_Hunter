import { useState, useEffect } from 'react';
import { SettingsService, DEFAULT_SETTINGS, type AppSettings } from '../../services/settings';
import { Save, AlertTriangle } from 'lucide-react';
import { RuleEditor } from './RuleEditor';
import { ScopeSettings } from './ScopeSettings';

interface SettingsProps {
    onBack?: () => void;
}

export const Settings = ({ onBack }: SettingsProps) => {
    const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        const s = await SettingsService.get();
        setSettings(s);
    };

    const handleToggle = (scannerId: string) => {
        const current = settings.enabledScanners;
        const updated = current.includes(scannerId)
            ? current.filter(id => id !== scannerId)
            : [...current, scannerId];

        const newSettings = { ...settings, enabledScanners: updated };
        setSettings(newSettings);
        save(newSettings);
    };

    const handleChange = (key: keyof AppSettings, value: any) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        save(newSettings);
    };

    const save = async (newSettings: AppSettings) => {
        await SettingsService.save(newSettings);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const scanners = [
        { id: 'dom_xss', label: 'DOM XSS Scanner' },
        { id: 'secrets', label: 'Secrets & Tokens' },
        { id: 'idor', label: 'IDOR Heuristics' },
        { id: 'api_discovery', label: 'API Discovery' },
        { id: 'headers_audit', label: 'Security Headers' },
        { id: 'storage_audit', label: 'Storage Analysis' },
        { id: 'reflection_scanner', label: 'Reflection Analysis' },
        { id: 'comment_scanner', label: 'Comment Intel' },
        { id: 'custom_rules', label: 'Custom Rules Engine' }
    ];

    const [showRules, setShowRules] = useState(false);
    const [showScope, setShowScope] = useState(false);

    if (showScope) {
        return <ScopeSettings onBack={() => setShowScope(false)} />;
    }

    if (showRules) {
        // Dynamic import to avoid circular dependencies if any, though here it's fine.
        // We need to import RuleEditor at the top.
        // Let's refactor the file to import it.
        return <RuleEditor onBack={() => setShowRules(false)} />;
    }

    return (
        <div className="p-4 space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {onBack && (
                        <button onClick={onBack} className="text-gray-400 hover:text-white">
                            &larr; Back
                        </button>
                    )}
                    <h2 className="text-xl font-bold text-white">Settings</h2>
                </div>
                {saved && (
                    <span className="text-xs text-emerald-400 flex items-center gap-1 animate-pulse">
                        <Save size={14} /> Saved
                    </span>
                )}
            </div>

            {/* Scope / Safe Mode Button */}
            <div className="p-3 bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/30 rounded-lg flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-bold text-white">Scope & Safe Mode</h3>
                    <p className="text-xs text-emerald-300">Manage allowed domains</p>
                </div>
                <button
                    onClick={() => setShowScope(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded transition-colors"
                >
                    Manage Scope
                </button>
            </div>

            {/* Custom Rules Config Button */}
            <div className="p-3 bg-gradient-to-r from-indigo-900/30 to-purple-900/30 border border-indigo-500/30 rounded-lg flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-bold text-white">Custom Regex Rules</h3>
                    <p className="text-xs text-indigo-300">Define your own search patterns</p>
                </div>
                <button
                    onClick={() => setShowRules(true)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded transition-colors"
                >
                    Manage Rules
                </button>
            </div>

            {/* Scanners Section */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Active Scanners</h3>
                <div className="grid grid-cols-1 gap-2">
                    {scanners.map(scanner => (
                        <label key={scanner.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors border border-white/5">
                            <span className="text-gray-200 text-sm">{scanner.label}</span>
                            <div
                                className={`w-10 h-5 rounded-full relative transition-colors ${settings.enabledScanners.includes(scanner.id) ? 'bg-indigo-500' : 'bg-gray-600'}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleToggle(scanner.id);
                                }}
                            >
                                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${settings.enabledScanners.includes(scanner.id) ? 'left-5.5' : 'left-0.5'}`}></div>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {/* General Settings */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Configuration</h3>

                <div className="p-3 bg-white/5 rounded-lg border border-white/5 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-gray-200 text-sm block">Experience Level</span>
                            <span className="text-[10px] text-gray-500">{settings.userMode === 'PRO' ? 'Fast, dense data, fewer tips' : 'Guided, educational, visual'}</span>
                        </div>
                        <div className="flex bg-slate-900 rounded-lg p-1 border border-white/10">
                            <button
                                onClick={() => handleChange('userMode', 'BEGINNER')}
                                className={`px-2 py-1 rounded text-xs transition-colors ${settings.userMode === 'BEGINNER' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}
                            >
                                Beginner
                            </button>
                            <button
                                onClick={() => handleChange('userMode', 'PRO')}
                                className={`px-2 py-1 rounded text-xs transition-colors ${settings.userMode === 'PRO' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}
                            >
                                Pro
                            </button>
                        </div>
                    </div>

                    <div className="h-px bg-white/5"></div>

                    <div className="flex items-center justify-between">
                        <span className="text-gray-200 text-sm">Auto-Scan on Page Load</span>
                        <div
                            className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${settings.autoScan ? 'bg-emerald-500' : 'bg-gray-600'}`}
                            onClick={() => handleChange('autoScan', !settings.autoScan)}
                        >
                            <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${settings.autoScan ? 'left-5.5' : 'left-0.5'}`}></div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <span className="text-gray-200 text-sm">Risk Threshold</span>
                        <select
                            value={settings.riskThreshold}
                            onChange={(e) => handleChange('riskThreshold', e.target.value)}
                            className="bg-slate-900 border border-white/20 text-white text-sm rounded px-2 py-1 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value="LOW">Low (Show All)</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                            <option value="CRITICAL">Critical Only</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Integrations Section */}
            <div className="space-y-3">
                <h3 className="text-[11px] font-bold text-[var(--text-tertiary)] uppercase tracking-wider px-1">Integrations</h3>
                <div className="ui-card p-4 space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-xs text-[var(--text-secondary)] font-medium">Webhook URL (Slack/Discord)</label>
                        <input
                            type="text"
                            placeholder="https://hooks.slack.com/services/..."
                            className="ui-input"
                            value={settings.integrations?.webhookUrl || ''}
                            onChange={(e) => handleChange('integrations', { ...settings.integrations, webhookUrl: e.target.value })}
                        />
                    </div>
                </div>
            </div>

            {/* AI Configuration Section */}
            <div className="space-y-3">
                <h3 className="text-[11px] font-bold text-[var(--text-tertiary)] uppercase tracking-wider px-1">AI Remediation</h3>
                <div className="ui-card p-4 space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-xs text-[var(--text-secondary)] font-medium">Provider</label>
                        <select
                            value={settings.aiConfig?.provider || 'GEMINI'}
                            onChange={(e) => handleChange('aiConfig', { ...settings.aiConfig, provider: e.target.value })}
                            className="ui-input bg-[var(--bg-surface)]"
                        >
                            <option value="GEMINI">Google Gemini</option>
                            <option value="OPENAI">OpenAI (ChatGPT)</option>
                            <option value="LOCAL">Local Model (Ollama)</option>
                        </select>
                    </div>

                    {settings.aiConfig?.provider !== 'LOCAL' && (
                        <div className="space-y-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-medium">API Key</label>
                            <input
                                type="password"
                                placeholder={settings.aiConfig?.provider === 'GEMINI' ? "Gemini API Key" : "sk-..."}
                                className="ui-input"
                                value={settings.aiConfig?.apiKey || ''}
                                onChange={(e) => handleChange('aiConfig', { ...settings.aiConfig, apiKey: e.target.value })}
                            />
                        </div>
                    )}
                </div>
            </div>

            <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded text-xs text-indigo-300 flex gap-2">
                <AlertTriangle size={16} className="shrink-0" />
                <p>Changes apply to the next scan. Use the "Rescan" button to update findings.</p>
            </div>
        </div>
    );
};
