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


// AstrBot owns the current revision. History, estimates and filters live only in this iframe.
const bridge = window.AstrBotPluginView;
const $ = id => document.getElementById(id);
const el = (name, text, cls) => {
  const node = document.createElement(name);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const btn = (label, fn) => {
  const node = el("button",label);
  node.type = "button";
  node.onclick = fn;
  return node;
};
const select = (node, state) => node.setAttribute("aria-pressed", String(state));
const t = message => {
  const parts = message.split("|");
  return parts[doc?.lang === "tc" ? 1 : doc?.lang === "en" ? 2 : 0] || parts[0];
};
const terms = {
  mod:"MOD|MOD|Mods", all:"全部|全部|All", auto:"自动|自動|Auto", item:"物品|物品|Item", source:"来源|來源|Source",
  region:"区域资源|區域資源|Regional", shop:"兑换|兌換|Exchange", mission:"任务|任務|Mission", relic:"遗物|遺物|Relic", bounty:"赏金|賞金|Bounty",
  event:"活动|活動|Event", other:"其他|其他|Other", daily:"日常|每日|Daily", weekly:"周常|每週|Weekly"
};
const name = k => t(terms[k] || terms.other);
const locale = () => ({tc:"zh-Hant",en:"en"}[doc.lang] || "zh-CN");
const fold = s => s.normalize("NFKC").toLowerCase().replace(/\s+/gu,"");
const unsub = [];
let doc, current, viewID, clock, slowAction, closed = false, busy = false, pending;
const trail = [];
const pageSize = 8;
let managing=false;
let mode = "auto", group = "", page = 0, rolls = 10, scope = "all";

function feedback(message = "",error = false) {
  $("status").textContent = message;
  $("status").classList.toggle("error",error);
}
function lock(state) {
  busy = state;
  $("live").setAttribute("aria-busy",String(state));
  if (state) {
    for (const control of document.querySelectorAll("#live :is(button,input,select):enabled")) {
      control.dataset.locked = "";
      control.disabled = true;
    }
  } else {
    for (const control of document.querySelectorAll("[data-locked]")) {
      delete control.dataset.locked;
      control.disabled = false;
    }
  }
}
async function action(id, values = {}) {
  if (closed || busy || !current || writing || taskQueue.size) return;
  lastTask=null;
  const revision = current.revision;
  lock(true);
  if(doc.kind!=="drops" && !doc.plan)taskControls();
  feedback(t("正在更新…|正在更新…|Updating…"));
  // The host can queue actions along with ordinary chat messages. Keep the
  // original request in flight and wait for its authoritative snapshot.
  slowAction = setTimeout(() => {
    if (!closed && busy && current.revision === revision)
      feedback(t("正在等 AstrBot 回复。连续操作可能排队，请勿重复提交。|正在等 AstrBot 回覆。連續操作可能排隊，請勿重複提交。|Waiting for AstrBot. Requests may be queued. No need to submit again."));
  },2500);
  const changeTrace = sdjkFlow.start(revision);
  const ok=await sdjkFlow.dispatch(changeTrace,()=>bridge.view.action("astrbot_plugin_sdjk_void:" + id, {revision,...values}),
    ()=>feedback(t("等待新快照…|等待新快照…|Waiting for the update…")));
  clearTimeout(slowAction);
  if (!closed) {
    if(!ok && current.revision===revision){
      if(blocked)blocked=t("同步未确认，请稍后重试或重新打开清单。|同步未確認，請稍後重試或重新開啟清單。|Sync unavailable. Retry or reopen the checklist.");
      pending=undefined;
      feedback(t("更新未确认。请同步或在原会话重新发送指令。|更新未確認。請同步或在原會話重新傳送指令。|Update not confirmed. Sync or reopen from chat."),true);
    }
    lock(false);
    tick();
    if(doc.kind!=="drops" && !doc.plan)taskControls();
  }
}

function query(text, direction) {
  if (closed || busy || !text.trim()) return;
  pending = {doc,mode,group,page,filter:$("filter").value,sort:$("sort").value,listed:$("listedOnly").checked};
  action("drops_query",{mode:direction,query:text.trim()});
}
function follow(row) {
  query(row.key,row.kind==="item" ? "item" : "source");
}
function modFields(field) {
  const menu = $("modField");
  menu.hidden = mode!=="mod";
  if (menu.hidden) return;
  menu.setAttribute("aria-label",t("MOD 检索范围|MOD 檢索範圍|Mod search field"));
  menu.replaceChildren(new Option(t("综合|綜合|All"),""),new Option(t("卡名|卡名|Name"),"name"),new Option(t("效果|效果|Effect"),"effect"));
  menu.value = field || "";
  menu.onchange = modExamples;
  modExamples();
}
function modExamples() {
  const field = $("modField").value;
  const hint = field==="name" ? t("卡名或旧称|卡名或舊稱|Name or alias")
    : field==="effect" ? t("满级效果|滿級效果|Max rank effect")
    : t("名称、类型或效果|名稱、類型或效果|Name, type or effect");
  $("query").placeholder = hint;
  $("query").setAttribute("aria-label",hint);
  const strength = "技能强度|技能強度|Ability Strength", family = "聚精会神|聚精會神|Intensify";
  const tau = "Tau 伤害|桃源傷害|Tau Damage", crit = "暴击|暴擊|Critical";
  const examples = field==="name" ? [family,crit,"重锤射击|重錘射擊|Hammer Shot"]
    : field==="effect" ? [strength,crit,tau,"触发几率|觸發機率|Status Chance"]
    : [strength,family,tau,"污沼|合污流|Sump"];
  $("examples").replaceChildren(...examples.map(example=>btn(t(example),()=>query(t(example),modMode()))));
}
function modMode() {
  const field = $("modField").value;
  return field ? "mod-"+field : "mod";
}
function useMode(value, field) {
  mode = value;
  $("modes").replaceChildren(...["auto","item","source","mod"].map(k => {
    const button = btn(name(k), () => { useMode(k); $("query").focus(); });
    button.dataset.mode = k;
    select(button,k===mode);
    return button;
  }));
  $("modes").setAttribute("aria-label",t("查询方向|查詢方向|Lookup direction"));
  $("examples").replaceChildren();
  modFields(field);
  if (mode==="mod") return;
  $("query").placeholder = mode==="source" ? "Hepit / Io B" : t("重锤射击|重錘射擊|Hammer Shot") + (mode==="auto" ? " / Hepit" : " / Forma");
  $("query").setAttribute("aria-label",t("物品、节点或敌人|物品、節點或敵人|Item, node or enemy"));
  if (doc.outcome!=="matches" && mode==="auto") {
    for (const example of [t("重锤射击|重錘射擊|Hammer Shot"),"Hepit",t("Io B轮|Io B輪|Io B"),"Lith A1"])
      $("examples").append(btn(example,() => query(example,"auto")));
  }
}
function restore() {
  const old = trail.pop();
  if (!old || busy) return;
  doc = old.doc;
  feedback();
  renderDrops(old);
}
function renderDrops(old) {
  const found = doc.outcome==="matches", choices = doc.outcome==="choices";
  const mods = doc.direction==="mod";
  const heading = mods ? t("MOD 检索|MOD 檢索|Mod search") : t("掉落查询|掉落查詢|Drop tables");
  $("heading").textContent = doc.focus || heading;
  $("eyebrow").textContent = "SDJK VOID  ·  " + t("遗物与掉落|遺物與掉落|RELICS & DROPS");
  $("caption").textContent = mods ? t("按名称、类型和满级效果搜索，空格组合条件。|依名稱、類型和滿級效果搜尋，空格組合條件。|Search names, types and max-rank effects. Combine terms with spaces.") : found
    ? t("点选结果反查|點選結果反查|Select a result to reverse the lookup")
    : t("按物品查来源，按节点查奖励|依物品查來源，依節點查獎勵|Find sources by item or rewards by node");
  $("query").value = "";
  useMode(old?.mode || (mods ? "mod" : "auto"),doc.modField);
  $("back").hidden = !trail.length;
  if (mods) $("eyebrow").textContent = "SDJK VOID  ·  MOD INDEX";
  const messages = {
    empty:"输入关键词，或点选上方示例。|輸入關鍵字，或點選上方範例。|Enter a name or choose an example.",
    missing:"本地表未命中，试试英文名或更短的关键词。|本機資料未命中，試試英文名或更短的關鍵字。|No match. Try a shorter name.",
    long:"请把查询缩短至 128 字以内。|請將查詢縮短至 128 字以內。|Use up to 128 characters.",
    unlisted:"本表未列常规来源，可再查入库、活动和商店。|本表未列常規來源，可再查入庫、活動和商店。|No regular source listed. Check vaults, events or vendors."
  };
  $("empty").hidden = found || choices;
  $("empty").textContent = doc.notice || doc.relic_notice || t(messages[doc.outcome] || "");
  const hints = [...(doc.hints || [])];
  if (mods && doc.rows.filter(row => row.family).length>1)
    hints.push(t("战甲的普通、执刑官、暗影、瑕疵和集中聚精会神互斥，只能装备其中一张。|戰甲的一般、執政官、暗影、瑕疵和精準聚精會神互斥，只能裝備其中一張。|The five Warframe Intensify variants cannot be equipped together."));
  if (mods && doc.count>doc.rows.length)
    hints.push(t("匹配过多，试试加上装备类型。|符合項目過多，試試加上裝備類型。|Add an equipment type to narrow your results.")+" "+doc.rows.length+" / "+doc.count);
  $("guidance").hidden = !hints.length;
  $("guidance").replaceChildren(...hints.map((line, i) =>
    el("p",line,i && i<hints.length-1 ? "band" : "hint")));
  $("controls").hidden = !doc.rows.some(r => r.roll);
  $("range").setAttribute("aria-label",t("独立抽取次数|獨立抽取次數|Independent rolls"));
  $("minus").setAttribute("aria-label",t("减少一次|減少一次|One fewer roll"));
  $("plus").setAttribute("aria-label",t("增加一次|增加一次|One more roll"));
  $("listing").hidden = !doc.rows.length;
  $("listing").toggleAttribute("data-mod",mods);
  $("filter").value = old?.filter || "";
  $("sort").value = old?.sort || "default";
  $("filter").hidden = doc.rows.length <= 5;
  $("sourceToggle").hidden = !(doc.rows.some(r => r.listed) && doc.rows.some(r => r.listed===false));
  $("listedOnly").checked = !$("sourceToggle").hidden && !!old?.listed;
  $("sort").hidden = !found || doc.rows.length <= 1;
  for (const option of $("sort").options)
    if (["high","low"].includes(option.value)) option.disabled = !doc.rows.some(row => row.p!=null);
  $("sort").setAttribute("aria-label",t("排序|排序|Order"));
  $("filter").placeholder = t("筛选结果中的名称或轮次|篩選結果中的名稱或輪次|Filter results by name or rotation");
  if (mods) $("filter").placeholder = t("筛选卡名或效果|篩選卡名或效果|Filter names or effects");
  $("filter").setAttribute("aria-label",$("filter").placeholder);
  $("related").replaceChildren();
  for (const next of doc.related) {
    const label = next.kind==="item" ? t("查来源|查來源|Find sources")
      : next.kind==="region" ? name("region")
      : next.kind==="nodes" ? t("查看|查看|Browse")
      : t("看遗物奖励|看遺物獎勵|Relic rewards");
    $("related").append(btn(label + " · " + next.name, () => follow(next)));
  }
  const notes = [];
  if (found && doc.relic_notice) notes.push(doc.relic_notice);
  if (doc.rows.some(r => r.listed!=null))
    notes.push(t("遗物概率按开启时计算。未列来源的遗物仍可使用库存。|遺物機率依開啟時計算。未列來源的遺物仍可使用庫存。|Relic chances apply when opened. You can still use owned relics without a listed source."));
  if (choices && doc.count > doc.rows.length)
    notes.push(t("匹配过多，请缩小范围。先列出|符合過多，請縮小範圍。先列出|Refine your query. Showing") + " " + doc.rows.length + " / " + doc.count);
  if (doc.event || doc.rows.some(r => r.kind==="event"))
    notes.push(t("活动来源仅在开放时生效。|活動來源僅在開放時生效。|Event sources apply only while active."));
  if (doc.shared) notes.push(t("原表有同名来源，保留各条记录。|原表有同名來源，保留各筆記錄。|Some source names overlap. Entries are shown separately."));
  if (doc.rows.some(r => r.shop))
    notes.push(t("集团货单需要相应的解锁条件和兑换代价。|集團商品需要相應的解鎖條件和兌換代價。|Syndicate offers require unlocks and payment."));
  if (doc.regional)
    notes.push(t("区域资源可在当地任务中收集，具体看敌人、容器和场景。任务结算不保证获得。|區域資源可在當地任務中收集，視敵人、容器和場景而定。完成任務不一定能取得。|Regional resources depend on enemies, containers and tilesets. Completing the mission does not guarantee them."));
  if (found && doc.rows.some(r => !r.roll && !r.shop && !r.regional && !r.pending))
    notes.push(t("仅列原表数值的条目可能有条件或阶段限制，不能按每次击杀估算。|僅列原表數值的項目可能有條件或階段限制，不能依每次擊殺估算。|Listed rates may require a specific stage or roll. No per-kill estimate."));
  if (doc.rows.some(r => r.slots))
    notes.push(t("≈ 为同一奖励池内重复槽位之和，原表有舍入。|≈ 為同一獎勵池內重複欄位之和，原表有捨入。|≈ combines rounded, mutually exclusive reward slots."));
  $("oddsNote").textContent = notes.join(" ");
  $("source").textContent = mods ? "DE Public Export · PC · "+doc.modVersion : "DE / WFCD · PC · " + doc.updated + (doc.regional ? " · WF Wiki" : "");
  page = old?.page || 0;
  group = old?.group || "";
  setRolls(rolls);
}

function setRolls(value) {
  if (!Number.isFinite(value)) value = rolls;
  rolls = Math.max(1,Math.min(500,Math.round(value)));
  $("attempts").value = $("range").value = String(rolls);
  $("range").style.setProperty("--location", 100*(rolls-1)/499+"%");
  $("minus").disabled = rolls<=1;
  $("plus").disabled = rolls>=500;
  $("math").textContent = t("按同一奖励池、独立等概率抽取，估算至少获得一次的机会。|以同一獎勵池、獨立等機率抽取，估算至少獲得一次的機會。|Estimated chance of at least one drop from independent rolls of the same reward pool.");
  renderRows();
}
function odds(p) {
  if (p===100) return "100%";
  const n = -Math.expm1(rolls * Math.log1p(-p / 100)) * 100;
  return n >= 99.995 ? ">99.99%" : n < .005 ? "<0.01%" : n.toFixed(2)+"%";
}
function slots(r) {
  if (r.slots.every(p => p===r.slots[0])) return r.slots[0]+"% × "+r.slots.length;
  return r.slots.join("% + ")+"%";
}

function resultTitle(rows, choices) {
  const n = rows.length;
  if (doc.direction==="mod") {
    const by = doc.modField==="name" ? t("卡名匹配|卡名相符|Name matches")
      : doc.modField==="effect" ? t("效果匹配|效果相符|Effect matches") : t("满级效果|滿級效果|Max rank");
    return by+" · "+n;
  }
  if (choices) return t("选择名称|選擇名稱|Choose a name") + " · " + n;
  if (doc.direction==="source") {
    const label = doc.regional ? name("region") : t("奖励|獎勵|Rewards");
    return label + " · " + n;
  }
  if (n && rows.every(r => r.kind==="relic")) {
    // Several displayed refinements can come from a single relic.
    const count = new Set(rows.map(r => r.key.split(" (")[0])).size;
    const first = count===1 ? t("1 种遗物|1 種遺物|1 relic")
      : count + t(" 种遗物| 種遺物| relics");
    const unit = count===1 ? t(" 档| 級|" + (n===1 ? " refinement" : " refinements"))
      : t(" 条| 筆| rows");
    return first + " · " + n + unit;
  }
  return t("掉落来源|掉落來源|Sources") + " · " + n;
}
function renderRows() {
  const choices = doc.outcome==="choices";
  const byGroup = doc.rows.some(r => r.group);
  const category = row => byGroup ? row.group : name(row.kind);
  const groups = [...new Set(doc.rows.map(category))];
  $("filters").replaceChildren();
  const menu = $("groupsMenu");
  menu.hidden = groups.length <= 5;
  menu.replaceChildren();
  if (!menu.hidden) {
    menu.setAttribute("aria-label",doc.direction==="mod" ? t("装备类型|裝備類型|Equipment type") : t("选择来源或阶段|選擇來源或階段|Source or stage"));
    for (const part of ["",...groups]) menu.append(new Option(part || name("all"),part));
    menu.value = group;
    menu.onchange = () => { group=menu.value; page=0; renderRows(); };
  } else if (groups.length>1) {
    for (const part of ["",...groups]) {
      const chip = btn(part || name("all"),() => {group=part; page=0; renderRows();});
      select(chip,part===group);
      $("filters").append(chip);
    }
  }
  const filter = $("filter").value.trim().split(/\s+/).map(fold);
  const rows = doc.rows.filter(row => {
    if (group && category(row)!==group) return false;
    if ($("listedOnly").checked && !row.listed) return false;
    const effects = (row.effects || []).map(stat => stat.text);
    const blob = fold([row.name,row.key,row.group,...effects,row.note,name(row.kind)].join(" "));
    return filter.every(q => blob.includes(q));
  });
  const order = $("sort").value;
  if (order==="name") rows.sort((a,b) => a.name.localeCompare(b.name,locale()));
  if (["high","low"].includes(order)) {
    const dir = order==="high" ? -1 : 1;
    rows.sort((a,b) => (a.p==null)-(b.p==null) || dir*(a.p-b.p));
  }
  $("resultTitle").textContent = resultTitle(rows,choices);
  const pages = Math.max(1,Math.ceil(rows.length/pageSize));
  page = Math.max(0,Math.min(pages-1,page));
  $("pages").hidden = pages<=1;
  $("prev").disabled = page<=0;
  $("next").disabled = page>=pages-1;
  $("page").textContent = (page+1)+" / "+pages;
  const list = $("list");
  list.replaceChildren();
  if (!rows.length) list.append(el("p",t("当前筛选没有匹配项。|目前篩選沒有符合項目。|No matches for this filter."),"hint"));
  for (const row of rows.slice(page*pageSize,(page+1)*pageSize)) {
    if (row.effects) {
      const line = row.key ? btn("",() => follow(row)) : el("div");
      line.className = "mod-line";
      const block = el("span",null,"mod-info");
      const head = el("span",null,"mod-title");
      head.append(el("strong",row.name),el("span",row.group,"badge"));
      if (row.key) head.append(el("span",t("查来源|查來源|Sources")+" ›","mod-link"));
      block.append(head);
      const effects = el("span",null,"mod-effects");
      for (const stat of row.effects) {
        const effect = el("span",null,"mod-effect");
        if (stat.value) {
          const value = el("b",stat.value);
          value.dataset.tone = stat.tone;
          effect.append(value,stat.text.slice(stat.value.length));
        } else {
          effect.textContent = stat.text;
        }
        effects.append(effect);
      }
      block.append(effects);
      if (row.note) block.append(el("span",row.note,"mod-note"));
      line.append(block);
      if (!row.key && !row.note) block.append(el("span",t("掉落表未列来源|掉落表未列來源|No source in the drop table"),"small"));
      list.append(line);
      continue;
    }
    const line = btn("",() => follow(row));
    const info = el("span",null,"row-info");
    if (row.group && !group) info.append(el("span",row.group,"badge"));
    info.append(el("span",row.name));
    if (row.listed!=null && !$("listedOnly").checked) info.append(el("span",row.listed
      ? t("表中有来源|表中有來源|Source listed")
      : t("未列来源|未列來源|No source listed"),row.listed ? "badge" : "small"));
    if (row.slots) info.append(el("span",slots(row),"small"));
    if (choices) {
      if (row.disambiguate) info.append(el("span",row.key,"small"));
      info.append(el("span",name(row.kind),"badge"));
      line.append(info,el("span",row.kind==="item" ? t("查来源|查來源|Sources") : t("查奖励|查獎勵|Rewards"),"small"));
    } else if (row.regional && doc.direction==="source") {
      line.append(info,el("span",t("查来源|查來源|Sources"),"small"));
    } else {
      const chance = el("span",null,"chance");
      const p = row.p;
      chance.append(el("span",row.regional ? name("region") : row.shop ? name("shop") : p==null ? "—" : (row.slots ? "≈" : "") + p + "%","base-rate"));
      if (row.pending==="unconfirmed") {
        chance.append(el("span",t("旧表来源|舊表來源|Old table only"),"small"));
      } else if (row.pending) {
        chance.append(el("span",t("待核实|待確認|Pending"),"small"));
      } else if (row.roll && p!=null && rolls>1) {
        chance.append(el("span",rolls+t(" 次| 次| rolls")+" · "+odds(p),"prob"));
      } else if (!row.roll && !row.shop && !row.regional) {
        chance.append(el("span",t("表列值|表列值|Listed"),"small"));
      }
      line.append(info,chance);
    }
    const arrow = el("span","›","arrow");
    arrow.setAttribute("aria-hidden","true");
    line.append(arrow);
    list.append(line);
  }
}

async function copyCommand(text) {
  if (busy || closed) return;
  const trigger=document.activeElement;
  try {
    await sdjkFlow.writeText(text);
    sdjkFlow.copied();
    $("manual").hidden = true;
    feedback(t("已复制，可粘贴到聊天框。|已複製，可貼到聊天框。|Copied. Paste it into chat.") + " " + text);
  } catch {
    if(!closed)sdjkFlow.manual(text,trigger);
  }
}

function remaining(epoch,now) {
  const min = Math.max(0,Math.ceil((epoch-now)/60));
  if (!min) return t("已重置|已重設|Reset");
  const days = Math.floor(min/1440), hours = Math.floor((min%1440)/60);
  if (days) return days+t("天|天|d ")+hours+t("小时|小時|h");
  if (hours) return hours+t("小时|小時|h ")+(min%60)+t("分|分|m");
  return min+t("分|分|min");
}
function renderWorld() {
  const w = doc.world;
  const panel = $("brief");
  const today = doc.kind==="today";
  panel.hidden = !today;
  if (!today) return;
  const unavailable = doc.taskState!=="ok";
  $("tasks").hidden = unavailable;
  $("personalState").hidden = !unavailable || doc.taskState==="disabled";
  $("personalState").textContent=t("个人清单暂不可用，未修改进度。|個人清單暫時無法使用，未修改進度。|Personal tasks unavailable. Nothing changed.");
  $("intervals").replaceChildren();
  for (const row of w.events) {
    const button = row.copy ? btn("",()=>copyCommand(row.copy)) : el("div");
    if (row.copy) {
      button.title = row.copy;
      button.setAttribute("aria-label",t("复制指令|複製指令|Copy")+" · "+row.copy+" · "+row.value);
    }
    button.className="window";
    const summary=el("span",null,"tools");
    const duration=el("b",null,"deadline");
    duration.dataset.end=row.until;
    summary.append(el("span",row.label),duration);
    button.append(summary,el("strong",row.value),el("span",row.time,"when"));
    $("intervals").append(button);
  }
  const strip=$("activeFissures");
  strip.replaceChildren();
  strip.hidden=!w.hasFissures;
  if (w.hasFissures) {
    const label=el("div",null,"tools");
    label.append(el("h2",t("虚空裂隙|虛空裂縫|Void fissures")));
    if (w.copy) label.append(btn(t("复制裂隙指令|複製裂縫指令|Copy command"),()=>copyCommand(w.copy)));
    const totals=el("div",null,"counts");
    for (const [mode,text] of [["normal","普通|一般|Normal"],["steel","钢铁|鋼韌|Steel Path"],["rail","九重天|九重天|Railjack"]]) {
      const count=el("strong");
      count.dataset.mode=mode;
      const slot=el("span",t(text));
      slot.append(count);
      totals.append(slot);
    }
    strip.append(label,totals);
  }
  tickWorld(Math.max(doc.asof,Math.floor(Date.now()/1000)));
}

function tickWorld(now) {
  const w=doc.world;
  const state=w.state==="ok" && now>=w.validUntil ? "stale" : w.state;
  const live=state==="ok";
  const stamp=w.time ? [w.source,w.date,doc.zone].join(" · ") : t("世界状态|世界狀態|World state");
  $("stamp").textContent=stamp;
  $("refreshDay").hidden=state==="disabled";
  let note={
    stale:"快照已过期，请刷新后查看轮换。|快照已過期，請重新整理。|Snapshot expired. Refresh to see rotations.",
    unknown:"快照时间不明，暂不展示轮换。|快照時間不明，暫不顯示輪換。|The source did not supply a verifiable time.",
    unavailable:"世界状态暂不可用，稍后可重试。|世界狀態暫時無法使用，稍後可重試。|World state unavailable. Try again later.",
    disabled:"当前会话未开启轮换查询。|目前對話未開啟輪換查詢。|Rotations disabled in this chat."
  }[state];
  $("intervals").hidden=!live || !w.events.length;
  $("activeFissures").hidden=!live || !w.hasFissures;
  if (live) {
    if (w.partial) note="有部分轮换暂时无法确认。|部分輪換暫時無法確認。|Some rotations could not be verified.";
    for (const node of document.querySelectorAll("#intervals [data-end]")) {
      const due=Number(node.dataset.end);
      const ended=now>=due;
      if (ended) note="轮换有变化，请刷新摘要。|輪換有變化，請重新整理。|A rotation changed. Refresh for the latest.";
      node.textContent=ended ? t("已切换|已切換|Ended") : remaining(due,now);
      node.closest(".window").toggleAttribute("data-past",ended);
    }
    for (const node of document.querySelectorAll("#activeFissures [data-mode]")) {
      node.textContent=w.fissures.filter(([mode,end])=>node.dataset.mode===mode && end>now).length;
    }
  }
  $("briefState").hidden=!note;
  $("briefState").textContent=note ? t(note) : "";
}
// Only a confirmed revision may change the count. Unsent rows remain reversible.
const taskQueue=new Map();
let writing=null, lastTask=null, blocked="", heldScope="all", waitingLong=false;
const taskField=entry=>entry.manage?"hidden":"done";
const taskKey=entry=>(entry.manage?"show-":"task-")+entry.task;
const taskNow=()=>Math.max(doc.asof,Math.floor(Date.now()/1000));
function currentTask(entry) {
  return doc?.rows.find(row=>row.task===entry?.task);
}
function canApply(entry) {
  const row=currentTask(entry);
  return !!row && row.until===entry.until && row[taskField(entry)]===entry.before &&
    (entry.manage || (!row.hidden && row.until>taskNow())) &&
    (doc.kind!=="today" || doc.taskState==="ok");
}
function pendingMessage(){
  if (!writing) return "";
  const prefix=waitingLong ? t("等待回复|等待回覆|Waiting") : t("保存中|儲存中|Saving");
  const suffix=taskQueue.size ? " · "+t("排队|排隊|Queued")+" "+taskQueue.size : "";
  return prefix+" · "+writing.name+suffix;
}
function taskControls(){
  const hasWork=!!writing || taskQueue.size>0;
  for(const id of ["sync","manage","refreshDay"])$(id).disabled=busy||hasWork;
  for(const row of doc.rows){
    const field=$((managing?"show-":"task-")+row.task);
    if(!field)continue;
    const here=writing?.task===row.task;
    const queued=taskQueue.has(row.task);
    const busyHere=here||queued;
    const wrap=field.closest(".task");
    wrap.toggleAttribute("data-saving",here);
    wrap.toggleAttribute("data-queued",queued);
    wrap.setAttribute("aria-busy",String(busyHere));
    field.disabled=busy || here || !!blocked || (!managing && row.until<=taskNow());
    if(!managing){
      field.checked=row.done;
      field.indeterminate=busyHere;
    }
    const state=wrap.querySelector(".save-state");
    state.hidden=!busyHere;
    state.textContent=here?t("保存中|儲存中|Saving"):queued?t("排队 · 再点取消|排隊 · 再按取消|Queued · tap to remove"):"";
  }
  if(lastTask && !canApply(lastTask))lastTask=null;
  const offer=lastTask && !hasWork && !blocked && !busy && managing===lastTask.manage;
  const dock=$("taskReceipt");
  dock.hidden=!(hasWork||offer||blocked);
  dock.toggleAttribute("data-warn",!!blocked);
  dock.toggleAttribute("data-work",hasWork);
  $("undoTask").hidden=!offer;
  $("cancelQueue").hidden=!taskQueue.size;
  $("syncAgain").hidden=!blocked || busy;
  const done=offer && (lastTask.manage ?
    (lastTask.before?t("已隐藏|已隱藏|Hidden"):t("已显示|已顯示|Shown")) :
    (lastTask.before?t("已完成|已完成|Completed"):t("已取消勾选|已取消勾選|Unchecked")));
  const text=busy && blocked ? t("正在同步进度…|正在同步進度…|Syncing progress…") :
    blocked || pendingMessage() || (offer ? done+" · "+lastTask.name : "");
  if ($("receiptText").textContent!==text) $("receiptText").textContent=text;
}
function pauseTasks(reason) {
  if(taskQueue.size)reason+=" "+t("未发送的项目已取消。|未送出的項目已取消。|Unsent changes cleared.");
  blocked=reason;
  taskQueue.clear();
  lastTask=null;
}
function queueTask(row,manage=false,undo=false) {
  if(closed || busy || blocked || writing?.task===row.task)return;
  // Repeating a queued tap removes that intention without another SDK action.
  if(taskQueue.delete(row.task)){taskControls();return;}
  const entry={task:row.task,name:row.name,until:row.until,manage,undo,before:manage?row.hidden:row.done};
  if(!canApply(entry)){tick();return;}
  taskQueue.set(row.task,entry);
  if(writing)taskControls();
  else void drainTasks();
}
async function drainTasks(){
  if(writing || closed || busy || blocked || !taskQueue.size)return;
  const next=taskQueue.values().next().value;
  taskQueue.delete(next.task);
  if(!canApply(next)){
    pauseTasks(t("任务状态已变，请同步进度。|任務狀態已變，請同步進度。|The task has changed. Sync progress."));
    taskControls();return;
  }
  writing=next;
  waitingLong=false;
  lastTask=null;
  feedback();
  const revision=current.revision,field=taskField(next);
  const control=$(taskKey(next));
  const keyboard=control===document.activeElement && control.matches(":focus-visible");
  const neighbours=keyboard?[...$("groups").querySelectorAll("input:enabled,[role=switch]:enabled")]:[];
  const position=neighbours.indexOf(control);
  const nearby=neighbours[position+1]?.id || neighbours[position-1]?.id;
  const trace=sdjkFlow.start(revision,control);
  taskControls();
  slowAction=setTimeout(()=>{
    if(closed || current.revision!==revision)return;
    waitingLong=true;
    feedback(t("正在排队，仍可选择其他任务。|正在排隊，仍可選取其他任務。|Queued. You can still select other tasks."));
    taskControls();
  },2500);
  const action=next.manage?"checklist_visibility":"checklist_set";
  const acknowledged=await sdjkFlow.dispatch(trace,()=>bridge.view.action("astrbot_plugin_sdjk_void:"+action,
    {revision,task:next.task,[field]:!next.before}));
  clearTimeout(slowAction);
  if(closed)return;
  writing=null;
  const row=currentTask(next);
  if(!acknowledged || !row || row.until!==next.until || doc.expired || doc.suppressed ||
      row[field]===next.before || (!next.manage && row.hidden) || current.revision!==revision+1){
    feedback();
    const reason=doc.expired||row?.until!==next.until ?
      t("已换期，请先同步进度。|已換期，請先同步進度。|New cycle. Sync progress first.") :
      doc.suppressed ? t("项目已隐藏，请同步核对。|項目已隱藏，請同步核對。|Task hidden. Sync first.") :
      t("未确认，请先同步进度。|未確認，請先同步進度。|Unconfirmed. Sync first.");
    pauseTasks(next.name+" · "+reason);
  }else if(!next.undo){
    lastTask={...next,before:row[field]};
  }
  taskControls();
  if(keyboard && (!document.activeElement || document.activeElement===document.body)){
    const replacement=[$(taskKey(next)),$(nearby),$("syncAgain"),$("sync")].find(node=>node && !node.hidden && !node.disabled);
    replacement?.focus({preventScroll:true});
  }
  if(taskQueue.size)void drainTasks();
}

function preference(row) {
  const wrap=el("div",null,"task pref");
  const toggle=btn("",()=>queueTask(row,true));
  toggle.id="show-"+row.task;
  toggle.setAttribute("role","switch");
  toggle.setAttribute("aria-checked",String(!row.hidden));
  toggle.append(el("span",String(row.n).padStart(2,"0")+"   "+row.name),el("span","","save-state"),el("i"));
  wrap.append(toggle);
  return wrap;
}
function tick() {
  if (closed || !["checklist","today"].includes(doc?.kind) || busy) return;
  const now = Math.max(doc.asof,Math.floor(Date.now()/1000));
  if(doc.plan){planClock();return;}
  if (doc.kind==="today") tickWorld(now);
  let expired = doc.rows.some(r=>!r.hidden && now>=r.until);
  for (const field of $("groups").querySelectorAll("[data-until]")) {
    const deadline = Number(field.dataset.until);
    const stale = now>=deadline;
    expired ||= stale;
    if (field.tagName==="INPUT") field.disabled = stale;
    else field.textContent = (stale ? "" : t("重置还剩 |重設還剩 |Resets in ")) + remaining(deadline,now);
  }
  taskControls();
  $("stale").hidden = !expired;
  $("stale").textContent = t("部分项目已到重置时间。同步进度后可继续打勾。|部分項目已到重設時間。同步進度後可繼續打勾。|A reset is due. Sync progress before checking these tasks.");
}
function timer(first,tag) {
  const label = el(tag,null,"tick");
  label.dataset.until = first.until;
  label.title = first.reset;
  return label;
}
function taskRow(row) {
  const wrap = el("div",null,"task");
  wrap.toggleAttribute("data-done",row.done);
  const label = el("label");
  const box = el("input");
  box.type = "checkbox";
  box.id = "task-"+row.task;
  box.checked = row.done;
  box.dataset.until = row.until;
  box.onchange=()=>{box.checked=row.done;queueTask(row);};
  const text = el("span");
  text.append(el("span",row.name,"task-name"),el("span","","save-state"));
  if (row.task==="sortie") text.append(timer(row,"small"));
  const num = el("b",String(row.n).padStart(2,"0"));
  num.setAttribute("aria-hidden","true");
  label.append(box,num,text);
  wrap.append(label);
  if (row.copy) {
    const copy = btn(t("指令|指令|Copy"),() => copyCommand(row.copy));
    copy.setAttribute("aria-label",t("复制指令|複製指令|Copy command")+" · "+row.copy);
    copy.title = row.copy;
    wrap.append(copy);
  }
  return wrap;
}
function renderTasks() {
  const today=doc.kind==="today";
  const shown=doc.rows.filter(r=>!r.hidden);
  const done=shown.filter(r=>r.done).length;
  $("eyebrow").textContent="SDJK VOID  ·  " + t("个人进度|個人進度|PROGRESS");
  $("heading").textContent=today ? t("今日摘要|今日摘要|Today") : managing ? t("选择关注的任务|選擇關注的任務|Choose tasks") : t("日常与周常|每日與每週清單|Daily & weekly");
  $("progress").textContent = done+" / "+shown.length;
  $("gauge").style.setProperty("--arc",(shown.length ? 100*done/shown.length : 0)+"%");
  $("gauge").hidden=!shown.length || managing;
  $("caption").textContent = today ? doc.platform.toUpperCase()+"  ·  "+t("轮换与个人待办|輪換與個人待辦|Rotations & tasks") : t("手动记录 · 按玩家和群隔离|手動記錄 · 依玩家與群組隔離|Manual progress per player and group");
  $("manage").hidden=today;
  $("manage").textContent=managing ? t("返回清单|返回清單|Done") : t("自定义|自訂|Customize");
  select($("manage"),managing);
  $("hideDone").parentElement.hidden=managing;
  $("prefs").hidden=!(managing || shown.length<doc.rows.length || !shown.length);
  $("prefs").textContent=managing ? t("开启想看的项目，调整后自动保存。隐藏不清除本期进度。|開啟想看的項目，調整後自動儲存。隱藏不會清除當期進度。|Changes save immediately. Hiding a task keeps this cycle’s progress.") :
      today ? t("暂无关注的任务，可发「清单 管理」恢复。|沒有關注的任務，請用「清單 管理」。|No visible tasks. Use checklist manage.") :
      t("已隐藏|已隱藏|Hidden")+" · "+(doc.rows.length-shown.length);
  renderWorld();
  $("groups").replaceChildren();
  const all=btn(name("all"),()=>{scope="all";renderTasks();$("all").focus({preventScroll:true});});
  all.id="all";
  select(all,scope==="all");
  $("summary").replaceChildren(all);
  for (const period of ["daily","weekly"]) {
    const rows=(managing ? doc.rows : shown).filter(r=>r.period===period);
    const count=rows.filter(r=>managing ? !r.hidden : r.done).length;
    const toggle = btn("",() => {
      scope = scope===period ? "all" : period;
      renderTasks();
      $(period).focus({preventScroll:true});
    });
    const head = el("span",null,"tools");
    head.append(el("span",name(period)),el("span",count+" / "+rows.length));
    const bar = el("span",null,"track");
    bar.append(el("span"));
    bar.firstChild.style.width = (rows.length ? 100*count/rows.length : 0)+"%";
    toggle.append(head,bar);
    toggle.id = period;
    select(toggle,scope===period);
    $("summary").append(toggle);
    if (scope!==period && scope!=="all") continue;
    const block = el("section",null,"box task-list");
    block.dataset.period = period;
    const top = el("div",null,"tools");
    top.append(el("h2",name(period)));
    if (!managing && rows.length) top.append(timer(rows[0],"span"));
    block.append(top);
    for (const row of rows) {
      if (managing) block.append(preference(row));
      else if (!row.done || !$("hideDone").checked) block.append(taskRow(row));
    }
    if (!rows.length) block.append(el("p",t("本组已隐藏|本組已隱藏|All tasks hidden"),"hint"));
    else if (block.childElementCount===1) block.append(el("p",t("这一组已全部完成。|這組已全部完成。|All done for this cycle."),"complete"));
    $("groups").append(block);
  }
  $("note").textContent = t("日常按 UTC 零点，周常按周一 UTC 零点，突击按北美东部中午重置。进度仅供自记，科研和衰退室的共享次数请在游戏中确认。|每日於 UTC 零時、每週於週一 UTC 零時、突擊於北美東部中午重設。進度僅供自記，探研與衰變庫的共用次數請在遊戲內確認。|Daily reset at midnight UTC, weekly on Monday UTC, Sortie at noon ET. Confirm shared Search Pulses in game.");
  tick();
}


// Mission plans are read-only. Only the time and focus go back to the host.
function planClock() {
  if (!doc?.plan || closed) return;
  const p=doc.plan, now=taskNow();
  const elapsed=now-doc.asof;
  const stale=(p.validUntil && now>=p.validUntil) ||
    p.items.some(r=>r.until && now+60*(r.start+r.minutes+1)>=r.until);
  $("planStale").hidden=!stale;
  $("planStale").textContent=stale?t("有项目可能来不及，请重新规划。|有項目可能來不及，請重新規劃。|The timing changed. Plan again."):"";
  for (const b of $("planSteps").querySelectorAll("button[data-row]")) {
    const r=p.items[Number(b.dataset.row)];
    const late=!!r.until && now+60*(r.start+r.minutes+1)>=r.until;
    b.closest("li").toggleAttribute("data-late",late);
    if(!busy)b.disabled=late||!!(r.until && p.validUntil && now>=p.validUntil);
  }
  $("planAge").textContent=elapsed<60?t("刚刚|剛剛|Just now"):Math.floor(elapsed/60)+t(" 分钟前| 分鐘前| min ago");
}

function renderPlan(){
  const p=doc.plan, labels=p.choices, budget=$("planBudget"), select=$("planFocus");
  $("heading").textContent=t("作战计划|作戰計畫|Mission plan");
  $("eyebrow").textContent="MISSION PLAN   /   "+String(p.minutes).padStart(2,"0")+" MIN";
  $("caption").textContent=(p.personal?t("我的记录|我的紀錄|Personal"):t("公共建议|公共建議|Public"))+" · "+labels[p.focus];
  $("gauge").hidden=true;
  budget.value=p.minutes;
  select.replaceChildren(...Object.entries(labels).map(([key,label])=>{
    const option=el("option",label);option.value=key;return option;
  }));
  select.value=p.focus;
  const mins=t(" 分钟| 分鐘| min");
  function check(){
    const number=budget.valueAsNumber;
    const bad=!budget.validity.valid || !Number.isInteger(number);
    budget.setAttribute("aria-invalid",String(bad));
    $("planRun").disabled=bad || busy;
    $("planRun").textContent=number===p.minutes && select.value===p.focus?t("刷新|重新整理|Refresh"):t("重新规划|重新規劃|Replan");
    $("planInfo").textContent=bad?t("请输入 5 到 180 之间的整数。|請輸入 5 到 180 之間的整數。|Enter 5 to 180 whole minutes."):"";
    for(const b of $("planQuick").children)b.setAttribute("aria-pressed", String(Number(b.dataset.mins)===number));
  }
  $("planQuick").replaceChildren(...[15,30,40,60,90].map(n=>{
    const b=btn(n+mins,()=>{budget.value=n;check();});b.dataset.mins=n;return b;
  }));
  budget.oninput=select.onchange=check;
  $("planRun").onclick=()=>{check();if(!$("planRun").disabled)action("today_refresh",{minutes:budget.valueAsNumber,focus:select.value});};
  budget.onkeydown=e=>{if(e.key==="Enter" && !e.isComposing && !e.repeat)$("planRun").click();};
  check();
  const total=p.minutes-p.left;
  const amount=t("已安排|已安排|Planned")+" "+total+"/"+p.minutes+mins;
  const meter=$("planMeter");
  $("planTotal").textContent=amount;
  $("planFree").textContent=t("余|餘|Free")+" "+p.left+mins;
  meter.setAttribute("aria-label",amount);
  meter.replaceChildren();
  const list=$("planSteps");
  list.replaceChildren();
  for(const [index,row] of p.items.entries()){
    const section=el("li"),time=el("time",String(row.start).padStart(2,"0")+"–"+String(row.start+row.minutes).padStart(2,"0"));
    const marker=el("span",String(index+1).padStart(2,"0"),"stepIndex");
    const title=el("strong",row.title),detail=el("div",null,"stepText");
    detail.append(title,el("p",row.why));
    if(row.until && row.until-doc.asof<=Math.max(3600,p.minutes*120)){
      detail.append(el("small",t("截止 |截止 |Ends ")+row.endLabel+" · "+p.zone));
    }
    const c=btn(row.command,()=>copyCommand(row.command));
    c.setAttribute("aria-label",t("复制指令 |複製指令 |Copy command ")+row.command);
    c.className="planCopy";c.dataset.row=index;
    const button=btn(time.textContent,()=>{title.scrollIntoView({block:"nearest"});c.focus({preventScroll:true});});
    button.style.flexGrow=row.minutes;button.title=row.title+" · "+row.minutes+mins;button.setAttribute("aria-label",button.title);
    button.setAttribute("tabindex","-1");button.style.setProperty("--index",index);
    meter.append(button);
    section.style.setProperty("--index",index);
    const rail=el("div",null,"stepRail");rail.append(marker,time);
    detail.append(c);section.append(rail,detail);list.append(section);
  }
  if(p.left){const left=el("span");left.style.flexGrow=p.left;meter.append(left);}
  if(!p.items.length)list.append(el("li",t("暂无合适安排。可增加时长或换一项目标。|暫無合適安排。可延長時間或更換目標。|Try more time or a different goal.")));
  $("planNotes").replaceChildren(...p.notices.map(s=>el("p",s)));
  $("planSource").textContent=[p.source,p.zone].filter(Boolean).join(" · ");
  planClock();
}

function receive(snapshot) {
  // AstrBot 4.30 sends id, revision and data to the iframe. The server checks
  // the view name and schema version on every interaction.
  if (closed || snapshot?.id!==viewID || !Number.isSafeInteger(snapshot.revision) ||
      snapshot.revision<1 || snapshot.data?.revision!==snapshot.revision ||
      (current && snapshot.revision<=current.revision)) return;
  const data = snapshot.data;
  if (!["checklist","drops","today"].includes(data.kind) || !Array.isArray(data.rows) ||
      typeof data.token!=="string" || !data.token ||
      (current && (data.kind!==current.data.kind || data.token!==current.data.token))) return stop();
  if (pending && data.kind==="drops") {
    trail.push(pending);
    if (trail.length>8) trail.shift();
    pending = undefined;
  }
  if (!current) {
    managing=data.scope==="manage";
    scope = managing ? "all" : data.scope || "all";
    $("hideDone").checked=data.kind==="today";
  }
  if(!writing && current && data.kind!=="drops"){blocked="";lastTask=null;}
  const active = document.activeElement?.id;
  current = snapshot;
  globalThis.sdjkInterface?.sync("player-tools",data);
  doc = data;
  document.documentElement.lang = locale();
  for (const node of document.querySelectorAll("[data-t]")) node.textContent=t(node.dataset.t);
  $("notice").hidden = true;
  $("live").dataset.topic = data.kind === "drops" ? "relic" : "progress";
  $("live").hidden = false;
  $("drops").hidden = data.kind!=="drops";
  $("tasks").hidden = data.kind==="drops" || !!data.plan;
  $("planner").hidden = !data.plan;
  if(!writing)$("manual").hidden = true;
  feedback();
  if(data.plan){
    renderPlan();
    if(!clock)clock=setInterval(()=>{if(!document.hidden)planClock();},15000);
  }
  else if (data.kind==="drops") renderDrops();
  else {
    renderTasks();
    if (data.expired) feedback(t("该项目已换期，刚才的操作未写入。请重新勾选。|該項目已換期，剛才的操作未寫入。請重新勾選。|This cycle changed. Your click was not saved. Please check again."),true);
    if (data.suppressed) feedback(t("该任务已隐藏，未修改进度。|該任務已隱藏，未修改進度。|Hidden task. Nothing changed."),true);
    if (active?.startsWith("task-") || active?.startsWith("show-") || active==="daily" || active==="weekly" || active==="all")
      $(active)?.focus({preventScroll:true});
    if (!clock) clock = setInterval(()=>{if(!document.hidden)tick();},15000);
  }
  const saved=writing && currentTask(writing);
  const mismatch=writing && (!saved || saved.until!==writing.until || saved[taskField(writing)]===writing.before ||
    (!writing.manage && saved.hidden));
  sdjkFlow.applied(snapshot.revision,mismatch?{conflict:true}:data);
}
function stop() {
  sdjkFlow.clear();
  if (closed) return;
  closed = true;
  taskQueue.clear();lastTask=writing=null;
  clearInterval(clock);
  clearTimeout(slowAction);
  document.removeEventListener("visibilitychange",tick);
  for (const off of unsub) if (typeof off==="function") off();
  $("live").hidden = true;
  $("notice").hidden = false;
  $("notice").textContent=t("请从原会话重新打开。|請從原會話重新開啟。|Open from the original chat.");
}
async function start() {
  const ctx = await bridge.ready();
  if (closed || ctx.target!=="chat_message" || !ctx.view?.id) return stop();
  viewID = ctx.view.id;
  function context(next) {
    if (next.target!=="chat_message" || next.view?.id!==viewID) return stop();
    document.documentElement.toggleAttribute("data-dark",!!next.isDark);
  }
  context(ctx);
  // Chat iframes allow scripts only. Search goes through the view bridge.
  const lookup = () => query($("query").value,mode==="mod" ? modMode() : mode);
  $("submit").onclick = lookup;
  $("query").onkeydown = event => {
    if (event.key!=="Enter" || event.isComposing || event.keyCode===229 || event.repeat) return;
    event.preventDefault();
    lookup();
  };
  $("back").onclick = restore;
  $("filter").oninput = $("sort").onchange = $("listedOnly").onchange = () => {page=0; renderRows();};
  $("prev").onclick = () => {page--; renderRows();};
  $("next").onclick = () => {page++; renderRows();};
  $("minus").onclick = () => setRolls(rolls-1);
  $("plus").onclick = () => setRolls(rolls+1);
  $("attempts").onchange = () => setRolls($("attempts").valueAsNumber);
  $("range").oninput = () => setRolls($("range").valueAsNumber);
  $("hideDone").onchange = renderTasks;
  $("sync").onclick = $("syncAgain").onclick = () => action("checklist_sync");
  $("cancelQueue").onclick=()=>{taskQueue.clear();taskControls();};
  $("undoTask").onclick=()=>{
    if(lastTask && canApply(lastTask))queueTask(currentTask(lastTask),lastTask.manage,true);
    else tick();
  };
  $("refreshDay").onclick=()=>action("today_refresh");
  $("manage").onclick=()=>{
    if(busy || writing || taskQueue.size)return;
    if(!managing)heldScope=scope;
    managing=!managing;
    scope=managing?"all":heldScope;
    lastTask=null;
    renderTasks();
  };
  document.addEventListener("visibilitychange",tick);
  unsub.push(bridge.onContext(context),bridge.view.subscribe(receive));
}
window.addEventListener("pagehide",stop,{once:true});
start().catch(stop);
