import { useState, useEffect } from 'react';
import { Search, Play, Square, FolderOpen, Globe } from 'lucide-react';

// Common directories and files for brute forcing
const COMMON_PATHS = [
    'admin', 'administrator', 'login', 'config', 'backup', 'db', 'dashboard', 'api',
    '.git/config', '.env', 'robots.txt', 'sitemap.xml', 'phpinfo.php', 'test.php',
    'wp-admin', 'wp-login.php', 'includes', 'images', 'assets', 'css', 'js',
    'old', 'new', 'temp', 'tmp', 'development', 'staging', 'secret', 'private',
    'README.md', 'docker-compose.yml', 'package.json', 'composer.json'
];

interface DirResult {
    path: string;
    status: number;
    url: string;
}

export const DirBuster = () => {
    const [targetUrl, setTargetUrl] = useState('');
    const [running, setRunning] = useState(false);
    const [progress, setProgress] = useState(0);
    const [results, setResults] = useState<DirResult[]>([]);
    const [abortController, setAbortController] = useState<AbortController | null>(null);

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

    const startBuster = async () => {
        if (!targetUrl) return;

        let base = targetUrl;
        if (!base.endsWith('/')) base += '/';

        setRunning(true);
        setResults([]);
        setProgress(0);
        
        const controller = new AbortController();
        setAbortController(controller);

        let completed = 0;
        const total = COMMON_PATHS.length;

        // Run requests concurrently with a simple pool to limit connections
        const concurrency = 5;
        let index = 0;

        const worker = async () => {
            while (index < total && !controller.signal.aborted) {
                const i = index++;
                const path = COMMON_PATHS[i];
                const testUrl = base + path;

                try {
                    // We use HEAD requests to save bandwidth and speed up the process
                    const res = await fetch(testUrl, {
                        method: 'HEAD',
                        mode: 'no-cors', // Many cross-origin requests will be opaque, but if we get a response it might be interesting depending on setup.
                        // Ideally, DirBuster should run from the background script to bypass some CORS,
                        // but for client-side React, we attempt standard fetch.
                        // If it fails due to CORS, it throws. If it returns opaque (status 0), we ignore it unless we specifically want to log 0.
                        signal: controller.signal,
                        redirect: 'follow'
                    });
                    
                    if (res.status !== 404 && res.status !== 0) {
                        setResults(prev => [...prev, { path, status: res.status, url: testUrl }]);
                    }
                } catch (e: any) {
                    // Network errors or CORS blocks often mean we can't tell, or it's definitely blocked.
                    // However, we capture 403s if they are returned properly (with CORS headers or same-origin).
                    // Same-origin tests work perfectly.
                    if (e.name !== 'AbortError') {
                        // Some CORS failures might explicitly mean the path exists but blocks us.
                        // It's hard to distinguish purely client-side without extensions permissions.
                    }
                }

                completed++;
                setProgress(Math.round((completed / total) * 100));
            }
        };

        const workers = Array(concurrency).fill(null).map(worker);
        
        try {
            await Promise.all(workers);
        } catch { }

        setRunning(false);
        setAbortController(null);
    };

    const stopBuster = () => {
        if (abortController) {
            abortController.abort();
            setRunning(false);
            setAbortController(null);
        }
    };

    const getStatusColor = (status: number) => {
        if (status >= 200 && status < 300) return 'text-green-400 bg-green-400/10 border-green-400/20';
        if (status >= 300 && status < 400) return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
        if (status >= 400 && status < 500) return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
        if (status >= 500) return 'text-red-400 bg-red-400/10 border-red-400/20';
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex items-center gap-2 mb-1">
                    <FolderOpen className="text-yellow-400 shrink-0" size={18} />
                    <div>
                        <h2 className="text-sm font-bold text-gray-200 leading-tight">DirBuster</h2>
                        <span className="text-[10px] text-gray-400">Discover hidden directories, files, and admin panels.</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Globe size={14} className="text-gray-500 shrink-0" />
                    <input
                        value={targetUrl}
                        onChange={e => setTargetUrl(e.target.value)}
                        placeholder="e.g., https://example.com"
                        className="flex-1 bg-slate-900 border border-white/10 text-white text-xs font-mono rounded px-3 py-2 outline-none focus:border-yellow-500"
                        disabled={running}
                    />
                    {!running ? (
                        <button onClick={startBuster} disabled={!targetUrl} className="btn bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-40 border-none transition-transform active:scale-95 shadow-lg shadow-yellow-500/20">
                            <Play size={12} fill="currentColor" /> Start Bruteforce
                        </button>
                    ) : (
                        <button onClick={stopBuster} className="btn px-4 py-2 text-xs flex items-center gap-1.5 bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30">
                            <Square size={12} fill="currentColor" /> Stop
                        </button>
                    )}
                </div>
                
                {running && (
                    <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5 mt-1">
                        <div className="h-full bg-yellow-500 transition-all duration-300" style={{ width: `${progress}%` }} />
                    </div>
                )}
            </div>

            <div className="flex-1 overflow-auto rounded-lg border border-white/5 bg-black/20 p-1 flex flex-col relative">
                <div className="sticky top-0 bg-slate-900 border-b border-white/10 px-3 py-2 flex items-center text-[10px] font-bold text-gray-500 uppercase tracking-wider z-10">
                    <div className="w-16">Status</div>
                    <div className="flex-1">Discovered Path</div>
                    <div className="w-12 text-center">Action</div>
                </div>

                {!running && results.length === 0 && progress === 0 && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6 opacity-50">
                        <Search size={32} className="text-gray-500 mb-3" />
                        <h3 className="text-sm font-bold text-gray-300">No Directories Found</h3>
                        <p className="text-xs text-gray-500 max-w-xs mt-1">
                            Enter a target URL and start the scan to discover hidden content. Note: Same-origin requests work best due to browser CORS policies.
                        </p>
                    </div>
                )}

                {results.map((r, i) => (
                    <div key={i} className="flex flex-wrap items-center px-3 py-2 border-b border-white/5 hover:bg-white/5 transition-colors group text-xs animate-slide-up">
                        <div className="w-16">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${getStatusColor(r.status)}`}>
                                {r.status}
                            </span>
                        </div>
                        <div className="flex-1 font-mono text-gray-300 truncate pr-2" title={r.url}>
                            /{r.path}
                        </div>
                        <div className="w-12 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <a href={r.url} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-white/10 rounded text-indigo-400 transition-colors" title="Open in new tab">
                                <Globe size={14} />
                            </a>
                        </div>
                    </div>
                ))}
                
                {running && (
                    <div className="px-3 py-4 text-center text-xs text-green-400 font-mono animate-pulse flex items-center justify-center gap-2">
                        <Search size={12} className="animate-spin-slow" /> Testing payloads... ({progress}%)
                    </div>
                )}
            </div>
        </div>
    );
};
