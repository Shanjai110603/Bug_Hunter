import { useState, useEffect } from 'react';
import { Shield, Play, Activity, Server, AlertTriangle } from 'lucide-react';

interface WafResult {
    detected: boolean;
    name?: string;
    description?: string;
    headersMatches?: string[];
    bodyMatches?: string[];
}

// Very basic fingerprint signatures for common WAFs
const WAF_SIGNATURES = [
    { name: 'Cloudflare', headers: ['cf-ray', 'cloudflare'], body: ['Cloudflare Ray ID', 'Attention Required! | Cloudflare'] },
    { name: 'AWS WAF', headers: ['x-amzn-errortype', 'x-amzn-requestid'], body: ['403 ERROR', 'The request could not be satisfied.'] },
    { name: 'Akamai', headers: ['x-akamai-request-id', 'akamai-ghost'], body: ['Access Denied', 'Reference #'] },
    { name: 'Imperva / Incapsula', headers: ['incap_ses', 'visid_incap'], body: ['Request Unsuccessful. Incapsula incident ID'] },
    { name: 'F5 BIG-IP', headers: ['bigipserver', 'ts01'], body: ['The requested URL was rejected. Please consult with your administrator.'] },
    { name: 'Sucuri', headers: ['x-sucuri-id', 'x-sucuri-cache'], body: ['Access Denied - Sucuri Website Firewall'] },
    { name: 'Generic Error/WAF', headers: [], body: ['403 Forbidden', 'Access Denied', 'Not Acceptable'] }
];

