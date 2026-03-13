import { useState } from 'react';
import { Play, BarChart3, AlertTriangle } from 'lucide-react';

interface TokenSample {
    value: string;
    timestamp: number;
}

interface AnalysisResult {
    entropy: number;
    charDistribution: Record<string, number>;
    length: { min: number; max: number; avg: number };
    duplicates: number;
    verdict: 'STRONG' | 'WEAK' | 'INSUFFICIENT';
    issues: string[];
}

export const Sequencer = () => {
    const [cookieName, setCookieName] = useState('');
    const [targetUrl, setTargetUrl] = useState('');
    const [sampleCount, setSampleCount] = useState(20);
    const [samples, setSamples] = useState<TokenSample[]>([]);
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const [running, setRunning] = useState(false);
    const [manualTokens, setManualTokens] = useState('');

    const collectSamples = async () => {
        if (!targetUrl) return;
        setRunning(true);
        const newSamples: TokenSample[] = [];

        for (let i = 0; i < sampleCount; i++) {
            try {
                const res = await fetch(targetUrl, { credentials: 'include' });
                const setCookie = res.headers.get('set-cookie') || '';
                const allCookies = document.cookie;

                let tokenValue = '';
                if (cookieName) {
                    const match = (setCookie + '; ' + allCookies).match(new RegExp(cookieName + '=([^;\\s]+)'));
                    if (match) tokenValue = match[1];
                }

                // If no cookie found, use response header values as tokens
                if (!tokenValue) {
                    const xReqId = res.headers.get('x-request-id') || res.headers.get('x-trace-id') || '';
                    tokenValue = xReqId || `sample-${i}-${Date.now()}`;
                }

                newSamples.push({ value: tokenValue, timestamp: Date.now() });
            } catch {
                // silently skip failed requests
            }
            await new Promise(r => setTimeout(r, 200));
        }

        setSamples(newSamples);
        if (newSamples.length > 0) {
            setAnalysis(analyzeTokens(newSamples.map(s => s.value)));
        }
        setRunning(false);
    };

    const analyzeManual = () => {
        const tokens = manualTokens.split('\n').filter(Boolean).map(t => t.trim());
        if (tokens.length < 2) return;
        setSamples(tokens.map(value => ({ value, timestamp: Date.now() })));
        setAnalysis(analyzeTokens(tokens));
    };

    const analyzeTokens = (tokens: string[]): AnalysisResult => {
        const issues: string[] = [];

        // Length analysis
        const lengths = tokens.map(t => t.length);
        const minLen = Math.min(...lengths);
        const maxLen = Math.max(...lengths);
        const avgLen = lengths.reduce((a, b) => a + b, 0) / lengths.length;

        if (avgLen < 16) issues.push('Token length is very short (<16 chars). Easy to brute force.');
        if (minLen !== maxLen) issues.push(`Inconsistent token lengths (${minLen}-${maxLen}). May indicate weak generation.`);

        // Duplicate detection
        const unique = new Set(tokens);
        const duplicates = tokens.length - unique.size;
        if (duplicates > 0) issues.push(`${duplicates} duplicate tokens found! Token generation is NOT random.`);

        // Character distribution
        const charDist: Record<string, number> = {};
        const allChars = tokens.join('');
        for (const c of allChars) {
            charDist[c] = (charDist[c] || 0) + 1;
        }

        // Shannon entropy
        const total = allChars.length;
        let entropy = 0;
        for (const count of Object.values(charDist)) {
            const p = count / total;
            if (p > 0) entropy -= p * Math.log2(p);
        }

        // Character set analysis
        const charSetSize = Object.keys(charDist).length;
        if (charSetSize < 16) issues.push(`Only ${charSetSize} unique characters used. Limited character set reduces entropy.`);

        // Sequential pattern detection
        const sequentialCount = tokens.filter((t, i) => {
            if (i === 0) return false;
            const prev = tokens[i - 1];
            // Check if tokens are incrementing numbers
            const numCurr = parseInt(t, 10);
            const numPrev = parseInt(prev, 10);
            return !isNaN(numCurr) && !isNaN(numPrev) && numCurr === numPrev + 1;
        }).length;

        if (sequentialCount > tokens.length * 0.3) {
            issues.push('Sequential/incrementing pattern detected. Tokens are predictable!');
        }

        // Verdict
        let verdict: 'STRONG' | 'WEAK' | 'INSUFFICIENT' = 'STRONG';
        if (tokens.length < 5) verdict = 'INSUFFICIENT';
        else if (entropy < 3.0 || duplicates > 0 || issues.length > 2) verdict = 'WEAK';

        return {
            entropy: Math.round(entropy * 100) / 100,
            charDistribution: charDist,
            length: { min: minLen, max: maxLen, avg: Math.round(avgLen) },
            duplicates,
            verdict,
            issues
        };
    };

    return (
        <div className="h-full flex flex-col gap-3">
            {/* Collection Config */}
            <div className="space-y-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <div className="text-[10px] font-bold uppercase text-gray-400 mb-2">Auto-Collect Tokens</div>
                <div className="flex items-center gap-2">
                    <input value={targetUrl} onChange={e => setTargetUrl(e.target.value)}
                        placeholder="https://target.com/login (URL to request)"
                        className="flex-1 bg-slate-800 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 outline-none placeholder-gray-500" />
                    <input value={cookieName} onChange={e => setCookieName(e.target.value)}
                        placeholder="session_id"
                        className="w-32 bg-slate-800 border border-white/10 text-white text-xs font-mono rounded px-3 py-1.5 outline-none placeholder-gray-500" />
                    <input type="number" value={sampleCount} onChange={e => setSampleCount(parseInt(e.target.value) || 10)}
                        min={5} max={100}
                        className="w-16 bg-slate-800 border border-white/10 text-white text-xs rounded px-2 py-1.5 outline-none text-center" />
                    <button onClick={collectSamples} disabled={running || !targetUrl}
                        className="btn btn-primary px-3 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-40">
                        <Play size={12} /> {running ? 'Collecting...' : 'Collect'}
                    </button>
                </div>
                <div className="text-[10px] font-bold uppercase text-gray-400 mt-3 mb-1">Or Paste Tokens Manually</div>
                <div className="flex gap-2">
                    <textarea value={manualTokens} onChange={e => setManualTokens(e.target.value)}
                        placeholder="Paste one token per line..."
                        className="flex-1 h-16 bg-slate-800 border border-white/10 text-xs font-mono text-gray-300 rounded p-2 resize-none outline-none" />
                    <button onClick={analyzeManual} disabled={!manualTokens.trim()}
                        className="btn btn-secondary px-3 py-1.5 text-xs self-end disabled:opacity-40">
                        <BarChart3 size={12} /> Analyze
                    </button>
                </div>
            </div>

            {/* Analysis Results */}
            {analysis && (
                <div className="flex-1 overflow-auto space-y-3">
                    <div className={`p-4 rounded-lg border ${analysis.verdict === 'STRONG' ? 'bg-green-500/10 border-green-500/20' : analysis.verdict === 'WEAK' ? 'bg-red-500/10 border-red-500/20' : 'bg-yellow-500/10 border-yellow-500/20'}`}>
                        <div className="flex items-center gap-2 mb-2">
                            {analysis.verdict === 'WEAK' ? <AlertTriangle size={16} className="text-red-400" /> : <BarChart3 size={16} className="text-green-400" />}
                            <span className={`text-sm font-bold ${analysis.verdict === 'STRONG' ? 'text-green-400' : analysis.verdict === 'WEAK' ? 'text-red-400' : 'text-yellow-400'}`}>
                                Token Randomness: {analysis.verdict}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-xs">
                            <div><span className="text-gray-500">Shannon Entropy:</span> <span className="font-bold text-white">{analysis.entropy} bits</span></div>
                            <div><span className="text-gray-500">Avg Length:</span> <span className="font-bold text-white">{analysis.length.avg} chars</span></div>
                            <div><span className="text-gray-500">Duplicates:</span> <span className={`font-bold ${analysis.duplicates > 0 ? 'text-red-400' : 'text-green-400'}`}>{analysis.duplicates}</span></div>
                        </div>
                    </div>

                    {analysis.issues.length > 0 && (
                        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="text-[10px] font-bold uppercase text-gray-400 mb-2">Issues Found</div>
                            {analysis.issues.map((issue, i) => (
                                <div key={i} className="flex items-start gap-2 text-xs text-red-300 mb-1">
                                    <AlertTriangle size={12} className="text-red-400 mt-0.5 shrink-0" />
                                    {issue}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="text-[10px] font-bold uppercase text-gray-400 mb-2">Collected Samples ({samples.length})</div>
                        <div className="max-h-32 overflow-y-auto space-y-0.5">
                            {samples.map((s, i) => (
                                <div key={i} className="text-[10px] font-mono text-gray-400 truncate">{i + 1}. {s.value}</div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
