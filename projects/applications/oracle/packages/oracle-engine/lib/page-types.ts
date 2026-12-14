export type AppView = "landing" | "game";
export type ModalType = "auth" | "creation" | "atlas" | "pouch" | "tower" | "scroll" | "settings" | null;
export type RealmId = "murim" | "magic" | "modern";
export type AuthMode = "login" | "register";

export interface RealmDef {
  id: RealmId; name: string; cn: string; cssClass: string; tag: string; color: string; blurb: string;
}

export const REALMS: RealmDef[] = [
  { id: "murim", name: "Murim", cn: "灰燼境", cssClass: "ash", tag: "High Contest", color: "#8f8f8f", blurb: "A scorched sect-war frontier where old banners still stand in cinder. Fights here are fast, resources are scarce, and every panel is drawn in grey wash." },
  { id: "magic", name: "Magic", cn: "碧潭境", cssClass: "jade-realm", tag: "Diplomacy Heavy", color: "#4a5d4e", blurb: "River sects, hidden pharmacopeias, and alliances brokered over tea that may be poisoned. Slower, political, and rich in jade-toned detail." },
  { id: "modern", name: "Modern", cn: "血刃境", cssClass: "blood", tag: "Open Combat", color: "#c74a37", blurb: "Mountain duel-grounds where reputation is the only currency. Vermillion bleeds across every panel drawn from this realm's clashes." },
];

function gallerySvg(line: string, color: string, i: number): string {
  const lines = [
    `<svg width="300" height="400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
      <defs><radialGradient id="g${i}" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="${color}22"/><stop offset="100%" stop-color="#0d0904"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g${i})"/>
      <polygon points="0,280 150,200 300,280 300,400 0,400" fill="#1a1209" opacity="0.5"/>
      <polygon points="50,400 200,240 300,400" fill="#1a1209" opacity="0.3"/>
      <text x="150" y="180" text-anchor="middle" fill="${color}" font-family="serif" font-size="14" font-style="italic" opacity="0.8">${escapeXml(line)}</text>
      <g opacity="0.1" stroke="${color}"><line x1="15" y1="15" x2="55" y2="15"/><line x1="15" y1="15" x2="15" y2="55"/><line x1="285" y1="15" x2="245" y2="15"/><line x1="285" y1="15" x2="285" y2="55"/></g>
    </svg>`,
    `<svg width="300" height="400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
      <defs><radialGradient id="g${i}" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="${color}22"/><stop offset="100%" stop-color="#0d0904"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g${i})"/>
      <polygon points="0,320 150,230 300,320 300,400 0,400" fill="#1a1209" opacity="0.6"/>
      <circle cx="150" cy="120" r="40" fill="none" stroke="${color}" stroke-width="0.5" opacity="0.2"/>
      <text x="150" y="260" text-anchor="middle" fill="${color}" font-family="serif" font-size="13" font-style="italic" opacity="0.8">${escapeXml(line)}</text>
      <g opacity="0.1" stroke="${color}"><line x1="15" y1="15" x2="55" y2="15"/><line x1="15" y1="15" x2="15" y2="55"/><line x1="285" y1="15" x2="245" y2="15"/><line x1="285" y1="15" x2="285" y2="55"/></g>
    </svg>`,
    `<svg width="300" height="400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
      <defs><radialGradient id="g${i}" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="${color}22"/><stop offset="100%" stop-color="#0d0904"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g${i})"/>
      <polygon points="0,260 100,340 300,260 300,400 0,400" fill="#1a1209" opacity="0.4"/>
      <polygon points="200,400 250,280 300,400" fill="#1a1209" opacity="0.5"/>
      <text x="150" y="200" text-anchor="middle" fill="${color}" font-family="serif" font-size="14" font-style="italic" opacity="0.8">${escapeXml(line)}</text>
      <g opacity="0.1" stroke="${color}"><line x1="15" y1="15" x2="55" y2="15"/><line x1="15" y1="15" x2="15" y2="55"/><line x1="285" y1="15" x2="245" y2="15"/><line x1="285" y1="15" x2="285" y2="55"/></g>
    </svg>`,
    `<svg width="300" height="400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
      <defs><radialGradient id="g${i}" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="${color}22"/><stop offset="100%" stop-color="#0d0904"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g${i})"/>
      <polygon points="0,300 150,210 300,300 300,400 0,400" fill="#1a1209" opacity="0.5"/>
      <text x="150" y="240" text-anchor="middle" fill="${color}" font-family="serif" font-size="13" font-style="italic" opacity="0.8">${escapeXml(line)}</text>
      <g opacity="0.1" stroke="${color}"><line x1="15" y1="15" x2="55" y2="15"/><line x1="15" y1="15" x2="15" y2="55"/><line x1="285" y1="15" x2="245" y2="15"/><line x1="285" y1="15" x2="285" y2="55"/></g>
    </svg>`,
  ];
  return `data:image/svg+xml;base64,${Buffer.from(lines[i].replace(/\n\s*/g, ' ')).toString('base64')}`;
}

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export const GALLERY_PANELS = [
  { stamp: "Panel 04,821", line: "\u201cShe sheathed the blade she\u2019d sworn to use once.\u201d", path: "M0,220 Q80,160 150,200 T300,180 L300,300 L0,300 Z", line2: "M60,0 L70,120", lineColor: "#c39a3d",
    imageUrl: gallerySvg("\u201cShe sheathed the blade she\u2019d sworn to use once.\u201d", "#c39a3d", 0),
    prompt: `Flux prompt: "A lone female warrior in a dark bamboo forest at dusk, slowly sheathing a blood-stained blade. Ink-wash manhua style, cinematic composition, vertical panel. 768x1024."` },
  { stamp: "Panel 04,822", line: "\u201cThe Ashfall banner fell for the third time this moon.\u201d", path: "M0,260 L300,220 L300,300 L0,300 Z", line2: "", lineColor: "#3a2620",
    imageUrl: gallerySvg("\u201cThe Ashfall banner fell for the third time this moon.\u201d", "#3a2620", 1),
    prompt: `Flux prompt: "A tattered battle banner in grey ash and mud, surrounded by fallen warriors' silhouettes. Murim manhua style, grey wash palette. 768x1024."` },
  { stamp: "Panel 04,823", line: "\u201cJadewater elders drank the tea without hesitation.\u201d", path: "M0,180 Q150,120 300,190 L300,300 L0,300 Z", line2: "M40,40 L260,60", lineColor: "#4a5d4e",
    imageUrl: gallerySvg("\u201cJadewater elders drank the tea without hesitation.\u201d", "#4a5d4e", 2),
    prompt: `Flux prompt: "A tense diplomatic tea ceremony in a jade-green pavilion with mountains visible. Magic realm manhua style. 768x1024."` },
  { stamp: "Panel 04,824", line: "\u201cHis name is now a line in someone else\u2019s scroll.\u201d", path: "M0,240 Q100,190 180,230 T300,210 L300,300 L0,300 Z", line2: "M200,10 L220,140", lineColor: "#a23a2c",
    imageUrl: gallerySvg("\u201cHis name is now a line in someone else\u2019s scroll.\u201d", "#a23a2c", 3),
    prompt: `Flux prompt: "An ancient calligraphy scroll being written by an invisible hand, a shattered sword beneath. Modern realm manhua style. 768x1024."` },
];

