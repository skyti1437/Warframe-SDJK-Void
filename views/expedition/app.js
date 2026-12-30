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

// The planner uses a page endpoint rather than the versioned chat view bridge.
{
  const table=document.getElementById("results");
  let job;
  new MutationObserver(()=>{
    if(table.getAttribute("aria-busy")==="true"){
      if(!job)job=sdjkFlow.start(0,undefined,"calculate");
    } else if(job){
      sdjkFlow.finish(job,table.hidden?"failed":"synced");
      job=null;
    }
  }).observe(table,{attributes:true,attributeFilter:["aria-busy"]});
}

const $ = (id) => document.getElementById(id);
const bridge = window.AstrBotPluginView;
const names = ["铜", "银", "金"];
const fmt = (p) => p > 0 && p < .00005 ? "<0.01%" :
  p < 1 && p >= .99995 ? ">99.99%" : (100 * p).toFixed(2) + "%";
const clean = (s) => s.normalize("NFKC").toLowerCase().replace(/[\s_·-]/g, "");
const list = (s) => [...document.querySelectorAll(s)];
const defaults = target => ({target, squad:4, traces:300, rounds:6, owned:[], stock:null, goal:"collect", focus:null});
const history = [];
let catalog, item, options, result, ended = false, revision = 0, healthRevision = 0, toastTimer;
let retry = start;

function el(tag, text, className) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function button(text, handler, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.addEventListener("click", handler);
  return b;
}
function line(left, right) {
  const node = el("div", null, "line");
  node.append(el("span", left), el("strong", right));
  return node;
}
function notify(text) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => $("toast").hidden = true, 2200);
}
function warn(text, callback) {
  $("warning").hidden = !text;
  $("warning").firstElementChild.textContent = text || "";
  $("retry").hidden = !callback;
  retry = callback;
}
function modal(title, ...elements) {
  $("dialogTitle").textContent = title;
  $("contents").replaceChildren(...elements);
  if (!$("modal").open) $("modal").showModal();
}
function dismiss() { $("modal").close(); }
$("dismiss").onclick = dismiss;
$("modal").addEventListener("close", () => $("contents").replaceChildren());
$("retry").onclick = () => retry?.();

class LocalError extends Error {}
async function api(endpoint, data) {
  const path = "expedition/" + endpoint;
  const reply = data === undefined ? await bridge.apiGet(path) : await bridge.apiPost(path, data);
  if (!reply?.ok) throw new LocalError(reply?.message || "未能加载，请重试。");
  return reply.value;
}
function explain(error) {
  return error instanceof LocalError ? error.message : "无法连接到插件，请确认已启用后重试。";
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    notify("已复制");
  } catch {
    // A sandboxed WebUI iframe may not have clipboard permission.
    const field = el("textarea");
    field.value = value;
    field.readOnly = true;
    field.rows = Math.max(3, value.split("\n").length + 1);
    field.setAttribute("aria-label", "待复制内容");
    modal("请手动复制", field);
    field.select();
  }
}

