import { useState } from 'react';
import { ArrowLeftRight, Copy } from 'lucide-react';

export const Comparer = () => {
    const [left, setLeft] = useState('');
    const [right, setRight] = useState('');
    const [diffResult, setDiffResult] = useState<DiffLine[]>([]);

    interface DiffLine {
        type: 'same' | 'add' | 'remove' | 'change';
        lineNum: number;
        left?: string;
        right?: string;
        content: string;
    }

    const computeDiff = () => {
        const leftLines = left.split('\n');
        const rightLines = right.split('\n');
        const maxLen = Math.max(leftLines.length, rightLines.length);
        const result: DiffLine[] = [];

        for (let i = 0; i < maxLen; i++) {
            const l = leftLines[i];
            const r = rightLines[i];

            if (l === undefined && r !== undefined) {
                result.push({ type: 'add', lineNum: i + 1, right: r, content: r });
            } else if (l !== undefined && r === undefined) {
                result.push({ type: 'remove', lineNum: i + 1, left: l, content: l });
            } else if (l === r) {
                result.push({ type: 'same', lineNum: i + 1, left: l, right: r, content: l! });
            } else {
                result.push({ type: 'change', lineNum: i + 1, left: l, right: r, content: `${l} → ${r}` });
            }
        }

        setDiffResult(result);
    };

    const stats = {
        same: diffResult.filter(d => d.type === 'same').length,
        added: diffResult.filter(d => d.type === 'add').length,
        removed: diffResult.filter(d => d.type === 'remove').length,
        changed: diffResult.filter(d => d.type === 'change').length,
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <button onClick={computeDiff} className="btn btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5"
                    disabled={!left && !right}>
                    <ArrowLeftRight size={12} /> Compare
                </button>
                {diffResult.length > 0 && (
                    <div className="flex items-center gap-3 text-[10px]">
                        <span className="text-gray-400">Same: <strong className="text-gray-200">{stats.same}</strong></span>
                        <span className="text-green-400">Added: <strong>{stats.added}</strong></span>
                        <span className="text-red-400">Removed: <strong>{stats.removed}</strong></span>
                        <span className="text-yellow-400">Changed: <strong>{stats.changed}</strong></span>
                    </div>
                )}
            </div>

            {/* Input panels */}
            <div className="flex-1 grid grid-cols-2 gap-3 min-h-0">
                <div className="flex flex-col border border-white/10 rounded-lg overflow-hidden">
                    <div className="px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase text-gray-400 flex items-center">
                        Item 1 (Original)
                        <div className="flex-1" />
                        {left && <button onClick={() => navigator.clipboard.writeText(left)} className="hover:text-white"><Copy size={10} /></button>}
                    </div>
                    <textarea value={left} onChange={e => setLeft(e.target.value)}
                        className="flex-1 bg-slate-900 text-xs font-mono text-gray-300 p-3 resize-none outline-none"
                        placeholder="Paste first response/text here..." spellCheck={false} />
                </div>
                <div className="flex flex-col border border-white/10 rounded-lg overflow-hidden">
                    <div className="px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase text-gray-400 flex items-center">
                        Item 2 (Modified)
                        <div className="flex-1" />
                        {right && <button onClick={() => navigator.clipboard.writeText(right)} className="hover:text-white"><Copy size={10} /></button>}
                    </div>
                    <textarea value={right} onChange={e => setRight(e.target.value)}
                        className="flex-1 bg-slate-900 text-xs font-mono text-gray-300 p-3 resize-none outline-none"
                        placeholder="Paste second response/text here..." spellCheck={false} />
                </div>
            </div>

            {/* Diff output */}
            {diffResult.length > 0 && (
                <div className="border border-white/10 rounded-lg overflow-auto max-h-48">
                    <div className="px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase text-gray-400 sticky top-0">
                        Diff Result
                    </div>
                    <div className="font-mono text-[11px]">
                        {diffResult.map((line, i) => (
                            <div key={i} className={`px-3 py-0.5 flex gap-2 ${line.type === 'add' ? 'bg-green-500/10 text-green-300' :
                                line.type === 'remove' ? 'bg-red-500/10 text-red-300' :
                                    line.type === 'change' ? 'bg-yellow-500/10 text-yellow-300' :
                                        'text-gray-500'
                                }`}>
                                <span className="w-8 text-right text-gray-600 shrink-0">{line.lineNum}</span>
                                <span className="w-4 shrink-0 font-bold">
                                    {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : line.type === 'change' ? '~' : ' '}
                                </span>
                                <span className="truncate">{line.type === 'change' ? `${line.left}  →  ${line.right}` : line.content}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
