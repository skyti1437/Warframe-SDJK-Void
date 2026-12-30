// 此处只使用宿主审查过的组件。本段不访问网络、消息桥或本地存储。
globalThis.sdjkInterface=(()=>{
  const $=id=>document.getElementById(id), html=document.documentElement;
  const make=(tag,c,text)=>{const el=document.createElement(tag);el.className=c;if(text!=null)el.textContent=text;return el;};
  const allow={
    "fissure-watch":["filters","results","watch"],"loadout-compare":["summary","controls","results"],
    "query-board":["summary","filters","results"],"player-tools":["summary","tools"],
    collection:["tabs","summary","items"],"loadout-studio":["summary","metrics","editor"],expedition:["controls","plan"]
  };
  const themeKeys=["base","surface","ink","muted","accent"];
  const marks=[],made=[];
  let stamp="",grouping="none",groups=[],chosen=null,selected="";
  const add=(el,where)=>{made.push(el);where(el);return el;};
  function clearMissionTools(){
    $("ipDetail")?.remove();$("ipJump")?.remove();
    groups=[];chosen=null;
  }
  function restore(){
    for(const [el,mark] of marks.splice(0).reverse())mark.replaceWith(el);
    for(const el of made.splice(0))el.remove();
    for(const e of document.querySelectorAll("[data-ip-order]")){
      delete e.dataset.ipOrder;e.style.removeProperty("--ip-order");
    }
    for(const k of ["ifView","ifArrange","ifCorners","ifSpacing","ifMotion"])delete html.dataset[k];
    for(const code of ["light","dark"])for(const k of themeKeys)html.style.removeProperty("--iv-"+code+"-"+k);
    clearMissionTools();
    stamp="";grouping="none";selected="";
  }
  function mount(host,before,slots,order){
    const frame=add(make("div","ipBoard"),e=>host.insertBefore(e,before));
    for(const name of order){
      const block=make("div","ipSlot");block.dataset.slot=name;frame.append(block);
      for(const el of slots[name]){
        if(!el?.parentNode||!host.contains(el))throw Error("Unavailable control");
        const mark=document.createComment("host");
        el.before(mark);marks.push([el,mark]);block.append(el);
      }
    }
  }
  function arrange(view,order){
    const main=document.querySelector("main"), live=$("live"),head=live?.querySelector(":scope>header");
    const query=(root,selector)=>[...root.querySelectorAll(selector)];
    if(view==="fissure-watch"){
      if($("filterBox"))mount(main,$("filterBox"),{filters:[$("filterBox")],results:[$("resultsBox")],watch:[$("watch")]},order);
      else{
        const nodes=[...main.children],f=nodes.indexOf($("query"))-1,r=nodes.findIndex(e=>e.classList.contains("summary")),w=nodes.findIndex(e=>e.classList.contains("list"))+1;
        if(f<1||r<=f||w<=r)throw Error("Missing control");
        mount(main,nodes[f],{filters:nodes.slice(f,r),results:nodes.slice(r,w),watch:nodes.slice(w)},order);
      }
    }else if(view==="loadout-compare"){
      mount(main,main.firstElementChild,{summary:[main.querySelector("header")],results:[$("metrics").closest("section")],controls:[$("slots").closest("section"),main.querySelector(".controls"),$("status")]},order);
    }else if(view==="query-board"){
      mount(live,head,{summary:[head,$("stampBar"),$("ranks"),$("summary")],filters:[$("filters")],results:[$("pagebar"),$("results"),$("empty"),$("local")]},order);
    }else if(view==="collection"){
      mount(live,$("tabs"),{tabs:[$("tabs")],summary:[head],items:[$("browse"),$("item"),$("manual")]},order);
    }else if(view==="player-tools"){
      mount(live,head,{summary:[head],tools:query(live,":scope>section")},order);
    }else if(view==="expedition"){
      const planner=$("planner");
      mount(planner,planner.firstElementChild,{controls:[planner.querySelector("aside")],plan:[$("results")]},order);
    }else if(view==="loadout-studio"){
      // 保留原 fieldset 与 disabled 继承关系；只调整视觉位置。
      const sections={summary:[head,$("entryNotice"),$("castNotice")],metrics:[live.querySelector(".metrics")],editor:[$("picker"),$("rivenEditor"),$("workspace")]};
      for(const [i,k] of order.entries())for(const el of sections[k]){
        el.dataset.ipOrder=k;el.style.setProperty("--ip-order",String(i-5));
      }
    }
  }
  function sync(name,data){
    const info=data?.sdjk_layout;
    if(!info){if(stamp)restore();return;}
    const key=name+":"+info.revision;
    if(stamp===key)return;
    restore();
    try{
      const {layout,theme}=info,order=layout?.order,known=allow[name];
      if(info.api!==2||layout?.view!==name||!known||!Array.isArray(order)||order.length!==known.length||
        !known.every(k=>order.includes(k))||!["stack","split","ledger"].includes(layout.layout))return;
      for(const mode of ["light","dark"])for(const k of themeKeys){
        const color=theme[mode][k];
        if(!/^#[0-9A-Fa-f]{6}$/.test(color))throw Error("color");
        html.style.setProperty("--iv-"+mode+"-"+k,color);
      }
      html.dataset.ifView=name;html.dataset.ifArrange=layout.layout;
      html.dataset.ifCorners=theme.corners;html.dataset.ifSpacing=theme.density;html.dataset.ifMotion=theme.motion;
      grouping=layout.group_by||"none";
      arrange(name,order);
      stamp=key;
    }catch{restore();}
  }
  function missions(data,indices){
    if(!stamp||html.dataset.ifView!=="fissure-watch")return;
    const holder=$("rows"),rows=[...holder.children];
    clearMissionTools();
    if(!indices.length||rows.length!==indices.length)return;
    const parts=new Map();
    const detail=make("div","ipDetail");detail.id="ipDetail";detail.hidden=true;
    const column=holder.closest(".list")||holder.closest("table");
    column.before(detail);
    const lang=data.lang;
    const T=(a,b,c)=>lang==="en"?b:lang==="tc"?c:a;
    const place=item=>{
      if(!item.short_node||!item.planet||item.short_node===item.node)return item.node||item.short_node||"—";
      return lang==="en"?item.short_node+" ("+item.planet+")":item.short_node+"（"+item.planet+"）";
    };
    const describe=item=>[place(item),item.mission,item.faction].filter(Boolean).join(" · ");
    let keep=null;
    const reset=()=>{
      chosen?.querySelector(".ipNode")?.setAttribute("aria-expanded","false");
      detail.hidden=true;chosen=null;selected="";
    };
    function show(item,tr,open){
      reset();
      chosen=tr;selected=item.id;
      tr.querySelector(".ipNode").setAttribute("aria-expanded","true");
      const label=make("strong","",describe(item));
      const apply=make("button","",T("用同类条件筛选","Filter similar","篩選同類條件"));
      const dismiss=make("button","",T("取消选择","Clear selection","取消選取"));
      apply.type=dismiss.type="button";
      apply.onclick=()=>{
        if(tr.hidden||$("query").disabled||Date.now()>=item.expiry)return;
        const tier=["Lith","Meso","Neo","Axi","Requiem","Omnia"].indexOf(item.tier);
        const mission=typeof item.mission==="string" && /^[\p{L}\p{N} ]{1,42}$/u.test(item.mission)?item.mission:"";
        const text=[tier>=0?"T"+(tier+1):"",mission,item.isHard?T("钢铁","steel","鋼韌之道"):"",item.isStorm?T("九重天","storm","虛空風暴"):""].filter(Boolean).join(" ");
        if(!text)return;
        const input=$("query");input.value=text;input.dispatchEvent(new Event("input",{bubbles:true}));input.focus();
      };
      dismiss.onclick=()=>{reset();tr.querySelector(".ipNode")?.focus();};
      detail.onkeydown=e=>{if(e.key==="Escape"){e.stopPropagation();dismiss.click();}};
      detail.replaceChildren(label,apply,dismiss);
      detail.hidden=false;
      if(open)apply.focus();
    }
    for(const [i,pos] of indices.entries()){
      const item=data.rows[pos],tr=rows[i];
      const label=grouping==="planet"?item.planet:grouping==="era"?item.tierLabel:grouping==="faction"?item.faction:"";
      const k=label||(grouping==="none"?"":T("未标注","Unspecified","未標示"));
      if(!parts.has(k))parts.set(k,[]);
      parts.get(k).push(tr);
      const cell=tr.cells[3];
      const short=grouping==="planet"&&item.planet&&item.short_node;
      const pick=make("button","ipNode",short||place(item));
      pick.setAttribute("aria-controls",detail.id);pick.setAttribute("aria-expanded","false");
      pick.setAttribute("aria-label",describe(item));
      pick.type="button";pick.onclick=()=>show(item,tr,true);
      cell.replaceChildren(pick);
      if(item.faction&&grouping!=="faction")cell.append(make("small","ipFaction",item.faction));
      if(item.id && item.id===selected)keep=[item,tr];
    }
    const frag=document.createDocumentFragment();
    for(const [k,items] of parts){
      if(k){
        const h=make("tr","ipGroup"),th=make("th","",k);
        th.colSpan=5;th.scope="rowgroup";h.append(th);
        th.append(make("span","ipSubtotal",items.length));
        frag.append(h);groups.push([h,items]);
      }
      frag.append(...items);
    }
    holder.replaceChildren(frag);
    if(groups.length>2&&indices.length>10){
      const jump=make("select","ipJump");jump.id="ipJump";
      const title=T("跳到分组","Jump to group","跳到分組");
      jump.setAttribute("aria-label",title);
      jump.add(new Option(title,""));
      for(const [index,[head]] of groups.entries())jump.add(new Option(head.cells[0].firstChild.textContent,String(index)));
      jump.onchange=()=>{
        const pair=jump.value===""?null:groups[Number(jump.value)];
        jump.value="";
        const row=pair?.[1].find(el=>!el.hidden);
        if(!row)return;
        row.querySelector(".ipNode").focus({preventScroll:true});
        const scroller=holder.closest(".list");
        if(scroller)scroller.scrollTop+=pair[0].getBoundingClientRect().top-scroller.getBoundingClientRect().top-
          (holder.closest("table")?.tHead?.getBoundingClientRect().height||0);
      };
      detail.before(jump);
    }
    if(keep)show(...keep,false);else selected="";
  }
  function tick(){
    if(!stamp||!groups.length&&!chosen)return;
    const jump=$("ipJump");
    for(const [i,[head,items]] of groups.entries()){
      const count=items.reduce((n,tr)=>n+(!tr.hidden?1:0),0);
      head.hidden=!count;
      const tag=head.querySelector(".ipSubtotal");
      if(tag.textContent!==String(count))tag.textContent=String(count);
      if(jump)jump.options[i+1].disabled=!count;
    }
    if(jump)jump.hidden=groups.every(([node])=>node.hidden);
    if(chosen?.hidden){
      const detail=$("ipDetail");
      if(detail)detail.hidden=true;
      chosen.querySelector(".ipNode")?.setAttribute("aria-expanded","false");
      chosen=null;selected="";
    }
  }
  return {sync,missions,tick};
})();

// Visual feedback shared by the operations console and interactive chat views.
// No pointer capture, propagation changes, haptics or writes to the host.
(()=>{
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  const targets="button:enabled,summary,a[data-go],a.stat,label.switch";
  const holds=new Map();
  function free(k,cancel=false){
    const hold=holds.get(k);
    if(!hold)return;
    holds.delete(k);
    const {node,action,overlay,lag}=hold;
    action?.cancel();
    if(!overlay)return;
    if(cancel||!node.isConnected||reduced.matches||document.hidden){
      overlay.remove();return;
    }
    const exit=overlay.animate([
      {opacity:.9,scale:.974,translate:"0 "+lag+"px"},
      {opacity:.42,scale:1.012,translate:"0 -.5px",offset:.47},
      {opacity:0,scale:1,translate:"0 0"}
    ],{duration:232,easing:"cubic-bezier(.16,.79,.35,1)"});
    exit.onfinish=exit.oncancel=()=>overlay.remove();
  }
  function cancelAll(){for(const key of [...holds.keys()])free(key,true);}
  function hold(target,key,x,y){
    if(reduced.matches||document.hidden||!target?.closest)return;
    const node=target.closest(targets);
    if(!node||!node.animate||node.matches('[aria-disabled=true]')||node.querySelector("input:disabled"))return;
    const r=node.getBoundingClientRect();
    if(!r.width||!r.height)return;
    free(key,true);
    const h=x==null ? .5:Math.min(1,Math.max(0,(x-r.left)/r.width));
    const v=y==null ? .5:Math.min(1,Math.max(0,(y-r.top)/r.height));
    const lag=node.matches(".primary,#orbitLocate,#reload,.switch")?1.9:.82;
    const fly=node.matches(".orbitNode,[data-go],label.switch");
    const turn=(h-.5)*Math.min(1.6,108/(r.width+1));
    // Animate a pointer-transparent layer only. Translating or shrinking the
    // control itself can move a stationary edge press out of its hit region.
    let overlay,action;
    if(!fly&&!node.closest("dialog")){
      overlay=document.createElement("i");
      overlay.className="sdjk-contact";overlay.setAttribute("aria-hidden","true");
      Object.assign(overlay.style,{position:"fixed",pointerEvents:"none",left:r.x+"px",top:r.y+"px",
        width:r.width+"px",height:r.height+"px",zIndex:"800",borderRadius:getComputedStyle(node).borderRadius,
        background:"radial-gradient(ellipse "+Math.max(r.height,r.width*.75)+"px "+r.height*1.7+"px at "+h*100+"% "+v*100+"%,#bde7ff39,transparent 80%)",
        boxShadow:"inset 0 0 0 1px #bceaff36"});
      document.body.append(overlay);
      action=overlay.animate([
        {opacity:.45,scale:1,translate:"0 0",rotate:"0deg"},
        {opacity:1,scale:.974,translate:"0 "+lag+"px",rotate:turn+"deg"}
      ],{duration:85,easing:"ease-out",fill:"forwards"});
    }
    holds.set(key,{node,action,overlay,lag});
  }
  document.addEventListener("pointerdown",e=>{if(e.isPrimary&&e.button===0)hold(e.target,e.pointerId,e.clientX,e.clientY);},true);
  document.addEventListener("pointerup",e=>free(e.pointerId),true);
  document.addEventListener("pointercancel",e=>free(e.pointerId,true),true);
  document.addEventListener("keydown",e=>{
    if(!e.isComposing&&!e.repeat&&e.keyCode!==229&&(e.key===" "||e.key==="Enter"))hold(e.target,"keyboard");
  },true);
  document.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter")free("keyboard");},true);
  document.addEventListener("scroll",cancelAll,{passive:true,capture:true});
  document.addEventListener("visibilitychange",cancelAll);
  window.addEventListener("blur",cancelAll);
  window.addEventListener("pagehide",cancelAll);
  reduced.addEventListener?.("change",cancelAll);
})();

// Inline at build time. No SDK patching, extra requests, storage, or chat content in the indicator.
const sdjkFlow = (() => {
  const rail = document.createElement("div");
  rail.className = "sdjk-flow";
  rail.setAttribute("aria-hidden","true"); // Each view already publishes localized live status.
  const label=document.createElement("span"), elapsed=document.createElement("span");
  rail.append(label,elapsed);
  rail.hidden=true;
  document.body.append(rail);
  let active, recent, busyTimer, releaseTimer, dismissTimer;
  const quiet=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
  const captions={
    pending:["处理中","處理中","Working"], slow:["等待回复","等待回覆","Waiting"],
    checked:["已核对","已核對","Checked"], retained:["保留原结果","保留原結果","Kept previous result"],
    synced:["已更新","已更新","Updated"], failed:["未确认","未確認","Unconfirmed"],
    copied:["已复制","已複製","Copied"], attention:["请核对","請核對","Check details"],
    awaiting:["等待同步","等待同步","Sync pending"], calculate:["正在计算","正在計算","Calculating"]
  };
  function words(state){
    const lang=document.documentElement.lang.toLowerCase();
    return captions[state][lang.startsWith("en")?2:/tw|hant|hk/.test(lang)?1:0];
  }
  document.addEventListener("click",event=>{
    const b=event.target.closest?.('button,[role="button"],input[type=checkbox]');
    recent=b||null;
    setTimeout(()=>{if(recent===b)recent=null;},0);
  },true);
  function clear(){
    clearTimeout(releaseTimer);
    clearTimeout(dismissTimer);
    clearInterval(busyTimer);
    if(active?.button)delete active.button.dataset.sdjkBusy;
    active?.release?.(!!active.received);
    active=null;
    rail.hidden=true;
  }
  function render(row,state){
    rail.dataset.phase=state;
    label.textContent=words(state);
    const delta=Math.max(0,performance.now()-row.start);
    elapsed.textContent=delta<800?"":(delta/1000).toFixed(1)+" s";
    rail.hidden=false;
  }
  function start(revision,button=recent,kind="pending"){
    clear();
    const row={revision,button,start:performance.now()};
    active=row;
    if(button)button.dataset.sdjkBusy="true";
    releaseTimer=setTimeout(()=>{
      if(active!==row)return;
      render(row,kind);
      busyTimer=setInterval(()=>{
        if(active===row&&!document.hidden)render(row,performance.now()-row.start<2000?kind:"slow");
      },250);
    },140);
    return row;
  }
  function pulse(button,state){
    if(!button?.isConnected)return;
    const prior=button.dataset.sdjkPulse;
    const pulse=state==="synced"||state==="checked"||state==="copied"?"good":"review";
    if(prior===pulse)delete button.dataset.sdjkPulse;
    button.dataset.sdjkPulse=pulse;
    setTimeout(()=>{if(button.dataset.sdjkPulse===pulse)delete button.dataset.sdjkPulse;},1150);
  }
  function finish(row,state){
    if(!row||active!==row)return;
    clear();
    pulse(row.button,state);
    render(row,state);
    dismissTimer=setTimeout(()=>{rail.hidden=true;},state==="synced"?1400:2600);
  }
  function applied(rev,data,superseded=false){
    if(!active || !Number.isSafeInteger(rev) || rev<=active.revision)return;
    active.received=true;
    if(superseded){ clear(); return; }
    const review=data?.conflict||data?.expired||data?.suppressed||data?.error||data?.failed||
      data?.ok===false || data?.notice;
    const key=active.button?.id;
    if(key)active.button=document.getElementById(key)||active.button;
    if (!review && key?.startsWith("task-")){
      mark(document.getElementById("gauge"));
      pulse(active.button?.closest(".task"),"synced");
    }
    const verified = data?.rotation_status === "fresh";
    const kept = data?.rotation_status && data?.failed && data?.rows?.length;
    finish(active,review ? (kept ? "retained" : "attention") : (verified ? "checked" : "synced"));
  }
  function wait(row){
    if(!row || row!==active)return;
    clearTimeout(releaseTimer);clearInterval(busyTimer);
    if(row.button)delete row.button.dataset.sdjkBusy;
    render(row,"awaiting");
    // The bridge may resolve before the view subscription delivers a valid revision.
    dismissTimer=setTimeout(()=>{if(active===row)finish(row,"failed");},5200);
  }
  // Promise settlement alone is not an acknowledgement. Newer snapshots can
  // arrive on either side of that promise. Never release a queued write early.
  async function dispatch(row,invoke,onWait){
    const accepted=new Promise(resolve=>{row.release=resolve;});
    try{
      await invoke();
    }catch{
      if(active===row)finish(row,"failed");
      return !!row.received;
    }
    if(active===row){
      wait(row);
      onWait?.();
    }
    return accepted;
  }
  function writeText(value){
    const clipboard=navigator.clipboard, policy=document.permissionsPolicy||document.featurePolicy;
    // The host may provide a clipboard adapter. Check browser policy before
    // calling the native implementation in a scripts-only message frame.
    if(!clipboard?.writeText || (typeof Clipboard==="function" && clipboard instanceof Clipboard &&
       policy?.allowsFeature && policy.allowsFeature("clipboard-write")===false))
      throw new Error("Manual copy required");
    return clipboard.writeText(value);
  }
  // Locate the text box in the visible portion of the card. Native selection
  // stays keyboard-accessible without jumping to the bottom of a long list.
  function manual(value,trigger){
    const box=document.getElementById("manual"),field=document.getElementById("command");
    if(!box || !field || !trigger?.isConnected || document.getElementById("live")?.hidden)return;
    const select=()=>{field.focus({preventScroll:true});field.select();};
    const close=()=>{
      box.hidden=true;field.value="";
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
    };
    box.hidden=false;field.value=value;
    box.querySelector("[data-select]").onclick=select;
    box.querySelector("[data-close]").onclick=close;
    box.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    select();
  }
  document.addEventListener("pointerdown",e=>{
    const box=document.getElementById("manual");
    if(box && !box.hidden && box.querySelector("[data-close]") && !box.contains(e.target)){
      box.hidden=true;
      document.getElementById("command").value="";
    }
  },true);
  function copied(button=recent){
    pulse(button,"copied");
    if(active)return;
    clearTimeout(dismissTimer);
    render({start:performance.now()},"copied");
    dismissTimer=setTimeout(()=>{rail.hidden=true;},1200);
  }
  // Do not steal focus or scroll when a later revision lands under the pointer.
  const flashes=new WeakMap();
  function mark(node){
    if(!node||quiet()||typeof node.animate!=="function"||!node.isConnected)return;
    flashes.get(node)?.cancel();
    flashes.set(node,node.animate([{opacity:.58,translate:"0 2px"},{opacity:1,translate:"0 0"}],
      {duration:190,easing:"cubic-bezier(.2,.8,.24,1)"}));
  }
  window.addEventListener("pagehide",clear);
  return {start,applied,dispatch,wait,writeText,manual,clear,finish,copied,mark,fail:row=>finish(row,"failed")};
})();


// A single private WebChat snapshot. Search, filtering and navigation stay local.
const bridge=window.AstrBotPluginView;
const $=id=>document.getElementById(id);
const el=(tag,label,cls)=>{
  const node=document.createElement(tag);
  if (label!=null) node.textContent=label;
  if (cls) node.className=cls;
  return node;
};
const btn=(text,fn,cls)=>{
  const b=el("button",text,cls);
  b.type="button"; b.onclick=fn;
  return b;
};
const pressed=(node,yes)=>node.setAttribute("aria-pressed",String(yes));
const t=words=>{
  const pieces=words.split("|");
  return pieces[doc?.lang==="en" ? 2 : doc?.lang==="tc" ? 1 : 0] || pieces[0];
};
const words={
  all:"全部|全部|All",ready:"已集齐|已集齊|Collected",missing:"有缺件|有缺件|Missing",
  tracked:"已关注|已關注|Tracked",unfinished:"未练满|未練滿|Unfinished",mastered:"已练满|已練滿|Mastered",
  leveling:"练级中|練級中|Leveling",open:"未登记|未登記|Unmarked",
  drops:"看掉落|看掉落|Drops",wfplan:"遗物远征|遺物遠征|Plan",wm:"查价|查價|Price",
  copy:"复制指令|複製指令|Copy command", whisper:"复制密语|複製密語|Copy whisper"
};
const label=k=>t(words[k]);
const stages=["open","leveling","mastered"];
const size=8;
const fold=s=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"");
const filters=()=>({term:"",group:"",state:"all",page:0,choices:null});
const prefs={foundry:filters(),mastery:filters()};
const trail=[],unsub=[];
let snap,doc,byID,viewID,mode,focus="",copies=1,busy=false,closed=false,slow,detail=null,squad=4;
let decoded, catalog, pending=Promise.resolve();
const current=()=>prefs[mode];
const parts=()=>mode==="foundry";
const included=r=>parts() ? !!r?.parts : Number.isInteger(r?.level);
const percent=n=>Number.isFinite(n) ? n+"%" : "—";
const progress=(r,n)=>r.parts.reduce((total,p)=>total+Math.min(p.have,p.need*n),0);
function bar(n,d) {
  const rail=el("span",null,"bar");
  rail.append(el("i"));
  rail.firstChild.style.width=(d ? 100*n/d : 0)+"%";
  return rail;
}
function headline(title,sub,n,d) {
  $("live").dataset.topic=parts()?"relic":"progress";
  $("eyebrow").textContent="SDJK VOID  ·  "+(parts() ? t("遗物与掉落|遺物與掉落|RELICS & DROPS") :
    t("个人进度|個人進度|PROGRESS"));
  $("title").textContent=title;
  $("sub").textContent=sub;
  $("gauge").hidden=!d;
  $("ratio").textContent=n+" / "+d;
  $("ratio").classList.toggle("long",$("ratio").textContent.length>6);
  $("gauge").style.setProperty("--arc",(d ? 100*n/d : 0)+"%");
}
function feedback(text="",error=false) {
  $("status").textContent=text;
  $("status").classList.toggle("error",error);
}
function lock(value) {
  busy=value;
  $("live").setAttribute("aria-busy",String(value));
  if (value) {
    for (const input of document.querySelectorAll("#live :is(button,input,select):enabled")) {
      input.disabled=true;
      input.dataset.held="";
    }
  } else {
    for (const input of document.querySelectorAll("[data-held]")) {
      input.disabled=false; delete input.dataset.held;
    }
  }
}
async function act(action,data={}) {
  if (busy||closed||!snap) return;
  const rev=snap.revision;
  const active=document.activeElement?.id;
  lock(true);
  feedback(t("正在更新…|正在更新…|Updating…"));
  slow=setTimeout(()=>{
    if (!closed && snap.revision===rev)
      feedback(t("正在等 AstrBot 回复，请勿重复提交。|正在等 AstrBot 回覆，請勿重複提交。|Waiting for AstrBot. No need to resubmit."));
  },2200);
  const changeTrace = sdjkFlow.start(rev);
  try {
    await bridge.view.action("astrbot_plugin_sdjk_void:collection_"+action,{revision:rev,...data});
    await pending;
    if (!closed && snap.revision===rev) feedback(t("等待同步…|等待同步…|Syncing…"));
  } catch {
    sdjkFlow.fail(changeTrace);
    if (!closed && snap.revision===rev)
      feedback(t("更新未确认。请同步或重新发送指令。|更新未確認。請同步或重新發送指令。|Update unconfirmed. Sync or resend the command."),true);
  } finally {
    sdjkFlow.wait(changeTrace);
    clearTimeout(slow);
    if (!closed) {
      lock(false);
      if (active) $(active)?.focus({preventScroll:true});
    }
  }
}
function edit(field,item,value,before) {
  if (value!==before) act("edit",{field,item,value,before});
}
async function copy(value) {
  const trigger=document.activeElement;
  try {
    await sdjkFlow.writeText(value);
    sdjkFlow.copied();
    feedback(t("已复制，未自动发送。|已複製，未自動發送。|Copied. No message sent."));
  } catch {
    if(!closed)sdjkFlow.manual(value,trigger);
  }
}
function jump(key,amount=1,target=mode) {
  if (busy) return;
  trail.push({focus,copies,mode});
  if (trail.length>8) trail.shift();
  mode=target;focus=key;copies=amount;
  render();
}
function back() {
  const prev=trail.pop() || {mode,focus:"",copies:1};
  focus=prev.focus;mode=prev.mode;copies=prev.copies;
  render();
}
function switchMode(next) {
  if (mode===next) return;
  mode=next;
  if (!included(byID.get(focus))) focus="";
  copies=1;trail.length=0;
  render();
}
function options(rows) {
  const state=current();
  const types=$("types");
  const categories=new Set(rows.map(r=>r.group));
  types.replaceChildren(new Option(t("全部分类|全部分類|All types"),""));
  for (const [key,text] of Object.entries(doc.groups)) {
    if (categories.has(key)) types.add(new Option(text,key));
  }
  if (!categories.has(state.group)) state.group="";
  types.value=state.group;
  types.setAttribute("aria-label",t("分类|分類|Category"));
  $("search").placeholder=t("名称或别名|名稱或別名|Name or alias");
  $("search").setAttribute("aria-label",$("search").placeholder);
  $("search").value=state.term;
  $("filters").replaceChildren();
  for (const id of parts()?["all","tracked","missing","ready"]:["all","unfinished","leveling","mastered","open"]) {
    const button=btn(label(id),()=>{
      state.state=id;state.page=0;
      browse();$("filter-"+id).focus({preventScroll:true});
    });
    button.id="filter-"+id;
    pressed(button,state.state===id);
    $("filters").append(button);
  }
}
function matches(r,filters,words) {
  if (filters.group && r.group!==filters.group) return false;
  if (filters.choices && !filters.choices.includes(r.id)) return false;
  if (!words.every(word=>r.terms.some(term=>term.includes(word)))) return false;
  const code=filters.state;
  if (parts()) return code==="tracked"?r.pin:code==="ready"?r.have===r.need:code==="missing"?r.have<r.need:true;
  return code==="unfinished"?r.level!==2:code==="all"||stages[r.level]===code;
}
function browse() {
  const state=current();
  const rows=doc.rows.filter(included);
  const ready=rows.filter(r=>parts()?r.need===r.have:r.level===2).length;
  const other=rows.filter(r=>parts()?r.pin:r.level===1).length;
  headline(parts()?t("Prime 缺件|Prime 缺件|Prime parts"):t("精通进度|精通進度|Mastery log"),
    (parts()?t("已集齐|已集齊|Collected"):label("mastered"))+" "+ready+"  ·  "+(parts()?label("tracked"):label("leveling"))+" "+other,
    ready,rows.length);
  options(rows);
  const terms=state.term.split(/\s+/).map(fold).filter(Boolean);
  const pool=rows.filter(r=>matches(r,state,terms));
  const exact=fold(state.term);
  const score=r=>exact && [r.name,r.en].some(k=>fold(k)===exact) ? 0 :
      exact && r.terms.includes(exact) ? 1 : 2;
  pool.sort((a,b)=>score(a)-score(b) || (parts() ?
    Number(b.pin)-Number(a.pin) || Number(a.need===a.have)-Number(b.need===b.have) ||
      b.have/b.need-a.have/a.need : 0) || a.en.localeCompare(b.en));
  const pages=Math.max(1,Math.ceil(pool.length/size));
  state.page=Math.max(0,Math.min(state.page,pages-1));
  const start=state.page*size;
  $("count").textContent=t("结果|結果|Results")+"  ·  "+pool.length;
  $("clear").hidden=!state.choices && !state.group && !state.term && state.state==="all";
  $("list").replaceChildren();
  if (!pool.length) $("list").append(el("p",state.state==="tracked" ?
    t("暂无匹配的关注目标。打开一套 Prime 后点「关注」。|暫無符合的關注目標，打開一套 Prime 後點「關注」。|Open a Prime set and select Track to pin it here.") :
    t("没有匹配项，试试清空筛选。|沒有符合項目，試試清空篩選。|No matches. Try clearing your filters."),"empty"));
  for (const r of pool.slice(start,start+size)) {
    const row=btn("",()=>jump(r.id),"row");
    row.dataset.key=r.id;
    const heading=el("span");
    if (parts() && r.pin) heading.append(el("span","★ ","pinned"));
    heading.append(document.createTextNode(r.name));
    const tag=el("span",doc.groups[r.group],"tagline");
    heading.append(tag);row.append(heading);
    if (parts()) {
      const meter=el("span",r.have+" / "+r.need,"meter"+(r.have===r.need?" ready":""));
      meter.append(bar(r.have,r.need));
      row.append(meter);
    } else row.append(el("span",label(stages[r.level]),"stage s"+r.level));
    row.append(el("span","›","arrow"));$("list").append(row);
  }
  $("paging").hidden=pages<2;
  $("page").textContent=(state.page+1)+" / "+pages;
  $("prev").disabled=state.page===0;
  $("next").disabled=state.page===pages-1;
}

