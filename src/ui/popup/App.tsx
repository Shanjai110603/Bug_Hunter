import { useEffect, useState } from 'react';
import { StorageService } from '../../services/storage';
import { SettingsService } from '../../services/settings'; // Import SettingsService
import { MSG_RESCAN } from '../../types';
import type { AppState } from '../../types';
import { Header } from '../components/Header';
import { Dashboard } from '../components/Dashboard';
import { FindingList } from '../components/FindingList';
import { Settings } from '../components/Settings';
import { Timeline } from '../components/Timeline';
import { Recon } from '../components/Recon';
import { NetworkTab } from '../components/NetworkTab';
import { TrustDashboard } from '../components/TrustDashboard';

export default function App() {
    const [state, setState] = useState<AppState | null>(null);
    const [userMode, setUserMode] = useState<'BEGINNER' | 'PRO'>('BEGINNER'); // Add userMode state
    const [activeTab, setActiveTab] = useState<'FINDINGS' | 'TIMELINE'>('FINDINGS'); // Add userMode state
    const [view, setView] = useState<'dashboard' | 'settings' | 'recon' | 'network' | 'trust'>('dashboard');

    useEffect(() => {
        loadState();
        // Poll for updates (could be replaced by messaging event listener for efficiency)
        const interval = setInterval(loadState, 1000);
        return () => clearInterval(interval);
    }, []);

    const loadState = async () => {
        const s = await StorageService.getState();
        const settings = await SettingsService.get(); // Load settings
        setState(s);
        setUserMode(settings.userMode); // Update userMode
    };

    const handleClear = async () => {
        await StorageService.clearFindings();
        loadState();
    };

    const handleRescan = () => {
        // Send message to active tab to Rescan
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.id) {
                // Check if we can message the tab
                if (tabs[0].url?.startsWith('chrome://') || tabs[0].url?.startsWith('edge://')) {
                    alert("Security Restriction: Extensions cannot scan browser internal pages (chrome://).\n\nPlease navigate to a website (e.g., example.com) to use Bug Hunter.");
                    return;
                }

                try {
                    chrome.tabs.sendMessage(tabs[0].id, { type: MSG_RESCAN }).catch(err => {
                        // Suppress "Receiving end does not exist" if script isn't ready
                        console.log("Bug Hunter: Content script not ready yet.", err);
                        alert("Scanner not ready. Please refresh the page and try again.");
                    });
                } catch (e) {
                    // Ignore immediate errors
                }
            }
        });
        handleClear();
    };

    if (!state) return <div className="min-h-[600px] bg-slate-900 flex items-center justify-center text-white">Initialize...</div>;

    return (
        <div className="w-full h-full bg-[var(--bg-root)] text-[var(--text-primary)] font-sans flex flex-col">
            <Header
                onRescan={handleRescan}
                onSettings={() => setView('settings')}
                onRecon={() => setView('recon')}
                onNetwork={() => setView('network')}
                state={state}
                view={view}
            />

            <main className="flex-1 p-4 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                {view === 'dashboard' ? (
                    <>
                        {/* Sub-navigation for Dashboard */}
                        <div className="flex gap-4 mb-4 border-b border-[var(--border-base)] pb-2">
                            <button
                                onClick={() => setActiveTab('FINDINGS')}
                                className={`text-sm font-medium pb-1 transition-colors relative ${activeTab === 'FINDINGS' ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                            >
                                Findings ({state.findings.length})
                                {activeTab === 'FINDINGS' && <div className="absolute bottom-[-9px] left-0 right-0 h-[2px] bg-[var(--text-primary)]"></div>}
                            </button>
                            <button
                                onClick={() => setActiveTab('TIMELINE')}
                                className={`text-sm font-medium pb-1 transition-colors relative ${activeTab === 'TIMELINE' ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                            >
                                Timeline
                                {activeTab === 'TIMELINE' && <div className="absolute bottom-[-9px] left-0 right-0 h-[2px] bg-[var(--text-primary)]"></div>}
                            </button>
                        </div>

                        {activeTab === 'FINDINGS' && (
                            <>
                                <Dashboard state={state} />
                                <div className="flex items-center justify-between mb-3 mt-6">
                                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">Recent Findings</h2>
                                    <span className="badge badge-neutral">{state.findings.length} Total</span>
                                </div>
                                {state.findings.length === 0 ? (
                                    <div className="text-center py-12 border border-dashed border-[var(--border-base)] rounded-lg bg-[var(--bg-surface)]">
                                        <p className="text-sm text-[var(--text-secondary)] font-medium">No findings detected yet</p>
                                        <p className="text-xs text-[var(--text-tertiary)] mt-1">Visit a website to start scanning automatically</p>
                                        <button
                                            onClick={handleRescan}
                                            className="btn btn-primary mt-4"
                                        >
                                            Force Rescan
                                        </button>
                                    </div>
                                ) : (
                                    <FindingList findings={state.findings} userMode={userMode} />
                                )}
                            </>
                        )}

                        {activeTab === 'TIMELINE' && (
                            <Timeline events={state.events || []} />
                        )}
                    </>
                ) : view === 'settings' ? (
                    <Settings onBack={() => setView('dashboard')} />
                ) : view === 'recon' ? (
                    <Recon />
                ) : view === 'network' ? (
                    <NetworkTab />
                ) : (
                    <TrustDashboard state={state} onBack={() => setView('dashboard')} />
                )}
            </main>
        </div>
    );
}
