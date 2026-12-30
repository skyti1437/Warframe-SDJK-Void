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


// AstrBot owns the snapshot. Searches, ordering, range selection and chart inspection stay here.
const $ = id => document.getElementById(id);
const bridge = window.AstrBotPluginView;
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const button = (label, run) => {
  const el = node("button", label);
  el.type = "button";
  el.onclick = run;
  return el;
};
const topics = {
  guide: "指令与提醒|指令與提醒|COMMANDS", market: "市场行情|市場行情|MARKET",
  clock: "世界状态|世界狀態|CYCLES", relic: "遗物与掉落|遺物與掉落|RELICS & DROPS",
  world: "世界状态|世界狀態|WORLD STATE", reference: "资料库|資料庫|CODEX"
};
const locale = () => ({tc: "zh-Hant", en: "en"}[data?.lang] || "zh-CN");
const t = text => {
  const parts = text.split("|");
  return parts[data?.lang === "tc" ? 1 : data?.lang === "en" ? 2 : 0] || parts[0];
};
const fold = text => text.normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
const unique = values => Array.from(new Set(values.filter(Boolean)));
const pad = n => String(n).padStart(2, "0");
const fmt = n => n.toLocaleString(locale(), {maximumFractionDigits: 2});
const off = [];
let data, snapshot, viewID, closed = false, busy = false;
let source = "", group = "", combo = "", rank = "", localPage = 0;
let visible = !("IntersectionObserver" in window), timer, observer, lastRollover = 0;
let clocks = [], matches = [];

function feedback(text = "", warning = false) {
  $("status").textContent = text;
  $("status").classList.toggle("warn", warning);
}

function duration(ms) {
  let sec = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(sec / 86400);
  sec %= 86400;
  const prefix = days ? days + t("天 |天 |d ") : "";
  const hours = Math.floor(sec / 3600);
  return prefix + [hours, Math.floor(sec / 60) % 60, sec % 60].map(pad).join(":");
}
function clockText(el, clock, now) {
  const left = clock.at ? clock.at - now : 0;
  el.classList.toggle("stale", left <= 0);
  el.classList.toggle("urgent", left > 0 && left < 60_000);
  let value;
  if (clock.phase === "failed") value = t("数据源暂时不可用|資料來源暫時無法使用|Source unavailable");
  else if (!clock.at) value = t("暂未提供时间|暫未提供時間|Time unavailable");
  else if (left <= 0) value = t("已到点，等待更新|已到期，等待更新|Due · waiting for update");
  else value = duration(left);
  if (el.textContent !== value) el.textContent = value;
}
function nextClock(now) {
  const row = matches.reduce((soon, item) => item.clock?.at > now
    && (!soon || item.clock.at < soon.clock.at) ? item : soon, null);
  $("next").hidden = !row;
  if (!row) return;
  const label = t("下一项|下一項|Up next") + " · " + row.cells[0] + "  ";
  if ($("next").firstChild?.textContent !== label)
    $("next").replaceChildren(node("span", label), node("b"));
  const remaining = duration(row.clock.at - now);
  if ($("next").lastChild.textContent !== remaining) $("next").lastChild.textContent = remaining;
}
const phases = new Map([
  ["gold", ["Day","Warm","白天","白晝","温暖","溫暖","Fass (Day)","Fass（白天）","Fass（白晝）"]],
  ["requiem",["Night","夜间","夜晚","夜間","黑夜","Vome (Night)","Vome（夜晚）","Vome（夜間）"]],
  ["blue",["Cold","寒冷"]]
].flatMap(([tone, terms]) => terms.map(term => [term, tone])));
// Legacy mood labels remain searchable without adding a second title to the clock.
const moodAliases = new Map();
for (const [tone, ...words] of [
  ["gold","Joy","喜悦","喜樂","「喜」"], ["requiem","Fear","恐惧","懼怕","「懼」"],
  ["blue","Sorrow","悲伤","哀傷","「哀」"], ["neo","Envy","嫉妒","「妒」"],
  ["axi","Anger","愤怒","憤怒","「怒」"]
]) {
  for (const word of words) {
    phases.set(word, tone);
    moodAliases.set(word, words.join(" "));
  }
}
function clockItem(row) {
  const el = node("article", null, "clock");
  const info = node("div", null, "timeLine");
  const [name, ...state] = row.cells;
  let phase = state.filter(Boolean).join(" · ");
  if (row.clock.phase === "starts") phase = t("即将开始|即將開始|Starts") + (phase ? " · " + phase : "");
  if (row.clock.phase === "arrival" && !phase) phase = t("抵达|抵達|Arrives");
  const tone = phases.get(phase) || factionTones.get(phase);
  info.append(node("b", name), node("span", phase, tone ? "tone " + tone : ""));
  const time = node("time");
  if (row.clock.at) {
    const date = new Date(row.clock.at);
    time.dateTime = date.toISOString();
    time.title = date.toLocaleString(locale());
  }
  clocks.push([time, row.clock]);
  clockText(time, row.clock, Date.now());
  el.append(info, time);
  if (row.detail?.length) {
    el.classList.add("wide");
    el.append(node("p", row.detail.join(" · "), "detail"));
  }
  return el;
}