export const WafDetector = () => {
    const [targetUrl, setTargetUrl] = useState('');
    const [running, setRunning] = useState(false);
    const [log, setLog] = useState<string>('');
    const [result, setResult] = useState<WafResult | null>(null);

    useEffect(() => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.url && !tabs[0].url.startsWith('chrome://')) {
                try {
                    const u = new URL(tabs[0].url);
                    setTargetUrl(`${u.protocol}//${u.host}`);
                } catch { }
            }
        });
    }, []);

    const addLog = (msg: string) => setLog(prev => prev + msg + '\n');

    const runDetector = async () => {
        if (!targetUrl) return;
        setRunning(true);
        setLog('');
        setResult(null);
        addLog(`[+] Initializing WAF Fingerprinting against: ${targetUrl}`);
        
        let target = targetUrl;
        if (!target.endsWith('/')) target += '/';

        // Intentional malicious payloads to trigger WAF
        const payloads = [
            '?id=1 AND 1=1', // Basic SQLi
            '?q=<script>alert(1)</script>', // Basic XSS
            '../../../../etc/passwd', // Basic LFI
            '.env' // Sensitive file
        ];

        let wafFound: WafResult | null = null;

        for (const payload of payloads) {
            if (wafFound?.detected && wafFound.name !== 'Generic Error/WAF') break; // Found a specific WAF
            
            addLog(`[*] Sending trigger payload: ${payload}`);
            
            try {
                // Preflight might fail due to CORS. If it's pure standard fetch, opaque response hides headers.
                // Note: Real extension would send message to background background to bypass CORS and read headers.
                // We attempt standard fetch here. It works if same-origin or CORS allows.
                const res = await fetch(target + payload, {
                    method: 'GET',
                    cache: 'no-store'
                });

                const status = res.status;
                addLog(`[~] Received HTTP ${status}`);

                if (status === 403 || status === 406 || status === 429 || status === 501) {
                    addLog(`[!] Suspicious status code detected. Analyzing response...`);
                    
                    // Convert headers to string for easy matching
                    const headersStr = Array.from(res.headers.entries()).map(([k, v]) => `${k.toLowerCase()}: ${v.toLowerCase()}`).join('\n');
                    const bodyStr = await res.text();

                    wafFound = analyzeResponse(headersStr, bodyStr);
                    if (wafFound.detected && wafFound.name !== 'Generic Error/WAF') break;
                } else if (status === 0) {
                     addLog(`[-] Received Opaque Response (CORS block). Cannot read headers natively in client script.`);
                } else {
                    addLog(`[-] Payload passed without blocking (HTTP ${status}).`);
                }

            } catch (e: any) {
                addLog(`[-] Request failed: ${e.message}`);
            }
        }

        if (wafFound?.detected) {
            setResult(wafFound);
            addLog(`\n[+] WAF Detection Complete: Found ${wafFound.name}`);
        } else {
            setResult({ detected: false, name: 'None/Unknown', description: 'No standard WAF signatures detected from payloads.' });
            addLog(`\n[+] WAF Detection Complete: No WAF detected.`);
        }

        setRunning(false);
    };

    const analyzeResponse = (headers: string, body: string): WafResult => {
        let bestMatch: WafResult | null = null;
        const normalizedBody = body.toLowerCase();

        for (const sig of WAF_SIGNATURES) {
            const hMatch = sig.headers.some(h => headers.includes(h.toLowerCase()));
            const bMatch = sig.body.some(b => normalizedBody.includes(b.toLowerCase()));

            if (hMatch || bMatch) {
                bestMatch = { detected: true, name: sig.name };
                if (sig.name !== 'Generic Error/WAF') return bestMatch; // Specific WAF wins
            }
        }

        return bestMatch || { detected: true, name: 'Generic Error/WAF' };
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex items-center gap-2 mb-1">
                    <Shield className="text-blue-400 shrink-0" size={18} />
                    <div>
                        <h2 className="text-sm font-bold text-gray-200 leading-tight">WAF Detector & Fingerprint</h2>
                        <span className="text-[10px] text-gray-400">Identify Web Application Firewalls protecting the target by sending trigger payloads.</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Server size={14} className="text-gray-500 shrink-0" />
                    <input
                        value={targetUrl}
                        onChange={e => setTargetUrl(e.target.value)}
                        placeholder="https://target.com"
                        className="flex-1 bg-slate-900 border border-white/10 text-white text-xs font-mono rounded px-3 py-2 outline-none focus:border-blue-500"
                        disabled={running}
                    />
                    {!running ? (
                        <button onClick={runDetector} disabled={!targetUrl} className="btn bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-40 border-none transition-transform active:scale-95 shadow-lg shadow-blue-500/20">
                            <Play size={12} fill="currentColor" /> Analyze WAF
                        </button>
                    ) : (
                        <button className="btn px-4 py-2 text-xs flex items-center gap-1.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 cursor-wait">
                            <Activity size={12} className="animate-spin" /> Scanning...
                        </button>
                    )}
                </div>
            </div>

            {result && (
                <div className={`p-4 rounded-lg border shrink-0 flex items-center gap-4 ${result.detected && result.name !== 'None/Unknown' ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}>
                    {result.detected && result.name !== 'None/Unknown' ? <AlertTriangle className="text-red-400" size={24} /> : <Shield className="text-green-400" size={24} />}
                    <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider">Detection Result</span>
                        <span className={`text-lg font-bold block leading-tight ${result.detected && result.name !== 'None/Unknown' ? 'text-red-400' : 'text-green-400'}`}>
                            {result.name}
                        </span>
                    </div>
                </div>
            )}

            <div className="flex-1 rounded-lg bg-[#0a0a0a] border border-gray-800 p-1 flex flex-col font-mono relative overflow-hidden shadow-xl min-h-[150px]">
                <div className="px-3 py-1.5 bg-gray-900/50 border-b border-gray-800 absolute top-0 left-0 right-0 z-10">
                    <span className="text-[10px] text-gray-500 flex-1 select-none font-sans uppercase font-bold tracking-wider">Fingerprint Handshake Log</span>
                </div>
                <textarea
                    value={log}
                    readOnly
                    className="flex-1 bg-transparent text-blue-400 text-[11px] p-4 pt-10 outline-none resize-none selection:bg-blue-500/30 scrollbar-thin scrollbar-thumb-gray-800"
                    spellCheck={false}
                />
            </div>
        </div>
    );
};
