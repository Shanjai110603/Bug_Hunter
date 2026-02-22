import { useState, useEffect } from 'react';
import { ExternalLink, Search, Globe, Database, ShieldAlert } from 'lucide-react';

interface Dork {
    label: string;
    query: string;
    desc: string;
}

export const Recon = () => {
    const [domain, setDomain] = useState<string>('');

    useEffect(() => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.url) {
                const u = new URL(tabs[0].url);
                setDomain(u.hostname);
            }
        });
    }, []);

    const openLink = (target: string) => {
        let finalUrl = '';
        switch (target) {
            case 'wayback':
                finalUrl = `https://web.archive.org/web/*/${domain}`;
                break;
            case 'crtsh':
                finalUrl = `https://crt.sh/?q=${domain}`;
                break;
            case 'shodan':
                finalUrl = `https://www.shodan.io/search?query=${domain}`;
                break;
            case 'virustotal':
                finalUrl = `https://www.virustotal.com/gui/domain/${domain}`;
                break;
            case 'builtwith':
                finalUrl = `https://builtwith.com/${domain}`;
                break;
            case 'securitytrails':
                finalUrl = `https://securitytrails.com/domain/${domain}/dns`;
                break;
        }
        if (finalUrl) window.open(finalUrl, '_blank');
    };

    const dorks: Dork[] = [
        { label: 'Log Files', query: 'site:DOMAIN ext:log | ext:txt | ext:conf | ext:cnf | ext:ini | ext:env', desc: 'Exposed configuration and log files' },
        { label: 'Database Files', query: 'site:DOMAIN ext:sql | ext:dbf | ext:mdb', desc: 'Exposed database dumps' },
        { label: 'Backup Files', query: 'site:DOMAIN ext:bkf | ext:bkp | ext:bak | ext:old | ext:backup', desc: 'Forgotten backup files' },
        { label: 'Exposed Git', query: 'site:DOMAIN intext:"index of" .git', desc: 'Publicly accessible .git folder' },
        { label: 'Public S3 Buckets', query: 'site:s3.amazonaws.com "DOMAIN"', desc: 'S3 buckets related to the target' },
        { label: 'Login Pages', query: 'site:DOMAIN inurl:login | inurl:signin | intitle:Login | intitle:"Sign In" | inurl:auth', desc: 'Admin or User login portals' },
        { label: 'PHP Info', query: 'site:DOMAIN ext:php intitle:phpinfo "PHP Version"', desc: 'Exposed phpinfo() pages' },
        { label: 'Wordpress', query: 'site:DOMAIN inurl:wp-content | inurl:wp-includes', desc: 'Wordpress installation paths' },
    ];

    const openDork = (query: string) => {
        const q = query.replace(/DOMAIN/g, domain);
        window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, '_blank');
    };

    return (
        <div className="p-4 space-y-6">
            <div className="flex items-center gap-2 mb-4">
                <Globe className="text-blue-400" size={20} />
                <div>
                    <h2 className="text-xl font-bold text-white">Reconnaissance</h2>
                    <p className="text-xs text-gray-400 font-mono">{domain}</p>
                </div>
            </div>

            {/* External Tools Grid */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 px-1">
                    <Database size={14} className="text-indigo-400" /> Passive Intel
                </h3>
                <div className="grid grid-cols-2 gap-3">
                    <ToolCard
                        icon="🏛️"
                        label="Wayback"
                        sub="History & Archives"
                        onClick={() => openLink('wayback')}
                    />
                    <ToolCard
                        icon="📜"
                        label="CRT.sh"
                        sub="Certificate transparency"
                        onClick={() => openLink('crtsh')}
                    />
                    <ToolCard
                        icon="👁️"
                        label="Shodan"
                        sub="Port scanning & SVCS"
                        onClick={() => openLink('shodan')}
                    />
                    <ToolCard
                        icon="🦠"
                        label="VirusTotal"
                        sub="Malware & Reputation"
                        onClick={() => openLink('virustotal')}
                    />
                    <ToolCard
                        icon="🛠️"
                        label="BuiltWith"
                        sub="Tech Stack Analysis"
                        onClick={() => openLink('builtwith')}
                    />
                    <ToolCard
                        icon="🗺️"
                        label="DNS Trails"
                        sub="Subdomains & DNS"
                        onClick={() => openLink('securitytrails')}
                    />
                </div>
            </div>

            {/* Google Dorks Section */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 px-1">
                    <Search size={14} className="text-blue-400" /> Google Dorks
                </h3>
                <div className="grid grid-cols-1 gap-2">
                    {dorks.map((dork, idx) => (
                        <div key={idx} className="premium-card p-3 flex items-center justify-between group hover:border-blue-500/30">
                            <div className="overflow-hidden pr-4">
                                <span className="block text-sm font-semibold text-gray-200">{dork.label}</span>
                                <span className="block text-[10px] text-gray-500 mt-0.5">{dork.desc}</span>
                            </div>
                            <button
                                onClick={() => openDork(dork.query)}
                                className="p-2 btn-premium rounded-lg shadow-lg active:scale-95 transition-all text-white"
                                title="Run Dork"
                            >
                                <ExternalLink size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded text-xs text-blue-300 flex gap-2 items-start">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <p>These tools query external services. Your IP address will be visible to them. Use a VPN if you require anonymity.</p>
            </div>
        </div>
    );
};

interface ToolCardProps {
    icon: string;
    label: string;
    sub: string;
    onClick: () => void;
}

const ToolCard = ({ icon, label, sub, onClick }: ToolCardProps) => (
    <button
        onClick={onClick}
        className="ui-card p-3 flex items-center gap-3 text-left hover:bg-[var(--bg-surface-hover)] group w-full"
    >
        <div className="p-2 bg-[var(--bg-root)] rounded border border-[var(--border-base)] text-lg">
            {icon}
        </div>
        <div>
            <span className="block text-sm font-medium text-[var(--text-primary)]">{label}</span>
            <span className="block text-[10px] text-[var(--text-secondary)]">{sub}</span>
        </div>
    </button>
);
