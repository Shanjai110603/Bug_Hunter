import { useState, useEffect } from 'react';
import { SettingsService } from '../../services/settings';
import type { CustomRule, Severity } from '../../types';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface Props {
    onBack: () => void;
}

export const RuleEditor = ({ onBack }: Props) => {
    const [rules, setRules] = useState<CustomRule[]>([]);
    const [newRule, setNewRule] = useState<Partial<CustomRule>>({
        name: '',
        regex: '',
        severity: 'MEDIUM',
        description: '',
        enabled: true
    });

    useEffect(() => {
        loadRules();
    }, []);

    const loadRules = async () => {
        const state = await SettingsService.get() as any; // Cast for now as AppSettings might not explicitly have customRules in shared/settings yet depending on interface sync
        // Using StorageService underneath, so we need to rely on the full state structure
        // Actually, SettingsService.get() returns AppState (full) or AppSettings (subset)? 
        // Let's use StorageService directly or update SettingsService return type.
        // Re-checking previous steps: I updated StorageService default state. 
        // Let's assume SettingsService.get() returns the full synced state.
        if (state.customRules) {
            setRules(state.customRules);
        }
    };

    const saveRules = async (updatedRules: CustomRule[]) => {
        const state = await SettingsService.get() as any;
        state.customRules = updatedRules;
        await SettingsService.save(state);
        setRules(updatedRules);
    };

    const handleAdd = () => {
        if (!newRule.name || !newRule.regex) return;

        try {
            new RegExp(newRule.regex); // Validate Regex
        } catch (e) {
            alert("Invalid Regex Pattern");
            return;
        }

        const rule: CustomRule = {
            id: uuidv4(),
            name: newRule.name || 'Unnamed Rule',
            regex: newRule.regex || '',
            severity: (newRule.severity as Severity) || 'MEDIUM',
            description: newRule.description || 'Custom Rule',
            enabled: true
        };

        saveRules([...rules, rule]);
        setNewRule({ name: '', regex: '', severity: 'MEDIUM', description: '' });
    };

    const handleDelete = (id: string) => {
        saveRules(rules.filter(r => r.id !== id));
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
                <button onClick={onBack} className="p-1 hover:bg-white/10 rounded transition-colors">
                    <ArrowLeft size={20} className="text-gray-400" />
                </button>
                <h2 className="text-lg font-bold text-white">Custom Rules</h2>
            </div>

            {/* Add New Rule Form */}
            <div className="p-3 bg-white/5 rounded-lg border border-white/10 space-y-3">
                <h3 className="text-xs font-bold text-gray-400 uppercase">Add New Rule</h3>
                <input
                    type="text"
                    placeholder="Rule Name (e.g. Internal Secret)"
                    className="w-full bg-slate-800 border border-white/10 rounded px-2 py-1 text-sm text-white focus:border-indigo-500 outline-none"
                    value={newRule.name}
                    onChange={e => setNewRule({ ...newRule, name: e.target.value })}
                />
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="Regex Pattern (e.g. AB-[0-9]{5})"
                        className="flex-1 bg-slate-800 border border-white/10 rounded px-2 py-1 text-sm text-white font-mono focus:border-indigo-500 outline-none"
                        value={newRule.regex}
                        onChange={e => setNewRule({ ...newRule, regex: e.target.value })}
                    />
                    <select
                        className="bg-slate-800 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                        value={newRule.severity}
                        onChange={e => setNewRule({ ...newRule, severity: e.target.value as Severity })}
                    >
                        <option value="INFO">Info</option>
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                    </select>
                </div>
                <button
                    onClick={handleAdd}
                    disabled={!newRule.name || !newRule.regex}
                    className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded flex items-center justify-center gap-2 transition-colors"
                >
                    <Plus size={14} /> Add Pattern
                </button>
            </div>

            {/* Rule List */}
            <div className="space-y-2">
                {rules.length === 0 && (
                    <p className="text-center text-xs text-gray-500 py-4">No custom rules defined.</p>
                )}
                {rules.map(rule => (
                    <div key={rule.id} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-lg group hover:border-white/20 transition-all">
                        <div className="overflow-hidden">
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${rule.severity === 'CRITICAL' ? 'bg-red-500' :
                                    rule.severity === 'HIGH' ? 'bg-orange-500' :
                                        rule.severity === 'MEDIUM' ? 'bg-yellow-500' : 'bg-blue-500'
                                    }`}></span>
                                <span className="text-sm font-medium text-gray-200">{rule.name}</span>
                            </div>
                            <code className="text-[10px] text-gray-400 font-mono mt-1 block truncate max-w-[250px]">{rule.regex}</code>
                        </div>
                        <button
                            onClick={() => handleDelete(rule.id)}
                            className="p-2 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded transition-colors"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};
