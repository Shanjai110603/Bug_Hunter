import type { AppState } from '../../types';
import { ShieldAlert, Zap, Globe, Lock } from 'lucide-react';

interface DashboardProps {
    state: AppState;
}

export const Dashboard = ({ state }: DashboardProps) => {
    const xssCount = state.findings.filter(f => f.type === 'DOM_XSS').length;
    const apiCount = state.findings.filter(f => f.type === 'API_EXPOSURE').length;
    const secretCount = state.findings.filter(f => f.type === 'SECRET').length;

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
                <div className="col-span-2 ui-card p-4 flex flex-col justify-between h-[140px]">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-[10px] uppercase font-bold text-[var(--text-tertiary)] tracking-wider">Risk Level</span>
                            <div className="mt-1 flex items-baseline gap-1">
                                <span className="text-3xl font-semibold text-[var(--text-primary)]">{state.riskScore.total}</span>
                                <span className="text-sm text-[var(--text-secondary)]">/ 100</span>
                            </div>
                        </div>
                        <ShieldAlert size={20} className={state.riskScore.total > 50 ? 'text-[var(--accent-danger)]' : 'text-[var(--text-tertiary)]'} />
                    </div>

                    <div className="w-full bg-[var(--bg-surface-active)] h-1 rounded-full overflow-hidden mt-auto">
                        <div
                            className="h-full bg-[var(--text-primary)] transition-all duration-500"
                            style={{ width: `${state.riskScore.total}%` }}
                        />
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="col-span-2 grid grid-rows-2 gap-3">
                    <button onClick={handleBatchScan} className="ui-card p-3 flex items-center justify-between hover:border-[var(--text-secondary)] group text-left cursor-pointer h-full">
                        <div>
                            <span className="block text-sm font-medium text-[var(--text-primary)]">Run Full Scan</span>
                            <span className="block text-[10px] text-[var(--text-tertiary)]">All active tabs</span>
                        </div>
                        <Globe size={16} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors" />
                    </button>

                    <div className="ui-card p-3 flex items-center justify-between h-full">
                        <div>
                            <span className="block text-sm font-medium text-[var(--text-primary)]">Auto-Scan</span>
                            <span className="block text-[10px] text-[var(--text-tertiary)]">Enabled on load</span>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-[var(--accent-success)] shadow-[0_0_8px_var(--accent-success)]"></div>
                    </div>
                </div>
            </div>

            {/* Findings Summary */}
            <div className="ui-card p-0 overflow-hidden divide-y divide-[var(--border-base)]">
                <StatRow
                    label="DOM XSS Vulnerabilities"
                    count={xssCount}
                    icon={<Zap size={14} />}
                    danger={xssCount > 0}
                />
                <StatRow
                    label="Exposed API Endpoints"
                    count={apiCount}
                    icon={<Globe size={14} />}
                />
                <StatRow
                    label="Secret Tokens & Keys"
                    count={secretCount}
                    icon={<Lock size={14} />}
                    danger={secretCount > 0}
                />
            </div>
        </div>
    );
};

const StatRow = ({ label, count, icon, danger }: { label: string, count: number, icon: React.ReactNode, danger?: boolean }) => (
    <div className="flex items-center justify-between p-3 hover:bg-[var(--bg-surface-hover)] transition-colors group">
        <div className="flex items-center gap-3">
            <div className={`text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)] transition-colors`}>
                {icon}
            </div>
            <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors font-medium">
                {label}
            </span>
        </div>

        {count > 0 ? (
            <div className={`px-2 py-0.5 rounded text-[10px] font-bold ${danger ? 'bg-red-500/10 text-red-500' : 'bg-[var(--bg-surface-active)] text-[var(--text-primary)]'}`}>
                {count} ISSUES
            </div>
        ) : (
            <span className="text-[var(--text-tertiary)] text-xs">Safe</span>
        )}
    </div>
);
