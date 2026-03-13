import { useState, useEffect } from 'react';
import { Terminal, Play, Square, Wifi, Server, Activity, Search, Globe } from 'lucide-react';

type KaliTool = 'nmap' | 'ping' | 'subnet' | 'dns' | 'whois' | 'headers' | 'fast_port';

export const KaliSuite = () => {
    const [target, setTarget] = useState('');
    const [activeTool, setActiveTool] = useState<KaliTool>('nmap');
    const [output, setOutput] = useState<string>('');
    const [running, setRunning] = useState(false);

    useEffect(() => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.url) {
                try {
                    const u = new URL(tabs[0].url);
                    setTarget(u.hostname);
                } catch { }
            }
        });
    }, []);

    const runTool = async () => {
        if (!target) return;
        setRunning(true);
        setOutput(`> root@kali:~# ${getCommand()}`);
        setOutput(prev => prev + '\n\nRunning...');

        try {
            let result = '';

            // Using HackerTarget API for remote network tools (safe for client-side CORS)
            const htApi = 'https://api.hackertarget.com';

            switch (activeTool) {
                case 'nmap':
                    // Remote Nmap TCP Port Scan
                    result = await fetchText(`${htApi}/nmap/?q=${target}`);
                    break;
                case 'ping':
                    // Remote ICMP Ping
                    result = await fetchText(`${htApi}/nping/?q=${target}`);
                    break;
                case 'subnet':
                    // Subnet / Reverse IP lookup
                    result = await fetchText(`${htApi}/reverseiplookup/?q=${target}`);
                    if (!result || result.includes('error')) {
                        result = await fetchText(`${htApi}/subnetcalc/?q=${target}`);
                    }
                    break;
                case 'dns':
                    // DNS Lookup
                    result = await fetchText(`${htApi}/dnslookup/?q=${target}`);
                    break;
                case 'whois':
                    // Whois Lookup
                    result = await fetchText(`${htApi}/whois/?q=${target}`);
                    break;
                case 'headers':
                    // HTTP Headers extract
                    result = await fetchText(`${htApi}/httpheaders/?q=${target}`);
                    break;
                case 'fast_port':
                    // Local Heuristic Fast Port Scan using fetch (Top 20 Ports)
                    result = await localFastScanner(target);
                    break;
            }

            setOutput(`> root@kali:~# ${getCommand()}\n\n${result}`);

        } catch (e: any) {
            setOutput(`> root@kali:~# ${getCommand()}\n\nExecution Failed: ${e.message}\nNote: Some external APIs may rate-limit or fail on client-side networks.`);
        }

        setRunning(false);
    };

    const fetchText = async (url: string) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.text();
    };

    /**
     * Browser-based heuristic port scanner.
     * Cannot open raw TCP sockets, but can attempt HTTP fetches to common ports
     * and infer state via timeouts or CORS errors.
     */
    const localFastScanner = async (host: string) => {
        const ports = [21, 22, 23, 25, 53, 80, 110, 111, 135, 139, 143, 443, 445, 993, 995, 1723, 3306, 3389, 5900, 8080];
        let out = `Starting Local Heuristic Scan against ${host}...\nNote: Browser security prevents raw TCP connects. This uses HTTP inference.\n\nPORT     STATE   SERVICE (GUESSED)\n`;

        const scanPort = async (p: number) => {
            const start = performance.now();
            try {
                // We don't expect success, we expect CORS or fast network errors
                // If it times out, port is likely filtered/closed.
                // If it returns fast (even error), it's likely open but not HTTP.
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 1500);

                await fetch(`http://${host}:${p}`, {
                    mode: 'no-cors',
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                return { port: p, state: 'open (http)' };
            } catch (e: any) {
                const time = performance.now() - start;
                if (e.name === 'AbortError' || time > 1400) {
                    return { port: p, state: 'filtered/closed' };
                } else {
                    return { port: p, state: 'open (reject/cors)' };
                }
            }
        };

        const promises = ports.map(p => scanPort(p));
        const results = await Promise.all(promises);

        const openPorts = results.filter(r => r.state.includes('open'));
        openPorts.forEach(r => {
            out += `${r.port.toString().padEnd(8)} open    unknown\n`;
        });

        if (openPorts.length === 0) out += `All scanned ports appear closed or filtered on client-side.\n`;
        out += `\nScan done: 1 IP address scanned.\n`;

        return out;
    };

    const getCommand = () => {
        switch (activeTool) {
            case 'nmap': return `nmap -sV -Pn ${target}`;
            case 'ping': return `ping -c 4 ${target}`;
            case 'subnet': return `ipcalc ${target}`;
            case 'dns': return `dig any ${target}`;
            case 'whois': return `whois ${target}`;
            case 'headers': return `curl -I ${target}`;
            case 'fast_port': return `./fast-scan.sh ${target}`;
        }
    };

    const getToolDescription = () => {
        switch (activeTool) {
            case 'nmap': return 'Remote Nmap Scan via HackerTarget. Discovers open ports & services. (May be rate-limited)';
            case 'ping': return 'Sends 4 ICMP Echo requests to the target to check latency and packet loss.';
            case 'subnet': return 'Finds domains hosted on the same IP (Reverse IP) and calculates subnet ranges.';
            case 'dns': return 'Advanced DNS lookup (A, AAAA, MX, TXT records) and zone transfer attempts.';
            case 'whois': return 'Queries the public WHOIS database for domain registrar and ownership info.';
            case 'headers': return 'Fetches HTTP response headers to identify the web server and security headers.';
            case 'fast_port': return 'Local heuristic scanner. Uses your browser to probe top 20 ports. Bypasses some WAFs.';
        }
    };

    const tools = [
        { id: 'nmap', label: 'Nmap Scan', icon: <Terminal size={14} /> },
        { id: 'fast_port', label: 'Local Port Scan', icon: <Activity size={14} /> },
        { id: 'ping', label: 'Ping / ICMP', icon: <Activity size={14} /> },
        { id: 'subnet', label: 'IP / Subnet Mapper', icon: <Server size={14} /> },
        { id: 'dns', label: 'DNS Lookup', icon: <Globe size={14} /> },
        { id: 'whois', label: 'Whois Info', icon: <Search size={14} /> },
        { id: 'headers', label: 'Server Headers', icon: <Wifi size={14} /> },
    ];

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex flex-col gap-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <div className="flex items-center gap-2">
                    <Terminal className="text-green-400" size={16} />
                    <span className="font-bold text-gray-200 text-sm">Kali Suite</span>
                    <div className="w-px h-4 bg-white/10 mx-2" />
                    <input
                        value={target}
                        onChange={e => setTarget(e.target.value)}
                        placeholder="Enter IP or domain (e.g. 192.168.1.1 or target.com)"
                        className="flex-1 bg-slate-900 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 focus:border-green-500 outline-none placeholder-gray-600"
                    />
                    {!running ? (
                        <button onClick={runTool} disabled={!target} className="btn bg-green-600 hover:bg-green-500 text-white px-4 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-40 border-none shadow-lg transition-transform active:scale-95">
                            <Play size={12} /> Execute
                        </button>
                    ) : (
                        <button onClick={() => setRunning(false)} className="btn px-4 py-1.5 text-xs flex items-center gap-1.5 bg-red-500/20 text-red-400 border border-red-500/30">
                            <Square size={12} /> Stop
                        </button>
                    )}
                </div>
                <div className="text-[10px] text-gray-400 bg-black/20 px-2 py-1 rounded w-fit border border-white/5">
                    <span className="text-green-400 font-bold mr-1">Info:</span> {getToolDescription()}
                </div>
            </div>

            <div className="flex flex-1 gap-3 min-h-0">
                {/* Tools Sidebar */}
                <div className="w-48 flex flex-col gap-1 overflow-y-auto pr-1">
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-2 mb-1">Modules</div>
                    {tools.map(tool => (
                        <button
                            key={tool.id}
                            onClick={() => setActiveTool(tool.id as KaliTool)}
                            className={`flex items-center gap-2 px-3 py-2 text-xs rounded-lg transition-colors text-left ${activeTool === tool.id ? 'bg-green-500/10 text-green-400 border border-green-500/20 shadow-[0_0_10px_rgba(74,222,128,0.1)]' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200 border border-transparent'}`}
                        >
                            {tool.icon} {tool.label}
                        </button>
                    ))}
                </div>

                {/* Terminal Output */}
                <div className="flex-1 rounded-lg bg-[#0a0a0a] border border-gray-800 p-1 flex flex-col font-mono relative overflow-hidden shadow-xl">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-900/50 border-b border-gray-800 absolute top-0 left-0 right-0">
                        <div className="flex gap-1.5">
                            <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
                            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></div>
                            <div className="w-2.5 h-2.5 rounded-full bg-green-500/80"></div>
                        </div>
                        <span className="text-[10px] text-gray-500 flex-1 text-center select-none font-sans">kali@browser:~</span>
                    </div>
                    <textarea
                        value={output}
                        readOnly
                        className="flex-1 bg-transparent text-[#4ade80] text-[11px] p-4 pt-10 outline-none resize-none selection:bg-green-500/30"
                        spellCheck={false}
                    />
                </div>
            </div>
        </div>
    );
};
