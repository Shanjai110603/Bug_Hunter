import { useState, useEffect } from 'react';
import type { NetworkRequest } from '../../types';
import { Messaging } from '../../services/messaging/protocol';
import { MSG_GET_REQUESTS } from '../../types';
import { RefreshCw, Play, Globe, Activity } from 'lucide-react';

export const NetworkTab = () => {
    const [requests, setRequests] = useState<NetworkRequest[]>([]);
    const [selectedReq, setSelectedReq] = useState<NetworkRequest | null>(null);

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

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {requests.length === 0 && (
                    <div className="text-center py-12">
                        <div className="inline-block p-4 rounded-full bg-white/5 mb-3">
                            <Activity size={32} className="text-gray-600" />
                        </div>
                        <p className="text-sm text-gray-400 font-medium">No traffic captured yet</p>
                        <p className="text-xs text-gray-600 mt-1">Interact with the page to see requests</p>
                    </div>
                )}
                {requests.map(req => (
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
                            <div className="mt-2 pt-2 border-t border-[var(--border-base)] animate-slide-up">
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleReplay(req); }}
                                    className="btn btn-secondary w-full py-1.5 text-xs"
                                >
                                    <Play size={12} /> Replay Request
                                </button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};