// Both plots share the exact same time slots. No values are interpolated at gaps.
function svg(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, value] of Object.entries(attrs)) el.setAttribute(k, value);
  return el;
}
const plotWidth = 600;
function chartSvg(cls, height) {
  return svg("svg", {class:cls, viewBox:"0 0 " + plotWidth + " " + height,
    preserveAspectRatio:"none", "aria-hidden":true});
}
function pricePlot(values, known, unit, x) {
  const lo = Math.min(...known), hi = Math.max(...known);
  // Stretch the time series with the chart. Keep markers in screen units.
  const plot = svg("svg", {class:"pricePlot", "aria-hidden":true});
  const lines = chartSvg("priceLines", 116);
  plot.append(lines);
  const y = n => hi === lo ? 58 : 9 + (hi - n) / (hi - lo) * 98;
  const cx = i => x(i) / plotWidth * 100 + "%";
  const cy = n => y(n) / 116 * 100 + "%";
  let path = "", gaps = "", previous = -1;
  const scale = node("div", null, "scale");
  scale.setAttribute("aria-hidden", "true");
  for (const value of hi === lo ? [hi] : [hi, lo + (hi - lo) / 2, lo]) {
    const line = y(value);
    lines.append(svg("line", {x1:0, x2:plotWidth, y1:line, y2:line}));
    scale.append(node("span", fmt(value) + unit));
  }
  values.forEach((n, i) => {
    if (!Number.isFinite(n)) return;
    const join = Number.isFinite(values[i - 1]);
    path += (join ? "L" : "M") + x(i) + "," + y(n);
    if (!join && previous >= 0)
      gaps += "M" + x(previous) + "," + y(values[previous]) + "L" + x(i) + "," + y(n);
    previous = i;
    if (known.length <= 28 || (!join && !Number.isFinite(values[i + 1])))
      plot.append(svg("circle", {cx:cx(i), cy:cy(n), r:3}));
  });
  const probe = svg("line", {class:"probe", y1:2, y2:116});
  const dot = svg("circle", {class:"dot", r:4});
  if (gaps) lines.append(svg("path", {d:gaps, class:"gap", "vector-effect":"non-scaling-stroke"}));
  lines.append(svg("path", {d:path, class:"observed", "vector-effect":"non-scaling-stroke"}), probe);
  plot.append(dot);
  return {plot, scale, gaps, high:values.indexOf(hi), low:values.indexOf(lo), last:previous, select(i) {
    const exists = Number.isFinite(values[i]);
    dot.setAttribute("visibility", exists ? "visible" : "hidden");
    probe.setAttribute("x1", x(i));
    probe.setAttribute("x2", x(i));
    dot.setAttribute("cx", cx(i));
    if (exists) dot.setAttribute("cy", cy(values[i]));
  }};
}

function volumePlot(counts, x) {
  const peak = Math.max(...counts.filter(Number.isFinite));
  const plot = chartSvg("volumePlot", 72);
  const scale = node("div", null, "volumeScale");
  scale.setAttribute("aria-hidden", "true");
  if (peak > 0) {
    scale.append(node("span", fmt(peak)));
    plot.append(svg("line", {x1:0, x2:plotWidth, y1:9, y2:9}));
  }
  scale.append(node("span", "0"));
  const width = Math.min(22, (x(1) - x(0)) * .7);
  const base = 63;
  plot.append(svg("line", {x1:0, x2:plotWidth, y1:base, y2:base}));
  const probe = svg("line", {class:"probe", y1:0, y2:base});
  plot.append(probe);
  const bars = counts.map((n, i) => {
    if (n === null) return null;
    const height = n ? Math.max(1, n / peak * 54) : 0;
    // A zero is a tick on the baseline. Unknown periods have no mark at all.
    const bar = n ? svg("rect", {class:"bar", x:x(i) - width / 2, y:base - height,
      width, height, rx:Math.min(2, height / 3)}) :
      svg("line", {class:"zero", x1:x(i) - width / 2, x2:x(i) + width / 2, y1:base, y2:base});
    bar.dataset.index = i;
    plot.append(bar);
    return bar;
  });
  let active;
  return {plot, scale, select(i) {
    active?.classList.remove("selected");
    active = bars[i];
    active?.classList.add("selected");
    probe.setAttribute("x1", x(i));
    probe.setAttribute("x2", x(i));
  }};
}

function chartPanel(chart, name) {
  const panel = node("div", null, "chart");
  const {values, labels, unit, volumes} = chart;
  const known = values.filter(Number.isFinite);
  if (known.length < 2) return null;
  // Older saved views have no volume data. Never pair a mismatched array with prices.
  const counts = Array.isArray(volumes) && volumes.length === values.length ?
    volumes.map(n => Number.isSafeInteger(n) && n >= 0 ? n : null) : [];
  const hasVolume = counts.some(Number.isFinite);
  const inset = hasVolume ? Math.max(5, Math.min(14, plotWidth / (2 * values.length))) : 5;
  const step = (plotWidth - 2 * inset) / (values.length - 1);
  const x = i => inset + step * i;
  const price = pricePlot(values, known, unit, x);
  const volume = hasVolume ? volumePlot(counts, x) : null;
  const info = node("div", null, "chartInfo");
  const time = node("span"), output = node("output");
  const quotes = node("div", null, "quotes");
  quotes.append(output);
  const quantity = node("span", null, "quantity");
  const amount = node("b");
  if (volume) {
    quantity.append(t("成交量|成交量|Volume") + " ", amount);
    quotes.append(quantity);
    info.classList.add("paired");
  }
  info.append(time, quotes);
  const canvas = node("div", null, "graph");
  canvas.append(price.scale, price.plot);
  if (volume) canvas.append(volume.scale, volume.plot);
  const slider = node("input");
  slider.type = "range";
  slider.min = 0;
  slider.max = values.length - 1;
  slider.setAttribute("aria-label", name + (volume ? t("与成交量|與成交量| and volume") : ""));
  let selected;
  function inspect(index) {
    const i = Math.min(values.length - 1, Math.max(0, index));
    if (i === selected) return;
    selected = i;
    const value = values[i];
    slider.value = i;
    time.textContent = labels[i] || (i + 1) + " / " + values.length;
    output.textContent = Number.isFinite(value) ? fmt(value) + unit : t("暂无有效成交价|暫無有效成交價|No valid trade price");
    price.select(i);
    const spoken = [time.textContent, output.textContent];
    if (volume) {
      const count = counts[i];
      amount.textContent = count === null ? "—" : fmt(count) + t(" 笔| 筆|" + (count === 1 ? " trade" : " trades"));
      quantity.classList.toggle("missing", count === null);
      spoken.push(count === null ? t("成交量未提供|成交量未提供|Volume unavailable") : quantity.textContent);
      volume.select(i);
    }
    slider.setAttribute("aria-valuetext", spoken.join(" · "));
  }
  slider.oninput = () => inspect(slider.valueAsNumber);
  for (const plot of volume ? [price.plot, volume.plot] : [price.plot]) {
    plot.onpointermove = plot.onpointerdown = event => {
      if (!event.isPrimary) return;
      const rect = plot.getBoundingClientRect();
      if (!rect.width) return;
      if (event.type === "pointerdown" && plot.hasPointerCapture?.(event.pointerId) === false)
        plot.setPointerCapture(event.pointerId);
      const offset = (event.clientX - rect.left) / rect.width * plotWidth;
      inspect(Math.round((offset - inset) / step));
    };
  }
  inspect(price.last);
  const range = node("div", null, "numberBar secondary");
  range.append(node("span", labels[0]), node("span", labels.at(-1)));
  canvas.append(slider, range);
  panel.append(info, canvas);
  if (known.length < values.length) {
    const count = known.length + " / " + values.length;
    const hint = price.gaps
      ? t("虚线跨过缺少成交价的时段，不估算价格|虛線跨過缺少成交價的時段，不估算價格|Dashes span missing prices. No estimates.")
      : t("空白时段没有有效成交价|空白時段沒有有效成交價|No prices for the blank periods.");
    const legend = node("div", null, "legend" + (price.gaps ? " dashed" : ""));
    legend.append(node("span", hint), node("b", count + t(" 点| 點| prices")));
    panel.append(legend);
  }
  // Like the text fallback, use the first occurrence of a tied extreme.
  const points = node("div", null, "extrema");
  for (const [label, index] of [
    [t("最高|最高|High"), price.high],
    [t("最低|最低|Low"), price.low],
    [t("最新|最新|Latest"), price.last],
  ]) {
    const jump = button(null, () => inspect(index));
    jump.append(node("b", label + " " + fmt(values[index]) + unit));
    if (labels[index]) jump.append(node("span", labels[index]));
    points.append(jump);
  }
  panel.append(points);
  return panel;
}

