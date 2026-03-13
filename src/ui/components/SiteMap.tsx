import { useState, useEffect } from 'react';
import { FolderTree, ChevronRight, ChevronDown, Globe, Search } from 'lucide-react';
import { Messaging } from '../../services/messaging/protocol';
import { MSG_GET_REQUESTS } from '../../types';
import type { NetworkRequest } from '../../types';

interface TreeNode {
    name: string;
    fullPath: string;
    children: Map<string, TreeNode>;
    requests: { method: string; url: string; timestamp: number }[];
    expanded: boolean;
}

export const SiteMap = () => {
    const [tree, setTree] = useState<TreeNode | null>(null);
    const [filter, setFilter] = useState('');
    const [totalEndpoints, setTotalEndpoints] = useState(0);

    useEffect(() => {
        loadSiteMap();
        const interval = setInterval(loadSiteMap, 5000);
        return () => clearInterval(interval);
    }, []);

    const loadSiteMap = async () => {
        const requests: NetworkRequest[] = await Messaging.send(MSG_GET_REQUESTS) || [];
        if (!Array.isArray(requests) || requests.length === 0) return;

        // Build tree from all observed URLs
        const root: TreeNode = { name: 'Root', fullPath: '', children: new Map(), requests: [], expanded: true };
        let count = 0;

        requests.forEach(req => {
            try {
                const url = new URL(req.url);
                const host = url.hostname;

                // Get or create host node
                if (!root.children.has(host)) {
                    root.children.set(host, { name: host, fullPath: host, children: new Map(), requests: [], expanded: true });
                }
                let current = root.children.get(host)!;

                // Path segments
                const segments = url.pathname.split('/').filter(Boolean);
                segments.forEach((seg, i) => {
                    const path = segments.slice(0, i + 1).join('/');
                    if (!current.children.has(seg)) {
                        current.children.set(seg, { name: seg, fullPath: `${host}/${path}`, children: new Map(), requests: [], expanded: false });
                    }
                    current = current.children.get(seg)!;
                });

                current.requests.push({ method: req.method, url: req.url, timestamp: req.timestamp });
                count++;
            } catch { /* invalid URL */ }
        });

        setTree(root);
        setTotalEndpoints(count);
    };

    const toggleNode = (node: TreeNode) => {
        node.expanded = !node.expanded;
        setTree({ ...tree! });
    };

    const renderNode = (node: TreeNode, depth: number = 0): React.ReactNode => {
        if (filter && !node.fullPath.toLowerCase().includes(filter.toLowerCase()) &&
            !Array.from(node.children.values()).some(c => c.fullPath.toLowerCase().includes(filter.toLowerCase()))) {
            return null;
        }

        const elements: React.ReactNode[] = [];
        const hasChildren = node.children.size > 0;
        const isHost = depth === 1;

        elements.push(
            <div key={node.fullPath || 'root-' + depth} className="flex items-center gap-1 hover:bg-white/5 rounded px-2 py-0.5 cursor-pointer group"
                style={{ paddingLeft: `${depth * 16}px` }}
                onClick={() => hasChildren && toggleNode(node)}>
                {hasChildren ? (
                    node.expanded ? <ChevronDown size={12} className="text-gray-500 shrink-0" /> : <ChevronRight size={12} className="text-gray-500 shrink-0" />
                ) : <span className="w-3 shrink-0" />}
                {isHost ? <Globe size={12} className="text-indigo-400 shrink-0" /> : <FolderTree size={10} className="text-gray-600 shrink-0" />}
                <span className={`text-xs font-mono truncate ${isHost ? 'text-indigo-300 font-bold' : 'text-gray-300'}`}>{node.name}</span>
                {node.requests.length > 0 && (
                    <span className="text-[9px] text-gray-600 ml-1">({node.requests.length})</span>
                )}
                {node.requests.length > 0 && (
                    <div className="flex gap-0.5 ml-auto opacity-0 group-hover:opacity-100">
                        {[...new Set(node.requests.map(r => r.method))].map(m => (
                            <span key={m} className={`text-[8px] font-bold px-1 py-0 rounded ${m === 'GET' ? 'bg-blue-500/20 text-blue-400' : m === 'POST' ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}`}>{m}</span>
                        ))}
                    </div>
                )}
            </div>
        );

        if (node.expanded) {
            const sortedChildren = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name));
            sortedChildren.forEach(child => {
                elements.push(<div key={`wrap-${child.fullPath}`}>{renderNode(child, depth + 1)}</div>);
            });
        }

        return <>{elements}</>;
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <FolderTree size={14} className="text-indigo-400" />
                <span className="text-xs font-bold text-gray-300">Site Map</span>
                <span className="text-[10px] text-gray-500">{totalEndpoints} endpoints captured</span>
                <div className="flex-1" />
                <div className="relative">
                    <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input value={filter} onChange={e => setFilter(e.target.value)}
                        placeholder="Filter paths..."
                        className="bg-slate-800 border border-white/10 text-white text-xs rounded pl-7 pr-2 py-1 outline-none placeholder-gray-500 w-44" />
                </div>
            </div>

            <div className="flex-1 overflow-auto">
                {tree ? (
                    <div className="space-y-0">
                        {Array.from(tree.children.values()).flatMap(host => renderNode(host, 1))}
                    </div>
                ) : (
                    <div className="text-center py-12 text-gray-500 text-xs">
                        No traffic captured yet. Browse pages to build the site map.
                    </div>
                )}
            </div>
        </div>
    );
};