function chooseTarget() {
  const search = el("input");
  search.type = "search";
  search.placeholder = "搜索中文、英文或别名";
  search.setAttribute("aria-label", "搜索目标");
  const results = el("div", null, "scroller");
  const show = () => {
    const q = clean(search.value);
    const entries = catalog.items.filter(it =>
      [it.name,it.en,it.id,...it.aliases].some(s => clean(s).includes(q)));
    results.replaceChildren(...entries.map(it => {
      const b = button(it.name, () => {
        dismiss();
        if (it.id !== options.target) selectTarget(it.id);
      }, "option");
      b.setAttribute("aria-current", String(it.id === options.target));
      if (it.name !== it.en) b.append(el("small", it.en));
      return b;
    }));
    if (!entries.length) results.append(el("p","没有匹配结果，试试不带 Prime 的名称。","note"));
    results.scrollTop = 0;
  };
  search.oninput = show;
  search.onkeydown = e => { if (!e.isComposing && e.key === "Enter") results.querySelector("button")?.click(); };
  show();
  modal("选择远征目标", search, results);
  search.focus();
}
function editStock() {
  const fields = [];
  const rows = el("div", null, "scroller");
  const msg = el("p", "", "feedback");
  msg.setAttribute("role", "alert");
  const info = el("p", "只填写每人都有的完整遗物。最多 5 种，每种 1 至 99 枚。未填的按零计算。", "note");
  for (const relic of item.relics) {
    const label = el("label", null, "stockline");
    const where = relic.sources.length ? "可刷取" : "未列常规来源";
    const rewards = relic.drops.map(([index,rank]) => item.parts[index] + " · " + names[rank]).join(" / ");
    const desc = el("span");
    desc.append(el("b", relic.label), el("small", where + "　" + rewards));
    const field = el("input");
    field.type = "number";
    field.inputMode = "numeric";
    field.min = "0";
    field.max = "99";
    field.placeholder = "0";
    field.value = options.stock?.[relic.label] || "";
    field.setAttribute("aria-label", relic.label + " 库存");
    label.append(desc, field);
    fields.push([relic.label, field]);
    rows.append(label);
  }
  function apply(stock) {
    dismiss();
    update({stock});
  }
  const actions = el("div", null, "links");
  actions.append(button("按可刷来源规划", () => apply(null)), button("仅用这些库存", () => {
    const stock = {};
    for (const [key, field] of fields) {
      if (!field.validity.valid || (field.value && !Number.isInteger(Number(field.value)))) {
        msg.textContent = "请输入 0 到 99 之间的整数。";
        field.focus();
        return;
      }
      if (Number(field.value)) stock[key] = Number(field.value);
    }
    if (Object.keys(stock).length > catalog.limits.stock) {
      msg.textContent = "最多使用 " + catalog.limits.stock + " 种库存。";
      return;
    }
    apply(stock);
  }, "primary"));
  modal("遗物库存", info, rows, msg, actions);
}
function controls() {
  $("name").textContent = item.name;
  $("progress").textContent = options.owned.length + " / " + item.parts.length;
  $("recap").textContent = options.squad + " 人 · " + options.rounds + " 轮 · " + options.traces + " 光体" +
    (options.stock === null ? "" : " · 仅库存");
  $("owned").replaceChildren(...item.parts.map((part,i) => {
    const label = el("label", null, "check");
    const checkbox = el("input");
    checkbox.type = "checkbox";
    checkbox.checked = options.owned.includes(i);
    checkbox.onchange = () => {
      const owned = checkbox.checked ? [...options.owned, i] : options.owned.filter(p => p !== i);
      update({owned});
      $("owned").querySelectorAll("input")[i].focus({preventScroll:true});
    };
    label.append(checkbox, part);
    return label;
  }));
  $("focus").replaceChildren(new Option("全部缺少的部件",""),
    ...item.parts.map((part,i) => new Option("只看 " + part, String(i))));
  $("focus").value = options.focus ?? "";
  $("rounds").min = ended ? "0" : "1";
  for (const id of ["rounds","traces"]) $(id).value = options[id];
  for (const id of ["squad","goal"]) {
    list("#" + id + " button").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.value === String(options[id]))));
  }
  const stock = options.stock;
  $("stockStatus").textContent = stock === null ? "按可刷来源" :
    Object.keys(stock).length + " 种 · " + Object.values(stock).reduce((a,b) => a+b,0) + " 枚";
  $("assumption").textContent = stock === null
    ? "假设可刷遗物充足。已有入库遗物时，可填写库存。"
    : "仅用上面填写的库存，每位队员都需持有相同数量。";
  $("undo").disabled = history.length === 0;
}
function update(patch, keepHistory=false) {
  if (!keepHistory) history.length = 0;
  if (ended && !patch.rounds) patch.rounds = 6;
  ended = false;
  options = {...options, ...patch};
  controls();
  calculate();
}

