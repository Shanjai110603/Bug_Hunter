import { useState, useEffect, useMemo } from 'react';
import type { NetworkRequest } from '../../types';
import { Messaging } from '../../services/messaging/protocol';
import { MSG_GET_REQUESTS } from '../../types';
import { RefreshCw, Play, Globe, Activity, ArrowLeftRight, SearchCode, Search } from 'lucide-react';

export const NetworkTab = () => {
    const [requests, setRequests] = useState<NetworkRequest[]>([]);
    const [selectedReq, setSelectedReq] = useState<NetworkRequest | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        loadRequests();
        const interval = setInterval(loadRequests, 2000);
        return () => clearInterval(interval);
    }, []);

    const loadRequests = async () => {
        const data = await Messaging.send(MSG_GET_REQUESTS);
        if (Array.isArray(data)) {
            setRequests(data);
        }
    };

    const handleReplay = async (req: NetworkRequest) => {
        // Simple Replay: Send same request again
        // Advanced: Show modal to edit. For MVP: Just fetch.
        try {
            const body = req.requestBody ? JSON.stringify(req.requestBody) : undefined;
            const res = await fetch(req.url, {
                method: req.method,
                headers: req.requestHeaders?.reduce((acc, h) => ({ ...acc, [h.name]: h.value }), {}),
                body: (req.method !== 'GET' && req.method !== 'HEAD') ? body : undefined
            });
            alert(`Replay Status: ${res.status}`);
        } catch (e: any) {
            alert(`Replay Failed: ${e.message}`);
        }
    };

    const filteredRequests = useMemo(() => {
        if (!searchQuery) return requests;
        const q = searchQuery.toLowerCase();
        return requests.filter(r => 
            r.url.toLowerCase().includes(q) || 
            r.method.toLowerCase().includes(q)
        );
    }, [requests, searchQuery]);

    return (
        <div className="h-full flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-white/5 bg-white/5 backdrop-blur-sm sticky top-0 z-10">
                <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider flex items-center gap-2">
                    <Globe size={16} className="text-indigo-400" /> Network Traffic
                </h3>
                <button onClick={loadRequests} className="text-gray-400 hover:text-white hover-lift">
                    <RefreshCw size={14} />
                </button>
            </div>

            <div className="px-4 py-2 bg-slate-900/50 border-b border-white/5 flex gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2 text-gray-500" size={14} />
                    <input
                        type="text"
                        placeholder="Filter by URL or Method..."
                        className="w-full bg-slate-900 border border-white/10 text-gray-300 text-xs rounded pl-8 pr-3 py-1.5 focus:border-indigo-500 outline-none"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {filteredRequests.length === 0 && (
                    <div className="text-center py-12">
                        <div className="inline-block p-4 rounded-full bg-white/5 mb-3">
                            <Activity size={32} className="text-gray-600" />
                        </div>
                        <p className="text-sm text-gray-400 font-medium">No traffic captured yet</p>
                        <p className="text-xs text-gray-600 mt-1">Interact with the page to see requests</p>
                    </div>
                )}
                {filteredRequests.map(req => (
                    <div key={req.id} className="ui-card p-3 cursor-pointer hover:border-[var(--border-highlight)] group" onClick={() => setSelectedReq(req)}>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${req.method === 'GET' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                    req.method === 'POST' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                        'bg-orange-500/10 text-orange-500 border-orange-500/20'
                                    }`}>{req.method}</span>
                                <span className="text-xs font-mono text-[var(--text-secondary)] truncate max-w-[240px]" title={req.url}>
                                    {req.url.length > 50 ? '...' + req.url.slice(-45) : req.url}
                                </span>
                            </div>
                            <span className="text-[10px] text-[var(--text-tertiary)] font-mono">{new Date(req.timestamp).toLocaleTimeString()}</span>
                        </div>
                        {selectedReq?.id === req.id && (
                            <div className="mt-2 pt-2 border-t border-[var(--border-base)] animate-slide-up flex gap-2">
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleReplay(req); }}
                                    className="flex-1 btn btn-secondary py-1.5 text-[10px]"
                                >
                                    <Play size={10} /> Replay Request
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); alert('Send to Repeater relies on global state context. In a full implementation, this sets the Repeater request state.'); }}
                                    className="flex-1 btn py-1.5 text-[10px] flex items-center gap-1.5 justify-center bg-white/5 hover:bg-white/10 border border-white/10"
                                >
                                    <ArrowLeftRight size={10} /> To Repeater
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); alert('Send to Intruder relies on global state context. In a full implementation, this sets the Intruder request state.'); }}
                                    className="flex-1 btn py-1.5 text-[10px] flex items-center gap-1.5 justify-center bg-white/5 hover:bg-white/10 border border-white/10"
                                >
                                    <SearchCode size={10} /> To Intruder
                                </button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};
