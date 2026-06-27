const { useState, useRef, useCallback, useEffect, useMemo } = React;
const XLSX = window.XLSX;
const Server = window.LucideReact.Server;
const HardDrive = window.LucideReact.HardDrive;
const Shield = window.LucideReact.Shield;
const Cloud = window.LucideReact.Cloud;
const Network = window.LucideReact.Network;
const Box = window.LucideReact.Box;
const Cpu = window.LucideReact.Cpu;
const Wifi = window.LucideReact.Wifi;
const Activity = window.LucideReact.Activity;
const LayoutGrid = window.LucideReact.LayoutGrid;
const Trash2 = window.LucideReact.Trash2;
const Download = window.LucideReact.Download;
const Sun = window.LucideReact.Sun;
const Moon = window.LucideReact.Moon;
const Settings = window.LucideReact.Settings;
const Move = window.LucideReact.Move;
const FileText = window.LucideReact.FileText;
const Info = window.LucideReact.Info;
const Zap = window.LucideReact.Zap;
const RefreshCw = window.LucideReact.RefreshCw;

// ─── registry ───────────────────────────────────────────────────────────────
const TYPES = {
  server:       { label: "Server",              color: "#4f6ef7", Icon: Server },
  vm:           { label: "Virtuelle Maschine",  color: "#7c3aed", Icon: Cpu },
  docker:       { label: "Docker Container",    color: "#0ea5e9", Icon: Box },
  switch:       { label: "Switch",              color: "#16a34a", Icon: Network },
  router:       { label: "Router",              color: "#059669", Icon: Wifi },
  firewall:     { label: "Firewall",            color: "#dc2626", Icon: Shield },
  loadbalancer: { label: "Load Balancer",       color: "#d97706", Icon: Zap },
  storage:      { label: "Storage / NAS",       color: "#9333ea", Icon: HardDrive },
  kubernetes:   { label: "Kubernetes",          color: "#2563eb", Icon: LayoutGrid },
  cloud:        { label: "Cloud Node",          color: "#0891b2", Icon: Cloud },
};
const RANK = { cloud:0, firewall:1, router:2, switch:2, loadbalancer:3, kubernetes:3, server:4, vm:5, docker:6, storage:4 };
const PRIO_CLR = { critical:"#ef4444", high:"#f59e0b", medium:"#22c55e", low:"#64748b" };
const CONN_TYPES = ["copper","fiber","wireless","vpn"];
const PRIORITIES = ["critical","high","medium","low"];
const DFLT = {
  cpu:{cores:4,ghz:2.4}, ram:8, storage:0.5, network:1,
  utilization:0, cost:0, power:100, latency:1,
  priority:"medium", shutdownProcedure:"", notes:"",
  os:"", image:"", provider:"aws", region:"eu-central-1",
  vlanId:"", namespace:"default",
};

// ─── themes ─────────────────────────────────────────────────────────────────
const DK = { bg:"#0d1117", sf:"#161b22", s2:"#21262d", br:"#30363d", tx:"#e6edf3", mu:"#8b949e", ac:"#4f6ef7" };
const LT = { bg:"#f0f3f8", sf:"#ffffff", s2:"#edf0f7", br:"#d0d7de", tx:"#1f2328", mu:"#57606a", ac:"#4f6ef7" };

// ─── utils ───────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2,9);

const runAutoLayout = (nodes) => {
  const levels = {};
  nodes.forEach(n => { const r = RANK[n.type]??4; (levels[r]=levels[r]||[]).push(n.id); });
  const pos = {};
  const GAP=220, YGAP=145;
  Object.entries(levels).sort(([a],[b])=>+a-+b).forEach(([rank,ids]) => {
    const total=(ids.length-1)*GAP;
    ids.forEach((id,i) => { pos[id]={x:Math.round(420-total/2+i*GAP), y:50+(+rank)*YGAP}; });
  });
  return nodes.map(n=>({...n,...(pos[n.id]??{})}));
};

const buildSVG = (nodes,edges,T) => {
  if(!nodes.length) return "";
  const P=60, xs=nodes.flatMap(n=>[n.x,n.x+180]), ys=nodes.flatMap(n=>[n.y,n.y+84]);
  const mx=Math.min(...xs)-P, my=Math.min(...ys)-P;
  const w=Math.max(...xs)+P-mx, h=Math.max(...ys)+P-my;
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mx} ${my} ${w} ${h}">`;
  s+=`<rect x="${mx}" y="${my}" width="${w}" height="${h}" fill="${T.bg}"/>`;
  s+=`<defs><marker id="a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0L0,6L8,3z" fill="${T.mu}"/></marker></defs>`;
  edges.forEach(e=>{
    const f=nodes.find(n=>n.id===e.fromId), t=nodes.find(n=>n.id===e.toId); if(!f||!t) return;
    const x1=f.x+180,y1=f.y+42,x2=t.x,y2=t.y+42,cx=(x1+x2)/2;
    const dash=e.config?.type==="vpn"?" stroke-dasharray='6 3'":e.config?.type==="wireless"?" stroke-dasharray='2 4'":"";
    s+=`<path d="M ${x1} ${y1} C ${cx} ${y1} ${cx} ${y2} ${x2} ${y2}" fill="none" stroke="${T.mu}" stroke-width="1.5"${dash} marker-end="url(#a)"/>`;
    if(e.config?.bandwidth) s+=`<text x="${(x1+x2)/2}" y="${(y1+y2)/2-6}" text-anchor="middle" font-size="9" fill="${T.mu}" font-family="sans-serif">${e.config.bandwidth}Gbps</text>`;
  });
  nodes.forEach(n=>{
    const d=TYPES[n.type]||TYPES.server;
    s+=`<rect x="${n.x}" y="${n.y}" width="180" height="84" rx="8" fill="${T.sf}" stroke="${d.color}" stroke-width="1.5"/>`;
    s+=`<rect x="${n.x}" y="${n.y}" width="180" height="28" rx="8" fill="${d.color}"/>`;
    s+=`<rect x="${n.x}" y="${n.y+20}" width="180" height="8" fill="${d.color}"/>`;
    s+=`<text x="${n.x+10}" y="${n.y+18}" font-size="10" font-weight="600" fill="white" font-family="sans-serif">${d.label}</text>`;
    s+=`<text x="${n.x+10}" y="${n.y+42}" font-size="12" font-weight="700" fill="${T.tx}" font-family="sans-serif">${n.label}</text>`;
    s+=`<text x="${n.x+10}" y="${n.y+57}" font-size="9" fill="${T.mu}" font-family="sans-serif">${n.config?.cpu?.cores||0}C/${n.config?.cpu?.ghz||0}GHz  RAM:${n.config?.ram||0}GB</text>`;
    s+=`<text x="${n.x+10}" y="${n.y+71}" font-size="9" fill="${T.mu}" font-family="sans-serif">Auslastung:${n.config?.utilization||0}%  ${n.config?.cost||0}€/Mt</text>`;
  });
  return s+"</svg>";
};

