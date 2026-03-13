import { useState, useMemo } from 'react';
import { Key, Unlock, AlertTriangle, Hash, Copy, Check } from 'lucide-react';

export const JWTAttacker = () => {
    const [token, setToken] = useState('');
    const [headerStr, setHeaderStr] = useState('');
    const [payloadStr, setPayloadStr] = useState('');
    const [signature, setSignature] = useState('');
    const [secret, setSecret] = useState('');
    const [isForged, setIsForged] = useState(false);
    const [copied, setCopied] = useState(false);

    // Decode token whenever it changes
    useMemo(() => {
        if (!token && !isForged) {
            setHeaderStr('');
            setPayloadStr('');
            setSignature('');
            return;
        }

        if (isForged) return; // Don't decode if we are actively forging a new one

        try {
            const parts = token.split('.');
            if (parts.length === 3) {
                setHeaderStr(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
                setPayloadStr(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
                setSignature(parts[2]);
            } else if (parts.length === 2 && token.endsWith('.')) {
                // Alg none token
                setHeaderStr(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
                setPayloadStr(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
                setSignature('');
            }
        } catch {
            // Invalid base64, keep current state or clear
        }
    }, [token, isForged]);

    const base64UrlEncode = (str: string) => {
        try {
            return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        } catch { return ''; }
    };

    const handleForgeNone = () => {
        try {
            // Parse current header to modify it
            let headerObj = JSON.parse(headerStr);
            headerObj.alg = 'none'; // Change signature algorithm to none
            const newHeader = JSON.stringify(headerObj);
            
            setHeaderStr(newHeader);
            setIsForged(true);

            // Rebuild token without signature
            const encodedHeader = base64UrlEncode(newHeader);
            const encodedPayload = base64UrlEncode(payloadStr);
            
            setToken(`${encodedHeader}.${encodedPayload}.`);
            setSignature('');
        } catch (e) {
            alert('Invalid JSON in Header or Payload. Cannot forge.');
        }
    };

    const handleUpdateToken = () => {
        try {
            JSON.parse(headerStr);
            JSON.parse(payloadStr);

            setIsForged(true);
            const encodedHeader = base64UrlEncode(headerStr);
            const encodedPayload = base64UrlEncode(payloadStr);
            
            // Note: in a pure client-side tool without crypto libraries for all algos, 
            // we can't easily sign with HS256/RS256 without subtle WebCrypto API code.
            // For now, we allow updating the text, but the signature remains the old one 
            // (meaning it will be invalid unless doing 'none' attack or knowing the secret).
            // A perfect tool would implement HMAC-SHA256 here if the secret is provided.
            
            setToken(`${encodedHeader}.${encodedPayload}.${signature}`);
        } catch {
             alert('Ensure Header and Payload are valid JSON.');
        }
    };

    const copyToken = () => {
        navigator.clipboard.writeText(token);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex items-center gap-2 mb-1">
                    <Key className="text-pink-400 shrink-0" size={18} />
                    <div>
                        <h2 className="text-sm font-bold text-gray-200 leading-tight">JWT Attacker & Forger</h2>
                        <span className="text-[10px] text-gray-400">Decode, tamper with claims, and forge JSON Web Tokens (e.g., alg: none attacks).</span>
                    </div>
                </div>

                <div className="relative group">
                    <textarea
                        value={token}
                        onChange={(e) => { setToken(e.target.value); setIsForged(false); }}
                        placeholder="Paste eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        className="w-full bg-slate-900 border border-white/10 text-white text-[11px] font-mono rounded-lg px-3 py-2 outline-none focus:border-pink-500 min-h-[60px] resize-y scrollbar-thin break-all"
                        spellCheck={false}
                    />
                    {token && (
                        <button
                            onClick={copyToken}
                            className="absolute top-2 right-2 p-1.5 bg-white/10 hover:bg-white/20 rounded border border-white/10 text-gray-300 transition-colors backdrop-blur-sm"
                            title="Copy Token"
                        >
                            {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                        </button>
                    )}
                </div>

                <div className="flex gap-2">
                    <button onClick={handleForgeNone} disabled={!headerStr} className="btn bg-pink-600/20 hover:bg-pink-600/40 border border-pink-500/30 text-pink-300 px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider disabled:opacity-40 transition-colors">
                        <Unlock size={12} className="inline mr-1" />
                        Attack: alg=none
                    </button>
                    <button onClick={handleUpdateToken} disabled={!headerStr} className="btn bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider disabled:opacity-40 transition-colors">
                        <Hash size={12} className="inline mr-1" />
                        Apply Edits (Unsigned)
                    </button>
                </div>
            </div>

            <div className="flex-1 grid grid-rows-3 gap-3 min-h-0">
                {/* Header */}
                <div className="flex flex-col rounded-lg border border-pink-500/30 bg-pink-500/5 relative overflow-hidden">
                    <div className="px-3 py-1 bg-pink-500/10 border-b border-pink-500/20 text-[10px] font-bold text-pink-400 uppercase tracking-widest">
                        Header (Algorithm & Type)
                    </div>
                    <textarea
                        value={headerStr}
                        onChange={(e) => setHeaderStr(e.target.value)}
                        className="flex-1 bg-transparent text-pink-300 text-[11px] font-mono p-3 outline-none resize-none"
                        spellCheck={false}
                    />
                </div>

                {/* Payload */}
                <div className="flex flex-col rounded-lg border border-purple-500/30 bg-purple-500/5 relative overflow-hidden">
                     <div className="px-3 py-1 bg-purple-500/10 border-b border-purple-500/20 text-[10px] font-bold text-purple-400 uppercase tracking-widest flex justify-between">
                        <span>Payload (Data & Claims)</span>
                        {payloadStr && payloadStr.includes('admin') && <AlertTriangle size={12} className="animate-pulse" />}
                    </div>
                    <textarea
                        value={payloadStr}
                        onChange={(e) => setPayloadStr(e.target.value)}
                        className="flex-1 bg-transparent text-purple-300 text-[11px] font-mono p-3 outline-none resize-none"
                        spellCheck={false}
                    />
                </div>

                {/* Signature */}
                <div className="flex flex-col rounded-lg border border-teal-500/30 bg-teal-500/5 relative overflow-hidden">
                     <div className="px-3 py-1 bg-teal-500/10 border-b border-teal-500/20 text-[10px] font-bold text-teal-400 uppercase tracking-widest flex justify-between items-center">
                        Signature
                        <div className="flex items-center gap-1">
                             <input 
                                placeholder="Secret Key (Optional)" 
                                value={secret} 
                                onChange={e => setSecret(e.target.value)}
                                className="bg-black/40 border border-teal-500/30 rounded px-1.5 py-0.5 text-[9px] text-teal-200 outline-none w-32 focus:border-teal-400"
                            />
                        </div>
                    </div>
                    <textarea
                        value={signature}
                        onChange={(e) => setSignature(e.target.value)}
                        className="flex-1 bg-transparent text-teal-300 text-[11px] font-mono break-all p-3 outline-none resize-none"
                        spellCheck={false}
                        disabled={isForged}
                    />
                </div>
            </div>
        </div>
    );
};
