import { Shield, Download, RefreshCw, Settings, Globe, Activity } from 'lucide-react';
// ExportService imported dynamically to reduce bundle size
import type { AppState } from '../../types';
import { useState } from 'react';

interface HeaderProps {
    onRescan: () => void;
    onSettings: () => void;
    onRecon: () => void;
    onNetwork: () => void;
    state: AppState;
    view: 'dashboard' | 'settings' | 'recon' | 'network' | 'trust';
}

export const Header = ({ onRescan, onSettings, onRecon, onNetwork, state, view }: HeaderProps) => {
    const [exportOpen, setExportOpen] = useState(false);

    const handleExport = async (format: 'PDF' | 'JSON' | 'CSV' | 'SARIF' | 'Markdown') => {
        const { ReportService } = await import('../../reporting/ReportService');
        const { ExportService } = await import('../../reporting/exporters');

        switch (format) {
            case 'PDF':
                ReportService.generatePDF(state);
                break;
            case 'SARIF':
                ReportService.generateSARIF(state);
                break;
            case 'Markdown':
                ReportService.generateMarkdown(state);
                break;
            case 'JSON':
                ReportService.generateJSON(state);
                break;
            case 'CSV':
                ExportService.download(state.findings, 'CSV');
                break;
        }
        setExportOpen(false);
    };

    return (
        <header className="h-[52px] px-4 flex items-center justify-between border-b border-[var(--border-base)] bg-[var(--bg-surface)] sticky top-0 z-50">
            <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-md transition-colors ${state.isScanning ? 'bg-red-500/10 text-red-500' : 'bg-white/5 text-white'}`}>
                    <Shield size={16} />
                </div>
                <div className="flex flex-col">
                    <h1 className="font-semibold text-[13px] leading-tight text-[var(--text-primary)]">
                        Bug Hunter
                    </h1>
                    <span className="text-[10px] text-[var(--text-secondary)]">
                        {state.isScanning ? 'Scanning active...' : 'Pro Suite'}
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-1">
                <NavButton icon={<RefreshCw size={14} />} onClick={onRescan} label="Rescan" />
                <div className="w-px h-4 bg-[var(--border-base)] mx-1" />

                <NavButton icon={<Globe size={14} />} onClick={onRecon} active={view === 'recon'} />
                <NavButton icon={<Activity size={14} />} onClick={onNetwork} active={view === 'network'} />
                <NavButton icon={<Settings size={14} />} onClick={onSettings} active={view === 'settings'} />

                <div className="w-px h-4 bg-[var(--border-base)] mx-1" />
                <NavButton icon={<Download size={14} />} onClick={() => setExportOpen(!exportOpen)} />
            </div>

            {/* Export Dropdown (Minimal) */}
            {exportOpen && (
                <>
                    <div className="fixed inset-0 z-[55]" onClick={() => setExportOpen(false)} />
                    <div className="absolute right-4 top-12 w-48 ui-card py-1 shadow-xl z-[60] flex flex-col">
                        <span className="px-3 py-1.5 text-[10px] uppercase font-bold text-[var(--text-tertiary)] bg-transparent">Download Report</span>
                        <DropdownItem label="JSON Data" onClick={() => handleExport('JSON')} />
                        <DropdownItem label="CSV Table" onClick={() => handleExport('CSV')} />
                        <DropdownItem label="SARIF (GitHub)" onClick={() => handleExport('SARIF')} />
                        <DropdownItem label="Markdown" onClick={() => handleExport('Markdown')} />
                        <div className="h-px bg-[var(--border-base)] my-1" />
                        <DropdownItem label="PDF Document" onClick={() => handleExport('PDF')} highlight />
                    </div>
                </>
            )}
        </header>
    );
};

const NavButton = ({ icon, onClick, active, label }: { icon: React.ReactNode, onClick: () => void, active?: boolean, label?: string }) => (
    <button
        onClick={onClick}
        className={`h-7 px-2 rounded flex items-center gap-2 transition-colors ${active ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'}`}
        title={label}
    >
        {icon}
        {label && <span className="text-xs font-medium">{label}</span>}
    </button>
);

const DropdownItem = ({ label, onClick, highlight }: { label: string, onClick: () => void, highlight?: boolean }) => (
    <button
        onClick={onClick}
        className={`text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--bg-surface-hover)] ${highlight ? 'text-[var(--accent-primary)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
    >
        {label}
    </button>
);