function copyControl(text, seller) {
  const trade = seller !== undefined;
  const box = node("div", null, trade ? "cmd contact" : "cmd");
  const label = trade ? t("复制密语|複製密語|Copy whisper") : t("复制指令|複製指令|Copy command");
  const prompt = trade ? t("游戏密语|遊戲密語|Whisper") : t("指令|指令|Command");
  if (trade) {
    const alias = node("div", null, "alias");
    alias.append(node("span", t("卖家|賣家|Seller")), node("bdi", seller));
    box.append(alias);
    if (!text) return box;
  } else {
    box.append(node("code", text));
  }
  let copyRevert;
  const copy = button(label, async () => {
    try {
      await sdjkFlow.writeText(text);
      sdjkFlow.copied(copy);
      copy.textContent = t("已复制|已複製|Copied");
      clearTimeout(copyRevert);
      copyRevert=setTimeout(()=>{if(copy.isConnected)copy.textContent=label;},2100);
    } catch {
      clearTimeout(copyRevert);
      if(!copy.isConnected || box.hasAttribute("data-manual"))return;
      const area = node("textarea");
      area.rows = 2;
      area.value = text;
      area.readOnly = true;
      area.spellcheck = false;
      area.setAttribute("aria-label", prompt);
      const hint = node("small", t("请手动复制|請手動複製|Copy the selection"));
      const close=button(t("收起|收起|Close"),()=>{
        area.remove();hint.remove();close.remove();select.remove();
        box.removeAttribute("data-manual");copy.hidden=false;
        copy.focus({preventScroll:true});
      });
      const select=button(t("全选|全選|Select all"),()=>{area.focus();area.select();});
      area.onkeydown=event=>{if(event.key==="Escape"){event.preventDefault();close.click();}};
      box.setAttribute("data-manual","");
      copy.textContent=label;
      copy.hidden=true;
      box.append(area,hint,select,close);
      area.focus();
      area.select();
    }
  });
  copy.setAttribute("aria-live", "polite");
  if (trade) copy.setAttribute("title", label + " · " + seller);
  box.append(copy);
  return box;
}
// Classify complete, known display cells only. The original snapshot remains the
// source of search, price sorting, copy actions and the text fallback.
const tiers = new Map([
  ["lith",["古纪","古紀","Lith"]], ["meso",["前纪","前紀","Meso"]],
  ["neo",["中纪","中紀","Neo"]], ["axi",["后纪","後紀","Axi"]],
  ["requiem",["安魂","鎮魂","Requiem"]], ["omnia",["全能","全紀","Omnia"]],
].flatMap(([tone, terms]) => terms.map(term => [term, tone])));
const ranksByLabel = new Map([
  ["common",["普通","常见","常見","Common"]], ["uncommon",["罕见","罕見","Uncommon"]],
  ["rare",["稀有","Rare"]], ["legendary",["传说","傳說","Legendary"]],
].flatMap(([tone, terms]) => terms.map(term => [term, tone])));
function gem(rank) {
  const icon = svg("svg", {viewBox:"-16 -16 32 32", "aria-hidden":"true", class:"gem"});
  const [base, light] = {
    common:["M0-11 10 0 0 11-10 0Z","M0-11V11L-10 0Z"],
    uncommon:["M0-13 10-6V6L0 13-10 6V-6Z","M0-13 10-6 0 0V13L-10 6V-6Z"],
    rare:["M0-16 5-5 15 0 5 5 0 16-5 5-15 0-5-5Z","M0-16 5-5 15 0 0 0V16L-5 5-15 0 0 0Z"],
    legendary:["M0-15 4-7H13L9 0 13 7H4L0 15-4 7H-13L-9 0-13-7H-4Z",
      "M0-15 4-7H13L0 0-13-7H-4ZM-13 7 0 0 13 7H4L0 15-4 7ZM0-6 5 0 0 6-5 0Z"],
  }[rank];
  icon.append(svg("path",{d:base, opacity:".54"}), svg("path",{d:light}));
  return icon;
}
// Each specification names the cells in their original order. Unknown/partial
// groups keep their per-field labels instead of inheriting another group's grid.
const columns = {
  synthtargets:["target","place","mission","faction"],
  slivershop:["product","cost","limit"],
  acrichis:["product","cost"],
  parts:["relic","rarity","state"],
  clanrewards:["score","reward"],
  primevault:["edition","product","cost"],
  flashsales:["product","period"],
  voidtrader:["product","cost","credits"],
  conclave:["mode","goal"],
  openrelic:["era","mission","place","faction","tags","remaining"],
  voidstorms:["era","place","mission","remaining"],
  fissures:["era","mission","place","tags","remaining"],
  plan:["part","relic","rarity","state"],
  locations:["relic","part","place","chance"],
  reward:["product","rarity","chance"],
  stage:["stage","place","mission","rule"],
  incursions:["mission","faction","level","place"],
  arbitration:["start","place","mission","faction","grade"],
  arbtable:["start","place","planet","mission","faction","grade"],
  splice:["result","base","addition"],
};
function gridFor(row) {
  if (row.summary || !row.labels?.length) return "";
  const n = row.cells.length;
  let key = data.layout;
  if (key === "farm") {
    if (n === 5) key = "fissures";
    else if (n === 4) key = tiers.has(nameOfFirst(row).split(/\s/u)[0]) ? "locations" : "plan";
  } else if (key === "sortie" || key === "archon") key = n === 3 ? "reward" : "stage";
  const spec = Object.hasOwn(columns, key) && columns[key];
  if (!spec || spec.length !== n || row.cells.some((v, i) => !v && spec[i] !== "tags")) return "";
  return row.labels.length === n || (row.labels.length === n - 1 && spec.at(-1) === "remaining")
    ? key : "";
}
function columnHeader(row, grid) {
  const header = node("div", null, "matrix headings");
  header.setAttribute("aria-hidden","true");
  header.dataset.grid = grid;
  for (const [i, role] of columns[grid].entries()) {
    header.append(node("span", row.labels[i] || t("剩余|剩餘|Left"), role));
  }
  return header;
}
function withScale(value) {
  const el = node("span", value);
  const match = value.match(/(?<=[0-9])(?:（([●○]{5})）| \(([●○]{5})\))/u);
  if (!match || value.match(/[●○]/gu)?.length !== 5) return el;
  const dots = match[1] || match[2];
  const scale = node("span", null, "dispositionScale");
  scale.setAttribute("role","img");
  scale.setAttribute("aria-label", dots.split("●").length - 1 + " / 5");
  for (const dot of dots) scale.append(node("span", null, dot === "●" ? "filled" : "empty"));
  el.replaceChildren(value.slice(0, match.index), scale, value.slice(match.index + match[0].length));
  return el;
}
const modes = new Map([
  ["shield",["钢铁","鋼韌","鋼韌之道","Steel Path"]],
  ["storm",["九重天","虛空風暴","Void Storms"]],
  ["quick",["速刷","快速","Quick"]], ["endless",["无尽","無盡","Endless"]]
].flatMap(([tone, terms]) => terms.map(term => [term, tone])));
const factionTones = new Map([["Corpus","meso"],["Grineer","gold"],["Infested","requiem"],["Infestation","requiem"],["Orokin","lith"]]);
const modePattern = /Steel Path|Void Storms|\S+/gu;
function labelCell(field, row, i, value, grid) {
  const key = data.layout, n = row.cells.length;
  const name = value.replace(/^\[([^\[\]]+)\]$/u, "$1");
  const token = node("span", value);
  const paint = (tone, text = value) => {
    if (tone) token.classList.add("tone", tone);
    token.textContent = text;
  };
  if (key === "disposition" && i === 1) {
    field.append(withScale(value));
    return;
  }
  const rewards = key === "relic" && n >= 5 && row.labels?.length === n;
  const role = grid ? columns[grid][i] : "";
  if (role === "target") {
    const research = t("（研究版）|（研究目標）| [Research]");
    if (value.endsWith(research)) {
      token.replaceChildren(value.slice(0, -research.length),
        node("span", t(" · 研究版| · 研究目標| · Research"), "research"));
    }
  } else if (role === "rarity" || (rewards && i === 0)) {
    const rank = ranksByLabel.get(name.replace(/(?:槽位?| slot)$/u, ""));
    if (rank) {
      paint(rank, grid === "parts" ? name.replace(/(?:槽位?| slot)$/u, "") : name);
      token.classList.add("rarity");
      token.prepend(gem(rank));
    }
  } else if (role === "state") {
    const state = value.replace(/(?:（另有? \d+ 把）| \(\+\d+ more\))$/u, "");
    if (state === t("可掉落|可掉落|Droppable")) paint("neo");
    else if (state === t("已入库|已入庫|Vaulted")) paint("muted");
    else if (state === t("仅阿耶兑换|僅限兌換|Varzia only")) paint("requiem");
    else if (state === t("阿耶在售状态待确认|待確認|Varzia availability unconfirmed")) paint("gold");
  } else if (role === "era" || role === "relic") {
    const tone = tiers.get(name.split(/\s/u)[0]);
    if (tone) paint(tone, name);
  } else if (role === "grade") {
    if (/^[SABCDF][+-]?\*?(?: \d+)?$/u.test(name)) paint(/^[SA]/u.test(name) ? "neo" : "blue", name);
  } else if (role === "edition" && ["本期","常驻","常駐","Current","Permanent"].includes(name)) {
    paint(["本期","Current"].includes(name) ? "gold" : "meso", name);
  } else if (role === "tags") {
    const words = value.match(modePattern) || [];
    if (words.length && words.every(word => modes.has(word))) {
      token.replaceChildren();
      for (const word of words) token.append(node("span", word, "tone " + modes.get(word)));
      token.className = "modes";
    }
  } else if (role === "faction") paint(factionTones.get(value) || "muted");
  else if (role === "place") paint("muted");
  else if (["mission","mode","level","stage"].includes(role)) paint("blue");
  else if (["limit","credits","chance"].includes(role)) paint(value === "—" ? "muted" : "sea");
  else if (["cost","score","remaining"].includes(role)) paint(value === "—" ? "muted" : "gold");
  else if (role === "result") paint("requiem");
  else if (rewards && i > 1 && value !== "—") paint(i === 2 ? "gold" : i === 3 ? "blue" : null);
  else if (key === "nightwave") {
    if (i === 2 && ["精英","菁英","Elite"].includes(name)) paint("requiem", name);
    if (i === 1) paint("sea");
    if (i === 3) paint("gold");
  } else if (key === "analysis" && !i && /^[▲▼]/u.test(value)) {
    paint(value.startsWith("▲") ? "neo" : "axi");
  } else if (key === "dailydeals" && n === 5) {
    if (i === 1) paint("sea");
    if (i === 2) paint("muted");
    if (i === 4) paint("gold");
  } else if (key === "alerts" && i === n - 1) paint("gold");
  else if (key === "steelpath" && i === 1 && /^\d/u.test(value)) paint("gold");
  else if (key === "construction" && i === 2) paint("sea");
  else if ((key === "tenet" || key === "coda") && i === 1 && value.endsWith("%")) paint("gold");
  field.append(token);
}
function nameOfFirst(row) {
  return row.cells[0].replace(/^\[([^\[\]]+)\]$/u, "$1");
}

