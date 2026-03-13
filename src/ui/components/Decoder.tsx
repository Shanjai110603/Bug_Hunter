import { useState } from 'react';
import { ArrowRight, Copy, RotateCcw } from 'lucide-react';

type EncodingType = 'base64_encode' | 'base64_decode' | 'url_encode' | 'url_decode'
    | 'html_encode' | 'html_decode' | 'hex_encode' | 'hex_decode'
    | 'unicode_encode' | 'unicode_decode' | 'jwt_decode'
    | 'sha256' | 'sha1' | 'md5';

const ENCODINGS: { label: string; value: EncodingType }[] = [
    { label: 'Base64 Encode', value: 'base64_encode' },
    { label: 'Base64 Decode', value: 'base64_decode' },
    { label: 'URL Encode', value: 'url_encode' },
    { label: 'URL Decode', value: 'url_decode' },
    { label: 'HTML Encode', value: 'html_encode' },
    { label: 'HTML Decode', value: 'html_decode' },
    { label: 'Hex Encode', value: 'hex_encode' },
    { label: 'Hex Decode', value: 'hex_decode' },
    { label: 'Unicode Escape', value: 'unicode_encode' },
    { label: 'Unicode Unescape', value: 'unicode_decode' },
    { label: 'JWT Decode', value: 'jwt_decode' },
    { label: 'SHA-256 Hash', value: 'sha256' },
    { label: 'SHA-1 Hash', value: 'sha1' },
];

export const Decoder = () => {
    const [input, setInput] = useState('');
    const [output, setOutput] = useState('');
    const [encoding, setEncoding] = useState<EncodingType>('base64_encode');

    const transform = async () => {
        try {
            let result = '';
            switch (encoding) {
                case 'base64_encode':
                    result = btoa(unescape(encodeURIComponent(input)));
                    break;
                case 'base64_decode':
                    result = decodeURIComponent(escape(atob(input.trim())));
                    break;
                case 'url_encode':
                    result = encodeURIComponent(input);
                    break;
                case 'url_decode':
                    result = decodeURIComponent(input);
                    break;
                case 'html_encode':
                    result = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
                    break;
                case 'html_decode': {
                    const doc = new DOMParser().parseFromString(input, 'text/html');
                    result = doc.body.textContent || '';
                    break;
                }
                case 'hex_encode':
                    result = Array.from(new TextEncoder().encode(input))
                        .map(b => b.toString(16).padStart(2, '0')).join(' ');
                    break;
                case 'hex_decode':
                    result = new TextDecoder().decode(
                        new Uint8Array(input.trim().split(/[\s,]+/).map(h => parseInt(h, 16)))
                    );
                    break;
                case 'unicode_encode':
                    result = Array.from(input).map(c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
                    break;
                case 'unicode_decode':
                    result = input.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
                    break;
                case 'jwt_decode': {
                    const parts = input.trim().split('.');
                    if (parts.length >= 2) {
                        const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
                        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
                        result = `=== HEADER ===\n${JSON.stringify(header, null, 2)}\n\n=== PAYLOAD ===\n${JSON.stringify(payload, null, 2)}`;
                        if (payload.exp) result += `\n\n=== EXPIRY ===\n${new Date(payload.exp * 1000).toISOString()}`;
                        if (payload.iat) result += `\nIssued: ${new Date(payload.iat * 1000).toISOString()}`;
                    } else {
                        result = 'Invalid JWT format (expected 3 dot-separated parts)';
                    }
                    break;
                }
                case 'sha256':
                case 'sha1': {
                    const algo = encoding === 'sha256' ? 'SHA-256' : 'SHA-1';
                    const data = new TextEncoder().encode(input);
                    const hash = await crypto.subtle.digest(algo, data);
                    result = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
                    break;
                }
                default:
                    result = input;
            }
            setOutput(result);
        } catch (e: any) {
            setOutput(`Error: ${e.message}`);
        }
    };

    const swap = () => {
        setInput(output);
        setOutput('');
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg border border-white/10">
                <select value={encoding} onChange={e => setEncoding(e.target.value as EncodingType)}
                    className="bg-slate-800 border border-white/10 text-white text-xs rounded px-2 py-1.5 outline-none">
                    {ENCODINGS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                </select>
                <button onClick={transform} className="btn btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5">
                    <ArrowRight size={12} /> Transform
                </button>
                <button onClick={swap} className="text-gray-400 hover:text-white" title="Swap (output → input)">
                    <RotateCcw size={14} />
                </button>
            </div>

            <div className="flex-1 grid grid-rows-2 gap-3 min-h-0">
                <div className="flex flex-col border border-white/10 rounded-lg overflow-hidden">
                    <div className="px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase text-gray-400">Input</div>
                    <textarea value={input} onChange={e => setInput(e.target.value)}
                        className="flex-1 bg-slate-900 text-xs font-mono text-gray-300 p-3 resize-none outline-none"
                        placeholder="Enter text to encode/decode..." spellCheck={false} />
                </div>
                <div className="flex flex-col border border-white/10 rounded-lg overflow-hidden">
                    <div className="flex items-center px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase text-gray-400">
                        <span>Output</span>
                        <div className="flex-1" />
                        {output && <button onClick={() => navigator.clipboard.writeText(output)} className="hover:text-white" title="Copy"><Copy size={12} /></button>}
                    </div>
                    <pre className="flex-1 bg-slate-900 text-xs font-mono text-gray-300 p-3 overflow-auto whitespace-pre-wrap">
                        {output || 'Transform result will appear here...'}
                    </pre>
                </div>
            </div>
        </div>
    );
};
