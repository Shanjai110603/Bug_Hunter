import { useState } from 'react';
import type { Finding } from '../../types';
import { ChevronDown, ChevronUp, AlertTriangle, Shield, Code, ExternalLink, Terminal, Sparkles, BrainCircuit, CheckCircle2, XCircle, Check, X } from 'lucide-react';
import clsx from 'clsx';
import { StorageService } from '../../services/storage';

export const FindingCard = ({ finding }: { finding: Finding, userMode: 'BEGINNER' | 'PRO' }) => {
    const [expanded, setExpanded] = useState(false);
    const [activeTab, setActiveTab] = useState<'details' | 'remediation' | 'poc' | 'ai'>('details');
    const [integrations, setIntegrations] = useState<{ webhook?: string; jira?: string } | null>(null);
    const [aiResponse, setAiResponse] = useState<{
        explanation: string;
        fix: string;
        risk_analysis: string;
        false_positive_check: string;
        root_cause?: string;
        privacy_impact?: string;
        verification_steps?: string;
    } | null>(null);
    const [loadingAi, setLoadingAi] = useState(false);

    const loadIntegrations = async () => {
        if (integrations) return;
        // Dynamic import to avoid circular dep if any
        const { SettingsService } = await import('../../services/settings');
        const settings = await SettingsService.get();
        setIntegrations({
            webhook: settings.integrations?.webhookUrl,
            jira: settings.integrations?.jiraBaseUrl
        });
    };

    const handleWebhook = async () => {
        if (!integrations?.webhook) return;
        const { IntegrationService } = await import('../../services/messaging/IntegrationService');
        // Simple slack payload
        const payload = { text: `🚨 *Bug Hunter Finding*\n*${finding.title}*\n${finding.description}\nSeverity: ${finding.severity}\nURL: ${finding.url}` };
        const success = await IntegrationService.sendWebhook(integrations.webhook, payload);
        alert(success ? "Sent to Webhook!" : "Failed to send.");
    };

    const handleJira = () => {
        if (!integrations?.jira) return;
        // Create Jira link
        const summary = encodeURIComponent(`[Security] ${finding.title}`);
        const description = encodeURIComponent(`*Description*: ${finding.description}\n*URL*: ${finding.url}\n*Severity*: ${finding.severity}`);
        const url = `${integrations.jira}CreateIssueDetails!init.jspa?summary=${summary}&description=${description}&priority=High`;
        // Note: Jira URL schemes vary wildly (CreateIssueDetails vs secure/CreateIssue). 
        // We'll use a generic "base + create" or just open the base if simple.
        // Let's assume the user provided a full "create" URL or just base. 
        // For MVP, just append params if it looks like a base, or just open base?
        // Better: Just open the URL with the summary in query param if standard.
        // Only standardized way is hard. Let's just copy to clipboard or open Base.
        window.open(url, '_blank');
    };

    const handleAiRemediate = async () => {
        setActiveTab('ai');
        if (aiResponse) return; // Already loaded

        setLoadingAi(true);
        try {
            const { AIService } = await import('../../ai/analyzers/AIService');
            const result = await AIService.analyze(finding);
            setAiResponse(result);
        } catch (e: any) {
            setAiResponse({
                explanation: `Error: ${e.message}`,
                fix: '// Please check your API Key in Settings',
                risk_analysis: 'Error',
                false_positive_check: 'Error'
            });
        } finally {
            setLoadingAi(false);
        }
    };

    const onExpand = () => {
        setExpanded(!expanded);
        if (!expanded) loadIntegrations();
    };

    const handleValidation = async (status: 'VALIDATED' | 'REJECTED') => {
        const updatedFinding = { ...finding, validationState: status };
        await StorageService.updateFinding(updatedFinding);
    };

    const severityColors = {
        CRITICAL: 'border-l-rose-600 bg-rose-500/10',
        HIGH: 'border-l-orange-500 bg-orange-500/10',
        MEDIUM: 'border-l-amber-500 bg-amber-500/10',
        LOW: 'border-l-blue-400 bg-blue-500/10',
        INFO: 'border-l-gray-400 bg-gray-500/10'
    };

    const colorClass = finding.validationState === 'REJECTED'
        ? 'border-l-gray-600 opacity-60'
        : (severityColors[finding.severity as keyof typeof severityColors] || severityColors.INFO);

    return (
        <div className={`mb-3 rounded-lg border-l-4 ui-card ${colorClass} transition-all duration-200 group relative overflow-hidden`}>
            {/* Header / Summary View */}
            <div
                className="p-4 cursor-pointer flex justify-between items-start relative z-10 hover:bg-[var(--bg-surface-hover)] transition-colors"
                onClick={onExpand}
            >
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className={clsx("font-bold text-sm", finding.validationState === 'REJECTED' ? "text-gray-400 line-through" : "text-gray-100")}>
                            {finding.title}
                        </h3>
                        {finding.type === 'VULN_LIB' && <span className="bg-red-500/20 text-red-300 text-[10px] px-1.5 py-0.5 rounded border border-red-500/30">CVE</span>}
                        {finding.validationState === 'VALIDATED' && (
                            <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-1.5 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1">
                                <CheckCircle2 size={10} /> Validated
                            </span>
                        )}
                        {finding.validationState === 'REJECTED' && (
                            <span className="bg-gray-500/20 text-gray-400 text-[10px] px-1.5 py-0.5 rounded border border-gray-500/30 flex items-center gap-1">
                                <XCircle size={10} /> Rejected
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-gray-400 line-clamp-1">{finding.description}</p>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-gray-500">{new Date(finding.timestamp).toLocaleTimeString()}</span>
                    {expanded ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
                </div>
            </div>

            {/* Expanded Content */}
            {expanded && (
                <div className="border-t border-white/5 bg-black/20 p-4">
                    {/* Tabs */}
                    <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2">
                        <div className="flex gap-4">
                            <button
                                onClick={() => setActiveTab('details')}
                                className={clsx("text-xs font-semibold flex items-center gap-1.5 pb-1 transition-colors", activeTab === 'details' ? "text-blue-400 border-b-2 border-blue-400" : "text-gray-500 hover:text-gray-300")}
                            >
                                <AlertTriangle size={14} /> Details
                            </button>
                            {finding.remediation && (
                                <button
                                    onClick={() => setActiveTab('remediation')}
                                    className={clsx("text-xs font-semibold flex items-center gap-1.5 pb-1 transition-colors", activeTab === 'remediation' ? "text-emerald-400 border-b-2 border-emerald-400" : "text-gray-500 hover:text-gray-300")}
                                >
                                    <Shield size={14} /> Remediation
                                </button>
                            )}
                            {finding.poc && (
                                <button
                                    onClick={() => setActiveTab('poc')}
                                    className={clsx("text-xs font-semibold flex items-center gap-1.5 pb-1 transition-colors", activeTab === 'poc' ? "text-rose-400 border-b-2 border-rose-400" : "text-gray-500 hover:text-gray-300")}
                                >
                                    <Terminal size={14} /> PoC
                                </button>
                            )}
                            <button
                                onClick={() => { setActiveTab('ai'); handleAiRemediate(); }}
                                className={clsx("text-xs font-semibold flex items-center gap-1.5 pb-1 transition-colors", activeTab === 'ai' ? "text-purple-400 border-b-2 border-purple-400" : "text-gray-500 hover:text-gray-300")}
                            >
                                <Sparkles size={14} /> Smart Fix
                            </button>
                        </div>

                        {/* Validation Controls */}
                        <div className="flex items-center gap-2">
                            {finding.validationState !== 'VALIDATED' && (
                                <button
                                    onClick={() => handleValidation('VALIDATED')}
                                    className="p-1 hover:bg-emerald-500/20 text-emerald-500/50 hover:text-emerald-400 rounded transition-colors"
                                    title="Mark as Validated"
                                >
                                    <Check size={16} />
                                </button>
                            )}
                            {finding.validationState !== 'REJECTED' && (
                                <button
                                    onClick={() => handleValidation('REJECTED')}
                                    className="p-1 hover:bg-red-500/20 text-red-500/50 hover:text-red-400 rounded transition-colors"
                                    title="Reject as False Positive"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="animate-in fade-in duration-200">
                        {activeTab === 'ai' && (
                            <div className="space-y-3">
                                {loadingAi ? (
                                    <div className="flex items-center gap-2 text-xs text-purple-300 animate-pulse">
                                        <Sparkles size={14} /> Analyzing vulnerability with AI...
                                    </div>
                                ) : aiResponse ? (
                                    <>
                                        <>
                                            <div className="space-y-3">
                                                {/* Validation Status */}
                                                <div className={clsx("p-2 rounded border text-xs font-semibold flex items-center gap-2",
                                                    aiResponse.false_positive_check.toLowerCase().includes('yes') ? "bg-red-500/10 border-red-500/30 text-red-300" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                                )}>
                                                    {aiResponse.false_positive_check.toLowerCase().includes('yes') ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                                                    FP Check: {aiResponse.false_positive_check}
                                                </div>

                                                {/* Risk Analysis */}
                                                <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded">
                                                    <h4 className="text-[10px] uppercase font-bold text-blue-400 mb-1">Risk Analysis</h4>
                                                    <p className="text-xs text-gray-300 leading-relaxed">{aiResponse.risk_analysis}</p>
                                                </div>

                                                {aiResponse.root_cause && (
                                                    <div className="p-3 bg-orange-500/5 border border-orange-500/20 rounded">
                                                        <h4 className="text-[10px] uppercase font-bold text-orange-400 mb-1">Root Cause</h4>
                                                        <p className="text-xs text-gray-300 leading-relaxed">{aiResponse.root_cause}</p>
                                                    </div>
                                                )}

                                                {aiResponse.privacy_impact && (
                                                    <div className="p-3 bg-indigo-500/5 border border-indigo-500/20 rounded">
                                                        <h4 className="text-[10px] uppercase font-bold text-indigo-400 mb-1">Privacy Impact</h4>
                                                        <p className="text-xs text-gray-300 leading-relaxed">{aiResponse.privacy_impact}</p>
                                                    </div>
                                                )}

                                                {aiResponse.verification_steps && (
                                                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded">
                                                        <h4 className="text-[10px] uppercase font-bold text-emerald-400 mb-1">Verification Steps</h4>
                                                        <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">{aiResponse.verification_steps}</p>
                                                    </div>
                                                )}

                                                {/* Explanation */}
                                                <div className="bg-purple-500/10 border border-purple-500/30 rounded p-3">
                                                    <h4 className="text-xs font-bold text-purple-300 mb-2 flex items-center gap-1">
                                                        <BrainCircuit size={14} /> AI Explanation
                                                    </h4>
                                                    <p className="text-xs text-gray-300 leading-relaxed mb-3">{aiResponse.explanation}</p>

                                                    <div className="relative group/code">
                                                        <div className="absolute top-2 right-2 opacity-50 text-[10px] text-gray-500">Proposed Fix</div>
                                                        <pre className="bg-black/50 border border-purple-500/20 text-purple-200 p-2.5 rounded text-[10px] font-mono overflow-x-auto">
                                                            <code>{aiResponse.fix}</code>
                                                        </pre>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-[10px] text-gray-500 italic text-center">
                                                Generated by AI. Verify before implementing.
                                            </div>
                                        </>
                                    </>
                                ) : null}
                            </div>
                        )}

                        {activeTab === 'details' && (
                            <>
                                <p className="text-xs text-gray-300 mb-3 leading-relaxed">{finding.description}</p>
                                <div className="text-[10px] font-mono text-gray-500 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                                    {finding.url}
                                </div>
                                {finding.codeSnippet && (
                                    <div className="mt-2 relative group/code">
                                        <div className="absolute top-2 right-2 opacity-0 group-hover/code:opacity-100 transition-opacity">
                                            <Code size={12} className="text-gray-500" />
                                        </div>
                                        <pre className="bg-black/50 border border-white/10 text-emerald-400 p-2.5 rounded text-[10px] font-mono overflow-x-auto selection:bg-emerald-900 scrollbar-thin scrollbar-thumb-white/10">
                                            <code>{finding.codeSnippet}</code>
                                        </pre>
                                    </div>
                                )}
                                {finding.references && finding.references.length > 0 && (
                                    <div className="mt-4 pt-2 border-t border-white/5">
                                        <h4 className="text-[10px] uppercase text-gray-500 font-bold mb-2">References</h4>
                                        <ul className="space-y-1">
                                            {finding.references.map((ref, i) => (
                                                <li key={i}>
                                                    <a href={ref} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:underline flex items-center gap-1">
                                                        <ExternalLink size={10} /> {ref}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {(integrations?.webhook || integrations?.jira) && (
                                    <div className="mt-4 flex gap-2">
                                        {integrations.webhook && (
                                            <button onClick={handleWebhook} className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 rounded text-[10px] text-white flex items-center gap-1 transition-colors">
                                                <ExternalLink size={10} /> Send to Webhook
                                            </button>
                                        )}
                                        {integrations.jira && (
                                            <button onClick={handleJira} className="px-2 py-1 bg-blue-600 hover:bg-blue-500 rounded text-[10px] text-white flex items-center gap-1 transition-colors">
                                                <AlertTriangle size={10} /> Open Jira
                                            </button>
                                        )}
                                    </div>
                                )}
                            </>
                        )}

                        {activeTab === 'remediation' && (
                            <div className="prose prose-invert max-w-none">
                                <p className="text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">
                                    {finding.remediation}
                                </p>
                            </div>
                        )}

                        {activeTab === 'poc' && (
                            <div className="bg-rose-500/5 border border-rose-500/20 rounded p-3">
                                <h4 className="text-xs font-bold text-rose-300 mb-2 flex items-center gap-1">
                                    <Terminal size={12} /> Proof of Concept
                                </h4>
                                <pre className="text-[10px] font-mono text-rose-200 whitespace-pre-wrap bg-black/40 p-2 rounded border border-rose-500/10">
                                    {finding.poc}
                                </pre>
                                <div className="mt-2 text-[10px] text-gray-500 italic">
                                    ⚠️ Warning: Only use this payload on systems you have permission to test.
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