function item(row) {
  if (row.clock) return clockItem(row);
  const listing = typeof row.ingame === "boolean" || data.layout === "lich" ||
    (data.masked && row.cells.some(c => /^#\d+$/.test(c)));
  const el = node("article", null, "item" + (listing ? " listing" : ""));
  const line = node("div", null, "line");
  const cells = row.variants ? [row.cells[0], row.variants[combo]] : row.cells;
  const grid = gridFor(row);
  const rewards = data.layout === "relic" && cells.length >= 5 && row.labels?.length === cells.length;
  if (grid) {
    line.classList.add("matrix");
    line.dataset.grid = grid;
  }
  if (rewards) line.classList.add("rewards");
  const first = rewards || grid === "primevault" ? 1 : cells.findIndex(Boolean);
  cells.forEach((value, i) => {
    if (i === row.sellerIndex || (!value && !grid)) return;
    const field = node("span", null, "field");
    const label = row.labels?.[i];
    const source = i === 1 && row.source === value;
    if (label && !source && !(listing && value.startsWith("#"))) field.append(node("small", label));
    if (i === first) field.classList.add("primary");
    if (i === 0 && listing) field.classList.add("price");
    if (source) field.classList.add("source");
    if (grid) field.classList.add(columns[grid][i]);
    if (data.layout && !listing && !row.summary) labelCell(field, row, i, value || "—", grid);
    else field.append(node("span", value));
    line.append(field);
  });
  if (grid === "openrelic") {
    const destination = node("span", null, "destination");
    const place = line.querySelector(".place");
    place.before(destination);
    destination.append(place, line.querySelector(".faction"));
  }
  el.append(line);
  if (row.chart) {
    const panel = chartPanel(row.chart, cells[0]);
    if (panel) {
      el.append(panel);
      return el;  // Its high/low/latest buttons replace the plain summary in row.detail.
    }
  }
  for (const detail of row.detail || []) {
    const para = node("p", null, "detail");
    if (listing) {
      for (const word of detail.split("　").filter(Boolean))
        para.append(node("span", word, word.startsWith("▼") ? "minus" : word.startsWith("▲") ? "plus" : ""));
    } else para.textContent = detail;
    el.append(para);
  }
  if (listing && Number.isInteger(row.sellerIndex))
    el.append(copyControl(row.whisper, cells[row.sellerIndex] || "—"));
  if (row.copy) el.append(copyControl(row.copy));
  return el;
}

function choices(id, values, current, all, title, choose) {
  const box = $(id);
  box.replaceChildren();
  if (values.length<2 && !(marketPages() && current && all && values.length))return;
  const options = all ? ["", ...values] : values;
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", title);
  if (options.length > 6 || options.some(v => v.length > 28)) {
    const select = node("select");
    select.setAttribute("aria-label", title);
    for (const word of options) select.add(new Option(word || all, word));
    select.value = current;
    select.onchange = () => choose(select.value);
    box.append(select);
    return;
  }
  for (const word of options) {
    const btn = button(word || all, () => {
      for (const other of box.children) other.setAttribute("aria-pressed", String(other === btn));
      choose(word);
    });
    btn.setAttribute("aria-pressed", String(word === current));
    box.append(btn);
  }
}
// Local search and ordering apply only to the current server page.
function marketPages(){return data?.kind==="market" && data.page[1]>1;}
let retryPage=null, requestedPage=null, jumpAfter=null;
function showFilterBar(){
  const filters=$("filters");
  if(filters.hidden || closed)return;
  // Only scroll the message frame. Never move the surrounding chat.
  window.scrollTo({top:Math.max(0,filters.getBoundingClientRect().top+scrollY-8)});
  $("search").focus({preventScroll:true});
}
function jumpToPage(){
  const point=jumpAfter;
  jumpAfter=null;
  if(!point || closed || data.page[0]!==point.to || data.failed)return;
  if(point.focus && (document.activeElement===document.body || document.activeElement===point.button))
    $("pagebar").focus({preventScroll:true});
  if(!point.scrolled || point.left)return;
  const top=$("pagebar").getBoundingClientRect().top;
  const first=$("results").getBoundingClientRect().top;
  const step=first-top-$("pagebar").offsetHeight;
  if(step < -5)window.scrollTo({top:Math.max(0,scrollY+step-8)});
}
function pageFeedback(now){
  const paged=marketPages();
  const waiting=Math.max(0,Math.ceil((data.page_at-now)/1000));
  const archived=!canRead(now);
  const trying=!!(paged && busy && requestedPage);
  const failed=paged && retryPage!==null && !busy && !archived;
  const gated=paged && !busy && !archived && waiting>0;
  $("pagebar").toggleAttribute("data-market",paged);
  $("pagebar").toggleAttribute("data-fault",failed);
  $("pagebar").toggleAttribute("data-running",trying);
  $("results").setAttribute("aria-busy",String(trying));
  const retry=$("retryPage");
  retry.hidden=!failed;
  if(failed){
    const next=retryPage.offset<0?$("back"):retryPage.offset>0?$("forward"):$("refresh");
    retry.disabled=next.disabled || next.hidden;
    retry.textContent=t("重试|重試|Retry");
  }
  let message="";
  if(trying)message=requestedPage.offset?
    t("正在读取第 |正在讀取第 |Loading page ")+requestedPage.to+t(" 页…| 頁…|…"):
    t("正在刷新当前页…|正在重新整理本頁…|Refreshing this page…");
  else if(failed)message=t("未更新，仍在第 |未更新，仍在第 |No update. Still on page ")+data.page[0]+t(" 页| 頁|");
  if($("pageReason").textContent!==message)$("pageReason").textContent=message;
  $("pageInfo").hidden=!message;
  const notice=gated?t("间隔 |間隔 |Wait ")+waiting+"s":"";
  $("pageWait").title=t("翻页间隔|換頁間隔|Page cooldown");
  if($("pageWait").textContent!==notice)$("pageWait").textContent=notice;
  $("pageWait").hidden=!notice;
  $("position").setAttribute("aria-label",t("页码|頁碼|Page")+" "+data.page.join(" / "));
  $("editFilters").hidden=!paged || $("filters").hidden || archived || gated;
}

function filters() {
  const groups = unique(data.rows.map(r => r.group));
  const sources = unique(data.rows.map(r => r.source));
  // Keep a selected source or group on the next market page even when it has no match.
  const carry=marketPages();
  if(carry && group && !groups.includes(group))groups.push(group);
  if(carry && source && !sources.includes(source))sources.push(source);
  const orders = data.rows.filter(r => typeof r.ingame === "boolean");
  const active = orders.filter(r => r.ingame).length;
  const only = $("gameOnly");
  $("gameLabel").hidden = !orders.length && !(carry && only.checked);
  if (!orders.length && !carry) only.checked = false;
  only.disabled = !active && !only.checked;
  $("gameCount").textContent = only.disabled ?
    t("本页暂无游戏在线挂单|本頁暫無遊戲中掛單|No in-game listings on this page") :
    t("只看本页游戏在线|只看本頁遊戲中|In game on this page") + " · " + active + " / " + orders.length;
  if (!groups.includes(group) || (groups.length<2 && !carry)) group = "";
  if (!sources.includes(source) || (sources.length<2 && !carry)) source = "";
  if (!data.combos?.includes(combo)) combo = data.selected || "";
  choices("groups", groups, group, t("全部分类|全部分類|All groups"), t("分类|分類|Group"), v => {
    group = v;
    changed();
  });
  choices("sources", sources, source, t("全部来源|全部來源|All sources"), t("来源|來源|Source"), v => {
    source = v;
    changed();
  });
  choices("combos", data.combos || [], combo, "", t("词条组合|詞條組合|Stat combination"), v => {
    combo = v;
    changed();
  });
  const sort = $("sort"), keep = sort.value;
  sort.replaceChildren(new Option(t("默认顺序|預設順序|Original order"), ""));
  if (data.kind === "clock")
    sort.add(new Option(t("最先到点|最早到期|Soonest"), "time"));
  if (data.rows.some(r => Number.isFinite(r.price)) || (carry && ["asc","desc"].includes(keep))) {
    sort.add(new Option(t("价格从低到高|價格由低至高|Price ↑"), "asc"));
    sort.add(new Option(t("价格从高到低|價格由高至低|Price ↓"), "desc"));
  }
  if (data.rows.some(r => Number.isFinite(r.ducats))) {
    sort.add(new Option(t("杜卡德从高到低|杜卡德由高至低|Ducats ↓"), "ducats"));
    sort.add(new Option(t("杜卡德从低到高|杜卡德由低至高|Ducats ↑"), "cost"));
  }
  sort.hidden = sort.length < 2;
  sort.value = [...sort.options].some(o => o.value === keep) ? keep : "";
  const hint = data.layout === "synthtargets" ? "搜目标、节点、任务或派系|搜目標、節點、任務或派系|Search targets, nodes or factions" : ({
    guide: "搜指令、别名或用途|搜尋指令、別名或用途|Search commands, aliases or uses",
    market: "筛选本页价格、状态或词条|篩選本頁價格、狀態或詞條|Filter this page by price, status or stat",
    clock: "搜索地点或活动|搜尋地點或活動|Search locations or activities",
    relic: "搜索物品、遗物或稀有度|搜尋物品、遺物或稀有度|Search items, relics or rarity"
  })[data.kind] || "筛选结果，空格分隔关键词|篩選結果，空格分隔關鍵字|Filter results · separate words with spaces";
  const placeholder = data.rows.some(r => Number.isInteger(r.sellerIndex))
    ? t("筛选本页卖家、价格或词条|篩選本頁賣家、價格或詞條|Filter sellers, prices or stats")
    : t(hint);
  $("search").placeholder = placeholder;
  $("search").setAttribute("aria-label", placeholder);
  sort.setAttribute("aria-label", t("本页排序|本頁排序|Sort this page"));
  $("filters").hidden = (data.rows.length < 2 && !data.combos && !only.checked && !carry) || data.rows.some(row => row.chart);
  // A final page with one record or a different rank can hide the filter controls.
  if ($("filters").hidden) {
    $("search").value = group = source = sort.value = "";
  }
}
function filtered() {
  const terms = $("search").value.trim().split(/\s+/u).filter(Boolean).map(fold);
  const list = data.rows.filter(row => {
    if ($("gameOnly").checked && !row.ingame) return false;
    if (group && group !== row.group) return false;
    if (source && source !== row.source) return false;
    if (row.variants && !Object.hasOwn(row.variants, combo)) return false;
    if (!terms.length) return true;
    const fields = row.variants ? [row.cells[0], row.variants[combo]] : row.cells;
    const index = fold([row.group, ...fields, ...(row.labels || []), ...(row.detail || []),
      row.clock && moodAliases.get(row.cells[1]), row.terms, row.source, row.copy].join("\n"));
    return terms.every(word => index.includes(word));
  });
  const key = $("sort").value;
  if (!key) return list;
  const now = Date.now();
  const numeric = row => {
    if (key === "time") return row.clock?.at > now ? row.clock.at : undefined;
    return key === "ducats" || key === "cost" ? row.ducats : row.price;
  };
  const sign = key === "desc" || key === "ducats" ? -1 : 1;
  // Preserve ties. An auction without a buyout is never treated as a zero price.
  return list.sort((a, b) => {
    const x = numeric(a), y = numeric(b);
    if (!Number.isFinite(x)) return Number.isFinite(y) ? 1 : 0;
    return Number.isFinite(y) ? sign * (x - y) : -1;
  });
}
function render() {
  clocks = [];
  matches = filtered();
  const results = $("results");
  results.replaceChildren();
  results.dataset.kind = data.kind;
  results.dataset.layout = data.layout || "";
  const order = $("sort").value;
  const slice = data.kind === "guide" ? 8 : data.kind === "clock" ? 30 : data.page[1] > 1 ? 20 : 12;
  const total = Math.max(1, Math.ceil(matches.length / slice));
  localPage = Math.min(total - 1, Math.max(0, localPage));
  const start = localPage * slice;
  const label = data.page[1] > 1 ? t("本页|本頁|This page") : t("结果|結果|Results");
  $("count").textContent = label + " · " + matches.length + " / " + data.rows.length;
  if(marketPages()){
    $("count").textContent=matches.length===data.rows.length?
      t("本页 |本頁 |This page ")+matches.length+t(" 条| 筆|"):
      t("命中 |符合 |Matches ")+matches.length+" / "+data.rows.length;
  }
  $("emptyLabel").textContent=marketPages() && canRead(Date.now())?
    t("本页没有匹配的挂单，翻页会保留筛选。|本頁沒有符合的掛單，換頁會保留篩選。|No matches on this page. Filters carry over when paging."):
    t("没有符合的条目。试试缩短关键词。|沒有符合的項目。試著縮短關鍵字。|No matches. Try fewer words.");
  $("count").hidden = data.layout === "synthtargets" && matches.length === data.rows.length;
  $("empty").hidden = !!matches.length || (!data.rows.length && !marketPages());
  $("clearFilters").hidden=!data.rows.length;
  if(!data.rows.length && marketPages())$("emptyLabel").textContent=t("本页没有挂单。|本頁沒有掛單。|No offers on this page.");
  $("pagebar").hidden = (!data.rows.length && !marketPages()) || data.rows.some(row => row.chart);
  $("local").hidden = total <= 1;
  $("prev").disabled = !localPage;
  $("more").disabled = localPage === total - 1;
  $("localPosition").textContent = (start + 1) + "–" + Math.min(matches.length, start + slice) + " / " + matches.length;
  let list, previous;
  for (const row of matches.slice(start, start + slice)) {
    const name = order === "time" ? "" : row.group;
    if (!list || previous !== name) {
      const section = node("section");
      const repeated = data.title === name || ["（", " (", " · "].some(sep => data.title.startsWith(name + sep));
      if (name && data.layout !== "synthtargets" && !repeated) {
        const custom = order && data.kind === "market" && row.price !== undefined;
        const title = custom ? t("本页排序|本頁排序|On this page") + " · " + $("sort").selectedOptions[0].textContent : name;
        section.append(node("h2", title));
        if (custom) section.append(node("p", t("原始分组|原始分組|Original group") + " · " + name, "secondary"));
      }
      list = node("div", null, row.clock ? "clocks" : "list");
      const grid = gridFor(row);
      if (grid) list.append(columnHeader(row, grid));
      section.append(list);
      results.append(section);
      previous = name;
    }
    list.append(item(row));
  }
  if (data.kind === "clock") nextClock(Date.now());
  else {
    $("next").hidden = true;
    $("next").replaceChildren();
  }
}
function changed() {
  localPage = 0;
  render();
}
function reset(keepOrder=false) {
  $("search").value = "";
  if(!keepOrder)$("sort").value="";
  group = source = "";
  $("gameOnly").checked = false;
  combo = data.selected || "";
  filters();
  changed();
  $("search").focus({preventScroll:true});
}
function step(direction) {
  localPage += direction;
  render();
  ($("pagebar").offsetHeight ? $("pagebar") : $("results")).scrollIntoView({block:"start"});
}
function canRead(now) {
  return data.can_refresh && now < data.expires_at;
}
function controls(now) {
  const active = canRead(now);
  const refresh = $("refresh");
  refresh.hidden = !active;
  const left = Math.max(0, Math.ceil((data.refresh_at - now) / 1000));
  refresh.disabled = !active || busy || left > 0 || now < data.page_at;
  const caption = busy ? t("读取中…|讀取中…|Loading…") :
    t("刷新|重新整理|Refresh") + (left > 0 ? " · " + left + "s" : "");
  if (refresh.textContent !== caption) refresh.textContent = caption;
  $("autoLabel").hidden = !active || !observer || data.kind !== "clock";
  $("back").disabled = !active || busy || now < data.page_at || data.page[0] <= 1;
  $("forward").disabled = !active || busy || now < data.page_at || data.page[0] >= data.page[1];
  $("remote").hidden = !active || data.page[1] <= 1;
  pageFeedback(now);
  if (!active && data.can_refresh) {
    $("auto").checked = false;
    feedback(t("仅保留本地快照，重新发送指令可获取新数据。|僅保留本地快照，重新傳送指令可取得新資料。|Archived snapshot. Send the command again for new data."));
  }
}
function tick() {
  if (!data || closed || document.hidden || !visible) return;
  const now = Date.now();
  controls(now);
  if (data.kind !== "clock") return;
  if ($("sort").value === "time" && matches[0]?.clock?.at <= now &&
      matches.some(row => row.clock?.at > now)) render();
  for (const [el, clock] of clocks) clockText(el, clock, now);
  nextClock(now);
  if (!observer || !$("auto").checked || $("refresh").disabled) return;
  const due = Math.max(0, ...data.rows.map(r => r.clock?.at <= now ? r.clock.at : 0));
  if (due > lastRollover) {
    lastRollover = due;
    void send();
  }
}
function schedule() {
  clearInterval(timer);
  if (!data || closed || document.hidden || !visible) return;
  tick();
  if (data.kind === "clock" || data.can_refresh) timer = setInterval(tick, 1000);
}

function receive(next) {
  if (closed || !next || next.id !== viewID || !Number.isSafeInteger(next.revision) || next.revision<1 ||
      !Array.isArray(next.data?.rows) || !Array.isArray(next.data?.page) ||
      next.data.revision !== next.revision ||
      (snapshot && snapshot.revision >= next.revision)) return;
  retryPage=null;
  const previous = data?.page[0];
  // The host can replace a query in the same view. A new query owns its
  // own filters, even when both payloads happen to use the same layout.
  if (data && ["token","kind","layout","lang"].some(k => snapshot.data[k] !== next.data[k])) {
    jumpAfter=requestedPage=null;
    $("gameOnly").checked=false;
    sdjkFlow.clear();
    $("search").value = $("sort").value = group = source = combo = rank = "";
    $("auto").checked = false;
    localPage = lastRollover = 0;
  }
  snapshot = next;
  globalThis.sdjkInterface?.sync("query-board",next.data);
  if (previous !== next.data.page[0]) localPage = 0;
  if (!Object.hasOwn(next.data.ranks || {}, rank)) rank = next.data.rank || "";
  redraw();
  sdjkFlow.applied(next.revision, next.data);
}
function redraw() {
  const base = snapshot.data;
  data = rank ? {...base, ...base.ranks[rank]} : base;
  document.documentElement.lang = locale();
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  $("live").dataset.topic = data.topic || data.kind;
  $("category").textContent = data.category || t(topics[data.kind]);
  document.title = data.title + " · SDJK Void";
  $("title").dataset.layout = data.layout || "";
  const shopTitle = data.layout === "natahgasa" && data.title.match(/^(.+?)(?:（Natahgasa）)?([周週]商店)(.*)$/u);
  if (shopTitle) {
    $("title").replaceChildren(node("span", shopTitle[1]), node("span", shopTitle[2], "shopTitleTail"), node("span", shopTitle[3]));
  } else $("title").textContent = data.title;
  $("notice").hidden = true;
  $("live").hidden = false;
  const waitingForRotation = data.rotation_status && !data.rows.length;
  $("stamp").textContent = (waitingForRotation ? t("查询|查詢|Query") : t("快照|快照|Snapshot")) + " · " + new Date(data.fetched_at).toLocaleString(locale(), {
    month:"short", day:"numeric", hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false
  });
  $("privacy").hidden = !data.masked;
  choices("ranks", Object.keys(base.ranks || {}), rank, "", t("等级|等級|Rank"), chosen => {
    if (chosen === rank) return;
    rank = chosen;
    group = "";
    localPage = 0;
    redraw();
    $("ranks").querySelector("[aria-pressed=true]")?.focus({preventScroll:true});
  });
  $("summary").replaceChildren();
  const hasChart = data.rows.some(row => row.chart);
  for (const [label, ...values] of data.summary) {
    const row = node("div", null, "lead");
    if(marketPages() && data.layout==="lich" && !$("summary").childElementCount)
      row.append(node("span",t("全部挂单|全部掛單|All offers"),"summaryAll"));
    row.append(node("b", label));
    const value = values.join(" · ");
    if (data.layout === "natahgasa" && /[｜|]/u.test(value)) {
      const details = node("span", null, "shopDetails");
      for (const part of value.split(/[｜|]/u)) details.append(node("span", part.trim()));
      row.append(details);
    } else if ((hasChart || data.kind === "market") && value.includes("｜")) {
      const metrics = node("span", null, "metrics");
      for (const part of value.split("｜")) metrics.append(node("span", part.trim()));
      row.append(metrics);
    } else if (values.length) row.append(data.layout === "analysis" ? withScale(value) : node("span", value));
    $("summary").append(row);
  }
  $("position").textContent = data.page.join(" / ");
  $("notes").replaceChildren(...data.notes.map(text => node("p", text)));
  $("footer").textContent = data.footer;
  const outcome = data.rotation_status;
  const refreshHints = {
    pending:"正在核对数据，先显示已有内容。稍后可再查。|正在核對資料，先顯示已有內容。稍後可再查。|Still checking. Showing saved data for now.",
    stale:"本轮数据尚未更新。当前显示的内容可能已过期。|本輪資料尚未更新。目前顯示的內容可能已過期。|No update for this cycle. Saved data may be out of date.",
    cooldown:"刚刚检查过，稍后再试。|剛剛檢查過，稍後再試。|Checked recently. Try again shortly.",
    failed:waitingForRotation ?
      "暂未取得货单，稍后可点刷新。|暫未取得貨單，稍後可點重新整理。|No stock list yet. Try refreshing later." :
      "暂时无法核对，当前内容可能已过期。|暫時無法核對，目前內容可能已過期。|Unable to verify. Saved data may be out of date.",
    fresh:"已核对，内容没有变化。|已核對，內容沒有變化。|Checked. No changes.",
    updated:"已取得本轮数据。|已取得本輪資料。|Updated for this cycle."
  };
  if (data.failed) $("auto").checked = false;
  if (Object.hasOwn(refreshHints, outcome)) {
    feedback(t(refreshHints[outcome]), data.failed || ["failed","stale"].includes(outcome));
  } else if (data.failed) {
    feedback(t("未取得新数据，已保留上次结果。|未取得新資料，已保留上次結果。|No new data. Showing the previous snapshot."), true);
  } else feedback();
  filters();
  render();
  controls(Date.now());
  schedule();
}
async function send(direction = 0) {
  if(closed || !snapshot || busy || !canRead(Date.now()))return;
  const trigger=direction<0?$("back"):direction>0?$("forward"):$("refresh");
  if(trigger.disabled || trigger.hidden)return;
  const input={revision:snapshot.revision};
  if(direction)input.direction=direction;
  const active=document.activeElement;
  const request={offset:direction,to:data.page[0]+direction,from:data.page[0]};
  if(direction && marketPages()){
    jumpAfter={...request,button:active,focus:active?.matches(":focus-visible"),
      scrolled:$("results").getBoundingClientRect().top<0,left:false};
  }
  retryPage=null;requestedPage=request;
  busy=true;
  controls(Date.now());
  feedback(t("正在读取数据…|正在讀取資料…|Loading…"));
  const trace=sdjkFlow.start(input.revision,trigger);
  const ack=await sdjkFlow.dispatch(trace,
    ()=>bridge.view.action("astrbot_plugin_sdjk_void:query_"+(direction?"page":"refresh"),input),
    ()=>feedback(t("等待新快照…|等待新快照…|Waiting for the updated snapshot…")));
  if(closed)return;
  if(requestedPage!==request){busy=false;controls(Date.now());return;}
  if(!ack){
    $("auto").checked=false;
    feedback(t("更新未完成。请稍后再试，或在原会话重新发送指令。|更新未完成。請稍後再試，或在原會話重新傳送指令。|Update unavailable. Try again later or resend the command in the original chat."),true);
  }
  if((!ack || data.failed) && data.page[0]===request.from && marketPages())retryPage=request;
  busy=false;requestedPage=null;
  controls(Date.now());
  if(ack)jumpToPage();else jumpAfter=null;
}
function stop() {
  sdjkFlow.clear();
  if (closed) return;
  closed = true;
  for (const unsubscribe of off) if (typeof unsubscribe === "function") unsubscribe();
  clearInterval(timer);
  observer?.disconnect();
  document.removeEventListener("visibilitychange", schedule);
  $("live").hidden = true;
  $("notice").hidden = false;
  $("notice").textContent = t("请从 AstrBot 原会话打开查询卡。|請從 AstrBot 原會話開啟查詢卡。|Open this card in the original chat.");
}
async function start() {
  const context = await bridge.ready();
  if (closed || context.target !== "chat_message" || !context.view?.id) return stop();
  viewID = context.view.id;
  function apply(ctx) {
    if (ctx.view?.id !== viewID || ctx.target !== "chat_message") return stop();
    document.documentElement.toggleAttribute("data-dark", !!ctx.isDark);
  }
  apply(context);
  $("search").oninput = changed;
  $("sort").onchange = changed;
  $("gameOnly").onchange = () => { filters(); changed(); };
  $("reset").onclick = ()=>reset();
  $("clearFilters").onclick=()=>{reset(marketPages());if(marketPages())showFilterBar();};
  $("editFilters").onclick=showFilterBar;
  $("search").onkeydown=event=>{
    if(event.isComposing || event.keyCode===229 || event.repeat)return;
    if(event.key==="Escape" && $("search").value){
      event.preventDefault();$("search").value="";changed();
    }
  };
  $("retryPage").onclick=()=>{if(retryPage && retryPage.from===data.page[0])void send(retryPage.offset);};
  // If the reader moved away before the response came back, leave their scroll alone.
  const release=()=>{if(jumpAfter)jumpAfter.left=true;};
  for(const type of ["wheel","touchmove","pointerdown","keydown"]){
    document.addEventListener(type,release,{capture:true,passive:true});
    off.push(()=>document.removeEventListener(type,release,true));
  }
  $("prev").onclick = () => step(-1);
  $("more").onclick = () => step(1);
  $("back").onclick = () => send(-1);
  $("forward").onclick = () => send(1);
  $("refresh").onclick = () => send();
  $("auto").onchange = tick;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(entries => {
      visible = entries.at(-1).intersectionRatio > 0;
      schedule();
    }, {threshold: [0, 0.001]});
    observer.observe($("board"));
  }
  document.addEventListener("visibilitychange", schedule);
  off.push(bridge.onContext(apply));
  off.push(bridge.view.subscribe(receive));
}
window.addEventListener("pagehide", stop, {once:true});
start().catch(stop);