function record(part) {
  if (!result?.route.length || ended) return;
  history.push(options);
  const step = result.route[0];
  const stock = options.stock && {...options.stock};
  if (stock && --stock[step.relic] === 0) delete stock[step.relic];
  const owned = part === null ? options.owned : [...options.owned,part];
  const patch = {owned, stock, traces:options.traces-step.cost, rounds:options.rounds-1};
  if (patch.rounds === 0) {
    // Round zero is a terminal UI state. Never send it to the solver.
    options = {...options, ...patch};
    ended = true;
    revision++;
    controls();
    result = null;
    render();
  } else {
    update(patch, true);
  }
}
function render() {
  const step = result?.route[0];
  const complete = result?.status === "complete" || (ended &&
    (options.focus === null ? options.owned.length === item.parts.length : options.owned.includes(options.focus)));
  const hasStep = !!step;
  const current = item.relics.find(r => r.label === step?.relic);
  $("next").replaceChildren();
  $("picks").replaceChildren();
  $("record").replaceChildren();
  $("metrics").replaceChildren();
  $("hint").hidden = true;
  $("worldText").textContent = $("marketText").textContent = "";
  $("sequence").open = false;
  for (const id of ["grades","where","sequence","metrics","showCard"]) $(id).hidden = !hasStep;
  $("actions").hidden = !hasStep && !ended && !history.length;
  $("share").hidden = ended;
  $("alternates").hidden = !result?.unavailable.length;
  $("kicker").textContent = item.name + "  /  " + (hasStep ? "下一轮建议" : "当前进度");
  if (ended && !complete) {
    $("next").textContent = "本次轮数已用完";
    $("cost").textContent = "已收集 " + options.owned.length + " 种部件，剩余 " + options.traces + " 光体。";
    $("record").append(button("再规划 6 轮", () => update({rounds:6}), "primary"));
  } else if (complete) {
    $("next").textContent = "目标已集齐";
    $("cost").textContent = "所选种类已收齐，剩余 " + options.traces + " 光体。请另核对实际合成数量。";
    if (options.focus !== null && options.owned.length < item.parts.length) {
      $("record").append(button("继续规划其他部件", () => update({focus:null}), "primary"));
    }
  } else if (!hasStep) {
    $("next").textContent = "还缺可用遗物";
    $("cost").textContent = options.stock ? "已填库存无法覆盖剩余目标。" : "当前掉落表未列出这些部件的可刷来源。";
    $("picks").append(button("填写库存", editStock, "primary"));
  } else {
    $("next").append(step.relic, el("span",step.grade));
    $("cost").textContent = options.squad + " 人同开　/　每人消耗 " + step.cost + " 光体";
    $("picks").append("优先选");
    step.order.forEach((p,i) => {
      const pill = el("b",item.parts[p]);
      pill.append(el("em",names[step.rank[i]]));
      if (i) $("picks").append("›");
      $("picks").append(pill);
      $("record").append(button("拿到" + item.parts[p], () => record(p), i ? "" : "primary"));
    });
    $("record").append(button("未命中", () => record(null)));
    const values = [["本轮命中",fmt(step.hit)], ["预计新增",result.expected.toFixed(2)+" 种"],
      ["集齐所选",fmt(result.finish)]];
    values.forEach(([label,value]) => {
      const m = el("div");
      m.append(el("span", label), el("b", value));
      $("metrics").append(m);
    });
    if (result.unavailable.length || result.finish === 0) {
      $("hint").textContent = result.unavailable.length
        ? "当前遗物只覆盖部分目标。可以先收集能拿的部件，或补充下方库存。"
        : "剩余次数或库存不足以集齐全部目标，仍可获得部分部件。";
      $("hint").hidden = false;
    }
    $("comparison").replaceChildren(...result.comparison.map(row => {
      const grade = el("div",null,"grade" + (row.grade === step.grade ? " chosen" : ""));
      const bar = el("div",null,"bar");
      const fill = el("i");
      fill.style.width = 100*row.hit + "%";
      bar.append(fill);
      grade.append(el("span",row.grade), el("small",row.cost + " 光体"), bar, el("b",fmt(row.hit)));
      return grade;
    }));
    const selected = result.comparison.find(x => x.grade === step.grade);
    $("ninety").textContent = "若一直同开" + step.grade + "，至少命中一次达到 90% 需 " +
      selected.rounds90 + " 轮。此估算不限库存与光体。";
    $("sourceTitle").textContent = step.relic;
    $("places").replaceChildren(...current.sources.map(([label,p]) => line(label, p+"%")));
    if (!current.sources.length) $("places").append(el("p","当前掉落表未列常规来源，使用已填库存。","note"));
    else $("places").append(el("p","百分比为该地点或轮次的遗物掉率。","note"));
    $("route").replaceChildren(...result.route.map(r => el("li",
      r.relic + " · " + r.grade + "　" + r.cost + " 光体　" + fmt(r.hit))));
    for (const id of ["world","market"]) $(id).disabled = false;
  }
  if (result?.unavailable.length) {
    $("missing").replaceChildren(...result.unavailable.map(part => {
      const labels = item.relics.filter(r => r.drops.some(([p]) => p === part)).map(r => r.label);
      return line(item.parts[part], labels.slice(0,3).join(" / ") + (labels.length>3 ? " 等" : ""));
    }));
  }
}