export const GLOBAL_STYLES = `
.grain{position:fixed;inset:0;pointer-events:none;z-index:200;opacity:0.05;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.ink-vignette{position:fixed;inset:0;pointer-events:none;z-index:190;
  background:radial-gradient(ellipse at 50% 30%,transparent 40%,rgba(0,0,0,0.55)100%);
}
.seal-btn{position:relative;font-family:'JetBrains Mono',monospace;font-size:0.78rem;letter-spacing:0.14em;text-transform:uppercase;
  color:#e9dfc4;background:transparent;border:1px solid #a23a2c;
  padding:0.95rem 2.1rem;cursor:pointer;overflow:hidden;isolation:isolate;
  transition:color 0.35s ease,border-color 0.35s ease;
}
.seal-btn::before{content:"";position:absolute;inset:0;background:#a23a2c;transform:scale(0);border-radius:50%;
  transition:transform 0.5s cubic-bezier(.7,0,.3,1);z-index:-1;
}
.seal-btn:hover::before{transform:scale(2.4);}
.seal-btn:hover{border-color:#c74a37;}
.seal-btn:active{transform:translateY(1px);}
@keyframes drift{0%{transform:translateX(-3%)}50%{transform:translateX(3%)}100%{transform:translateX(-3%)}}
@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
@keyframes stroke-pulse{0%,100%{opacity:0.3}50%{opacity:1}}
.ghost-link{font-family:'JetBrains Mono',monospace;font-size:0.78rem;letter-spacing:0.1em;text-transform:uppercase;
  color:#c9bd9c;text-decoration:none;border-bottom:1px solid transparent;padding-bottom:2px;
  transition:border-color 0.3s,color 0.3s;
}
.ghost-link:hover{color:#c39a3d;border-color:#c39a3d;}
`;