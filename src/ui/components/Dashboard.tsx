import { ShieldAlert, Activity, Globe } from 'lucide-react';
import type { AppState, Finding } from '../../types';

interface DashboardProps {
    state: AppState;
    onScanActive: () => void;
}

export const Dashboard = ({ state, onScanActive }: DashboardProps) => {
    // Finding Breakdown
    const criticalCount = state.findings.filter((f: Finding) => f.severity === 'CRITICAL').length;
    const highCount = state.findings.filter((f: Finding) => f.severity === 'HIGH').length;
    const mediumCount = state.findings.filter((f: Finding) => f.severity === 'MEDIUM').length;
    const lowCount = state.findings.filter((f: Finding) => f.severity === 'LOW' || f.severity === 'INFO').length;

    const xssCount = state.findings.filter((f: Finding) => f.type === 'DOM_XSS').length;
    const apiCount = state.findings.filter((f: Finding) => f.type === 'API_EXPOSURE').length;
    const secretCount = state.findings.filter((f: Finding) => f.type === 'SECRET').length;

    const handleBatchScan = async () => {
        // Dynamic import to avoid circular dependency if needed, but Messaging is shared
        const { Messaging } = await import('../../services/messaging/protocol');
        const { MSG_BATCH_SCAN } = await import('../../types');
        Messaging.send(MSG_BATCH_SCAN);
        // UI feedback could be added here (e.g. toast)
    };

    return (
        <div className="space-y-4 mb-6">
            <div className="grid grid-cols-4 gap-3">
                {/* Risk Score Card */}
                <div className="col-span-2 ui-card p-4 flex flex-col justify-between h-[120px] bg-gradient-to-br from-slate-900 to-slate-900 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] border-white/5">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-[10px] uppercase font-bold text-[var(--text-tertiary)] tracking-wider">Risk Level</span>
                            <div className="mt-1 flex items-baseline gap-1">
                                <span className={`text-3xl font-bold ${state.riskScore.total > 50 ? 'text-red-400' : state.riskScore.total > 20 ? 'text-yellow-400' : 'text-green-400'}`}>{state.riskScore.total}</span>
                                <span className="text-sm text-[var(--text-secondary)]">/ 100</span>
                            </div>
                        </div>
                        <ShieldAlert size={20} className={state.riskScore.total > 50 ? 'text-[var(--accent-danger)]' : 'text-[var(--text-tertiary)]'} />
                    </div>

                    <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden mt-auto border border-white/5">
                        <div
                            className={`h-full transition-all duration-1000 ${state.riskScore.total > 50 ? 'bg-gradient-to-r from-red-600 to-red-400' : state.riskScore.total > 20 ? 'bg-gradient-to-r from-orange-500 to-yellow-400' : 'bg-gradient-to-r from-emerald-600 to-emerald-400'}`}
                            style={{ width: `${Math.max(state.riskScore.total, 5)}%` }}
                        />
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="col-span-2 grid grid-rows-2 gap-3">
                    <button onClick={onScanActive} className="ui-card p-3 flex items-center justify-between hover:bg-white/5 hover:border-indigo-500/30 group text-left cursor-pointer h-full transition-all active:scale-95">
                        <div>
                            <span className="block text-sm font-bold text-gray-200">Scan Active Tab</span>
                            <span className="block text-[10px] text-gray-400">Scan current page only</span>
                        </div>
                        <div className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                            <Activity size={14} />
                        </div>
                    </button>

                    <button onClick={handleBatchScan} className="ui-card p-3 flex items-center justify-between hover:bg-white/5 hover:border-emerald-500/30 group text-left cursor-pointer h-full transition-all active:scale-95">
                        <div>
                            <span className="block text-sm font-bold text-gray-200">Scan All Tabs</span>
                            <span className="block text-[10px] text-gray-400">Deep scan all open pages</span>
                        </div>
                        <div className="p-1.5 rounded bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                            <Globe size={14} />
                        </div>
                    </button>
                </div>
            </div>

            {/* Visual Analytics Row */}
            {state.findings.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                    {/* Severity Chart */}
                    <div className="ui-card p-4 flex gap-4 items-center pl-6">
                        <div className="relative w-16 h-16 flex shrink-0">
                            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                                {/* Base Circle */}
                                <path className="text-black/30" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                
                                {/* LOW */}
                                <path className="text-gray-400" strokeDasharray={`${((lowCount + mediumCount + highCount + criticalCount) / state.findings.length * 100) || 0}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                {/* MEDIUM */}
                                <path className="text-yellow-500" strokeDasharray={`${((mediumCount + highCount + criticalCount) / state.findings.length * 100) || 0}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                {/* HIGH */}
                                <path className="text-orange-500" strokeDasharray={`${((highCount + criticalCount) / state.findings.length * 100) || 0}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                {/* CRITICAL */}
                                <path className="text-red-500" strokeDasharray={`${((criticalCount) / state.findings.length * 100) || 0}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center flex-col">
                                <span className="text-xs font-bold text-gray-200 leading-none">{state.findings.length}</span>
                            </div>
                        </div>
                        <div className="flex-1 flex flex-col gap-1 justify-center">
                            <div className="flex justify-between text-[10px] items-center">
                                <span className="flex items-center gap-1 text-gray-300"><span className="w-2 h-2 rounded-full bg-red-500" /> Critical</span>
                                <span className="font-bold text-gray-300">{criticalCount}</span>
                            </div>
                            <div className="flex justify-between text-[10px] items-center">
                                <span className="flex items-center gap-1 text-gray-300"><span className="w-2 h-2 rounded-full bg-orange-500" /> High</span>
                                <span className="font-bold text-gray-300">{highCount}</span>
                            </div>
                            <div className="flex justify-between text-[10px] items-center">
                                <span className="flex items-center gap-1 text-gray-300"><span className="w-2 h-2 rounded-full bg-yellow-500" /> Medium</span>
                                <span className="font-bold text-gray-300">{mediumCount}</span>
                            </div>
                        </div>
                    </div>

                    {/* Class Chart */}
                    <div className="ui-card p-4 flex flex-col justify-center">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Vulnerability Types</span>
                        <div className="space-y-1.5">
                            <div className="w-full">
                                <div className="flex justify-between text-[9px] text-gray-400 mb-0.5">
                                    <span>Injection / XSS</span>
                                    <span>{xssCount}</span>
                                </div>
                                <div className="w-full bg-black/40 h-1 rounded-full"><div className="h-full bg-blue-500 rounded-full" style={{ width: `${(xssCount / Math.max(state.findings.length, 1)) * 100}%` }} /></div>
                            </div>
                            <div className="w-full">
                                <div className="flex justify-between text-[9px] text-gray-400 mb-0.5">
                                    <span>Config / API</span>
                                    <span>{apiCount}</span>
                                </div>
                                <div className="w-full bg-black/40 h-1 rounded-full"><div className="h-full bg-purple-500 rounded-full" style={{ width: `${(apiCount / Math.max(state.findings.length, 1)) * 100}%` }} /></div>
                            </div>
                            <div className="w-full">
                                <div className="flex justify-between text-[9px] text-gray-400 mb-0.5">
                                    <span>Secrets / Keys</span>
                                    <span>{secretCount}</span>
                                </div>
                                <div className="w-full bg-black/40 h-1 rounded-full"><div className="h-full bg-pink-500 rounded-full" style={{ width: `${(secretCount / Math.max(state.findings.length, 1)) * 100}%` }} /></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