// ─── helpers ─────────────────────────────────────────────────────────────────
const SL = ({T,text}) => (
  <div style={{display:"flex",alignItems:"center",gap:8,margin:"16px 0 8px"}}>
    <span style={{color:T.mu,fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:".08em",whiteSpace:"nowrap"}}>{text}</span>
    <div style={{flex:1,height:1,background:T.br}}/>
  </div>
);

const F = ({T,label,children,half=false}) => (
  <div style={{marginBottom:8,..half?{display:"contents"}:{}}}>
    {label&&<label style={{display:"block",color:T.mu,fontSize:10,fontWeight:600,marginBottom:3}}>{label}</label>}
    {children}
  </div>
);

const IS = (T) => ({
  width:"100%",background:T.s2,border:`1px solid ${T.br}`,
  borderRadius:6,padding:"5px 9px",color:T.tx,fontSize:12,
  outline:"none",boxSizing:"border-box",fontFamily:"inherit",
});

// ─── NodeCard ─────────────────────────────────────────────────────────────────
const NodeCard = ({node,isSel,T,onDown,onPortClick,onEndConn,isConn}) => {
  const d = TYPES[node.type]||TYPES.server;
  const {Icon} = d;
  const util = node.config?.utilization||0;
  const pc = PRIO_CLR[node.config?.priority]||PRIO_CLR.medium;
  return (
    <div
      onMouseDown={e=>{e.stopPropagation();onDown(e,node.id);}}
      onClick={e=>{e.stopPropagation();if(isConn)onEndConn(node.id);}}
      style={{
        position:"absolute",left:node.x,top:node.y,width:180,
        background:T.sf,border:`1.5px solid ${isSel?d.color:T.br}`,
        borderRadius:10,cursor:isConn?"crosshair":"grab",userSelect:"none",zIndex:isSel?10:5,
        boxShadow:isSel?`0 0 0 3px ${d.color}22,0 6px 24px rgba(0,0,0,.4)`:"0 2px 10px rgba(0,0,0,.22)",
      }}
    >
      <div style={{background:d.color,borderRadius:"8px 8px 0 0",padding:"7px 10px",display:"flex",alignItems:"center",gap:6}}>
        <Icon size={12} color="white"/>
        <span style={{color:"white",fontSize:10,fontWeight:700,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{d.label}</span>
        <div style={{width:7,height:7,borderRadius:"50%",background:pc,flexShrink:0}} title={`Prioritaet: ${node.config?.priority}`}/>
      </div>
      <div style={{padding:"8px 10px"}}>
        <div style={{color:T.tx,fontSize:12,fontWeight:700,marginBottom:5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{node.label}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"2px 6px",fontSize:9,color:T.mu}}>
          {node.config?.cpu?.cores>0&&<span>{node.config.cpu.cores}C/{node.config.cpu.ghz}GHz</span>}
          {node.config?.ram>0&&<span>RAM: {node.config.ram}GB</span>}
          {node.config?.storage>0&&<span>{node.config.storage}TB</span>}
          {node.config?.cost>0&&<span>{node.config.cost}€/Mt</span>}
        </div>
        {util>0&&(
          <div style={{display:"flex",alignItems:"center",gap:5,marginTop:5}}>
            <div style={{flex:1,height:3,background:T.br,borderRadius:2,overflow:"hidden"}}>
              <div style={{width:`${util}%`,height:"100%",background:util>80?"#ef4444":util>60?"#f59e0b":"#22c55e",borderRadius:2}}/>
            </div>
            <span style={{fontSize:9,color:T.mu,minWidth:26,textAlign:"right"}}>{util}%</span>
          </div>
        )}
      </div>
      {/* right port — click to start connection */}
      <div
        onMouseDown={e=>e.stopPropagation()}
        onClick={e=>{e.stopPropagation();onPortClick(node.id);}}
        title="Verbindung starten"
        style={{
          position:"absolute",right:-7,top:"50%",transform:"translateY(-50%)",
          width:14,height:14,borderRadius:"50%",
          background:isConn?"#22c55e":d.color,
          border:`2px solid ${T.sf}`,cursor:"crosshair",zIndex:20,
          transition:"background .15s",
        }}
      />
      {/* left port — accept connection */}
      <div
        onMouseDown={e=>e.stopPropagation()}
        onClick={e=>{e.stopPropagation();if(isConn)onEndConn(node.id);}}
        style={{
          position:"absolute",left:-7,top:"50%",transform:"translateY(-50%)",
          width:14,height:14,borderRadius:"50%",
          background:T.s2,border:`2px solid ${T.br}`,
          cursor:isConn?"crosshair":"default",zIndex:20,
        }}
      />
    </div>
  );
};

// ─── EdgeLayer ────────────────────────────────────────────────────────────────
const EdgeLayer = ({edges,nodes,sel,T,onEdgeClick,mousePos,connecting}) => {
  const bz=(x1,y1,x2,y2)=>{const cx=(x1+x2)/2;return `M ${x1} ${y1} C ${cx} ${y1} ${cx} ${y2} ${x2} ${y2}`;};
  return (
    <svg style={{position:"absolute",inset:0,width:"100%",height:"100%",overflow:"visible",zIndex:2,pointerEvents:"none"}}>
      <defs>
        <marker id="arm" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0,0L0,6L8,3z" fill={T.mu}/>
        </marker>
        <marker id="ars" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0,0L0,6L8,3z" fill={T.ac}/>
        </marker>
      </defs>
      {edges.map(e=>{
        const fn=nodes.find(n=>n.id===e.fromId), tn=nodes.find(n=>n.id===e.toId);
        if(!fn||!tn) return null;
        const x1=fn.x+180,y1=fn.y+42,x2=tn.x,y2=tn.y+42;
        const isSel=sel?.type==="edge"&&sel?.id===e.id;
        const stroke=isSel?T.ac:T.mu;
        const dash=e.config?.type==="vpn"?"6,3":e.config?.type==="wireless"?"2,4":undefined;
        const mid={(x1+x2)/2,(y1+y2)/2};
        const mx=(x1+x2)/2, my=(y1+y2)/2;
        return (
          <g key={e.id} style={{pointerEvents:"all",cursor:"pointer"}} onClick={ev=>{ev.stopPropagation();onEdgeClick(e.id);}}>
            <path d={bz(x1,y1,x2,y2)} fill="none" stroke="transparent" strokeWidth={14}/>
            <path d={bz(x1,y1,x2,y2)} fill="none" stroke={stroke} strokeWidth={isSel?2.5:1.5}
              strokeDasharray={dash} markerEnd={isSel?"url(#ars)":"url(#arm)"}/>
            {e.config?.bandwidth>0&&(
              <text x={mx} y={my-7} textAnchor="middle" fontSize={9} fill={T.mu} fontFamily="sans-serif">
                {e.config.bandwidth}Gbps{e.config?.latency?` / ${e.config.latency}ms`:""}
              </text>
            )}
            {e.config?.label&&<text x={mx} y={my+14} textAnchor="middle" fontSize={9} fill={stroke} fontFamily="sans-serif" fontStyle="italic">{e.config.label}</text>}
          </g>
        );
      })}
      {/* temp connection line while drawing */}
      {(()=>{
        if(!connecting||!mousePos) return null;
        const fn=nodes.find(n=>n.id===connecting.fromId); if(!fn) return null;
        const x1=fn.x+180,y1=fn.y+42,cx=(x1+mousePos.x)/2;
        return <path d={`M ${x1} ${y1} C ${cx} ${y1} ${cx} ${mousePos.y} ${mousePos.x} ${mousePos.y}`}
          fill="none" stroke={T.ac} strokeWidth={1.5} strokeDasharray="5,3"/>;
      })()}
    </svg>
  );
};

// ─── ConfigPanel ──────────────────────────────────────────────────────────────
const ConfigPanel = ({sel,nodes,edges,T,onUpNode,onUpEdge,onDel}) => {
  const IS_ = IS(T);

  if(!sel?.id) return (
    <div style={{padding:24,color:T.mu,textAlign:"center",marginTop:60}}>
      <Settings size={28} style={{opacity:.2,marginBottom:10,display:"block",margin:"0 auto 10px"}}/>
      <p style={{fontSize:12}}>Komponente oder Verbindung auswaehlen</p>
    </div>
  );

  if(sel.type==="edge"){
    const edge=edges.find(e=>e.id===sel.id); if(!edge) return null;
    const up=(k,v)=>onUpEdge(edge.id,{...edge.config,[k]:v});
    return (
      <div style={{padding:14,overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <span style={{color:T.tx,fontWeight:700,fontSize:13}}>Verbindung</span>
          <button onClick={()=>onDel("edge",edge.id)} style={{background:"#ef444418",border:"none",color:"#ef4444",borderRadius:5,padding:"4px 10px",cursor:"pointer",fontSize:11,fontWeight:600}}>Loeschen</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          <F T={T} label="Bandbreite (Gbps)"><input type="number" step=".1" value={edge.config?.bandwidth??1} onChange={e=>up("bandwidth",+e.target.value)} style={IS_}/></F>
          <F T={T} label="Latenz (ms)"><input type="number" step=".1" value={edge.config?.latency??1} onChange={e=>up("latency",+e.target.value)} style={IS_}/></F>
        </div>
        <F T={T} label="Verbindungstyp">
          <select value={edge.config?.type||"copper"} onChange={e=>up("type",e.target.value)} style={IS_}>
            {CONN_TYPES.map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}
          </select>
        </F>
        <F T={T} label="Bezeichnung"><input type="text" value={edge.config?.label||""} onChange={e=>up("label",e.target.value)} placeholder="z.B. DMZ-Uplink" style={IS_}/></F>
      </div>
    );
  }

  const node=nodes.find(n=>n.id===sel.id); if(!node) return null;
  const d=TYPES[node.type]||TYPES.server;
  const up=(k,v)=>onUpNode(node.id,{...node,config:{...node.config,[k]:v}});
  const upC=(k,v)=>onUpNode(node.id,{...node,config:{...node.config,cpu:{...node.config.cpu,[k]:v}}});
  const util=node.config?.utilization??0;

  return (
    <div style={{padding:14,overflowY:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:10,height:10,borderRadius:2,background:d.color}}/>
          <span style={{color:T.tx,fontWeight:700,fontSize:13}}>{d.label}</span>
        </div>
        <button onClick={()=>onDel("node",node.id)} style={{background:"#ef444418",border:"none",color:"#ef4444",borderRadius:5,padding:"4px 10px",cursor:"pointer",fontSize:11,fontWeight:600}}>Loeschen</button>
      </div>

      <F T={T} label="Name"><input type="text" value={node.label} onChange={e=>onUpNode(node.id,{...node,label:e.target.value})} style={IS_}/></F>

      <SL T={T} text="Hardware"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        <F T={T} label="CPU Kerne"><input type="number" value={node.config?.cpu?.cores??0} onChange={e=>upC("cores",+e.target.value)} style={IS_}/></F>
        <F T={T} label="CPU GHz"><input type="number" step=".1" value={node.config?.cpu?.ghz??0} onChange={e=>upC("ghz",+e.target.value)} style={IS_}/></F>
        <F T={T} label="RAM (GB)"><input type="number" value={node.config?.ram??0} onChange={e=>up("ram",+e.target.value)} style={IS_}/></F>
        <F T={T} label="Storage (TB)"><input type="number" step=".1" value={node.config?.storage??0} onChange={e=>up("storage",+e.target.value)} style={IS_}/></F>
        <F T={T} label="Netz (Gbps)"><input type="number" step=".1" value={node.config?.network??0} onChange={e=>up("network",+e.target.value)} style={IS_}/></F>
        <F T={T} label="Latenz (ms)"><input type="number" step=".1" value={node.config?.latency??0} onChange={e=>up("latency",+e.target.value)} style={IS_}/></F>
      </div>

      <SL T={T} text="Betrieb"/>
      <F T={T} label={`Auslastung: ${util}%`}>
        <input type="range" min={0} max={100} value={util} onChange={e=>up("utilization",+e.target.value)} style={{width:"100%",accentColor:T.ac,marginBottom:4}}/>
        <div style={{height:4,background:T.br,borderRadius:2,overflow:"hidden"}}>
          <div style={{width:`${util}%`,height:"100%",background:util>80?"#ef4444":util>60?"#f59e0b":"#22c55e",transition:"width .2s"}}/>
        </div>
      </F>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        <F T={T} label="Kosten (€/Mt)"><input type="number" value={node.config?.cost??0} onChange={e=>up("cost",+e.target.value)} style={IS_}/></F>
        <F T={T} label="Strom (W)"><input type="number" value={node.config?.power??0} onChange={e=>up("power",+e.target.value)} style={IS_}/></F>
      </div>

      <SL T={T} text="Planung"/>
      <F T={T} label="Prioritaet">
        <select value={node.config?.priority||"medium"} onChange={e=>up("priority",e.target.value)} style={IS_}>
          {PRIORITIES.map(p=><option key={p} value={p}>{p[0].toUpperCase()+p.slice(1)}</option>)}
        </select>
      </F>
      <F T={T} label="Abschaltreihenfolge">
        <textarea value={node.config?.shutdownProcedure||""} onChange={e=>up("shutdownProcedure",e.target.value)} placeholder="Schritt 1: Services beenden..." rows={3} style={{...IS_,resize:"vertical"}}/>
      </F>

      {node.type==="cloud"&&<>
        <SL T={T} text="Cloud"/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          <F T={T} label="Provider"><select value={node.config?.provider||"aws"} onChange={e=>up("provider",e.target.value)} style={IS_}>{["aws","azure","gcp"].map(p=><option key={p} value={p}>{p.toUpperCase()}</option>)}</select></F>
          <F T={T} label="Region"><input type="text" value={node.config?.region||""} onChange={e=>up("region",e.target.value)} placeholder="eu-central-1" style={IS_}/></F>
        </div>
      </>}
      {(node.type==="switch"||node.type==="router")&&<>
        <SL T={T} text="Netzwerk"/>
        <F T={T} label="VLAN / Subnetz"><input type="text" value={node.config?.vlanId||""} onChange={e=>up("vlanId",e.target.value)} placeholder="10.0.0.0/24" style={IS_}/></F>
      </>}
      {node.type==="kubernetes"&&<>
        <SL T={T} text="Kubernetes"/>
        <F T={T} label="Namespace"><input type="text" value={node.config?.namespace||""} onChange={e=>up("namespace",e.target.value)} placeholder="production" style={IS_}/></F>
      </>}
      {node.type==="docker"&&<>
        <SL T={T} text="Docker"/>
        <F T={T} label="Image"><input type="text" value={node.config?.image||""} onChange={e=>up("image",e.target.value)} placeholder="nginx:latest" style={IS_}/></F>
      </>}
      {(node.type==="server"||node.type==="vm")&&<>
        <SL T={T} text="System"/>
        <F T={T} label="Betriebssystem"><input type="text" value={node.config?.os||""} onChange={e=>up("os",e.target.value)} placeholder="Ubuntu 22.04 LTS" style={IS_}/></F>
      </>}
      <SL T={T} text="Notizen"/>
      <F T={T} label=""><textarea value={node.config?.notes||""} onChange={e=>up("notes",e.target.value)} placeholder="Freie Notizen, Zugangsdaten, Hinweise..." rows={3} style={{...IS_,resize:"vertical"}}/></F>
    </div>
  );
};

// ─── SummaryPanel ─────────────────────────────────────────────────────────────
const SummaryPanel = ({nodes,edges,T}) => {
  const tot = useMemo(()=>nodes.reduce((a,n)=>({
    cpu:a.cpu+(n.config?.cpu?.cores||0), ram:a.ram+(n.config?.ram||0),
    storage:a.storage+(n.config?.storage||0), cost:a.cost+(n.config?.cost||0),
    power:a.power+(n.config?.power||0),
  }),{cpu:0,ram:0,storage:0,cost:0,power:0}),[nodes]);
  const avgU=nodes.length?Math.round(nodes.reduce((a,n)=>a+(n.config?.utilization||0),0)/nodes.length):0;
  const Card=({label,val,sub})=>(
    <div style={{background:T.s2,borderRadius:8,padding:"10px 12px"}}>
      <div style={{color:T.mu,fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:".07em",marginBottom:3}}>{label}</div>
      <div style={{color:T.tx,fontSize:19,fontWeight:800}}>{val}</div>
      {sub&&<div style={{color:T.mu,fontSize:10,marginTop:2}}>{sub}</div>}
    </div>
  );
  return (
    <div style={{padding:14,overflowY:"auto"}}>
      <div style={{color:T.tx,fontWeight:700,fontSize:13,marginBottom:14}}>Gesamtuebersicht</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
        <Card label="Komponenten" val={nodes.length} sub={`${edges.length} Verbindungen`}/>
        <Card label="Kritisch" val={nodes.filter(n=>n.config?.priority==="critical").length} sub="priority: critical"/>
        <Card label="CPU Kerne" val={tot.cpu} sub="gesamt"/>
        <Card label="RAM" val={`${tot.ram} GB`} sub="gesamt"/>
        <Card label="Storage" val={`${tot.storage.toFixed(1)} TB`} sub="gesamt"/>
        <Card label="Auslastung Ø" val={`${avgU}%`} sub="simuliert"/>
      </div>
      <Card label="Monatliche Kosten" val={`${tot.cost.toFixed(2)} €`} sub="alle Komponenten"/>
      <div style={{height:8}}/>
      <Card label="Stromverbrauch" val={`${tot.power} W`} sub={`~ ${Math.round(tot.power*24*30/1000)} kWh/Monat`}/>
      <SL T={T} text="Typ-Verteilung"/>
      {Object.entries(TYPES).map(([type,def])=>{
        const cnt=nodes.filter(n=>n.type===type).length; if(!cnt) return null;
        const {Icon}=def;
        return (
          <div key={type} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            <Icon size={12} color={def.color}/>
            <span style={{flex:1,color:T.tx,fontSize:12}}>{def.label}</span>
            <span style={{background:T.s2,color:T.mu,fontSize:11,fontWeight:700,borderRadius:4,padding:"1px 7px"}}>{cnt}</span>
          </div>
        );
      })}
      {edges.length>0&&<>
        <SL T={T} text="Verbindungen nach Typ"/>
        {CONN_TYPES.map(ct=>{
          const cnt=edges.filter(e=>e.config?.type===ct).length; if(!cnt) return null;
          return (
            <div key={ct} style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
              <span style={{color:T.tx,fontSize:12}}>{ct[0].toUpperCase()+ct.slice(1)}</span>
              <span style={{color:T.mu,fontSize:11,fontWeight:700}}>{cnt}</span>
            </div>
          );
        })}
      </>}
    </div>
  );
};

// ─── SuggestionsPanel ─────────────────────────────────────────────────────────
const SuggestionsPanel = ({nodes,edges,T,sugg,loading,onFetch}) => (
  <div style={{padding:14,overflowY:"auto"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
      <span style={{color:T.tx,fontWeight:700,fontSize:13}}>KI-Planungsvorschlaege</span>
      <button onClick={onFetch} disabled={loading||!nodes.length} style={{
        background:T.ac,border:"none",color:"white",borderRadius:6,
        padding:"5px 12px",cursor:loading||!nodes.length?"not-allowed":"pointer",
        fontSize:11,fontWeight:700,opacity:loading||!nodes.length?.5:1,
        display:"flex",alignItems:"center",gap:5,
      }}>
        <RefreshCw size={11} style={{animation:loading?"spin .7s linear infinite":"none"}}/>
        {loading?"Analysiere...":"Analysieren"}
      </button>
    </div>
    {!nodes.length&&<div style={{textAlign:"center",color:T.mu,marginTop:50}}>
      <Info size={28} style={{opacity:.2,marginBottom:8,display:"block",margin:"0 auto 8px"}}/>
      <p style={{fontSize:12}}>Zuerst Komponenten hinzufuegen</p>
    </div>}
    {loading&&<div style={{textAlign:"center",color:T.mu,marginTop:50}}>
      <div style={{width:28,height:28,border:`2px solid ${T.br}`,borderTopColor:T.ac,borderRadius:"50%",animation:"spin .7s linear infinite",margin:"0 auto 10px"}}/>
      <p style={{fontSize:12}}>Topologie wird analysiert...</p>
    </div>}
    {sugg&&!loading&&<div style={{color:T.tx,fontSize:12,lineHeight:1.8,whiteSpace:"pre-wrap"}}>{sugg}</div>}
    {!sugg&&!loading&&nodes.length>0&&<div style={{textAlign:"center",color:T.mu,marginTop:50}}>
      <Activity size={28} style={{opacity:.2,marginBottom:8,display:"block",margin:"0 auto 8px"}}/>
      <p style={{fontSize:12}}>"Analysieren" klicken fuer KI-Vorschlaege</p>
    </div>}
  </div>
);

// ─── App ─────────────────────────────────────────────────────────────────────
function App() {
  const [nodes, setNodes] = useState([
    {id:"fw1",type:"firewall",label:"Edge Firewall",x:340,y:40,config:{...DFLT,cpu:{cores:8,ghz:3.0},ram:16,power:200,priority:"critical",cost:150,utilization:35}},
    {id:"sw1",type:"switch",label:"Core Switch",x:340,y:190,config:{...DFLT,cpu:{cores:0,ghz:0},ram:0,power:50,priority:"high",network:10,cost:80}},
    {id:"sv1",type:"server",label:"Web Server 01",x:100,y:350,config:{...DFLT,cpu:{cores:8,ghz:3.2},ram:32,storage:1,utilization:65,cost:80,power:350,os:"Ubuntu 22.04"}},
    {id:"sv2",type:"server",label:"DB Server",x:360,y:350,config:{...DFLT,cpu:{cores:16,ghz:2.8},ram:64,storage:4,utilization:45,cost:200,power:500,priority:"critical",os:"RHEL 9"}},
    {id:"st1",type:"storage",label:"NAS Primary",x:618,y:350,config:{...DFLT,cpu:{cores:4,ghz:2.0},ram:16,storage:20,cost:120,power:120,priority:"high"}},
  ]);
  const [edges, setEdges] = useState([
    {id:"e1",fromId:"fw1",toId:"sw1",config:{bandwidth:10,latency:.1,type:"fiber",label:""}},
    {id:"e2",fromId:"sw1",toId:"sv1",config:{bandwidth:1,latency:.2,type:"copper",label:""}},
    {id:"e3",fromId:"sw1",toId:"sv2",config:{bandwidth:1,latency:.2,type:"copper",label:""}},
    {id:"e4",fromId:"sw1",toId:"st1",config:{bandwidth:10,latency:.3,type:"fiber",label:""}},
  ]);
  const [sel,   setSel]    = useState({type:null,id:null});
  const [theme, setTheme]  = useState("dark");
  const [layout,setLayout] = useState("free");
  const [tab,   setTab]    = useState("config");
  const [sugg,  setSugg]   = useState("");
  const [suggL, setSuggL]  = useState(false);
  const [drag,  setDrag]   = useState(null);
  const [nDrag, setNDrag]  = useState(null);
  const [conn,  setConn]   = useState(null);
  const [mPos,  setMPos]   = useState({x:0,y:0});

  
  // ========== LOCALSTORAGE PERSISTENCE ==========
  useEffect(() => {
    const saved = localStorage.getItem("netarch-data");
    if (saved) {
      try {
        const { nodes: savedNodes, edges: savedEdges } = JSON.parse(saved);
        if (savedNodes.length > 0) setNodes(savedNodes);
        if (savedEdges.length > 0) setEdges(savedEdges);
      } catch (e) {
        console.error("Failed to load saved data:", e);
      }
    }
  }, []);

  useEffect(() => {
    if (nodes.length > 0 || edges.length > 0) {
      localStorage.setItem("netarch-data", JSON.stringify({ nodes, edges }));
    }
  }, [nodes, edges]);

const T = theme==="dark" ? DK : LT;
  const cvRef = useRef(null);

  const cvPos = useCallback(e=>{
    const r=cvRef.current?.getBoundingClientRect(); if(!r) return {x:0,y:0};
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  },[]);

  useEffect(()=>{ if(layout==="auto") setNodes(p=>runAutoLayout(p)); },[layout]);

  const onMove = useCallback(e=>{
    const pos=cvPos(e); setMPos(pos);
    if(drag) setNodes(p=>p.map(n=>n.id===drag.id?{...n,x:pos.x-drag.ox,y:pos.y-drag.oy}:n));
    if(nDrag) setNDrag(d=>({...d,cx:e.clientX,cy:e.clientY}));
  },[drag,nDrag,cvPos]);

  const onUp = useCallback(e=>{
    if(nDrag){
      const r=cvRef.current?.getBoundingClientRect();
      if(r&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
        const pos=cvPos(e);
        const nn={id:uid(),type:nDrag.type,label:`${TYPES[nDrag.type]?.label} ${Math.floor(Math.random()*90)+1}`,x:Math.max(0,pos.x-90),y:Math.max(0,pos.y-42),config:{...DFLT}};
        setNodes(p=>[...p,nn]); setSel({type:"node",id:nn.id}); setTab("config");
      }
      setNDrag(null);
    }
    if(drag) setDrag(null);
  },[nDrag,drag,cvPos]);

  const onNodeDown = useCallback((e,id)=>{
    if(conn) return;
    const pos=cvPos(e); const node=nodes.find(n=>n.id===id); if(!node) return;
    setDrag({id,ox:pos.x-node.x,oy:pos.y-node.y});
    setSel({type:"node",id});
  },[conn,nodes,cvPos]);

  const onPortClick = useCallback((nodeId)=>{
    if(conn?.fromId===nodeId){ setConn(null); return; }
    if(conn) return;
    setConn({fromId:nodeId});
  },[conn]);

  const onEndConn = useCallback((toId)=>{
    if(!conn||conn.fromId===toId) return;
    if(!edges.some(e=>e.fromId===conn.fromId&&e.toId===toId)){
      const ne={id:uid(),fromId:conn.fromId,toId,config:{bandwidth:1,latency:1,type:"copper",label:""}};
      setEdges(p=>[...p,ne]); setSel({type:"edge",id:ne.id}); setTab("config");
    }
    setConn(null);
  },[conn,edges]);

  const onCanvasClick = useCallback(()=>{
    if(conn){ setConn(null); return; }
    if(!drag) setSel({type:null,id:null});
  },[conn,drag]);

  useEffect(()=>{
    const h=e=>{
      if((e.key==="Delete"||e.key==="Backspace")&&sel?.id){
        if(["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName)) return;
        if(sel.type==="node"){setNodes(p=>p.filter(n=>n.id!==sel.id));setEdges(p=>p.filter(e=>e.fromId!==sel.id&&e.toId!==sel.id));}
        else setEdges(p=>p.filter(e=>e.id!==sel.id));
        setSel({type:null,id:null});
      }
      if(e.key==="Escape"){setConn(null);setNDrag(null);}
    };
    window.addEventListener("keydown",h); return()=>window.removeEventListener("keydown",h);
  },[sel]);

  const updNode = useCallback((id,v)=>setNodes(p=>p.map(n=>n.id===id?v:n)),[]);
  const updEdge = useCallback((id,cfg)=>setEdges(p=>p.map(e=>e.id===id?{...e,config:cfg}:e)),[]);
  const delItem = useCallback((type,id)=>{
    if(type==="node"){setNodes(p=>p.filter(n=>n.id!==id));setEdges(p=>p.filter(e=>e.fromId!==id&&e.toId!==id));}
    else setEdges(p=>p.filter(e=>e.id!==id));
    setSel({type:null,id:null});
  },[]);

  const fetchSugg = useCallback(() => {
    setSuggL(true);
    setSugg("KI-Analyse: Füge Komponenten hinzu und klicke 'Analysieren' für allgemeine Vorschläge.

Hinweis: Diese Demo-Version arbeitet offline. Für echte KI-Analyse wäre eine API-Integration nötig.");
    setTimeout(() => setSuggL(false), 500);
  }, [nodes, edges]);

  const expSVG=useCallback(()=>{
    const svg=buildSVG(nodes,edges,T); if(!svg) return;
    const a=Object.assign(document.createElement("a"),{href:URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"})),download:"netarch.svg"});
    a.click(); URL.revokeObjectURL(a.href);
  },[nodes,edges,T]);

  const expCSV=useCallback(()=>{
    const rows=nodes.map(n=>({
      "Name":n.label,"Typ":TYPES[n.type]?.label||n.type,
      "CPU Kerne":n.config?.cpu?.cores||0,"CPU GHz":n.config?.cpu?.ghz||0,
      "RAM (GB)":n.config?.ram||0,"Storage (TB)":n.config?.storage||0,
      "Netz (Gbps)":n.config?.network||0,"Auslastung (%)":n.config?.utilization||0,
      "Kosten (EUR/Mt)":n.config?.cost||0,"Strom (W)":n.config?.power||0,
      "Latenz (ms)":n.config?.latency||0,"Prioritaet":n.config?.priority||"",
    }));
    const ws=XLSX.utils.json_to_sheet(rows);
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"Inventar");
    XLSX.writeFile(wb,"netarch_inventar.xlsx");
  },[nodes]);

  const expPDF=useCallback(()=>{
    const tc=nodes.reduce((a,n)=>a+(n.config?.cost||0),0);
    const tp=nodes.reduce((a,n)=>a+(n.config?.power||0),0);
    const w=window.open("","_blank");
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>NetArch Report</title>
<style>body{font-family:Arial,sans-serif;margin:40px;color:#1a1a1a}h1{color:#4f6ef7}
.g{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0}
.c{background:#f0f3ff;border-radius:8px;padding:14px}.c h3{margin:0 0 4px;font-size:10px;color:#888;text-transform:uppercase}.c p{margin:0;font-size:22px;font-weight:800;color:#4f6ef7}
table{width:100%;border-collapse:collapse;margin-top:12px;font-size:11px}
th{background:#4f6ef7;color:white;padding:7px;text-align:left}td{padding:5px 7px;border-bottom:1px solid #eee}
tr:nth-child(even)td{background:#f9fafb}h2{font-size:14px;margin-top:28px}
</style></head><body>
<h1>NetArch - Netzwerk Report</h1>
<p style="color:#888;font-size:12px">Erstellt: ${new Date().toLocaleDateString("de-DE")} | ${nodes.length} Komponenten | ${edges.length} Verbindungen</p>
<div class="g"><div class="c"><h3>Komponenten</h3><p>${nodes.length}</p></div><div class="c"><h3>Verbindungen</h3><p>${edges.length}</p></div><div class="c"><h3>Kosten/Monat</h3><p>${Math.round(tc)} EUR</p></div><div class="c"><h3>Strom gesamt</h3><p>${tp} W</p></div></div>
<h2>Komponentenliste</h2>
<table><tr><th>Name</th><th>Typ</th><th>CPU</th><th>RAM</th><th>Storage</th><th>Auslastung</th><th>Kosten/Mt</th><th>Strom</th><th>Prioritaet</th></tr>
${nodes.map(n=>`<tr><td>${n.label}</td><td>${TYPES[n.type]?.label||n.type}</td><td>${n.config?.cpu?.cores||0}C/${n.config?.cpu?.ghz||0}GHz</td><td>${n.config?.ram||0}GB</td><td>${n.config?.storage||0}TB</td><td>${n.config?.utilization||0}%</td><td>${n.config?.cost||0}EUR</td><td>${n.config?.power||0}W</td><td>${n.config?.priority||"-"}</td></tr>`).join("")}
</table><h2>Verbindungen</h2>
<table><tr><th>Von</th><th>Zu</th><th>Bandbreite</th><th>Latenz</th><th>Typ</th></tr>
${edges.map(e=>`<tr><td>${nodes.find(n=>n.id===e.fromId)?.label||"-"}</td><td>${nodes.find(n=>n.id===e.toId)?.label||"-"}</td><td>${e.config?.bandwidth||0}Gbps</td><td>${e.config?.latency||0}ms</td><td>${e.config?.type||"-"}</td></tr>`).join("")}
</table></body></html>`);
    w.document.close(); setTimeout(()=>w.print(),400);
  },[nodes,edges]);

  const stats = useMemo(()=>({
    cpu:nodes.reduce((a,n)=>a+(n.config?.cpu?.cores||0),0),
    ram:nodes.reduce((a,n)=>a+(n.config?.ram||0),0),
    cost:nodes.reduce((a,n)=>a+(n.config?.cost||0),0),
    power:nodes.reduce((a,n)=>a+(n.config?.power||0),0),
  }),[nodes]);

  const TB=(act=false,danger=false)=>({
    display:"flex",alignItems:"center",gap:5,padding:"5px 11px",
    background:danger?"transparent":act?T.ac:T.s2,
    border:`1px solid ${danger?"#ef444440":act?T.ac:T.br}`,
    borderRadius:6,cursor:"pointer",color:danger?"#ef4444":act?"white":T.tx,
    fontSize:11,fontWeight:600,whiteSpace:"nowrap",
  });

  const gridBg = theme==="dark"
    ? "linear-gradient(#21262d 1px,transparent 1px),linear-gradient(90deg,#21262d 1px,transparent 1px)"
    : "linear-gradient(#d0d7de 1px,transparent 1px),linear-gradient(90deg,#d0d7de 1px,transparent 1px)";

  return (
    <div
      onMouseMove={onMove} onMouseUp={onUp}
      style={{display:"flex",flexDirection:"column",height:"100vh",background:T.bg,fontFamily:'-apple-system,"Inter","Segoe UI",sans-serif',overflow:"hidden"}}
    >
      {/* ── TOOLBAR */}
      <div style={{height:50,background:T.sf,borderBottom:`1px solid ${T.br}`,display:"flex",alignItems:"center",padding:"0 14px",gap:7,flexShrink:0,zIndex:100}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginRight:8}}>
          <div style={{width:26,height:26,background:T.ac,borderRadius:6,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            <Network size={14} color="white"/>
          </div>
          <div>
            <div style={{color:T.tx,fontWeight:800,fontSize:13,lineHeight:1.1,letterSpacing:"-.01em"}}>NetArch</div>
            <div style={{color:T.mu,fontSize:8.5,lineHeight:1}}>Network Architecture Tool</div>
          </div>
        </div>
        <div style={{width:1,height:22,background:T.br}}/>
        <button style={TB(layout==="free")} onClick={()=>setLayout("free")}><Move size={12}/> Frei</button>
        <button style={TB(layout==="auto")} onClick={()=>setLayout("auto")}><LayoutGrid size={12}/> Auto-Layout</button>
        <div style={{width:1,height:22,background:T.br}}/>
        <button style={TB()} onClick={expSVG} title="Diagramm als SVG exportieren"><Download size={12}/> SVG</button>
        <button style={TB()} onClick={expCSV} title="Inventar als Excel exportieren"><FileText size={12}/> Excel</button>
        <button style={TB()} onClick={expPDF} title="PDF Report drucken"><FileText size={12}/> PDF</button>
        <div style={{flex:1}}/>
        <span style={{color:T.mu,fontSize:11}}>{nodes.length} Komp. &middot; {edges.length} Verb.</span>
        <button style={TB()} onClick={()=>setTheme(t=>t==="dark"?"light":"dark")}>
          {theme==="dark"?<Sun size={13}/>:<Moon size={13}/>} {theme==="dark"?"Hell":"Dunkel"}
        </button>
        <button style={TB(false,true)} onClick={()=>{if(confirm("Alle Daten loeschen?")){ setNodes([]); setEdges([]); setSel({type:null,id:null}); }}}>
          <Trash2 size={12}/> Reset
        </button>
      </div>

      {/* ── MAIN */}
      <div style={{flex:1,display:"flex",overflow:"hidden"}}>

        {/* palette */}
        <div style={{width:148,background:T.sf,borderRight:`1px solid ${T.br}`,overflowY:"auto",flexShrink:0,padding:"12px 8px"}}>
          <div style={{color:T.mu,fontSize:9,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",marginBottom:8,paddingLeft:3}}>Komponenten</div>
          {Object.entries(TYPES).map(([type,def])=>{
            const {Icon}=def;
            return (
              <div key={type}
                onMouseDown={e=>{e.preventDefault();setNDrag({type,cx:e.clientX,cy:e.clientY});}}
                style={{display:"flex",alignItems:"center",gap:7,padding:"7px 9px",background:T.s2,border:`1px solid ${T.br}`,borderLeft:`3px solid ${def.color}`,borderRadius:6,marginBottom:5,cursor:"grab",userSelect:"none",color:T.tx,fontSize:10.5,fontWeight:500,lineHeight:1.3}}>
                <Icon size={13} color={def.color}/>
                {def.label}
              </div>
            );
          })}
        </div>

        {/* canvas */}
        <div ref={cvRef} onClick={onCanvasClick}
          style={{flex:1,position:"relative",overflow:"hidden",background:T.bg,backgroundImage:gridBg,backgroundSize:"24px 24px",cursor:conn?"crosshair":"default"}}>
          <EdgeLayer edges={edges} nodes={nodes} sel={sel} T={T}
            onEdgeClick={id=>{setSel({type:"edge",id});setTab("config");}}
            mousePos={mPos} connecting={conn}/>
          {nodes.map(n=>(
            <NodeCard key={n.id} node={n} isSel={sel?.type==="node"&&sel?.id===n.id} T={T}
              onDown={onNodeDown} onPortClick={onPortClick} onEndConn={onEndConn} isConn={!!conn}/>
          ))}
          {!nodes.length&&(
            <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center",color:T.mu,pointerEvents:"none",maxWidth:400}}>
              <Network size={44} style={{opacity:.15,marginBottom:12,display:"block",margin:"0 auto 12px"}}/>
              <p style={{fontSize:14,fontWeight:600,margin:"0 0 6px",color:T.tx}}>Komponenten aus der linken Leiste hierher ziehen</p>
              <p style={{fontSize:11,margin:0,opacity:.7}}>Verbindungen: farbigen Kreis (rechts an einem Node) anklicken, dann Zielkomponente anklicken</p>
            </div>
          )}
        </div>

        {/* right panel */}
        <div style={{width:272,background:T.sf,borderLeft:`1px solid ${T.br}`,display:"flex",flexDirection:"column",flexShrink:0}}>
          <div style={{display:"flex",borderBottom:`1px solid ${T.br}`,flexShrink:0}}>
            {[["config","Konfig"],["summary","Uebersicht"],["suggestions","KI-Tipps"]].map(([k,l])=>(
              <button key={k} onClick={()=>setTab(k)} style={{flex:1,padding:"10px 4px",border:"none",background:"transparent",color:tab===k?T.ac:T.mu,fontSize:11,fontWeight:700,cursor:"pointer",borderBottom:`2px solid ${tab===k?T.ac:"transparent"}`}}>{l}</button>
            ))}
          </div>
          <div style={{flex:1,overflowY:"auto"}}>
            {tab==="config"&&<ConfigPanel sel={sel} nodes={nodes} edges={edges} T={T} onUpNode={updNode} onUpEdge={updEdge} onDel={delItem}/>}
            {tab==="summary"&&<SummaryPanel nodes={nodes} edges={edges} T={T}/>}
            {tab==="suggestions"&&<SuggestionsPanel nodes={nodes} edges={edges} T={T} sugg={sugg} loading={suggL} onFetch={fetchSugg}/>}
          </div>
        </div>
      </div>

      {/* ── STATUS BAR */}
      <div style={{height:30,background:T.sf,borderTop:`1px solid ${T.br}`,display:"flex",alignItems:"center",padding:"0 14px",gap:20,flexShrink:0}}>
        {[["CPU",`${stats.cpu} Kerne`],["RAM",`${stats.ram} GB`],["Kosten/Mt",`${Math.round(stats.cost)} EUR`],["Strom",`${stats.power} W`]].map(([l,v])=>(
          <div key={l} style={{display:"flex",gap:5}}>
            <span style={{color:T.mu,fontSize:10}}>{l}:</span>
            <span style={{color:T.tx,fontSize:10,fontWeight:700}}>{v}</span>
          </div>
        ))}
        {conn&&<div style={{marginLeft:"auto",color:T.ac,fontSize:10,fontWeight:700}}>Verbindung aktiv — Zielkomponente anklicken  |  ESC zum Abbrechen</div>}
        {nDrag&&<div style={{marginLeft:"auto",color:T.mu,fontSize:10}}>Auf Canvas loslassen zum Platzieren</div>}
      </div>

      {/* ── DRAG GHOST */}
      {nDrag&&(
        <div style={{position:"fixed",left:nDrag.cx-70,top:nDrag.cy-18,background:TYPES[nDrag.type]?.color||T.ac,borderRadius:7,padding:"5px 13px",color:"white",fontSize:11,fontWeight:700,opacity:.9,pointerEvents:"none",zIndex:9999,boxShadow:"0 8px 24px rgba(0,0,0,.4)"}}>
          {TYPES[nDrag.type]?.label}
        </div>
      )}

      <style>{`
        @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:${T.br};border-radius:3px}
        input,select,textarea{font-family:inherit}
        input[type=range]{accent-color:${T.ac}}
        select option{background:${T.s2};color:${T.tx}}
        button:hover{filter:brightness(1.08)}
      `}</style>
    </div>
  );
}


// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