async function calculate() {
  const id = ++revision;
  warn();
  result = null;
  $("results").inert = true;
  $("results").setAttribute("aria-busy","true");
  try {
    const data = await api("plan", options);
    if (id !== revision) return;
    result = data;
    render();
    $("results").hidden = false;
  } catch (e) {
    if (id !== revision) return;
    $("results").hidden = true;
    warn(explain(e), calculate);
  } finally {
    if (id === revision) {
      $("results").inert = false;
      $("results").setAttribute("aria-busy","false");
    }
  }
}

async function selectTarget(target, reset=false) {
  const id = ++revision;
  $("planner").inert = true;
  $("results").hidden = true;
  warn();
  try {
    const data = await api("detail", {target});
    if (id !== revision) return;
    item = data;
    const next = defaults(target);
    if (!reset && options) {
      for (const key of ["rounds","squad","traces","goal"]) next[key] = options[key];
      if (!next.rounds) next.rounds = 6;
    }
    history.length = 0;
    ended = false;
    options = next;
    $("planner").hidden = !$("health").hidden;
    controls();
    await calculate();
  } catch (e) {
    if (id === revision) warn(explain(e), () => selectTarget(target,reset));
  } finally {
    $("planner").inert = false;
  }
}

async function live(kind) {
  if (!result?.route.length) return;
  const out = $(kind+"Text");
  if (!catalog.features[kind]) {
    out.textContent = (kind === "market" ? "查价" : "裂隙") + "功能未开启，可由管理员在设置中开启。";
    return;
  }
  const id = revision;
  const step = result.route[0];
  $(kind).disabled = true;
  out.textContent = "正在查询…";
  try {
    const market = kind === "market";
    const query = market ? {part:step.order[0]} : {relic:step.relic};
    const value = await api(kind, {target:options.target, ...query});
    if (id !== revision) return;
    if (value.state !== "ok") {
      const message = {limited:"服务限流",busy:"查询繁忙",empty:"暂无符合条件的结果",
        stale:"世界状态已过期",disabled:"此功能已关闭", invalid:"来源数据异常"}[value.state];
      out.textContent = (message || "暂不可用") + (value.wait ? "，请在 " + value.wait + " 秒后重试。" : "。");
    } else if (market) {
      const quote = value.data;
      const status = quote.status === "ingame" ? "游戏在线" : quote.status === "online" ? "网页在线" : "在线";
      out.textContent = item.parts[step.order[0]] + " · " + status + "最低 " + quote.lowest + " 白金\n" +
        "PC 跨平台同档卖单 " + quote.samples + " 条，仅供参考。查询缓存 " + value.age + " 秒。";
    } else {
      out.textContent = value.data.map(f =>
        f.tier + " " + (f.hard ? "钢铁" : "") + (f.storm ? "九重天" : "") + f.type + " · " +
        f.node + " · " + new Date(f.expiry*1000).toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"}) + " 截止"
      ).join("\n") + "\n按设备时间显示，手动查询时更新。";
    }
  } catch(e) {
    if (id === revision) out.textContent = explain(e);
  } finally {
    if (id === revision) $(kind).disabled = false;
  }
}

async function showCard() {
  const id = revision;
  const message = el("p","正在绘制卡片…","note");
  modal("聊天卡片", message);
  try {
    const response = await api("card",options);
    if (!message.isConnected || id !== revision) return;
    const img = el("img");
    img.onerror = () => { img.replaceWith(el("p","预览加载失败，仍可复制文字指令。","note")); };
    img.src = "data:image/png;base64," + response.png;
    img.alt = item.name + " · " + result.route[0].relic + " · " + result.route[0].grade;
    message.replaceWith(img);
  } catch (e) {
    message.textContent = explain(e);
  }
}

