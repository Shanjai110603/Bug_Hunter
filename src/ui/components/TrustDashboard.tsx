import { ShieldCheck, Database, Server, Eye, FileJson, Code } from 'lucide-react';
import type { AppState } from '../../types';
import { SettingsService } from '../../services/settings';
import { useEffect, useState } from 'react';

export const TrustDashboard = ({ onBack }: { state?: AppState, onBack: () => void }) => {
    const [aiProvider, setAiProvider] = useState<string>('Unknown');

    useEffect(() => {
        SettingsService.get().then(s => setAiProvider(s.aiConfig.provider));
    }, []);

    return (
        <div className="p-4 space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 mb-4">
                <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors">
                    &larr; Back
                </button>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="text-emerald-400" /> Trust Center
                </h2>
            </div>

            {/* Privacy Promise */}
            <div className="p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
                <h3 className="text-sm font-bold text-emerald-300 mb-2">Privacy First Architecture</h3>
                <p className="text-xs text-gray-300 leading-relaxed">
                    Bug Hunter is designed to be "Local First". No data is sent to our servers.
                    Analysis happens in your browser. AI analysis is opt-in and sends data only to your chosen provider.
                </p>
            </div>

            {/* Data Access Matrix */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">What We Access</h3>

                <div className="grid gap-3">
                    <div className="p-3 bg-white/5 rounded flex items-start gap-3">
                        <Eye className="text-blue-400 mt-1 shrink-0" size={16} />
                        <div>
                            <h4 className="text-gray-200 text-sm font-bold">Current Tab Content</h4>
                            <p className="text-[10px] text-gray-400">To find DOM XSS and Secrets in source code. Only scanned when you are active.</p>
                        </div>
                    </div>

                    <div className="p-3 bg-white/5 rounded flex items-start gap-3">
                        <Server className="text-orange-400 mt-1 shrink-0" size={16} />
                        <div>
                            <h4 className="text-gray-200 text-sm font-bold">Network Traffic</h4>
                            <p className="text-[10px] text-gray-400">To detect trackers, third-party cookies, and API leaks. Intercepted locally.</p>
                        </div>
                    </div>

                    <div className="p-3 bg-white/5 rounded flex items-start gap-3">
                        <Database className="text-purple-400 mt-1 shrink-0" size={16} />
                        <div>
                            <h4 className="text-gray-200 text-sm font-bold">Local Storage</h4>
                            <p className="text-[10px] text-gray-400">To persist your findings and settings. We do not sync this to the cloud.</p>
                        </div>
                    </div>

                    <div className="p-3 bg-white/5 rounded flex flex-col gap-2">
                        <div className="flex items-start gap-3">
                            <FileJson className="text-rose-400 mt-1 shrink-0" size={16} />
                            <div>
                                <h4 className="text-gray-200 text-sm font-bold">AI Analysis Data</h4>
                                <p className="text-[10px] text-gray-400">
                                    When you click "Smart Fix", we send the specific finding snippet to: <span className="text-white font-bold">{aiProvider}</span>.
                                </p>
                            </div>
                        </div>
                        <div className="ml-7">
                            <details className="group">
                                <summary className="text-[10px] text-blue-400 cursor-pointer hover:underline list-none flex items-center gap-1">
                                    <Code size={10} /> View Data Schema (Example)
                                </summary>
                                <pre className="mt-2 text-[9px] font-mono text-gray-400 bg-black/30 p-2 rounded border border-white/5 overflow-x-auto">
                                    {`{
  "finding": {
    "title": "Reflected XSS",
    "description": "...",
    "url": "https://example.com/search?q=...",
    "snippet": "<script>alert(1)</script>"
  }
}`}
                                </pre>
                            </details>
                        </div>
                    </div>
                </div>
            </div>

            {/* Permissions Audit */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Permissions Audit</h3>
                <div className="text-[10px] space-y-2 font-mono text-gray-400">
                    <div className="flex justify-between border-b border-white/5 pb-1">
                        <span>activeTab</span>
                        <span className="text-emerald-400">Required (Scanning)</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1">
                        <span>webRequest</span>
                        <span className="text-emerald-400">Required (Traffic)</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1">
                        <span>storage</span>
                        <span className="text-emerald-400">Required (Saving)</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1">
                        <span>scripting</span>
                        <span className="text-emerald-400">Required (Injection)</span>
                    </div>
                </div>
            </div>

            <div className="mt-8 text-center">
                <a href="#" className="text-xs text-blue-400 underline opacity-50 hover:opacity-100">View Full Privacy Policy (Local)</a>
            </div>
        </div>
    );
};
