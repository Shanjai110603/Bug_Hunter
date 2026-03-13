import { useState } from 'react';
import { Zap, Play, Square, Trash2, Info } from 'lucide-react';
import { XSS_POLYGLOTS, SQLI_PAYLOADS, SSTI_PAYLOADS, OPEN_REDIRECT_PAYLOADS, CRLF_PAYLOADS, PATH_TRAVERSAL_PAYLOADS, PROTO_POLLUTION_PAYLOADS } from '../../config/payloads';

interface IntruderResult {
    payload: string;
    status: number;
    length: number;
    time: number;
    anomaly: boolean;
}

const PAYLOAD_SETS: Record<string, string[]> = {
    'XSS Polyglots': XSS_POLYGLOTS,
    'SQL Injection': SQLI_PAYLOADS,
    'SSTI': SSTI_PAYLOADS,
    'Open Redirect': OPEN_REDIRECT_PAYLOADS,
    'CRLF Injection': CRLF_PAYLOADS,
    'Path Traversal': PATH_TRAVERSAL_PAYLOADS,
    'Prototype Pollution': PROTO_POLLUTION_PAYLOADS,
};

export const Intruder = () => {
    const [url, setUrl] = useState('');
    const [method, setMethod] = useState('GET');
    const [headers, setHeaders] = useState('User-Agent: BugHunter/1.0');
    const [body, setBody] = useState('');
    const [paramName, setParamName] = useState('');
    const [selectedSet, setSelectedSet] = useState('XSS Polyglots');
    const [customPayloads, setCustomPayloads] = useState('');
    const [results, setResults] = useState<IntruderResult[]>([]);
    const [running, setRunning] = useState(false);
    const [progress, setProgress] = useState({ current: 0, total: 0 });
    const [abortController, setAbortController] = useState<AbortController | null>(null);

    const getPayloads = (): string[] => {
        if (customPayloads.trim()) {
            return customPayloads.split('\n').filter(Boolean);
        }
        return PAYLOAD_SETS[selectedSet] || [];
    };

    const startAttack = async () => {
        if (!url || !paramName) return;
        const payloads = getPayloads();
        if (!payloads.length) return;

        const ac = new AbortController();
        setAbortController(ac);
        setRunning(true);
        setResults([]);
        setProgress({ current: 0, total: payloads.length });

        const newResults: IntruderResult[] = [];
        const baselineStatus: number[] = [];

        for (let i = 0; i < payloads.length; i++) {
            if (ac.signal.aborted) break;

            const payload = payloads[i];
            const targetUrl = url.replace(`§${paramName}§`, encodeURIComponent(payload))
                .replace(paramName + '=FUZZ', paramName + '=' + encodeURIComponent(payload));

            // Also inject in body if present
            const targetBody = body ? body.replace(`§${paramName}§`, payload).replace('FUZZ', payload) : undefined;

            const headerObj: Record<string, string> = {};
            headers.split('\n').filter(Boolean).forEach(line => {
                const [key, ...rest] = line.split(':');
                if (key && rest.length) headerObj[key.trim()] = rest.join(':').trim();
            });

            const start = performance.now();
            try {
                const res = await fetch(targetUrl, {
                    method,
                    headers: headerObj,
                    body: method !== 'GET' && method !== 'HEAD' ? targetBody : undefined,
                    signal: ac.signal
                });
                const resBody = await res.text();
                const elapsed = Math.round(performance.now() - start);
                const length = resBody.length;

                baselineStatus.push(res.status);
                // Anomaly detection: flag if status or length differs significantly from baseline
                const medianStatus = baselineStatus.length > 2 ? baselineStatus[Math.floor(baselineStatus.length / 2)] : res.status;
                const anomaly = res.status !== medianStatus || (newResults.length > 2 &&
                    Math.abs(length - newResults[newResults.length - 1].length) > newResults[newResults.length - 1].length * 0.3);

                newResults.push({ payload, status: res.status, length, time: elapsed, anomaly });
            } catch (e: any) {
                if (e.name === 'AbortError') break;
                newResults.push({ payload, status: 0, length: 0, time: Math.round(performance.now() - start), anomaly: true });
            }

            setResults([...newResults]);
            setProgress({ current: i + 1, total: payloads.length });
            // Small delay to prevent overwhelming target
            await new Promise(r => setTimeout(r, 100));
        }

        setRunning(false);
        setAbortController(null);
    };

    const stopAttack = () => {
        abortController?.abort();
        setRunning(false);
    };

    return (
        <div className="h-full flex flex-col gap-3">
            {/* Target Config */}
            <div className="space-y-2 p-3 bg-white/5 rounded-lg border border-white/10 relative">
                <div className="flex items-center gap-2 mb-1">
                    <Info size={14} className="text-indigo-400" />
                    <span className="text-[10px] text-gray-400 leading-tight">
                        <strong>How to Fuzz:</strong> Type <code className="bg-black/50 px-1 rounded text-indigo-300">§param§</code> or <code className="bg-black/50 px-1 rounded text-indigo-300">FUZZ</code> in the URL or Body to set the injection point.
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <select value={method} onChange={e => setMethod(e.target.value)}
                        className="bg-slate-800 border border-white/10 text-white text-xs font-bold rounded px-2 py-1.5 outline-none">
                        {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => <option key={m}>{m}</option>)}
                    </select>
                    <input value={url} onChange={e => setUrl(e.target.value)}
                        placeholder="https://target.com/search?q=FUZZ  (use FUZZ or §param§ as injection point)"
                        className="flex-1 bg-slate-800 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 outline-none placeholder-gray-500" />
                </div>
                <div className="flex items-center gap-2">
                    <input value={paramName} onChange={e => setParamName(e.target.value)}
                        placeholder="Injection parameter name (e.g. 'q')"
                        className="flex-1 bg-slate-800 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 outline-none placeholder-gray-500" />
                    <select value={selectedSet} onChange={e => setSelectedSet(e.target.value)}
                        className="bg-slate-800 border border-white/10 text-white text-xs rounded px-2 py-1.5 outline-none">
                        {Object.keys(PAYLOAD_SETS).map(s => <option key={s}>{s}</option>)}
                        <option value="custom">Custom Payloads</option>
                    </select>
                </div>
                {selectedSet === 'custom' && (
                    <textarea value={customPayloads} onChange={e => setCustomPayloads(e.target.value)}
                        placeholder="One payload per line..."
                        className="w-full h-16 bg-slate-800 border border-white/10 text-xs font-mono text-gray-300 rounded p-2 resize-none outline-none" />
                )}

                {/* Advanced Config Toggle */}
                <details className="text-gray-400 text-xs">
                    <summary className="cursor-pointer hover:text-white mb-2 font-bold select-none">Advanced Target Options (Headers / Body)</summary>
                    <div className="flex gap-2 mb-2">
                        <textarea value={headers} onChange={e => setHeaders(e.target.value)}
                            placeholder="Custom Headers (One per line)&#10;Authorization: Bearer token"
                            className="flex-1 h-16 bg-slate-800 border border-white/10 text-xs font-mono text-gray-300 rounded p-2 resize-none outline-none" />
                        <textarea value={body} onChange={e => setBody(e.target.value)}
                            placeholder="Request Body (Use FUZZ or §param§ for injection)"
                            className="flex-1 h-16 bg-slate-800 border border-white/10 text-xs font-mono text-gray-300 rounded p-2 resize-none outline-none" />
                    </div>
                </details>

                <div className="flex items-center gap-2">
                    {!running ? (
                        <button onClick={startAttack} disabled={!url || !paramName}
                            className="btn btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-40">
                            <Play size={12} /> Start Attack ({getPayloads().length} payloads)
                        </button>
                    ) : (
                        <button onClick={stopAttack} className="btn px-4 py-1.5 text-xs flex items-center gap-1.5 bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30">
                            <Square size={12} /> Stop
                        </button>
                    )}
                    {running && (
                        <div className="flex-1">
                            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 transition-all" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
                            </div>
                            <span className="text-[10px] text-gray-500">{progress.current}/{progress.total}</span>
                        </div>
                    )}
                    {results.length > 0 && !running && (
                        <button onClick={() => setResults([])} className="text-gray-500 hover:text-white">
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Results Table */}
            <div className="flex-1 overflow-auto border border-white/10 rounded-lg">
                <table className="w-full text-xs">
                    <thead className="bg-white/5 sticky top-0">
                        <tr className="text-left text-[10px] uppercase text-gray-500 font-bold">
                            <th className="px-3 py-2 w-8">#</th>
                            <th className="px-3 py-2">Payload</th>
                            <th className="px-3 py-2 w-16">Status</th>
                            <th className="px-3 py-2 w-16">Length</th>
                            <th className="px-3 py-2 w-16">Time</th>
                            <th className="px-3 py-2 w-10">⚡</th>
                        </tr>
                    </thead>
                    <tbody>
                        {results.map((r, i) => (
                            <tr key={i} className={`border-t border-white/5 ${r.anomaly ? 'bg-yellow-500/5' : 'hover:bg-white/5'}`}>
                                <td className="px-3 py-1.5 text-gray-500">{i + 1}</td>
                                <td className="px-3 py-1.5 font-mono text-gray-300 truncate max-w-[200px]" title={r.payload}>{r.payload}</td>
                                <td className="px-3 py-1.5">
                                    <span className={`font-bold ${r.status >= 200 && r.status < 300 ? 'text-green-400' : r.status >= 400 ? 'text-red-400' : r.status === 0 ? 'text-gray-500' : 'text-yellow-400'}`}>
                                        {r.status || 'ERR'}
                                    </span>
                                </td>
                                <td className="px-3 py-1.5 text-gray-400">{r.length}</td>
                                <td className="px-3 py-1.5 text-gray-400">{r.time}ms</td>
                                <td className="px-3 py-1.5">
                                    {r.anomaly ? (
                                        <div className="group relative flex justify-center">
                                            <Zap size={14} className="text-yellow-400 filter drop-shadow-[0_0_2px_rgba(250,204,21,0.8)]" />
                                            <div className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-32 bg-black/90 text-yellow-300 text-[9px] p-1.5 rounded z-10 border border-yellow-500/30 text-center shadow-xl">
                                                Anomaly Detected: Changed status or length
                                            </div>
                                        </div>
                                    ) : ''}
                                </td>
                            </tr>
                        ))}
                        {results.length === 0 && (
                            <tr>
                                <td colSpan={6} className="text-center py-8 text-gray-500">
                                    Configure target and click Start Attack
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