function showDrops(container,d) {
  const only=d.rows.some(r=>r.listed);
  let page=0;
  const select=el("select");
  const visible=el("input");
  visible.type="checkbox";visible.checked=only;visible.id="listed";
  const filter=el("label",null,"strip small");
  filter.append(visible,el("span",t("只看表中有来源的遗物|只看表中有來源的遺物|Relics with listed sources")));
  filter.hidden=!only;
  const stats=el("span",null,"small");
  const rows=el("div");
  const nav=el("nav",null,"spread");
  function render() {
    const all=d.rows.filter(r=>!visible.checked || r.listed);
    const groups=Array.from(new Set(all.map(r=>r.group).filter(Boolean)));
    const selected=select.value;
    select.replaceChildren(new Option(t("全部档位|全部等級|All grades"),""));
    for (const name of groups) select.add(new Option(name,name));
    select.hidden=groups.length<2;
    if (groups.includes(selected)) select.value=selected;
    select.setAttribute("aria-label",t("精炼档位|精煉等級|Refinement"));
    const pool=all.filter(r=>!select.value || r.group===select.value);
    const pages=Math.max(1,Math.ceil(pool.length/6));
    page=Math.min(page,pages-1);
    stats.textContent=t("档位记录|等級記錄|Entries")+" "+pool.length+"  ·  "+d.updated;
    rows.replaceChildren();
    for (const r of pool.slice(page*6,page*6+6)) {
      const row=el("div",null,"fact");
      const item=el("span",r.name);
      if (r.listed===false) item.append(el("small"," · "+t("未列来源|未列來源|No source listed"),"small"));
      row.append(item,el("strong",percent(r.p),"accent right"));
      rows.append(row);
    }
    const prev=btn("‹",()=>{page--;render();});
    const next=btn("›",()=>{page++;render();});
    prev.disabled=!page;next.disabled=page>=pages-1;
    prev.setAttribute("aria-label",t("上一页|上一頁|Previous"));
    next.setAttribute("aria-label",t("下一页|下一頁|Next"));
    nav.replaceChildren(prev,el("span",(page+1)+" / "+pages,"small"),next);
    nav.hidden=pages<2;
  }
  visible.onchange=select.onchange=()=>{page=0;render();};
  container.append(filter,select,stats,rows,nav);
  render();
}
function showPlan(container,d,command) {
  const menu=el("div",null,"strip");
  for (const n of [1,2,3,4]) {
    const button=btn(n+t(" 人| 人|p"),()=>{
      if (n!==d.squad) lookup("wfplan",d.part,n);
    });
    pressed(button,d.squad===n);
    menu.append(button);
  }
  container.append(menu);
  if (d.rows.length) {
    const route=el("div");
    const groups=[];
    for (const step of d.rows) {
      const last=groups.at(-1);
      if (last && last.relic===step.relic && last.grade===step.grade) last.total++;
      else groups.push({...step,total:1});
    }
    for (const r of groups) {
      const row=el("div",null,"fact");
      row.append(el("span",r.relic+" · "+r.grade+" × "+r.total),el("span",r.cost*r.total+" "+t("光体|光體|Traces"),"cost right"));
      route.append(row);
    }
    container.append(el("strong",t("6 轮至少一件|6 輪至少一件|At least one in 6 rounds")+"  ·  "+percent(d.chance),"accent"),route,
      el("p",t("同队同遗物、同精炼，每人预算 300 光体。按未命中继续，命中后请更新数量。|同隊同遺物、同精煉，每人預算 300 光體。依未命中繼續，命中後請更新數量。|Matching relics and grades. 300 Traces per player. Follow until the next hit, then update the count."),"small"));
  } else container.append(el("p",t("表中没有常规刷取路线。可用库存试算，限时渠道请另查。|表中沒有一般取得路線。可用庫存試算，限時管道請另查。|No regular farming route is listed. Try an owned relic. Check limited-time sources separately."),"small"));
  if (!d.alternatives.length) return;
  const select=el("select");
  select.id="stockPlan";
  select.setAttribute("aria-label",t("按库存试算|依庫存試算|Try an owned relic"));
  if (d.rows.length) select.add(new Option(t("按已有遗物试算…|以現有遺物試算…|Try an owned relic…"),""));
  d.alternatives.forEach((r,i)=>select.add(new Option(r.relic+" · "+r.grade,String(i))));
  const preview=el("p",null,"small");
  function choose() {
    const active=select.value===""?null:d.alternatives[Number(select.value)];
    preview.textContent=active?
      t("假设每人有一枚 · 1 轮|假設每人有一枚 · 1 輪|One owned relic per player · 1 round")+" · "+percent(active.chance)+" · "+active.cost+" "+t("光体|光體|Traces"):"";
    preview.hidden=!active;
    command.onclick=()=>copy(active?.command||d.command);
  }
  select.onchange=choose;
  container.append(select,preview);
  choose();
}
function showMarket(container,d) {
  if (d.unavailable) {
    container.append(el("p",t("市场暂时不可用，请稍后重试。|市場暫時無法使用，請稍後再試。|Market unavailable. Please try again later."),"small"));
    return;
  }
  const stamp=new Date(d.checked*1000).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  container.append(el("p","Warframe.Market · "+d.platform.toUpperCase()+" · "+stamp+" · "+t("游戏在线优先，单件价|遊戲上線優先，單件價|In-game first, price per unit"),"small"));
  if (!d.rows.length) container.append(el("p",t("这次没有可联系的在线卖家。|這次沒有可聯絡的線上賣家。|No reachable online sellers in this snapshot.")));
  const list=el("div");
  for (const r of d.rows) {
    const row=el("div",null,"fact");
    const name=el("span",r.name);
    name.append(el("span",r.ingame?t("游戏中|遊戲中|In game"):t("网页在线|網頁上線|Online"),"tagline"+(r.ingame?" accent":"")));
    const copyBtn=btn(label("whisper"),()=>copy(r.message));
    copyBtn.setAttribute("aria-label",label("whisper")+" · "+r.name);
    row.append(name,el("span",r.price+"p × "+r.count,"price right"),copyBtn);
    list.append(row);
  }
  container.append(list);
  if (d.partial) container.append(el("p",t("部分异常挂单未展示。|部分異常掛單未顯示。|Some malformed listings were omitted."),"small"));
}
function lookup(source,key,n=squad) {
  if (source===detail?.source && key===detail.part && (source!=="wfplan" || detail.squad===n)) {
    detail=null;render();return;
  }
  act("lookup",{source,part:key,squad:n});
}
function lookPanel(d) {
  const container=el("section");
  container.id="detail";
  const head=el("div",null,"spread");
  const command=btn(label("copy"),()=>copy(d.command));
  head.append(el("h2",label(d.source)),command);
  container.append(head);
  if (d.source==="drops") showDrops(container,d);
  if (d.source==="wfplan") showPlan(container,d,command);
  if (d.source==="wm") showMarket(container,d);
  return container;
}

