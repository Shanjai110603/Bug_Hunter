import { useState } from 'react';
import { Send, Copy, Clock } from 'lucide-react';

interface RepeaterRequest {
    id: string;
    method: string;
    url: string;
    headers: string;
    body: string;
}

interface RepeaterResponse {
    status: number;
    statusText: string;
    headers: string;
    body: string;
    time: number;
    size: number;
}

export const Repeater = () => {
    const [request, setRequest] = useState<RepeaterRequest>({
        id: '1',
        method: 'GET',
        url: '',
        headers: 'User-Agent: BugHunter/1.0\nAccept: */*',
        body: ''
    });
    const [response, setResponse] = useState<RepeaterResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<{ req: RepeaterRequest; res: RepeaterResponse }[]>([]);
    const [activeReqTab, setActiveReqTab] = useState<'headers' | 'body'>('headers');
    const [activeResTab, setActiveResTab] = useState<'body' | 'headers'>('body');

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            sendRequest();
        }
    };

    const sendRequest = async () => {
        if (!request.url) return;
        setLoading(true);
        const start = performance.now();

        try {
            const headerObj: Record<string, string> = {};
            request.headers.split('\n').filter(Boolean).forEach(line => {
                const [key, ...rest] = line.split(':');
                if (key && rest.length) headerObj[key.trim()] = rest.join(':').trim();
            });

            const fetchOpts: RequestInit = {
                method: request.method,
                headers: headerObj,
            };
            if (request.method !== 'GET' && request.method !== 'HEAD' && request.body) {
                fetchOpts.body = request.body;
            }

            const res = await fetch(request.url, fetchOpts);
            const elapsed = Math.round(performance.now() - start);
            const resBody = await res.text();
            const resHeaders = Array.from(res.headers.entries())
                .map(([k, v]) => `${k}: ${v}`).join('\n');

            const resObj: RepeaterResponse = {
                status: res.status,
                statusText: res.statusText,
                headers: resHeaders,
                body: resBody,
                time: elapsed,
                size: new Blob([resBody]).size
            };
            setResponse(resObj);
            setHistory(prev => [{ req: { ...request }, res: resObj }, ...prev].slice(0, 20));
        } catch (e: any) {
            setResponse({
                status: 0,
                statusText: 'Error',
                headers: '',
                body: `Request Failed: ${e.message}`,
                time: Math.round(performance.now() - start),
                size: 0
            });
        }
        setLoading(false);
    };

    const loadFromHistory = (idx: number) => {
        const item = history[idx];
        setRequest({ ...item.req });
        setResponse(item.res);
    };

    const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <select
                    value={request.method}
                    onChange={e => setRequest({ ...request, method: e.target.value })}
                    className="bg-slate-800 border border-white/10 text-white text-xs font-bold rounded px-2 py-1.5 focus:border-indigo-500 outline-none"
                >
                    {METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <input
                    type="text"
                    value={request.url}
                    onChange={e => setRequest({ ...request, url: e.target.value })}
                    placeholder="https://target.com/api/endpoint"
                    className="flex-1 bg-slate-800 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 focus:border-indigo-500 outline-none placeholder-gray-500"
                />
                <button
                    onClick={sendRequest}
                    disabled={loading || !request.url}
                    className="btn btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-40"
                >
                    <Send size={12} /> {loading ? 'Sending...' : 'Send'}
                </button>
            </div>

            <div className="flex-1 grid grid-rows-2 gap-3 min-h-0">
                {/* Request Panel */}
                <div className="flex flex-col border border-white/10 rounded-lg overflow-hidden">
                    <div className="flex items-center gap-1 px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        <span>Request</span>
                        <div className="flex-1" />
                        <button onClick={() => setActiveReqTab('headers')} className={`px-2 py-0.5 rounded ${activeReqTab === 'headers' ? 'bg-indigo-500/20 text-indigo-400' : 'hover:text-white'}`}>Headers</button>
                        <button onClick={() => setActiveReqTab('body')} className={`px-2 py-0.5 rounded ${activeReqTab === 'body' ? 'bg-indigo-500/20 text-indigo-400' : 'hover:text-white'}`}>Body</button>
                    </div>
                    <textarea
                        value={activeReqTab === 'headers' ? request.headers : request.body}
                        onChange={e => setRequest({ ...request, [activeReqTab === 'headers' ? 'headers' : 'body']: e.target.value })}
                        onKeyDown={handleKeyDown}
                        className="flex-1 bg-slate-900 text-xs font-mono text-gray-300 p-3 resize-none outline-none placeholder-gray-600 focus:bg-slate-800/50 transition-colors"
                        placeholder={activeReqTab === 'headers' ? 'Header-Name: value\nAnother-Header: value' : 'Request body (JSON, form data, etc.)\n\nPress Ctrl+Enter to Send'}
                        spellCheck={false}
                    />
                </div>

                {/* Response Panel */}
                <div className="flex flex-col border border-white/10 rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        <span>Response</span>
                        {response && (
                            <>
                                <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold ${response.status >= 200 && response.status < 300 ? 'bg-green-500/20 text-green-400' : response.status >= 400 ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                    {response.status} {response.statusText}
                                </span>
                                <span className="text-gray-500 flex items-center gap-1"><Clock size={10} /> {response.time}ms</span>
                                <span className="text-gray-500">{(response.size / 1024).toFixed(1)}KB</span>
                                <div className="flex-1" />
                                <button onClick={() => navigator.clipboard.writeText(response.body)} className="hover:text-white" title="Copy"><Copy size={12} /></button>
                            </>
                        )}
                        <div className="flex-1" />
                        <button onClick={() => setActiveResTab('body')} className={`px-2 py-0.5 rounded ${activeResTab === 'body' ? 'bg-indigo-500/20 text-indigo-400' : 'hover:text-white'}`}>Body</button>
                        <button onClick={() => setActiveResTab('headers')} className={`px-2 py-0.5 rounded ${activeResTab === 'headers' ? 'bg-indigo-500/20 text-indigo-400' : 'hover:text-white'}`}>Headers</button>
                    </div>
                    <div className="flex-1 bg-slate-900 overflow-auto">
                        <pre className="text-xs font-mono text-gray-300 p-3 whitespace-pre-wrap">
                            {response ? (activeResTab === 'body' ? response.body.slice(0, 50000) : response.headers) : (
                                <div className="flex flex-col items-center justify-center h-full text-gray-500 mt-10">
                                    <Send size={24} className="mb-2 opacity-50" />
                                    <p>No response yet.</p>
                                    <p className="text-[10px] mt-1">Configure your request and hit <kbd className="bg-black/30 px-1 py-0.5 rounded border border-white/10">Send</kbd> or <kbd className="bg-black/30 px-1 py-0.5 rounded border border-white/10">Ctrl+Enter</kbd></p>
                                </div>
                            )}
                        </pre>
                    </div>
                </div>
            </div>

            {/* Request History */}
            {history.length > 0 && (
                <div className="border border-white/10 rounded-lg p-2 max-h-24 overflow-y-auto">
                    <div className="text-[10px] font-bold uppercase text-gray-500 mb-1">History</div>
                    {history.map((h, i) => (
                        <button key={i} onClick={() => loadFromHistory(i)} className="w-full text-left text-[10px] font-mono text-gray-400 hover:text-white hover:bg-white/5 px-2 py-0.5 rounded truncate">
                            <span className="text-indigo-400 font-bold">{h.req.method}</span> {h.req.url.slice(0, 60)} → <span className={h.res.status >= 400 ? 'text-red-400' : 'text-green-400'}>{h.res.status}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
