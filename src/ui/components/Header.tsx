import { Shield, Download, RefreshCw, Settings, Globe, Activity, Terminal, ArrowLeftRight, SearchCode, Binary, Hash, Wrench, ChevronDown, Trash2, FolderOpen, Key, PackageOpen, Database } from 'lucide-react';
// ExportService imported dynamically to reduce bundle size
import type { AppState } from '../../types';
import { useState } from 'react';
import type { ViewType } from '../popup/App';

interface HeaderProps {
    onRescan: () => void;
    onClear: () => void;
    onSettings: () => void;
    onRecon: () => void;
    onNetwork: () => void;
    setView: (view: ViewType) => void;
    state: AppState;
    view: ViewType;
}

export const Header = ({ onRescan, onClear, onSettings, onRecon, onNetwork, setView, state, view }: HeaderProps) => {
    const [exportOpen, setExportOpen] = useState(false);
    const [toolsOpen, setToolsOpen] = useState(false);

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

    const handleToolSelect = (toolView: ViewType) => {
        setView(toolView);
        setToolsOpen(false);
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
                <NavButton icon={<Trash2 size={14} />} onClick={onClear} title="Clear Findings" />
                <div className="w-px h-4 bg-[var(--border-base)] mx-1" />

                <NavButton icon={<Globe size={14} />} onClick={onRecon} active={view === 'recon'} title="Reconnaissance" />
                <NavButton icon={<Activity size={14} />} onClick={onNetwork} active={view === 'network'} title="Network Monitor" />

                <div className="w-px h-4 bg-[var(--border-base)] mx-1" />

                {/* Pro Tools Dropdown */}
                <div className="relative">
                    <button
                        onClick={() => setToolsOpen(!toolsOpen)}
                        className={`h-7 px-2 rounded flex items-center gap-1 transition-colors ${['repeater', 'intruder', 'decoder', 'sequencer', 'comparer', 'kalisuite', 'crawler', 'sitemap', 'payloadchest', 'dirbuster', 'shellgen', 'csrf', 'waf', 'jwt', 'graphql'].includes(view) ? 'bg-indigo-500/20 text-indigo-400' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'}`}
                        title="Pro Security Tools"
                    >
                        <Wrench size={14} />
                        <span className="text-xs font-medium">Tools</span>
                        <ChevronDown size={12} className="opacity-50" />
                    </button>

                    {toolsOpen && (
                        <>
                            <div className="fixed inset-0 z-[55]" onClick={() => setToolsOpen(false)} />
                            <div className="absolute right-0 top-9 w-48 ui-card py-1 shadow-xl z-[60] flex flex-col">
                                <span className="px-3 py-1.5 text-[9px] uppercase font-bold text-[var(--text-tertiary)] bg-transparent">Active Recon</span>
                                <DropdownItem icon={<Terminal size={12} />} label="Kali Linux Suite" onClick={() => handleToolSelect('kalisuite')} highlight={view === 'kalisuite'} />

                                <div className="h-px bg-[var(--border-base)] my-1" />
                                <span className="px-3 py-1.5 text-[9px] uppercase font-bold text-[var(--text-tertiary)] bg-transparent">HTTP Manipulation</span>
                                <DropdownItem icon={<ArrowLeftRight size={12} />} label="Repeater" onClick={() => handleToolSelect('repeater')} highlight={view === 'repeater'} />
                                <DropdownItem icon={<SearchCode size={12} />} label="Intruder (Fuzzer)" onClick={() => handleToolSelect('intruder')} highlight={view === 'intruder'} />

                                <div className="h-px bg-[var(--border-base)] my-1" />
                                <span className="px-3 py-1.5 text-[9px] uppercase font-bold text-[var(--text-tertiary)] bg-transparent">Utilities</span>
                                <DropdownItem icon={<Binary size={12} />} label="Decoder / Hash" onClick={() => handleToolSelect('decoder')} highlight={view === 'decoder'} />
                                <DropdownItem icon={<Hash size={12} />} label="Token Sequencer" onClick={() => handleToolSelect('sequencer')} highlight={view === 'sequencer'} />
                                <DropdownItem icon={<ArrowLeftRight size={12} />} label="Text Comparer" onClick={() => handleToolSelect('comparer')} highlight={view === 'comparer'} />

                                <div className="h-px bg-[var(--border-base)] my-1" />
                                <span className="px-3 py-1.5 text-[9px] uppercase font-bold text-[var(--text-tertiary)] bg-transparent">Offensive Arsenal</span>
                                <DropdownItem icon={<FolderOpen size={12} />} label="DirBuster" onClick={() => handleToolSelect('dirbuster')} highlight={view === 'dirbuster'} />
                                <DropdownItem icon={<Terminal size={12} />} label="Reverse Shell Gen" onClick={() => handleToolSelect('shellgen')} highlight={view === 'shellgen'} />
                                <DropdownItem icon={<PackageOpen size={12} />} label="CSRF PoC Creator" onClick={() => handleToolSelect('csrf')} highlight={view === 'csrf'} />
                                <DropdownItem icon={<Shield size={12} />} label="WAF Fingerprint" onClick={() => handleToolSelect('waf')} highlight={view === 'waf'} />
                                <DropdownItem icon={<Key size={12} />} label="JWT Attacker" onClick={() => handleToolSelect('jwt')} highlight={view === 'jwt'} />
                                <DropdownItem icon={<Database size={12} />} label="GraphQL Auto-Pwn" onClick={() => handleToolSelect('graphql')} highlight={view === 'graphql'} />
                            </div>
                        </>
                    )}
                </div>

                <div className="w-px h-4 bg-[var(--border-base)] mx-1" />
                <NavButton icon={<Settings size={14} />} onClick={onSettings} active={view === 'settings'} title="Settings" />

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

const NavButton = ({ icon, onClick, active, label, title }: { icon: React.ReactNode, onClick: () => void, active?: boolean, label?: string, title?: string }) => (
    <button
        onClick={onClick}
        className={`h-7 px-2 rounded flex items-center gap-2 transition-colors ${active ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'}`}
        title={title || label}
    >
        {icon}
        {label && <span className="text-xs font-medium">{label}</span>}
    </button>
);

const DropdownItem = ({ label, onClick, highlight, icon }: { label: string, onClick: () => void, highlight?: boolean, icon?: React.ReactNode }) => (
    <button
        onClick={onClick}
        className={`text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--bg-surface-hover)] flex items-center gap-2 ${highlight ? 'text-[var(--accent-primary)] font-bold bg-indigo-500/10' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
    >
        {icon && <span className={highlight ? 'text-[var(--accent-primary)]' : 'text-gray-500'}>{icon}</span>}
        {label}
    </button>
);