function partPanel(p) {
  const row=el("section",null,"panel part");
  row.dataset.part=p.id;
  const needed=p.need*copies, left=Math.max(0,needed-p.have);
  row.toggleAttribute("data-filled",!left);
  const top=el("div",null,"spread");
  const info=el("div");
  const title=p.name+(p.built?t(" · 成品| · 成品| · Built"):"");
  const status=t("需 |需 |Need ")+needed+"  ·  "+(left?t("还差 |還差 |Missing ")+left:t("已备齐|已備齊|Ready"));
  info.append(el("h2",title),el("span",status,"small "+(left?"gold":"accent")));
  const count=el("div",null,"count");
  function save(value) {edit("stock",p.id,value,p.have);}
  const minus=btn("−",()=>save(p.have-1));
  const plus=btn("+",()=>save(p.have+1));
  minus.id="sub-"+p.id; plus.id="add-"+p.id;
  minus.disabled=p.have<1; plus.disabled=p.have>=99;
  minus.setAttribute("aria-label",t("减少|減少|Remove")+" · "+title);
  plus.setAttribute("aria-label",t("增加|增加|Add")+" · "+title);
  const input=el("input");
  input.type="number";input.min="0"; input.max="99";input.step="1";
  input.value=p.have;input.id="qty-"+p.id;input.inputMode="numeric";
  input.setAttribute("aria-label",t("已有数量|已有數量|Owned")+" · "+title);
  input.onfocus=()=>input.select();
  input.onkeydown=event=>{
    if (event.isComposing || event.keyCode===229) return;
    if (event.key==="Escape") {input.value=p.have;input.blur();}
    if (event.key==="Enter") {event.preventDefault();input.blur();}
  };
  input.onchange=()=>{
    const value=input.value;
    input.value=p.have;
    if (/^\d{1,2}$/.test(value)) save(Number(value));
    else feedback(t("数量请填 0 到 99 的整数。|數量請填 0 到 99 的整數。|Use a whole number from 0 to 99."),true);
  };
  count.append(minus,input,plus);top.append(info,count);
  row.append(top,bar(needed-left,needed));
  const links=el("div",null,"links");
  if (p.built) {
    links.append(btn(t("展开前置配方|展開前置配方|View prerequisite"),()=>jump(p.built,Math.max(1,left))));
  } else for (const source of doc.links) {
    const button=btn(label(source),()=>lookup(source,p.id));
    button.id=source+"-"+p.id;
    pressed(button,detail?.part===p.id && detail.source===source);
    links.append(button);
  }
  if (links.childElementCount) row.append(links);
  if (detail?.part===p.id) row.append(lookPanel(detail));
  return row;
}
function stagesPanel(row) {
  const panel=$("level");
  panel.hidden=!Number.isInteger(row.level);
  panel.replaceChildren();
  if (panel.hidden) return;
  const head=el("div",null,"spread");
  head.append(el("h2",t("精通状态|精通狀態|Mastery status")),el("span",row.name,"small"));
  const buttons=el("div",null,"strip");
  stages.forEach((key,n)=>{
    const button=btn(label(key),()=>edit("stage",row.id,n,row.level));
    button.id="level-"+key;
    pressed(button,row.level===n);
    buttons.append(button);
  });
  panel.append(head,buttons);
}
function item(row) {
  const hasParts=parts();
  const count=hasParts?progress(row,copies):0;
  const need=hasParts?row.need*copies:0;
  const sub=[doc.groups[row.group]];
  sub.push(hasParts?(count===need?t("部件已齐|部件已齊|Collected"):t("还差 |還差 |Missing ")+(need-count)):label(stages[row.level]));
  headline(row.name,sub.join("  ·  "),count,need);
  $("back").textContent=trail.at(-1)?.focus?t("‹ 返回上一级|‹ 返回上層|‹ Back"):t("‹ 返回目录|‹ 返回目錄|‹ Browse");
  $("track").hidden=!hasParts;
  $("track").textContent=row.pin?t("★ 已关注|★ 已關注|★ Tracked"):t("☆ 关注|☆ 關注|☆ Track");
  pressed($("track"),!!row.pin);
  $("track").onclick=()=>edit("track",row.id,row.pin?0:1,Number(row.pin));
  $("context").hidden=!hasParts || copies===1;
  $("context").textContent=t("按所缺成品折算 |依所缺成品折算 |Showing parts for ")+copies+t(" 份。共用库存，不自动扣除。| 份。共用庫存，不會自動扣除。| copies. Shared stock is not spent automatically.");
  $("parts").replaceChildren();
  if (hasParts) for (const part of row.parts) $("parts").append(partPanel(part));
  stagesPanel(row);
  const links=$("related");
  links.replaceChildren();
  const nav=el("div",null,"strip");
  if (!hasParts && row.parts) nav.append(btn(t("打开缺件清单|開啟缺件清單|Check parts")+" · "+row.have+"/"+row.need,()=>jump(row.id,1,"foundry")));
  if (doc.mastery && Number.isInteger(row.level)) {
    const other=byID.get(row.id.endsWith("_prime")?row.id.slice(0,-6):row.id+"_prime");
    if (Number.isInteger(other?.level)) nav.append(btn(other.name+" · "+label(stages[other.level]),()=>jump(other.id,1,"mastery")));
  }
  links.hidden=!nav.childElementCount;
  links.append(nav);
}
function render(next=null) {
  detail=next;
  if (next?.squad) squad=next.squad;
  $("manual").hidden=true;
  feedback();
  for (const key of ["foundry","mastery"]) {
    $(key).hidden=!doc[key];
    pressed($(key),mode===key);
  }
  if (!doc[mode]) {mode=doc.kind;focus="";trail.length=0;}
  const focused=byID.get(focus);
  if (!included(focused)) focus="";
  $("browse").hidden=!!focus;
  $("item").hidden=!focus;
  if (focus) item(focused); else browse();
  $("note").textContent=parts() ? t("手动记录 · 按玩家和群分开。只统计部件及所需成品，通用材料与现金另计。|手動記錄 · 依玩家與群組分開。僅統計部件與所需成品，通用材料及現金另計。|Manual log per player and group. Parts and completed prerequisites only. Resources and credits are separate.") :
    t("手动记录 · 普通和 Prime 分开。未登记不代表游戏内未练满，目录进度不等于段位。|手動記錄 · 普通與 Prime 分開。未登記不代表遊戲內未練滿，目錄進度不等於段位。|Manual records. Regular and Prime count separately. Unmarked items may be mastered in game. This is not your Mastery Rank.");
}
// Native view updates carry the same compressed public table and sparse, private
// values. Decode once per table, never put progress in persistent browser storage.
async function restoreRows(data) {
  if (data.catalog!==catalog) {
    const bytes=Uint8Array.from(atob(data.catalog),c=>c.charCodeAt(0));
    const unpack=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
    const rows=await new Response(unpack).json();
    if (!Array.isArray(rows)) throw new Error("Bad catalog");
    decoded=rows;
    catalog=data.catalog;
  }
  const tracked=new Set(data.track || []);
  return decoded.map(item=>{
    const r={...item};
    if (Number.isInteger(r.level)) r.level=data.stage[r.id] || 0;
    if (r.parts) {
      r.pin=tracked.has(r.id);
      r.parts=r.parts.map(p=>({...p,have:data.stock[p.id] || 0}));
      r.have=progress(r,1);
    }
    return r;
  });
}
async function receive(view) {
  if (closed || view?.id!==viewID || !Number.isSafeInteger(view.revision) || view.revision<1 ||
      view.data?.revision!==view.revision || (snap && snap.revision>=view.revision)) return;
  const data=view.data;
  if (!["mastery","foundry"].includes(data.kind) || typeof data.token!=="string" ||
      !data.token || typeof data.catalog!=="string" || !data[data.kind] ||
      (doc && (doc.token!==data.token || doc.kind!==data.kind))) return stop();
  if (typeof DecompressionStream==="undefined") {
    stop();
    $("notice").textContent=data.lang==="en"?"For text, resend the command with -w.":data.lang==="tc"?"請在指令後加 -w 查看文字版。":"请在指令后加 -w 查看文字版。";
    return;
  }
  const rows=await restoreRows(data);
  if (closed) return;
  doc={...data,rows};byID=new Map(rows.map(r=>[r.id,r]));
  globalThis.sdjkInterface?.sync("collection",data);
  if (!snap) {
    mode=data.kind;focus=data.focus||"";
    Object.assign(current(),{state:data.status,group:data.group,choices:data.choices});
  }
  snap=view;
  document.documentElement.lang=doc.lang==="en"?"en":doc.lang==="tc"?"zh-Hant":"zh-CN";
  $("live").hidden=false;$("notice").hidden=true;
  for (const n of document.querySelectorAll("[data-t]")) n.textContent=t(n.dataset.t);
  render(data.detail);
  sdjkFlow.applied(view.revision, data);
  if (data.conflict) feedback(t("另一张卡已更新这项记录，已同步新值。请核对后再操作。|另一張卡已更新此記錄，已同步新值。請確認後再操作。|Another card changed this value. The latest value is shown. Check before editing."),true);
}
function stop() {
  sdjkFlow.clear();
  closed=true;clearTimeout(slow);decoded=null;catalog=null;
  for (const off of unsub) if (typeof off==="function") off();
  $("live").hidden=true;$("notice").hidden=false;
  $("notice").textContent=t("请在原会话重新发送指令。|請在原對話重新發送指令。|Resend the command in the original chat.");
}
async function start() {
  const ctx=await bridge.ready();
  if (closed || ctx.target!=="chat_message" || !ctx.view?.id) return stop();
  viewID=ctx.view.id;
  const context=next=>{
    if (next.target!=="chat_message" || next.view?.id!==viewID) return stop();
    document.documentElement.toggleAttribute("data-dark",!!next.isDark);
  };
  context(ctx);
  $("back").onclick=back;
  $("sync").onclick=()=>act("sync");
  $("foundry").onclick=()=>switchMode("foundry");
  $("mastery").onclick=()=>switchMode("mastery");
  $("search").oninput=()=>{
    Object.assign(current(),{term:$("search").value,choices:null,page:0});
    browse();
  };
  $("types").onchange=()=>{
    Object.assign(current(),{group:$("types").value,page:0});
    browse();
  };
  $("clear").onclick=()=>{prefs[mode]=filters();browse();$("search").focus({preventScroll:true});};
  $("prev").onclick=()=>{current().page--;browse();};
  $("next").onclick=()=>{current().page++;browse();};
  const enqueue=view=>{pending=pending.then(()=>receive(view)).catch(stop);};
  unsub.push(bridge.onContext(context),bridge.view.subscribe(enqueue));
}
window.addEventListener("pagehide",stop,{once:true});
start().catch(stop);
