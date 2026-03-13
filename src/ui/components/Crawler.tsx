import { useState } from 'react';
import { Play, Square, Globe, ExternalLink } from 'lucide-react';

interface CrawlResult {
    url: string;
    type: 'link' | 'form' | 'script' | 'resource' | 'api';
    method?: string;
    depth: number;
    status?: string;
}

export const Crawler = () => {
    const [results, setResults] = useState<CrawlResult[]>([]);
    const [running, setRunning] = useState(false);
    const [maxDepth, setMaxDepth] = useState(2);
    const [filter, setFilter] = useState('');
    const [stats, setStats] = useState({ links: 0, forms: 0, scripts: 0, apis: 0, resources: 0 });

    const startCrawl = () => {
        setRunning(true);
        setResults([]);

        // Send message to content script to crawl
        chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            if (!tabs[0]?.id) { setRunning(false); return; }

            try {
                chrome.tabs.sendMessage(tabs[0].id, { type: 'BH_CRAWL', payload: { maxDepth } }, (response) => {
                    if (chrome.runtime.lastError) {
                        // Fallback: do basic link extraction via executeScript
                        chrome.scripting?.executeScript({
                            target: { tabId: tabs[0].id! },
                            func: extractPageData,
                        }, (injectionResults) => {
                            if (injectionResults?.[0]?.result) {
                                const data = injectionResults[0].result as CrawlResult[];
                                setResults(data);
                                updateStats(data);
                            }
                            setRunning(false);
                        });
                        return;
                    }
                    if (response?.results) {
                        setResults(response.results);
                        updateStats(response.results);
                    }
                    setRunning(false);
                });
            } catch {
                setRunning(false);
            }
        });
    };

    const updateStats = (data: CrawlResult[]) => {
        setStats({
            links: data.filter(r => r.type === 'link').length,
            forms: data.filter(r => r.type === 'form').length,
            scripts: data.filter(r => r.type === 'script').length,
            apis: data.filter(r => r.type === 'api').length,
            resources: data.filter(r => r.type === 'resource').length,
        });
    };

    const filteredResults = filter
        ? results.filter(r => r.url.toLowerCase().includes(filter.toLowerCase()) || r.type.includes(filter.toLowerCase()))
        : results;

    const typeColors: Record<string, string> = {
        link: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
        form: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        script: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
        api: 'text-red-400 bg-red-500/10 border-red-500/20',
        resource: 'text-gray-400 bg-gray-500/10 border-gray-500/20',
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <Globe size={14} className="text-indigo-400" />
                <span className="text-xs font-bold text-gray-300">Site Crawler</span>
                <div className="flex-1" />
                <label className="text-[10px] text-gray-500">Depth:</label>
                <input type="number" value={maxDepth} onChange={e => setMaxDepth(parseInt(e.target.value) || 1)}
                    min={1} max={5}
                    className="w-12 bg-slate-800 border border-white/10 text-white text-xs rounded px-1.5 py-1 outline-none text-center" />
                {!running ? (
                    <button onClick={startCrawl} className="btn btn-primary px-3 py-1.5 text-xs flex items-center gap-1.5">
                        <Play size={12} /> Crawl
                    </button>
                ) : (
                    <button onClick={() => setRunning(false)} className="btn px-3 py-1.5 text-xs flex items-center gap-1.5 bg-red-500/20 text-red-400 border border-red-500/30">
                        <Square size={12} /> Stop
                    </button>
                )}
            </div>

            {/* Stats */}
            {results.length > 0 && (
                <div className="grid grid-cols-5 gap-2">
                    {Object.entries(stats).map(([key, val]) => (
                        <div key={key} className="text-center p-2 bg-white/5 rounded-lg border border-white/10">
                            <div className="text-sm font-bold text-white">{val}</div>
                            <div className="text-[10px] text-gray-500 uppercase">{key}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Filter */}
            {results.length > 0 && (
                <input value={filter} onChange={e => setFilter(e.target.value)}
                    placeholder="Filter by URL or type..."
                    className="bg-slate-800 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 outline-none placeholder-gray-500" />
            )}

            {/* Results */}
            <div className="flex-1 overflow-auto space-y-1">
                {filteredResults.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/5 rounded transition-colors group">
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${typeColors[r.type]}`}>
                            {r.type}
                        </span>
                        {r.method && <span className="text-[9px] font-bold text-indigo-400">{r.method}</span>}
                        <span className="text-xs font-mono text-gray-300 truncate flex-1" title={r.url}>{r.url}</span>
                        <a href={r.url} target="_blank" rel="noreferrer" className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white">
                            <ExternalLink size={10} />
                        </a>
                    </div>
                ))}

                {results.length === 0 && !running && (
                    <div className="text-center py-12 text-gray-500 text-xs">
                        Click Crawl to discover all links, forms, scripts, and API endpoints on the current page.
                    </div>
                )}
            </div>
        </div>
    );
};

// This function runs in the page context
function extractPageData(): CrawlResult[] {
    const results: CrawlResult[] = [];
    const seen = new Set<string>();

    // Links
    document.querySelectorAll('a[href]').forEach(el => {
        const href = (el as HTMLAnchorElement).href;
        if (href && !seen.has(href) && href.startsWith('http')) {
            seen.add(href);
            const isApi = /\/(api|v[0-9]|graphql|rest|admin)\//i.test(href);
            results.push({ url: href, type: isApi ? 'api' : 'link', depth: 0 });
        }
    });

    // Forms
    document.querySelectorAll('form').forEach(form => {
        const action = (form as HTMLFormElement).action || window.location.href;
        const method = (form as HTMLFormElement).method?.toUpperCase() || 'GET';
        if (!seen.has(action + method)) {
            seen.add(action + method);
            results.push({ url: action, type: 'form', method, depth: 0 });
        }
    });

    // Scripts
    document.querySelectorAll('script[src]').forEach(s => {
        const src = (s as HTMLScriptElement).src;
        if (src && !seen.has(src)) {
            seen.add(src);
            results.push({ url: src, type: 'script', depth: 0 });
        }
    });

    // Resources (stylesheets, images)
    document.querySelectorAll('link[href][rel="stylesheet"], img[src]').forEach(el => {
        const href = el.getAttribute('src') || el.getAttribute('href') || '';
        try {
            const fullUrl = new URL(href, window.location.href).href;
            if (!seen.has(fullUrl)) {
                seen.add(fullUrl);
                results.push({ url: fullUrl, type: 'resource', depth: 0 });
            }
        } catch { /* invalid url */ }
    });

    return results;
}
