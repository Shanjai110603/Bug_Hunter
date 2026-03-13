import { useState, useEffect } from 'react';
import { Database, Play, AlertTriangle } from 'lucide-react';

export const GraphQLExplorer = () => {
    const [targetUrl, setTargetUrl] = useState('');
    const [running, setRunning] = useState(false);
    const [schema, setSchema] = useState<any>(null);
    const [log, setLog] = useState('');
    const [activeTab, setActiveTab] = useState<'log' | 'schema'>('log');

    useEffect(() => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.url && !tabs[0].url.startsWith('chrome://')) {
                try {
                    const u = new URL(tabs[0].url);
                    // Guess common graphql endpoint
                    setTargetUrl(`${u.protocol}//${u.host}/graphql`);
                } catch { }
            }
        });
    }, []);

    const addLog = (msg: string) => setLog(prev => prev + msg + '\n');

    const INTROSPECTION_QUERY = `
    query IntrospectionQuery {
      __schema {
        queryType { name }
        mutationType { name }
        subscriptionType { name }
        types {
          ...FullType
        }
      }
    }
    fragment FullType on __Type {
      kind
      name
      description
      fields(includeDeprecated: true) {
        name
        description
        args {
          ...InputValue
        }
        type {
          ...TypeRef
        }
        isDeprecated
        deprecationReason
      }
      inputFields {
        ...InputValue
      }
      interfaces {
        ...TypeRef
      }
      enumValues(includeDeprecated: true) {
        name
        description
        isDeprecated
        deprecationReason
      }
      possibleTypes {
        ...TypeRef
      }
    }
    fragment InputValue on __InputValue {
      name
      description
      type { ...TypeRef }
      defaultValue
    }
    fragment TypeRef on __Type {
      kind
      name
      ofType {
        kind
        name
        ofType {
          kind
          name
          ofType {
            kind
            name
            ofType {
              kind
              name
              ofType {
                kind
                name
                ofType {
                  kind
                  name
                  ofType {
                    kind
                    name
                  }
                }
              }
            }
          }
        }
      }
    }
    `;

    const runAttack = async () => {
        if (!targetUrl) return;
        setRunning(true);
        setLog('');
        setSchema(null);
        setActiveTab('log');

        addLog(`[*] Targeting GraphQL endpoint: ${targetUrl}`);
        addLog(`[*] Sending Full Introspection Query to dump schema...`);

        try {
            const res = await fetch(targetUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    query: INTROSPECTION_QUERY,
                    operationName: "IntrospectionQuery"
                })
            });

            addLog(`[*] Received HTTP ${res.status}`);

            if (!res.ok) {
                 addLog(`[-] Error: Endpoint returned status ${res.status}. It may not exist, require auth, or block introspection.`);
                 setRunning(false);
                 return;
            }

            const data = await res.json();

            if (data.errors) {
                addLog(`[-] GraphQL returned errors: Introspection is likely disabled.`);
                addLog(JSON.stringify(data.errors, null, 2));
            } else if (data.data && data.data.__schema) {
                addLog(`[+] Introspection Successful! Target leaked its entire schema.`);
                addLog(`[+] Extracted ${data.data.__schema.types.length} types/objects.`);
                setSchema(data.data.__schema);
                // Switch to schema view automatically on success
                setTimeout(() => setActiveTab('schema'), 1000);
            } else {
                addLog(`[-] Unexpected response format.`);
            }

        } catch (e: any) {
             addLog(`[-] Network error or CORS restriction block: ${e.message}`);
             addLog(`[-] Note: Extensions cannot always bypass CORS on POST requests natively without background routing.`);
        }

        setRunning(false);
    };

    return (
        <div className="h-full flex flex-col gap-3">
            <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-lg border border-white/10 shrink-0">
                <div className="flex items-center gap-2 mb-1">
                    <Database className="text-[#e535ab] shrink-0" size={18} />
                    <div>
                        <h2 className="text-sm font-bold text-gray-200 leading-tight">GraphQL Auto-Pwn</h2>
                        <span className="text-[10px] text-gray-400">Discover and dump GraphQL schemas via unauthenticated Introspection attacks.</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <input
                        value={targetUrl}
                        onChange={e => setTargetUrl(e.target.value)}
                        placeholder="https://target.com/graphql"
                        className="flex-1 bg-slate-900 border border-white/10 text-white text-xs font-mono rounded px-3 py-2 outline-none focus:border-[#e535ab]"
                        disabled={running}
                    />
                    <button 
                        onClick={runAttack} 
                        disabled={!targetUrl || running} 
                        className="btn bg-[#e535ab] hover:bg-[#d42c9f] text-white px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-40 border-none transition-all shadow-lg shadow-[#e535ab]/20 active:scale-95"
                    >
                        <Play size={12} fill="currentColor" /> {running ? 'Attacking...' : 'Dump Schema'}
                    </button>
                </div>
            </div>

            <div className="flex border-b border-[var(--border-base)] pb-2 px-1 gap-4 shrink-0 mt-2">
                <button
                    onClick={() => setActiveTab('log')}
                    className={`text-[11px] font-bold uppercase tracking-wider pb-1 transition-colors relative ${activeTab === 'log' ? 'text-[#e535ab]' : 'text-[var(--text-secondary)] hover:text-white'}`}
                >
                    Attack Log
                    {activeTab === 'log' && <div className="absolute bottom-[-9px] left-0 right-0 h-[2px] bg-[#e535ab]"></div>}
                </button>
                <button
                    onClick={() => setActiveTab('schema')}
                    disabled={!schema}
                    className={`text-[11px] font-bold uppercase tracking-wider pb-1 transition-colors relative ${activeTab === 'schema' ? 'text-[#e535ab]' : 'text-[var(--text-secondary)] hover:text-white disabled:opacity-30'}`}
                >
                    Schema Viewer {schema && <span className="ml-1 bg-[#e535ab]/20 text-[#e535ab] px-1.5 py-0.5 rounded-full text-[9px]">{schema.types.length}</span>}
                    {activeTab === 'schema' && <div className="absolute bottom-[-9px] left-0 right-0 h-[2px] bg-[#e535ab]"></div>}
                </button>
            </div>

            <div className="flex-1 min-h-0 bg-[#0a0a0a] rounded-lg border border-gray-800 overflow-hidden relative shadow-xl">
                {activeTab === 'log' && (
                    <textarea
                        value={log}
                        readOnly
                        className="w-full h-full bg-transparent text-[#e535ab] font-mono text-[11px] p-4 outline-none resize-none scrollbar-thin scrollbar-thumb-gray-800"
                        spellCheck={false}
                        placeholder="Waiting for attack execution..."
                    />
                )}
                {activeTab === 'schema' && schema && (
                    <div className="w-full h-full overflow-auto p-4 scrollbar-thin scrollbar-thumb-gray-800 text-xs">
                        {/* Basic JSON view of the schema dump for now to prevent massive UI freezes on huge APIs */}
                        <div className="flex items-center gap-2 mb-3 bg-red-500/10 border border-red-500/30 text-red-400 p-2 rounded text-[10px]">
                            <AlertTriangle size={14} /> Schema exposed! Contains {schema.types.filter((t:any) => !t.name.startsWith('__')).length} non-system types.
                        </div>
                        <pre className="text-gray-300 font-mono text-[10px] leading-relaxed">
                            {JSON.stringify(schema, null, 2)}
                        </pre>
                    </div>
                )}
            </div>
        </div>
    );
};