async function health() {
  const id = ++healthRevision;
  $("healthRows").textContent = "正在检查…";
  $("safe").value = "";
  $("copyHealth").disabled = true;
  $("refreshHealth").disabled = true;
  try {
    const data = await api("health");
    if (id !== healthRevision) return;
    $("healthRows").replaceChildren(...data.rows.map(r => {
      const row = line(r.label,r.value);
      row.dataset.state = r.state;
      row.append(el("small",r.action));
      return row;
    }));
    $("safe").value = data.share;
    $("copyHealth").disabled = false;
  } catch (e) {
    if (id === healthRevision) $("healthRows").textContent = explain(e);
  } finally {
    if (id === healthRevision) $("refreshHealth").disabled = false;
  }
}
function tab(system) {
  $("planner").hidden = system || !item;
  $("health").hidden = !system;
  $("home").setAttribute("aria-pressed", String(!system));
  $("system").setAttribute("aria-pressed", String(system));
  if (system) health();
}
$("home").onclick = () => tab(false);
$("system").onclick = () => tab(true);
$("copyHealth").onclick = () => copy($("safe").value);
$("refreshHealth").onclick = health;
$("share").onclick = () => result && copy(result.command);
$("showCard").onclick = showCard;
$("selectTarget").onclick = chooseTarget;
$("mobileSettings").onclick = (event) => {
  const b = event.currentTarget;
  const expand = b.getAttribute("aria-expanded") !== "true";
  b.setAttribute("aria-expanded", String(expand));
  b.lastElementChild.textContent = expand ? "收起条件" : "调整条件";
};
$("reset").onclick = () => update(defaults(options.target));
$("openStock").onclick = $("editStock").onclick = editStock;
$("focus").onchange = (e) => update({focus:e.target.value === "" ? null : Number(e.target.value)});
for (let i=1; i<=4; i++) {
  const b = button(i+" 人", () => update({squad:i}));
  b.dataset.value = String(i);
  $("squad").append(b);
}
list("#goal button").forEach(b => b.onclick = () => update({goal:b.dataset.value}));
for (const key of ["rounds","traces"]) {
  const field = $(key);
  field.onchange = () => {
    if (ended && key === "rounds" && field.value === "0") return;
    if (!field.value || !field.validity.valid || !Number.isInteger(Number(field.value))) {
      field.value = options[key];
      notify("请输入 " + field.min + " 到 " + field.max + " 的整数");
    } else update({[key]:Number(field.value)});
  };
  field.onkeydown = (event) => { if (event.key === "Enter") field.blur(); };
}
$("undo").onclick = () => { if (history.length) update(history.pop(), true); };
$("world").onclick = () => live("world");
$("market").onclick = () => live("market");
$("about").onclick = () => modal("如何理解这份计划", ...[
  "每人每轮使用同一枚、同一精炼档的遗物，假设掉落相互独立。随机匹配时，按实际同开人数填写。",
  "本轮命中表示至少一件所需奖励出现。一个人每轮最多选一件。若出现多件，按建议顺序选取。",
  "预计新增与集齐概率按全部剩余轮数计算。前者是平均能拿到多少种新部件，后者是补齐所选部件的概率。每种只计一件，请另核对合成数量。",
  "多拿部件优先提高预计新增，优先集齐则先提高集齐概率。若无法集齐，继续追求更多新部件。",
  "从完整遗物开始精炼。预算按个人计算，不计任务返还、赠送遗物和刷取耗时。拿到奖励后会重算，手动更改条件会清空撤销历史。",
  "掉落表只列部分常规任务与储藏库。未列出也可能通过轮换商店、活动或个人库存取得。",
  "计划仅在当前页面保留。查询裂隙和查价须单独开启并手动触发。复制指令可能包含已填库存，请自行决定分享范围。"
].map(s => el("p",s)));

async function start() {
  $("busy").hidden = false;
  $("home").disabled = $("system").disabled = true;
  warn();
  try {
    if (!bridge) throw new LocalError("请从 AstrBot 的插件页面打开遗物远征。");
    await bridge.ready();
    catalog = await api("catalog");
    globalThis.sdjkInterface?.sync("expedition",catalog);
    $("rounds").max = catalog.limits.rounds;
    $("traces").max = catalog.limits.traces;
    $("snapshot").textContent = "数据 " + catalog.snapshot.game + "　·　掉落表 " + catalog.snapshot.drops;
    await selectTarget("kullervo", true);
  } catch (e) {
    warn(explain(e), start);
  } finally {
    $("busy").hidden = true;
    $("home").disabled = $("system").disabled = !catalog;
  }
}
start();
