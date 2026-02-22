import { useState, useEffect } from 'react';
import { ScopeManager, type ScopeConfig } from '../../services/scope/scopeManager';
import { Shield, ShieldAlert, Plus, Trash2, ArrowLeft } from 'lucide-react';

interface Props {
    onBack: () => void;
}

export const ScopeSettings = ({ onBack }: Props) => {
    const [config, setConfig] = useState<ScopeConfig | null>(null);
    const [newDomain, setNewDomain] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        const c = await ScopeManager.getConfig();
        setConfig(c);
    };

    const handleSave = async (newConfig: ScopeConfig) => {
        setConfig(newConfig);
        await ScopeManager.setConfig(newConfig);
    };

    const toggleSafeMode = () => {
        if (!config) return;
        const newSafeMode = !config.safeMode;
        // If turning OFF safe mode, maybe warn?
        if (!newSafeMode) {
            const confirmOff = confirm("⚠️ SAFETY WARNING ⚠️\n\nDisabling Safe Mode allows testing on ANY domain.\nThis may violate Bug Bounty rules and laws.\n\nAre you sure you have authorization?");
            if (!confirmOff) return;
        }
        handleSave({ ...config, safeMode: newSafeMode });
    };

    const addDomain = async () => {
        if (!newDomain || !config) return;

        // Simple domain validation
        // Support wildcards *.example.com
        const clean = newDomain.trim().toLowerCase();

        try {
            if (clean.includes('*') && !clean.startsWith('*.')) {
                throw new Error("Wildcards only supported as *.domain.com");
            }
            if (!clean.includes('.') && clean !== 'localhost') {
                throw new Error("Invalid domain format");
            }

            const updatedDomains = [...config.allowedDomains, clean];
            await handleSave({ ...config, allowedDomains: updatedDomains });
            setNewDomain('');
            setError('');
        } catch (e: any) {
            setError(e.message);
        }
    };

    const removeDomain = async (domain: string) => {
        if (!config) return;
        const updatedDomains = config.allowedDomains.filter(d => d !== domain);
        await handleSave({ ...config, allowedDomains: updatedDomains });
    };

    if (!config) return <div className="text-white p-4">Loading Scope...</div>;

    return (
        <div className="p-4 space-y-6">
            <div className="flex items-center gap-2 mb-4">
                <button
                    onClick={onBack}
                    className="p-1 hover:bg-white/10 rounded-full text-gray-300 transition-colors"
                >
                    <ArrowLeft size={18} />
                </button>
                <h2 className="text-xl font-bold text-white">Scope Management</h2>
            </div>

            {/* Safe Mode Toggle */}
            <div className={`p-4 rounded-lg border flex items-center justify-between ${config.safeMode ? 'bg-emerald-900/20 border-emerald-500/30' : 'bg-red-900/20 border-red-500/30'}`}>
                <div className="flex items-center gap-3">
                    {config.safeMode ? <Shield className="text-emerald-400" /> : <ShieldAlert className="text-red-400" />}
                    <div>
                        <h3 className={`font-bold ${config.safeMode ? 'text-emerald-400' : 'text-red-400'}`}>
                            Safe Mode {config.safeMode ? 'ON' : 'OFF'}
                        </h3>
                        <p className="text-xs text-gray-400 max-w-[200px]">
                            {config.safeMode ? 'Only allowed domains are scanned.' : 'CAUTION: All domains can be scanned. Ensure authorization.'}
                        </p>
                    </div>
                </div>

                <div
                    className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${config.safeMode ? 'bg-emerald-500' : 'bg-red-500'}`}
                    onClick={toggleSafeMode}
                >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${config.safeMode ? 'left-7' : 'left-1'}`} />
                </div>
            </div>

            {/* Domain List */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                    Allowed Targets ({config.allowedDomains.length})
                </h3>

                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newDomain}
                        onChange={(e) => setNewDomain(e.target.value)}
                        placeholder="example.com or *.example.com"
                        className="flex-1 bg-slate-900 border border-white/20 rounded px-3 py-1.5 text-sm text-white focus:border-indigo-500 outline-none"
                        onKeyDown={(e) => e.key === 'Enter' && addDomain()}
                    />
                    <button
                        onClick={addDomain}
                        disabled={!newDomain}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-3 rounded flex items-center justify-center"
                    >
                        <Plus size={18} />
                    </button>
                </div>
                {error && <p className="text-xs text-red-400">{error}</p>}

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {config.allowedDomains.length === 0 && (
                        <div className="text-sm text-gray-500 italic text-center py-4 border border-dashed border-white/10 rounded">
                            No domains allowed. Add one to start scanning.
                        </div>
                    )}
                    {config.allowedDomains.map(domain => (
                        <div key={domain} className="flex items-center justify-between p-2 bg-white/5 rounded border border-white/5 group hover:border-white/10">
                            <span className="text-sm text-gray-200 font-mono">{domain}</span>
                            <button
                                onClick={() => removeDomain(domain)}
                                className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
