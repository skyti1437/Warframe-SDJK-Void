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


// Display the recorded effects for this render only. Values stay in the host receipt.
function renderDetails({draft,book,data,$,t,fmt,node,same,name,isLizzie,field},aFresh,edited) {
  function renderTickResults(edited) {
    const box=$("tickResults"), rows=data.comparison?.tickRows;
    const m58=draft.a.measuredTicks || draft.b.measuredTicks;
    const radial=book.mechanics?.radialOption && (draft.a.radialClock || draft.b.radialClock);
    box.replaceChildren();
    box.hidden=edited || !book.mechanics?.tickOption || !rows || rows.length!==2 ||
      !(m58 || radial);
    if (box.hidden) return;
    const [left,right]=rows;
    const rule=key=>{
      const choices=[];
      if (draft[key].measuredTicks) choices.push("M58");
      if (draft[key].radialClock) choices.push(t("共享计时|共享計時|Shared clock"));
      return key.toUpperCase()+" · "+(choices.join(" + ") || t("默认|預設|Default"));
    };
    box.append(node("strong",t("窗口伤害分解|區間傷害明細|Damage in this window")),
      node("small",rule("a")+"   /   "+rule("b")));
    let hasDot=false;
    for (const [key,title] of [
      ["direct","直接伤害|直接傷害|Direct"],
      ["heat","火焰|火焰|Heat"],
      ["toxin","毒素|毒素|Toxin"],
      ["bleed","切割流血|切割流血|Bleed"],
      ["electric","电击|電擊|Electricity"],
      ["gas","毒气|毒氣|Gas"],
    ]) {
      const a=left[key], b=right[key];
      const isRadial=key==="electric" || key==="gas";
      if (key!=="direct" && !(isRadial ? radial : m58)) continue;
      if (key!=="direct" && !a && !b) continue;
      if (key!=="direct") hasDot=true;
      const row=node("div",null,"tickLine"), delta=b-a;
      const deltaText=delta===0 ? "0" : (delta>0?"+":"")+fmt(delta,5);
      row.append(node("b",t(title)),node("span",fmt(a,7)+" → "+fmt(b,7)),
        node("span",deltaText,delta>0?"pos":delta<0?"neg":""));
      box.append(row);
    }
    const gear=side=>({...side,measuredTicks:false,radialClock:false});
    const changedGear=!same(gear(draft.a),gear(draft.b));
    const changedDirect=Math.abs(right.direct-left.direct)>1e-8*Math.max(1,left.direct,right.direct);
    const note=!hasDot ? t("窗口内没有所选类别的跳伤。|區間內沒有所選類別的跳傷。|No ticks of the selected types in this window.") :
      changedGear ? t("配装也有变化。差值包含所有改动。|配置也有變動。差值包含所有變動。|Gear also differs. Deltas include all changes.") :
      changedDirect ? t("击杀时点、换目标和击杀增益都可能改变后续直伤。可缩短窗口或提高目标等级再对照。|擊殺時點、更換目標和擊殺增益都可能改變後續直傷。可縮短區間或提高目標等級再比較。|Kill timing, new targets and on-kill buffs can change later hits. Compare a shorter window or a higher-level target.") :
      radial ? t("电击与毒气分别计时。触发时间较短时更容易看出差异。|電擊與毒氣分別計時。狀態持續時間較短時更容易看出差異。|Electricity and Gas keep separate clocks. Short durations show the difference more clearly.") :
      t("每组跳伤的起算值只吃一次派系加成，不随弱点或暴击放大。|每組跳傷的初值只計一次派系加成，不隨弱點或暴擊放大。|Each group's initial unit receives one faction bonus and no weak-point or critical bonus.");
    box.append(node("small",note));
  }
  function renderChipflip(aFresh,bFresh) {
    const box=$("chipflip"), id=book.mechanics?.chipflip;
    const twoStage=book.mechanics?.twoStage===true;
    const shared=book.mechanics?.measuredU45===true;
    box.hidden=true;
    box.replaceChildren();
    if (!Number.isInteger(id) || !book.items[id]) return;
    for (const [side,build,result] of [["A",draft.a,aFresh && data.chipflipA],
                                       ["B",draft.b,bFresh && data.comparison?.chipflipB]]) {
      const pair=build.arcanes.find(slot=>slot?.[0]===id);
      if (!pair) continue;
      if (box.hidden) {
        const note=shared
          ? t("每枪每靶按部位分别达标，再共享计数。凑满的部位决定增益，各 +150%，持续 5 秒。单靶按期望命中估算，两类同时凑满时轮流分配。下方为采样覆盖率。|每槍每靶按部位分別達標，再共用計數。湊滿的部位決定增益，各 +150%，持續 5 秒。單靶依預期命中估算，兩類同時湊滿時輪流分配。下方為取樣涵蓋率。|One shared count after separate part, target and shot thresholds. The final hit selects a +150% buff for 5s. Expected-hit ties alternate in the solo estimate. Sampled uptime below.")
          : twoStage
          ? t("同一枪打同一目标，按 0.25 秒内期望直击数分开计数。两项各 +150%，持续 5 秒。下方显示采样覆盖率。|同一槍打同一目標，依 0.25 秒內的預期直擊數分開計數。兩項各 +150%，持續 5 秒。下方顯示取樣涵蓋率。|Counts use expected direct hits per shot and target within 0.25s. Each buff grants +150% for 5s. Percentages show sampled uptime.")
          : t("每次射击按期望直击数判定。两项各 +150%，持续 5 秒。下列百分比为时间轴采样覆盖率。|每次射擊依預期直擊數判定。兩項各 +150%，持續 5 秒。下列百分比為時間軸取樣涵蓋率。|Uses expected direct hits per shot. Each buff grants +150% for 5s. Percentages show the share of timeline samples with each buff active.");
        box.append(node("strong",name(book.items[id])+(shared ? " · OpenWF U45" : twoStage ? " · WFSim 9480c660" : " · 45.0.4")),node("small",note));
        box.hidden=false;
      }
      const line=node("div",null,"compressionLine"), values=node("div");
      line.append(node("b",side+" · R"+pair[1]),values);
      const n=8-pair[1];
      const gate=shared
        ? t("各部位第 {n} 次起计，跨枪合计 {n} 次|各部位第 {n} 次起計，跨槍合計 {n} 次|From hit {n} per part · {n} combined across shots").replaceAll("{n}",n)
        : twoStage
        ? t("第 {n} 颗起每颗计 1 次，跨枪累计 {n} 次|第 {n} 顆起每顆計 1 次，跨槍累計 {n} 次|Count from pellet {n} · {n} counts across shots").replaceAll("{n}",n)
        : n+t(" 发弹丸| 發彈丸| pellets");
      values.append(node("span",gate));
      if (!result || result.pellets!==n || !!result.twoStage!==twoStage || !!result.sharedPassCounter!==shared) {
        values.append(node("span",t("复算后显示|重算後顯示|Recalculate"),"idle"));
      } else if (!result.enabled) {
        values.append(node("span",t("已关闭|已關閉|Disabled"),"idle"));
      } else {
        values.append(node("span",t("弱点 · 暴击几率|弱點 · 暴擊機率|Weak · Critical Chance")+" "+fmt(result.chance*100,4)+"%","term"),
          node("span",t("非弱点 · 暴击伤害|非弱點 · 暴擊傷害|Other · Critical Damage")+" "+fmt(result.damage*100,4)+"%","eff"));
      }
      box.append(line);
    }
  }
  function renderCompression(aFresh, bFresh) {
    const box = $("compression"), id = book.mechanics?.compression;
    box.hidden = true;
    box.replaceChildren();
    if (!Number.isInteger(id) || !book.items[id]) return;
    const aiming = field("aim") || (isLizzie() && field("mode")!==0);
    const rows = [
      ["A",draft.a,aFresh && data.compressionA],
      ["B",draft.b,bFresh && data.comparison?.compressionB],
    ];
    const reasons = {
      "not-aiming":"未瞄准，当前无加成|未瞄準，目前無加成|Inactive while firing from the hip",
      "no-radial":"当前形态没有可压缩的范围|目前形態沒有可壓縮的範圍|No radius to compress in this form",
      "no-effect":"该攻击不触发压缩|此攻擊不會觸發壓縮|No bonus for this attack",
      "disabled":"已关闭|已關閉|Disabled",
      "unverified-attack":"当前模式缺少依据，暂未计入|目前模式缺少依據，暫未計入|Unverified attack, bonus omitted",
      "pending":"复算后显示加成|重算後顯示加成|Recalculate to see the bonus",
    };
    const percent = value => "+"+fmt(value*100,5)+"%";
    for (const [side, build, result] of rows) {
      const pair = build.arcanes.find(slot=>slot?.[0]===id);
      if (!pair) continue;
      if (box.hidden) {
        box.append(node("strong",name(book.items[id])));
        box.hidden=false;
      }
      const line=node("div",null,"compressionLine"), values=node("div");
      line.append(node("b",side+" · R"+pair[1]),values);
      if (result?.status==="active") {
        values.append(node("span",t("折算|折算|Credited")+" "+fmt(result.metresLost,5)+" m"));
        if (result.baseDamageBonus>0) values.append(node("span",t("基伤|基礎傷害|Base")+" "+percent(result.baseDamageBonus),"term"));
        if (result.directDamageBonus>0) values.append(node("span",t("直击倍率|直擊倍率|Hit multiplier")+" ×"+fmt(1+result.directDamageBonus,6),"term"));
        values.append(node("span",t("弹药效率|彈藥效率|Ammo efficiency")+" "+percent(result.ammoEfficiency),"eff"));
        if (!result.radiusReduced) values.append(node("span",t("范围不缩小|範圍不縮小|Radius unchanged")));
      } else {
        const fallback = !aiming ? "not-aiming" : "pending";
        values.append(node("span",t(reasons[result?.status]||reasons[fallback]),"idle"));
      }
      box.append(line);
    }
    if (box.hidden) return;
    if (!aiming) box.append(node("small",t("在场景中开启瞄准，再复算 A / B。|在場景中開啟瞄準，再重算 A / B。|Enable aiming in the scenario and compare again.")));
    else if (field("cycle") && field("cycle")!=="fixed")
      box.append(node("small",t("上方为所选形态。循环中各形态分别结算。|上方為所選形態。循環中各形態分別結算。|Figures apply to the selected form. Each form is resolved separately in a cycle.")));
  }
  renderCompression(aFresh,!edited);
  renderChipflip(aFresh,!edited);
  renderTickResults(edited);
}

// Each map closes over one immutable receipt and shares the same DPS scale.
function renderFormation({draft,data,book,$,t,fmt,node,signed,pct,button,notice},edited,active,hasTalons) {
  $("windowLabel").textContent=t(active ? "单体窗口 DPS · SDJK|單體視窗 DPS · SDJK|Single-target DPS · SDJK" : "窗口 DPS|視窗 DPS|Window DPS");
  if (!active) return;
  const cfg=draft.settings.formation, s=draft.settings, out=$("formationOutput");
  const fixed=cfg.target==="training";
  const target=fixed?t("训练靶 · 不死亡|訓練靶 · 不死亡|Undying dummies"):
    "Lv."+s.level+(s.steel?t(" · 钢铁之路| · 鋼韌之道| · Steel Path"):"")+t(" · 击杀后补靶| · 擊殺後補靶| · Instant respawn");
  $("formationCondition").textContent=[target,fmt(s.seconds)+" s",t("爆头率 |爆頭率 |Headshots ")+fmt(s.headshot)+"%",
    t("首靶距离 |首靶距離 |First target ")+fmt(s.distance??0)+" m"].join(" · ");
  out.replaceChildren();
  const rows=data.comparison?.formations;
  if (edited || !rows) {
    const hint=hasTalons && !s.heavy && s.talonsCombo==="CC_AIR" ?
      t("WFSim 的群体路线暂未收录空中连段。|WFSim 的群體路線暫未收錄空中連段。|WFSim has no aerial group route yet.") :
      s.seconds<1 || s.seconds>60 || s.level<1 || s.distance>100 ?
        t("群体场景支持 1 至 60 秒、至少 1 级、100 米以内。|群體情境支援 1 至 60 秒、至少 1 級、100 米以內。|Use 1–60 s, level 1+ and distance up to 100 m.") :
        t("复算 A / B 后查看单靶和群体有效 DPS。|重算 A / B 後查看單靶和群體有效 DPS。|Recalculate to compare effective DPS on one target and the group.");
    out.append(node("small",hint,"formationHint"));
    return;
  }
  const valid=rows.filter(v=>!v.reason);
  if (valid.length===2) {
    const a=rows[0].crowd.effectiveDps, b=rows[1].crowd.effectiveDps;
    const headline=node("div",null,"formationDelta");
    const delta=a>0 ? (b/a-1)*100 : null;
    headline.append(node("b",t("群体有效 DPS|群體有效 DPS|Group effective DPS")),
      node("span","B − A   "+(delta==null?signed(b-a):(delta>0?"+":"")+pct(delta)),b>a?"pos":b<a?"neg":""));
    out.append(headline);
  }
  const builds=node("div",null,"formationBuilds");
  const peak=Math.max(0,...valid.flatMap(v=>v.crowd.bodies.map(b=>b.effective)));
  rows.forEach((v,i)=>{
    const name=i?"B":"A", card=node("section",null,"formationBuild");
    builds.append(card);
    if (v.reason) {
      card.append(node("b",name),node("small",notice(v.reason),"formationMissing"));
      return;
    }
    const single=v.single.effectiveDps, crowd=v.crowd.effectiveDps;
    const head=node("div",null,"formationHead");
    head.append(node("b",name),node("strong",fmt(crowd,5)));
    const ratio=single>0?fmt(crowd/single,3)+"×":"—";
    const bodies=v.crowd.bodies;
    const hit=bodies.filter(body=>body.effective>0).length;
    const detail=node("small",t("单靶 |單靶 |Solo ")+fmt(single,5)+" · "+ratio);
    if (book.mechanics?.measuredU45 && Number.isFinite(v.rangeMeters)) {
      detail.append(" · "+t("范围 |範圍 |Reach ")+fmt(v.rangeMeters,2)+" m");
    }
    const order=bodies.map((b,j)=>({...b,j})).sort((a,b)=>b.y-a.y || a.x-b.x);
    const cells=node("div",null,"formationMap "+cfg.layout);
    const readout=node("small",null,"formationReadout");
    const explain=b=> (b.j===0?t("首靶|首靶|First"):"#"+(b.j+1))+" · "+fmt(b.effective/s.seconds,5)+" DPS";
    for (const body of order) {
      const percent=peak>0?Math.sqrt(body.effective/peak):0;
      const cell=button(body.j===0?"◎":body.j+1,()=>select(body.j),body.effective>0?"reached":"");
      cell.dataset.target=body.j;
      cell.title=explain(body);
      cell.setAttribute("aria-label",cell.title);
      const intensity=Math.round(14+75*percent);
      cell.style.setProperty("--coverage",intensity+"%");
      cell.classList.toggle("high",intensity>=50);
      cells.append(cell);
    }
    function select(j) {
      for (const cell of cells.children) cell.setAttribute("aria-pressed",String(Number(cell.dataset.target)===j));
      readout.textContent=explain({...bodies[j],j});
    }
    select(0);
    const reach=node("small",t("覆盖 |覆蓋 |Reached ")+hit+" / "+bodies.length+
      (fixed?"":t(" · 击杀 | · 擊殺 | · Kills ")+fmt(v.crowd.kills,3)));
    card.append(head,detail,cells,readout,reach);
  });
  out.append(builds);
  if (valid.length) {
    out.append(node("small",t("◎ 为首靶，点击靶位查看有效 DPS。两套配装共用色阶，青色越浓伤害越高。|◎ 為首靶，點靶位查看有效 DPS。共用色階，青色越濃傷害越高。|◎ marks the first target. Select a target for its effective DPS. Both maps share a scale. Stronger teal means more damage.")));
    const notes=new Set(valid.flatMap(v=>v.notes||[]));
    if (!fixed) notes.add(t("群体栏的有效 DPS 计入击杀时的过量伤害。比较清怪速度时，请同时看击杀数。|群體欄的有效 DPS 計入擊殺時的過量傷害。比較清怪速度時，請同時看擊殺數。|Effective DPS here includes overkill. Check kills as well when comparing clear speed."));
    if (valid.some(v=>v.sharedTalons)) notes.add(t("Prime 沿用同参数的 Valkyr Talons。|Prime 採用相同參數的 Valkyr Talons。|Prime uses the matching Valkyr Talons profile."));
    if ([draft.a,draft.b].some(side=>side.arcanes.some(p=>p?.[0]===book.mechanics.influence)))
      notes.add(book.mechanics.measuredU45
        ? t("近战·侵染只扩散给其他目标。同一刀命中的目标可以互传，单独一靶没有返伤。|近戰濡染只擴散給其他目標。同一刀命中的目標可以互傳，單獨一靶沒有返傷。|Melee Influence spreads to other targets only. Enemies hit together can spread to each other. A lone target receives no spread.")
        : t("近战·侵染只计入本栏的 WFSim 单靶和群体结果。|近戰濡染只計入本欄的 WFSim 單靶和群體結果。|Melee Influence applies to both WFSim runs in this panel."));
    if (notes.size) out.append(node("small",[...notes].join("  "),"formationHint"));
  }
}

// Only expose the selected weapon’s allowed traits. The host revalidates the result.
function rivenEditorFields({area,rules,factorsByCount,disposition,labels,weapon,node,t,traitUnit,commandRanges,physicalScale},roll,update) {
  const grid=node("div");
  grid.id="rivenFields";
  const hint=node("small");
  const model=t("R8 · 实验统一倾向 {value}，范围可能与实卡不同。|R8 · 實驗統一傾向 {value}，範圍可能與實卡不同。|R8 · The model uses {value} disposition for every weapon. In-game ranges may differ.");
  hint.append(node("strong",model.replace("{value}",String(disposition))),node("br"),
    t("按卡面顺序选 2 至 3 项正面词条，负面和融合各最多 1 项。|按卡面順序選 2 至 3 項正面詞條，負面和融合各最多 1 項。|Choose 2–3 bonuses in card order, up to one penalty and one fused stat."));
  if (physicalScale===6)
    hint.append(node("br"),t("冲击、穿刺和切割直接填装备后的卡面数值，已计入 6 倍。|衝擊、穿刺和切割直接填裝備後的卡面數值，已計入 6 倍。|Enter equipped Impact, Puncture and Slash values. The 6× bonus is included."));
  if (Object.values(rules).some(r=>(r[1] && r[6]) || (r[2] && r[7])))
    hint.append(node("br"),t("带 ? 的词条样本不足，仍可选。|帶 ? 的詞條樣本不足，仍可選。|Stats marked ? have limited evidence and remain selectable."));
  area.append(hint,grid);
  const rows=[];
  for (let i=0;i<4;i++) {
    const negative=i===3;
    const title=negative ? t("负面|負面|Penalty") : t("正面|正面|Bonus")+" "+(i+1);
    const previous=roll?.stats?.filter(s=>s[2]===negative)[negative?0:i];
    const line=node("div",null,"rollRow"+(negative?" loss":""));
    const fieldLabel=node("label"), sign=node("span",title);
    const code=node("select");
    code.setAttribute("aria-label",title);
    code.add(new Option(i<2?t("选择词条|選擇詞條|Choose stat"):t("可选|可選|Optional"),""));
    for (const [key,rule] of Object.entries(rules)) {
      const text=labels?.[key];
      if (text && rule[negative?2:1] && !(negative && rule[3]))
        code.add(new Option(text+(rule[3]?t(" · 融合| · 融合| · Fused"):"")+(rule[negative?7:6]?" ?":""),key));
    }
    fieldLabel.append(sign,code);
    const amount=node("input"), valueBox=node("div",null,"rollValue");
    const prefix=node("span"), suffix=node("span");
    valueBox.append(prefix,amount,suffix);
    amount.type="number";
    amount.inputMode="decimal";
    amount.step="any";
    amount.autocomplete="off";
    amount.setAttribute("aria-label",title+" · "+t("数值|數值|Value"));
    const scale=node("div",null,"rollScale"), slider=node("input"), range=node("small");
    const start=node("span"), end=node("span");
    range.append(start," ",end);
    range.id="rivenRange"+i;
    amount.setAttribute("aria-describedby",range.id);
    slider.type="range";
    slider.setAttribute("aria-label",title+" · "+t("拖动调值|拖曳調值|Adjust value"));
    slider.setAttribute("aria-describedby",range.id);
    scale.append(slider,range);
    function slide() {
      if (slider.disabled) return;
      amount.value=slider.value;
      update();
    }
    slider.oninput=slide;
    // Clicking the initial thumb or a clamped endpoint need not fire an input event.
    slider.onclick=()=>{if (!amount.value || !amount.validity.valid) slide();};
    function select(saved) {
      const unit=traitUnit(code.value);
      amount.disabled=!code.value;
      prefix.textContent=!code.value ? "" : (unit==="×" ? "×" : ((negative!==(code.value==="Z"))?"−":"+"));
      suffix.textContent=code.value && unit!=="×" ? unit : "";
      amount.placeholder="—";
      amount.value=saved ? (unit==="×" ? Number((1+(negative?-1:1)*saved[1]/100).toFixed(6)):saved[1]) : "";
    }
    if (previous) code.value=previous[0];
    select(code.value ? previous : null);
    code.onchange=()=>{select();configure();update();};
    amount.oninput=update;
    line.append(fieldLabel,scale,valueBox);
    grid.append(line);
    rows.push({code,amount,negative,slider,range,start,end});
  }
  // Changing the roll structure affects every bound. Dragging only affects values.
  function configure() {
    const selected=rows.filter(r=>r.code.value);
    const count=selected.filter(r=>!r.negative).length;
    const factors=factorsByCount[String(count)+String(selected.length-count)];
    const chosen=new Set(selected.map(r=>r.code.value));
    const fused=selected.find(r=>rules[r.code.value]?.[3]);
    for (const row of rows) {
      const {code,amount,slider,range,start,end,negative}=row;
      for (const option of code.options) {
        const key=option.value;
        const otherFusion=fused && fused.code!==code && rules[key]?.[3];
        option.disabled=!!key && key!==code.value && (chosen.has(key) || !!otherFusion);
      }
      const key=code.value, rule=rules[key];
      slider.disabled=range.hidden=!rule || !factors;
      amount.removeAttribute("aria-invalid");
      if (slider.disabled) {
        amount.removeAttribute("min");
        amount.removeAttribute("max");
        slider.removeAttribute("min");
        slider.removeAttribute("max");
        slider.removeAttribute("step");
        slider.removeAttribute("aria-valuetext");
        slider.value="";
        slider.dir="ltr";
        slider.classList.remove("unset");
        start.textContent=end.textContent="";
        continue;
      }
      const nominal=rule[0]*factors[Number(negative)], unit=traitUnit(key);
      // Round the displayed multiplier itself for faction penalties.
      const scale=unit==="×" || key==="B" ? 1 : 10;
      const endpoint=n=>{
        if (commandRanges) n=Number(n.toFixed(2));
        const shown=unit==="×" ? 100+(negative?-n:n) : n;
        const rounded=Math.floor(shown*scale+0.5+1e-8)/scale;
        return unit==="×" ? rounded/100 : rounded;
      };
      const bounds=[endpoint(nominal*0.9),endpoint(nominal*1.1)];
      const low=Math.min(...bounds), high=Math.max(...bounds);
      amount.min=slider.min=String(low);
      amount.max=slider.max=String(high);
      slider.step=unit==="×" ? "0.01" : key==="B" ? "1" : "0.1";
      const signedUnit=(negative!==(key==="Z"))?"−":"+";
      row.format=n=>unit==="×" ? "×"+n.toFixed(2)
        : signedUnit+n.toFixed(key==="B"?0:1)+unit;
      const backwards=unit!=="×" && signedUnit==="−";
      start.textContent=row.format(backwards?high:low);
      end.textContent=row.format(backwards?low:high);
      slider.dir=backwards?"rtl":"ltr";
    }
  }
  configure();
  return ()=>{
    let reason="",prompt="",fusion=0,limited=false;
    const stats=[],seen=new Set();
    if (!rows.some(r=>!r.slider.disabled))
      prompt=t("先选两项正面词条。|先選兩項正面詞條。|Choose two bonuses first.");
    for (const {code,amount,slider,range,negative,format} of rows) {
      const key=code.value, rule=rules[key];
      if (!rule || slider.disabled) continue;
      if (seen.has(key)) reason=t("词条不能重复。|詞條不能重複。|Choose distinct stats.");
      seen.add(key);
      if (rule[3]) fusion++;
      if (!rule[5]) limited=true;
      const input=amount.valueAsNumber;
      const value=traitUnit(key)==="×" ? Number(((input-1)*(negative?-100:100)).toFixed(6)) : Math.abs(input);
      const valid=input>=Number(amount.min) && input<=Number(amount.max) && input>0 && Number.isFinite(value) && value>0;
      // The range input clamps to its own bounds. Never silently change a typed value.
      if (slider.value!==amount.value) slider.value=amount.value;
      slider.classList.toggle("unset",!valid);
      slider.setAttribute("aria-valuetext",valid ? format(slider.valueAsNumber)
        : t("待填写|待填寫|Not set"));
      range.classList.toggle("badRange",!valid && !!amount.value);
      if (valid || !amount.value) {
        amount.removeAttribute("aria-invalid");
        if (!valid) prompt=t("拖动滑条或手填卡面值。|拖曳滑桿或手填卡面值。|Drag the sliders or enter the values on the card.");
      } else {
        reason ||= input<0 ? t("符号已标出，只填数值。|符號已標示，只填數值。|The sign is shown. Enter the magnitude only.")
          : t("请核对范围和正负方向。|請核對範圍和正負方向。|Check the range and sign.");
        amount.setAttribute("aria-invalid","true");
      }
      stats.push([key,value,negative]);
    }
    if (fusion>1) reason=t("同一张紫卡只能有一项融合词条。|同一張裂罅只能有一項融合詞條。|Use at most one fused stat.");
    const note=limited?t("部分词条可能不影响试算伤害。|部分詞條可能不影響試算傷害。|Some stats may not affect simulated damage."):"";
    return {reason,prompt,note,roll:{weapon,stats,polarity:""}};
  };
}

// Show only the current mode and current equipment. The two sources use the
// same moddedStats field names. No translated card text is parsed here.
function renderWeaponPanel(ctx) {
  const {$,data,book,draft,current,same,t,node,name,locale,weapon,melee,modeTitle,elementNames,localPanel}=ctx;
  const box=$("weaponPanel"), summary=$("panelSummary"), view=$("panelValues"), note=$("panelNote");
  const selector=$("panelModeChoice"), compare=$("panelCompare");
  const modes=weapon[3], mode=modes.find(m=>m[0]===draft.settings.mode);
  const other=current==="a"?"b":"a";
  const invalid=$("scene").querySelector(":invalid") || $("workspace").querySelector(":invalid");
  box.hidden=!mode || !(localPanel || data.weaponPanels);
  if (box.hidden) return;
  const refresh=()=>renderWeaponPanel(ctx);
  $("panelSide").textContent=current.toUpperCase();
  $("panelWeapon").textContent=name(weapon);
  selector.hidden=!localPanel || modes.length<2;
  $("panelMode").hidden=!selector.hidden;
  $("panelMode").textContent=modeTitle(mode);
  if (!selector.hidden) {
    selector.setAttribute("aria-label",t("射击模式|射擊模式|Fire mode"));
    if (selector.dataset.weapon!==String(draft.settings.weapon) || selector.lang!==locale()) {
      selector.lang=locale();
      selector.dataset.weapon=String(draft.settings.weapon);
      selector.replaceChildren(...modes.map(m=>new Option(modeTitle(m),String(m[0]))));
    }
    selector.value=String(mode[0]);
    selector.onchange=()=>{
      const original=$("field-mode");
      original.value=selector.value;
      original.dispatchEvent(new Event("change",{bubbles:true}));
    };
  }
  const read=key=>{
    if (invalid) return null;
    if (localPanel) return localPanel.read(key);
    if (!same(draft.settings,data.draft.settings)) return null;
    for (const k of [key,key==="a"?"b":"a"]) {
      if (data.weaponPanels[k] && same(draft[key],data.draft[k])) return data.weaponPanels[k];
    }
    return null;
  };
  const stats=read(current);
  const alt=stats && read(other);
  compare.hidden=!alt;
  compare.textContent=t("对照 |對照 |Compare with ")+other.toUpperCase();
  compare.onclick=()=>{
    compare.setAttribute("aria-pressed",String(compare.getAttribute("aria-pressed")!=="true"));
    refresh();
  };
  const ref=compare.getAttribute("aria-pressed")==="true"?alt:null;
  view.replaceChildren();
  if (!stats) {
    const msg=invalid?t("请检查输入值|請檢查輸入值|Check your inputs")
      :localPanel?.loading?t("正在读取面板…|正在讀取面板…|Loading stats…")
      :localPanel?t("当前配置暂无面板数据|目前配置暫無面板資料|Stats unavailable for this setup")
      :t("复算后更新|重算後更新|Recalculate to update");
    summary.textContent=msg;
    note.textContent=!invalid && !localPanel
      ?t("点击「复算 A / B」查看当前配装的武器属性。|點選「重算 A / B」查看目前配置的武器屬性。|Recalculate A / B to see the current weapon stats.")
      :msg;
    return;
  }
  const format=(v,n=2)=>v.toLocaleString(locale(),{maximumFractionDigits:n});
  const percent=x=>format(x*100,1)+"%";
  const total=t("总伤害|總傷害|Total damage");
  const rate=t("暴击几率|暴擊機率|Critical chance"), status=t("触发几率|觸發機率|Status chance");
  const multi=stats.multishot>1.000001;
  summary.replaceChildren(node("span",total+" "+format(stats.totalDamage,1)),
    node("span",t("暴击|暴擊|Crit")+" "+percent(stats.critChance)),
    node("span",t("触发|觸發|Status")+" "+percent(stats.statusChance)));
  const row=(parent,label,value,prev,style,unit="",digits=2)=>{
    if (!Number.isFinite(value)) return;
    const tr=node("div",null,"statRow");
    const key=node("span",label);
    const cell=node("span",null,"statNumber");
    const fmt=v=>style==="pct"?percent(v):format(v,digits)+unit;
    if (Number.isFinite(prev) && fmt(value)!==fmt(prev)) {
      const difference=value-prev;
      const plus=difference>0;
      const delta=node("small",(plus?"+":"−")+fmt(Math.abs(difference)),plus?"statMore":"statLess");
      delta.title=other.toUpperCase()+" · "+fmt(prev);
      cell.append(delta);
    }
    cell.append(node("strong",fmt(value)));
    tr.append(key,cell);
    parent.append(tr);
    return tr;
  };
  const main=node("div",null,"statList");
  const damage=node("div",null,"statDamage");
  const stat=(label,key,style,unit,digits)=>row(main,label,stats[key],ref?.[key],style,unit,digits);
  stat(rate,"critChance","pct");
  stat(t("暴击倍率|暴擊倍率|Critical multiplier"),"critMultiplier","","×");
  stat(multi && !stats.continuous?t("单弹丸触发几率|單彈丸觸發機率|Status per pellet"):status,"statusChance","pct");
  stat(melee?t("攻击速度|攻擊速度|Attack speed"):t("射速|射速|Fire rate"),"fireRate");
  if (melee) {
    stat(t("初始连击|初始連擊|Initial combo"),"initial_combo");
    stat(t("连击持续时间|連擊持續時間|Combo duration"),"combo_duration",""," s");
    if (stats.heavy_attack_efficiency || ref?.heavy_attack_efficiency)
      stat(t("重击效率|重擊效率|Heavy attack efficiency"),"heavy_attack_efficiency","pct");
  } else {
    stat(t("多重射击|多重射擊|Multishot"),"multishot");
    if (stats.magazine>0) stat(t("弹匣容量|彈匣容量|Magazine"),"magazine");
    if (stats.reloadTime>0) stat(t("装填时间|裝填時間|Reload time"),"reloadTime",""," s");
    const charge=stats.bow_draw_seconds>0?"bow_draw_seconds":"charge_seconds";
    if (stats[charge]>0) stat(t("蓄力时间|蓄力時間|Charge time"),charge,""," s");
  }
  row(damage,total,stats.totalDamage,ref?.totalDamage);
  if (multi) damage.append(node("small",format(stats.perProjectileDamage)+" × "+format(stats.multishot)
    +" "+t("多重射击|多重射擊|multishot"),"statVolley"));
  const labels={
    ...elementNames, DT_PUNCTURE:"穿刺|穿刺|Puncture",DT_SLASH:"切割|切割|Slash",
    DT_EXPLOSION:"爆炸|爆炸|Blast",DT_GAS:"毒气|毒氣|Gas",DT_VIRAL:"病毒|病毒|Viral",
    DT_CORROSIVE:"腐蚀|腐蝕|Corrosive",DT_FINISHER:"真实|真實|True",DT_SENTIENT:"Tau",
    DT_SENTIENT_IMPACT:"Tau 冲击|Tau 衝擊|Tau Impact",DT_SENTIENT_SLASH:"Tau 切割|Tau 切割|Tau Slash",
    DT_SENTIENT_PUNCTURE:"Tau 穿刺|Tau 穿刺|Tau Puncture",
  };
  const colors={DT_IMPACT:"#78acee",DT_PUNCTURE:"#dfbc71",DT_SLASH:"#ed8485",DT_FIRE:"#ff964e",
    DT_FREEZE:"#67cce8",DT_ELECTRICITY:"#a997fa",DT_POISON:"#90c97c",DT_MAGNETIC:"#708be3",
    DT_RADIATION:"#dbc957",DT_EXPLOSION:"#eb7358",DT_GAS:"#c59b73",DT_VIRAL:"#de96ca",
    DT_CORROSIVE:"#70c89c",DT_SENTIENT:"#4dbbc2"};
  const share=(s,k)=>s?.perProjectileDamage>0?(s.damageTypes[k]||0)/s.perProjectileDamage:0;
  const kinds=new Set([...Object.keys(stats.damageTypes),...Object.keys(ref?.damageTypes||{})]);
  const meter=node("div",null,"damageBar");
  meter.setAttribute("aria-hidden","true");
  damage.append(meter);
  for (const k of kinds) {
    const part=share(stats,k), old=share(ref,k);
    if (!part && !old) continue;
    const label=labels[k]?t(labels[k]):t("其他|其他|Other");
    const color=colors[k]||"var(--dim)";
    if (part) {
      const bar=node("i");
      bar.style.background=color;
      bar.style.flexGrow=part;
      meter.append(bar);
    }
    const line=row(damage,label,stats.totalDamage*part,ref?ref.totalDamage*old:null);
    const dot=node("i");
    dot.style.background=color;
    line.firstChild.prepend(dot);
    line.firstChild.append(node("small",percent(part)));
  }
  view.append(main,damage);
  const hints=[t("面板伤害未计入暴击和目标减伤。|面板傷害未計入暴擊和目標減傷。|Damage is before critical hits and target mitigation.")];
  if (book?.mechanics?.measuredU45 && stats.physicalWheel) {
    const effects={
      DT_IMPACT:"冲击 · 攻速 +40%|衝擊 · 攻速 +40%|Impact · +40% attack speed",
      DT_PUNCTURE:"穿刺 · 攻击范围 +1.5 米，群体试算生效|穿刺 · 攻擊範圍 +1.5 公尺，群體試算生效|Puncture · +1.5 m reach in Group test",
      DT_SLASH:"切割 · 触发几率 +100%|切割 · 觸發機率 +100%|Slash · +100% status chance"
    };
    if (Object.hasOwn(effects,stats.physicalWheel)) {
      hints.unshift(t("当前被动 · |目前被動 · |Active passive · ")+t(effects[stats.physicalWheel]));
      hints.push(t("终幕冲击计入被动判定，按未取整的三物理比较。|終幕衝擊計入被動判定，按未取整的三物理比較。|Uses unrounded physical components including the Impact bonus."));
    }
  }
  if (ref) hints.push(t("差值相对 {side}。|差值相對 {side}。|Changes vs. {side}.").replace("{side}",other.toUpperCase()));
  if (stats.partial || stats.skipped?.length || stats.unsupported?.length)
    hints.push(t("部分效果未计入。|部分效果未計入。|Some effects are excluded."));
  note.textContent=hints.join(" ");
}


// Snapshots belong to AstrBot. Only indexed choices and bounded numbers cross back to the host.
const $ = id => document.getElementById(id);
const bridge = window.AstrBotPluginView;
const field = name => draft.settings[name];
const clone = value => structuredClone(value);
const locale = () => ({ en: "en", tc: "zh-Hant" }[data?.lang] || "zh-CN");
const t = words => {
  const parts = words.split("|");
  return parts[data?.lang === "en" ? 2 : data?.lang === "tc" ? 1 : 0] || parts[0];
};
const fmt = (x, digits = 6) => x == null ? "—" : x.toLocaleString(locale(), { maximumSignificantDigits:digits });
const signed = x => x == null ? "—" : (x > 0 ? "+" : "") + fmt(x);
const name = row => data.lang === "en" && row[1] ? row[1] : row[0];
// Drafts contain only plain JSON. Stop at the first change and ignore object key order.
function same(a,b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i=0; i<a.length; i++) if (!same(a[i],b[i])) return false;
    return true;
  }
  if (Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(k => Object.hasOwn(b,k) && same(a[k],b[k]));
}
const node = (tag,text,cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(text, fn, cls) {
  const b = node("button",text,cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
function feedback(words, warning = false) {
  $("status").textContent = words;
  $("status").classList.toggle("warning",warning);
}
// v1 snapshots persist the host's original messages. Translate only known UI
// notices on read, leaving engine output and unrecognized text untouched.
const notices = new Map([
  "群体试算组件不可用，请核对伤害引擎包版本|群體試算元件無法使用，請核對傷害引擎包版本。|Formation worker unavailable. Check the engine package version.",
  "群体试算超时，建议减少模拟次数或靶数|群體試算逾時，請減少模擬次數或靶數。|Formation timed out. Reduce the run count or group size.",
  "WFSim 没有可核对的近战路线或连段|WFSim 沒有可核對的近戰路線或連段。|WFSim has no matching melee route or combo.",
  "当前模式无法触发主要·镀金弹头|目前模式無法觸發主要賦能的裝填增傷|Primary Plated Round cannot trigger in this mode",
  "已按相同工况复算。|已按相同條件重算。|Both builds were compared under the same conditions.",
  "初始回执或目录缺项，请重新计算。|初始結果或目錄不完整，請重新計算。|Initial result or catalog incomplete. Recalculate to continue.",
  "引擎身份已变化或无法确认，请重新发送伤害指令并复算。|引擎已更換或無法確認，請重新發送傷害指令後再重算。|Engine changed or unavailable. Send a new damage command before comparing.",
  "未完成两侧复算，请重新计算。|未完成兩組配裝的重算，請再試一次。|Comparison incomplete. Try again.",
  "引擎回执损坏，请重新计算。|引擎回覆異常，請重新計算。|Invalid engine response. Try again.",
  "引擎繁忙，请稍后再试。|引擎忙碌中，請稍後再試。|Engine busy. Try again shortly.",
  "引擎未能确认当前配装和场景，请检查选项后重试。|引擎無法確認目前的配裝與場景，請檢查選項後重試。|Check your loadout and scenario settings and try again.",
  "当前极性下容量超限|目前極性下容量超限|Over capacity with current polarities",
  "部分效果未计入估算|部分效果未納入估算|Some effects are excluded from the estimate",
  "截图未记录的槽位待确认|請確認截圖中未顯示的槽位|Check slots missing from the screenshot",
  "截图面板与已确认槽位有差异，面板待确认|截圖面板與已確認的槽位不符，請檢查面板|Check the stats panel. It differs from the confirmed slots",
  "进化选择待确认，复算固定使用本次引擎选出的路线|進化選擇待確認，重算將沿用引擎選出的路線|Check evolutions. The comparison uses the engine's selected path",
  "请先复算 A、B。|請先重算 A、B。|Compare A and B first.",
  "解释已提交，可在当前会话查看。|已送出說明請求，可在目前的對話查看。|Explanation already requested. Check this chat.",
  "对话已切换，请在当前对话重新打开配装。|對話已切換，請在目前的對話重新開啟配裝。|Chat changed. Reopen the loadout in this chat.",
  "当前会话无法提交解释，仍可查看对比。|目前的對話無法請求說明，仍可查看比較結果。|Explanations are unavailable in this chat. You can still compare builds.",
  "工作台已关闭。|工作台已關閉。|Workbench closed.",
  "解释已提交，结果将发到当前会话。|已送出說明請求，結果將傳到目前的對話。|Explanation requested. The result will appear in this chat.",
  "当前无法提交模型解释，可继续查看数值对比。|目前無法請求模型說明，仍可查看比較結果。|Could not request an explanation. You can still compare results.",
  "提交解释超时，可重试。数值对比已保留。|送出說明請求逾時，可再試一次。比較結果已保留。|Request timed out. Your comparison is saved. Try again.",
  "上次解释超时，已请求取消。数值对比仍可查看。|上次說明請求逾時，已要求取消。仍可查看比較結果。|The last explanation timed out. Cancellation requested. Your comparison is still available.",
  "已取消解释。|已取消說明。|Explanation canceled.",
  "取消未获确认，请重试。|無法確認是否已取消，請重試。|Cancellation unconfirmed. Try again.",
  "当前没有运行中的解释。|目前沒有進行中的說明請求。|No explanation in progress.",
  "配装数据无效，请重新选择。|配裝資料無效，請重新選擇。|Invalid loadout. Select it again.",
  "数值或等级超出允许范围。|數值或等級超出允許範圍。|Value or rank out of range.",
  "选项缺失或包含未开放的参数。|選項缺漏或含有不支援的參數。|Missing or unsupported options.",
  "这把武器不支持所选模式。|這把武器不支援所選模式。|Mode unavailable for this weapon.",
  "仅近战可设重击和连击。|僅近戰可設定重擊與連擊。|Heavy attacks and combos require melee.",
  "卡片与武器或槽位不兼容。|MOD 與武器或槽位不相容。|Mod incompatible with this weapon or slot.",
  "普通 MOD 需要八个槽位。|一般 MOD 需要八個槽位。|Expected eight regular mod slots.",
  "紫卡与普通 MOD 不能占用同一个槽位。|裂罅與一般 MOD 不能佔用同一欄。|The Riven and mod cannot occupy the same slot.",
  "紫卡词条或数值与当前武器不符。|裂罅詞條或數值與目前武器不符。|Check the Riven stats and values for this weapon.",
  "紫卡槽位无效。|裂罅欄位無效。|Invalid Riven slot.",
  "请为该武器选择有效的元素加成。|請為該武器選擇有效的元素加成。|Select a valid elemental bonus for this weapon.",
  "当前武器不支持额外元素加成。|目前的武器不支援額外元素加成。|This weapon has no elemental bonus.",
  "架势与武器不兼容。|架勢與武器不相容。|Stance incompatible with this weapon.",
  "赋能超过可用槽位。|賦能數量超過可用槽位。|Not enough arcane slots.",
  "当前赋能不支持手动触发。|目前的賦能不支援手動觸發。|This arcane does not support manual activation.",
  "灵化进化路线已失效。|應感進化路線已失效。|Invalid Incarnon evolution path.",
].map(text=>[text.split("|",1)[0],text]));
const notice = text => notices.has(text) ? t(notices.get(text)) : text;
const names = {
  mods:"普通 MOD|一般 MOD|Mods", exilus:"扩展槽|擴充槽|Exilus", arcanes:"武器赋能|武器賦能|Arcane",
  stance:"架势|架勢|Stance", weapon:"选择武器|選擇武器|Choose weapon", target:"选择敌人|選擇敵人|Choose enemy",
  damage:"伤害|傷害|Damage", critical:"暴击|暴擊|Critical", multishot:"多重|多重|Multishot", element:"元素|元素|Element",
  status:"触发|觸發|Status", speed:"速度|速度|Speed", handling:"操控|操控|Handling", set:"套装|套裝|Set",
  utility:"功能|功能|Utility", primary:"主要|主要|Primary", secondary:"次要|次要|Secondary", melee:"近战|近戰|Melee",
  companion:"同伴|同伴|Companion", arch_gun:"曲翼枪械|Archwing 槍械|Archgun", main:"主射|主射|Primary", alt:"次射|次射|Alt fire",
  archgun:"曲翼枪械|Archwing 槍械|Archgun", incarnon:"灵化形态|應感形態|Incarnon Form",
  // Keys are the bounded trigger identifiers in v1 snapshots, including DE's spelling Continous.
  Auto:"全自动|全自動|Auto", SemiAuto:"半自动|半自動|Semi",
  Activated:"手动引爆|手動引爆|Active", SemiAutoFireOnUp:"双发|雙發|Duplex",
  Charge:"蓄力|蓄力|Charge", Burst:"多发点射|點放|Burst", Continous:"连射|連射|Held",
  CrpSentExperimentRiflePr:"自动多发点射|自動點射|Auto Burst",
  ZarimanRifleAltFireUnloc:"灵化形态|應感形態|Incarnon Form",
  Techrot:"科腐者|科腐者|Techrot", Duviri:"双衍王境|渡域|Duviri", "Red Veil":"血色面纱|血色面紗|Red Veil",
  Grineer:"Grineer", Corpus:"Corpus", Infested:"Infested", rifle:"步枪|步槍|Rifle", shotgun:"霰弹枪|霰彈槍|Shotgun", pistol:"手枪|手槍|Pistol",
};
const title = key => Object.hasOwn(names,key) ? t(names[key]) : key || "—";
const pct = n => fmt(n,4)+"%";
let snap, data, draft, book, picker, current = "b", contextKey;
let busy = false, closed = false;
const off = [];
const weapon = () => book.weapons[field("weapon")];
const pool = () => book.pools[weapon()[4]];
const routes = () => book.evo[field("weapon")] || {};
const isMelee = () => weapon()[2] === "melee";
const talons = () => book.mechanics?.talons?.includes(field("weapon"));
const groupActive = () => !!(book.mechanics?.formation && field("formation")?.layout && field("formation").layout !== "off");
const isLizzie = () => book.mechanics?.lizzie===field("weapon") && Number.isInteger(field("weapon"));
const isBurston = () => book.mechanics?.burston?.includes(field("weapon"));
const terminalDefaults = {burstonBlastOffset:0, burstonRadialEvolution:false};
const backbeatDefaults = {lizzieRank:3,lizzieFuel:275,lizzieRefillBeats:0,lizzieOnBeat:false};
const sigils = [
  "主射 · 火焰|主射 · 火焰|Heat beam", "病毒音波|病毒音波|Viral wave",
  "磁力音波|磁力音波|Magnetic wave", "冰冻音波|冰凍音波|Cold wave",
  "腐蚀音波|腐蝕音波|Corrosive wave",
];
const castNotice = () => field("mode") === 0 ? book.casts?.[field("weapon")] : null;
const enemyName = () => field("target") < 0 ? t("指令自定义目标|指令自訂目標|Original target") : name(book.targets[field("target")]);
function modeTitle([i, kind, trigger]) {
  if (isLizzie() && sigils[i]) return t(sigils[i]);
  if (book.mechanics?.tap.includes(field("weapon")) && (i===0 || i===1))
    return i===0 ? t("满蓄力|完整蓄力|Fully charged") : t("快射|點放|Quick shot");
  const label = kind === "main" && isMelee() ? title("melee") : title(kind);
  const dup = weapon()[3].some(m => m[0] !== i && m[1] === kind && m[2] === trigger);
  const detail = Object.hasOwn(names,trigger) ? title(trigger) : "";
  return [label,detail!==label && detail,dup && "#"+(i+1)].filter(Boolean).join(" · ");
}

function dirty() {
  return !same(draft, data.draft) || !!$("editor").querySelector(":invalid");
}
function controls() {
  const ready = !busy && !closed && !picker;
  if ($("workspace").querySelector(":invalid")) $("copySide").disabled=true;
  $("editor").disabled = busy || closed;
  const invalid = !!$("editor").querySelector(":invalid");
  for (const el of document.querySelectorAll(".pick")) el.disabled=invalid;
  $("tryRiven").disabled=invalid;
  for (const tab of ["a","b"]) $(tab).disabled = invalid;
  $("changeWeapon").disabled = !ready || invalid;
  $("changeEnemy").disabled = !ready || invalid;
  $("run").disabled = !ready || invalid || !!castNotice()?.blocked;
  $("explain").disabled = !ready || dirty() || !data.comparison || data.explained || !!data.cancellable;
  $("cancel").hidden = !data.cancellable;
  $("cancel").disabled = !ready;
}
// Optional offline adapter is installed by the standalone preview. In WebChat
// the host supplies the two verified receipts, never a client-side request.
let localPanel = null;
function updateWeaponPanel() {
  renderWeaponPanel({$,data,book,draft,current,same,t,node,name,locale,modeTitle,elementNames,
    weapon:weapon(),melee:isMelee(),localPanel});
}
function renderMetrics() {
  updateWeaponPanel();
  const edited = dirty();
  renderFormation({draft,data,book,$,t,fmt,node,signed,pct,button,notice},edited,groupActive(),talons());
  const stat = data.comparison?.metrics;
  const aFresh = same(draft.settings,data.draft.settings) && same(draft.a,data.draft.a) && !$("scene").querySelector(":invalid") && !(current==="a" && $("workspace").querySelector(":invalid"));
  const metric = stat?.windowDps;
  const relative = !edited ? metric?.relative : null;
  const delta = relative == null ? "—" : (relative>0 ? "+" : "") + pct(relative*100);
  const labels = [
    ["A",aFresh ? fmt(data.initial?.windowDps) : "—"],
    ["B",!edited ? fmt(metric?.b) : "—"],
    [t("变化|變化|Change"),delta,relative > 0 ? "pos" : relative < 0 ? "neg" : ""],
  ];
  $("comparison").replaceChildren(...labels.map(([label,val,cls]) => {
    const cell = node("div",null,"stat");
    cell.append(node("small",label),node("strong",val,cls));
    return cell;
  }));
  const state = $("resultState");
  state.className = edited ? "pending" : "";
  state.textContent = edited ? t("已编辑 · 待复算|已編輯 · 待重算|Edited · recalculate") :
    stat ? t("同场景比较|同場景比較|Compared") : t("A 为初始结果|A 為初始結果|A · initial");
  const row = cells => {
    const r = node("div",null,"metric");
    r.append(...cells.map(v => node("span",v)));
    return r;
  };
  const lines = [row([t("指标|指標|Metric"),"A","B","B − A"])];
  const metrics = [["windowDps","DPS"],["totalWindowDamage",t("总伤害|總傷害|Total")],
    ["perShot",t("理论单发|理論單發|Per shot")]];
  const poolRules=$("poolRules");
  const showPools=book.mechanics?.damagePools===true && data.initial?.layerPerHit!=null && data.initial?.perHit!=null;
  poolRules.hidden=!showPools;
  if (showPools) {
    metrics.push(["layerPerHit",t("命中 · 取整前|命中 · 取整前|Hit · pre-round")],
                 ["perHit",t("命中 · 预计扣点|命中 · 預計扣點|Hit · expected")]);
    poolRules.replaceChildren(node("strong","OpenWF · U45  "),
      t("护甲按伤害类型分别减伤。每次命中对生命、护盾和超宏分别取整，再按概率求平均，结果仍可有小数。|護甲依傷害類型分別減傷。每次命中對生命、護盾與超量防護分別取整，再依機率取平均，結果仍可能有小數。|Armor acts on each damage type. Each hit rounds health, shield and Overguard loss separately. Probability averages can still be fractional."),
      node("br"),t("同次施加的毒素或切割按类型合计基伤，每组只加 1 点再乘系数。连续光束和部分随机触发使用期望值。|同次施加的毒素或切割依類型合計基傷，每組只加 1 點再乘係數。連續光束與部分隨機觸發使用期望值。|Toxin and Slash each get one starting unit per application group. Beams and some random procs use expected values."));
  }
  if (book.mechanics?.contactDefense && data.initial?.helmetAbsorbed != null) {
    metrics.push(["helmetAbsorbed",t("头盔吸收|頭盔吸收|Helmet absorbed")]);
  }
  for (const [key,label] of metrics) {
    const m = edited ? null : stat?.[key];
    lines.push(row([label,aFresh ? fmt(data.initial?.[key]) : "—",fmt(m?.b),signed(m?.delta)]));
  }
  $("numbers").replaceChildren(...lines);
  renderDetails({draft,book,data,$,t,fmt,node,same,name,isLizzie,field},aFresh,edited);
  const d = data.defense;
  $("defense").replaceChildren(...(d && aFresh ?
    [[t("生命|生命|Health"),d.health],[t("护甲|護甲|Armor"),d.armour],[t("护盾|護盾|Shields"),d.shield],
     [t("超宏防护|超量防護|Overguard"),d.overguard]].map(([k,v])=>node("span",k+" "+fmt(v))) : []));
  const warn = [...(data.pending||[]).map(notice), ...(aFresh ? data.warningsA||[] : []).map(x=>"A · "+notice(x)),
    ...(!edited ? data.comparison?.warningsB||[] : []).map(x=>"B · "+notice(x))];
  if (data.unverifiedEngine)
    warn.unshift(t("当前引擎版本尚未核对，部分试算选项已隐藏。|目前引擎版本尚未核對，部分試算選項已隱藏。|Some options are hidden because this engine version has not been verified."));
  $("warnings").textContent = warn.join(" / ");
  controls();
}
const entryKinds = {
  adversary:"对手|對手|Adversary", challenge:"挑战|挑戰|Challenge",
  mission:"任务单位|任務單位|Mission unit", story:"剧情单位|劇情單位|Quest unit",
  base:"基础模板|基礎範本|Template", placeholder:"占位|佔位|Placeholder",
  unknown:"名称待核|名稱待核|Unverified",
};
const entryKind = entry => t(entryKinds[entry.kind]);
const families = {coda:"终幕者|勾瘩體|Coda", hound:"猎犬|獵犬|Hounds",
  story:"剧情|劇情|Quest", mission:"场景|場景|Scene"};
const familyOrder = Object.keys(families);
const availableMods = ids => ids.filter(id => !book.guide?.items?.[id]?.advanced);
function renderEntryNotice() {
  const target = book.guide?.targets?.[field("target")];
  const selected = [book.guide?.weapons?.[field("weapon")], target,
    ...[draft.a,draft.b].flatMap(side=>side.mods.map(pair=>pair && book.guide?.items?.[pair[0]]))];
  const internal = selected.filter(entry=>entry?.advanced);
  const box = $("entryNotice");
  box.hidden = !internal.length;
  if (internal.length) {
    box.textContent = t("已选高级条目，仅供试算|已選進階項目，僅供試算|Advanced entries selected for simulation")+
      " · "+[...new Set(internal.map(entryKind))].join(" / ");
  }
}
function renderHeader() {
  renderEntryNotice();
  const cast = castNotice();
  $("castNotice").hidden = !cast;
  $("castNotice").textContent = cast?.text || "";
  $("version").textContent = t("配装试算|配裝試算|LOADOUT");
  $("weapon").textContent = name(weapon());
  $("summary").textContent = [enemyName(),"Lv."+field("level"),field("steel")?t("钢铁之路|鋼韌之道|Steel Path"):t("普通|一般|Normal"),
    t("爆头|爆頭|Headshot")+" "+pct(field("headshot")),field("seconds")+" s"].join(" · ");
  $("modeHint").textContent = modeTitle(weapon()[3].find(m=>m[0]===field("mode")));
  $("enemy").textContent = enemyName();
  const entry = book.guide?.targets?.[field("target")];
  if (entry) $("enemy").append(entryBadge(entry));
  if (entry?.kind==="story") $("summary").prepend(entryBadge(entry));
}
function changed(note="") {
  feedback(note);
  updateFuel();
  updateTransition();
  renderHeader();
  renderMetrics();
}
function dropdown(options, value, onChange) {
  const s = node("select");
  for (const [key,label] of options) s.add(new Option(label,String(key)));
  s.value = String(value);
  s.onchange = () => onChange(s.value);
  return s;
}
const cycleNames = {
  fixed: "仅灵化形态|僅應感形態|Incarnon only",
  normal: "循环 · 按所设爆头率|循環 · 依設定爆頭率|Cycle · configured aim",
  assisted: "循环 · 辅助攒条（旧规则）|循環 · 輔助充能（舊規則）|Cycle · assisted charge (legacy)",
  aimed: "循环 · 充能时瞄头|循環 · 充能時瞄頭|Cycle · aim at head while charging",
};
function updateTransition() {
  const panel=$("transitions"), opts=book.mechanics, s=draft.settings;
  const eligible=opts?.cycles.includes(s.weapon) &&
    weapon()[3].some(([i,kind])=>i===s.mode && kind==="incarnon");
  panel.hidden=!eligible || !s.cycle;
  if (panel.hidden) {
    if (s.cycle) { s.cycle="fixed"; s.plated="reload"; }
    return;
  }
  const equipped=Number.isInteger(opts.plated) &&
    [draft.a,draft.b].some(side=>side.arcanes.some(pair=>pair?.[0]===opts.plated));
  const canChoose=equipped && s.cycle!=="fixed";
  if (!canChoose) s.plated="reload";
  $("field-cycle").value=s.cycle;
  $("field-plated").value=s.plated;
  $("field-plated").parentElement.hidden=!canChoose;
  const note=$("transitionNote");
  const message = s.cycle==="fixed"
    ? t("从满充能开始。补能不触发换弹效果。|從滿充能開始。補能不觸發裝填效果。|Starts fully charged. Refills do not trigger reload effects.")
    : t("从普通形态开始，充满后切换。直接命中或击杀充能的模式仍按原条件计算。|從普通形態開始，充滿後切換。直接命中或擊殺充能的模式仍依原條件計算。|Starts in base form. Direct-hit and kill requirements still apply.");
  note.replaceChildren(node("b",t("两套共用 · |兩組共用 · |Both builds · ")),message);
  if (s.cycle==="assisted")
    note.append(" "+t("单靶仅辅助攒条，伤害和赋能按所设爆头率结算。群体充能时瞄头。|單靶僅輔助充能，傷害與賦能依設定爆頭率結算。群體充能時瞄頭。|Single target grants charge credit while damage and arcanes use the configured aim. Groups aim at the head while charging."));
  if (s.cycle==="aimed")
    note.append(" "+t("普通形态充能时瞄头，伤害及赋能随实际命中部位计算。灵化后恢复所设爆头率。|普通形態充能時瞄頭，傷害及賦能依實際命中部位計算。應感後恢復設定爆頭率。|Aim at the head in base form. Hits determine damage and arcanes. After transforming, use the configured headshot chance."));
  if (s.cycle==="normal" && s.headshot===0)
    note.append(" "+t("爆头率为 0%，依赖爆头充能的武器不会切换。|爆頭率為 0%，依賴爆頭充能的武器不會切換。|At 0% headshots, forms that require headshots will not activate."));
  if (canChoose) note.append(" "+t("切入时的装填效果尚待实测。|切入時的裝填效果仍待實測。|The reload effect on entry is unverified."));
}
function updateFuel() {
  if ($("backbeat").hidden) return;
  const s=draft.settings, fuel=s.lizzieFuel, wave=s.mode!==0;
  $("fuelCount").textContent=fmt(fuel)+" / 275";
  $("fuelBar").replaceChildren(...Array.from({length:5},(_,i)=>{
    const part=node("span"), fill=node("i");
    fill.style.width=Math.min(100,Math.max(0,(fuel-i*55)*100/55))+"%";
    part.append(fill);
    return part;
  }));
  for(const b of $("fuelChanges").querySelectorAll("[data-fuel]"))
    b.setAttribute("aria-pressed",String(Number(b.dataset.fuel)===fuel));
  const cost=wave?2:1;
  const count=Math.floor(fuel/cost);
  const step=s.lizzieRefillBeats;
  const note=t("初始可打 |初始可打 |Initial shots · ")+count+
    t(" 次，每次消耗 | 次，每次消耗 | at ")+cost+t(" 点。| 點。| fuel each. ")+
    (step ? t("每 |每 |Every ")+step+t(" 拍补 55 点，按 78 BPM 估算，忽略施法耗时。| 拍補 55 點，按 78 BPM 估算，忽略施法耗時。| beats, add 55 fuel at 78 BPM. Cast time excluded.")
          : t("补充间隔为 0 时，燃料不足就停火。|補充間隔為 0 時，燃料不足就停火。|A zero interval stops fire when fuel runs out."));
  const effect=wave
    ? s.lizzieOnBeat ? t("按每拍一次估算，冲击与原元素各强制触发 3 次。|按每拍一次估算，衝擊與原元素各強制觸發 3 次。|Assumes one wave per beat with three guaranteed procs each of Impact and the original element.")
                     : t("冲击与原元素各强制触发 1 次。|衝擊與原元素各強制觸發 1 次。|One guaranteed proc each of Impact and the original element.")
    : t("主射按近距离命中单个目标计算。|主射按近距離命中單個目標計算。|Assumes a single target within beam range.");
  $("fuelNote").textContent=note+" "+effect;
}
function formationFields() {
  const box=$("formation"), cfg=field("formation");
  box.hidden=!(book.mechanics?.formation && cfg);
  if (box.hidden) return;
  const choose=$("formationLayout");
  const modes=[
    ["off","关闭|關閉|Off"],
    ["row","横排 · 5 靶|橫排 · 5 靶|Row · 5"],
    ["column","纵列 · 5 靶|縱列 · 5 靶|Column · 5"],
    ["grid","方阵 · 3 × 3|方陣 · 3 × 3|Grid · 3 × 3"],
    ["square","方阵 · 5 × 5|方陣 · 5 × 5|Grid · 5 × 5"],
  ];
  choose.setAttribute("aria-label",t("群体阵形|群體陣形|Group formation"));
  choose.replaceChildren(...modes.map(([k,v])=>new Option(t(v),k)));
  choose.value=cfg.layout;
  choose.onchange=()=>{
    if (choose.value==="off" && [draft.a,draft.b].some(side=>side.arcanes.some(p=>p?.[0]===book.mechanics.influence))) {
      choose.value=cfg.layout;
      feedback(t("请先卸下近战·侵染，再关闭群体试算。|請先卸下近戰濡染，再關閉群體試算。|Unequip Melee Influence before switching off Group test."),true);
      return;
    }
    cfg.layout=choose.value;
    formationFields();
    changed();
  };
  const opts=$("formationControls");
  opts.replaceChildren();
  $("formationBody").hidden=!groupActive();
  if (!groupActive()) return;
  function option(title,key,values,numeric=false) {
    const label=node("label",t(title));
    const select=dropdown(values,cfg[key],v=>{cfg[key]=numeric?Number(v):v; changed();});
    select.id="formation-"+key;
    label.append(select);
    opts.append(label);
  }
  option("靶标|靶標|Target","target",[
    ["training",t("训练靶|訓練靶|Training dummy")],
    ...(book.mechanics?.contactDefense ? [
      ["crewman",t("船员|船員|Crewman")],
      ["corrupted_crewman",t("堕落船员|墮落船員|Corrupted Crewman")],
    ] : []),
    ["corrupted_heavy_gunner",t("堕落重型机枪手|墮落重型機槍手|Corrupted Heavy Gunner")],
  ]);
  const spacing=[1,1.5,2,3,4,5,6,8,10,12,15,20];
  if (!spacing.includes(cfg.spacing)) spacing.push(cfg.spacing);
  option("中心间距|中心間距|Spacing","spacing",spacing.map(n=>[n,fmt(n)+" m"]),true);
  option("每组模拟次数|每組模擬次數|Runs per setup","runs",[8,16,32,64].map(n=>[n,n]),true);
  $("formationRules").textContent=t(
    "WFSim f8f0bf5c 分别模拟 1 靶和所选阵形，使用相同配装、瞄准比例、距离和固定种子。瞄准前排中间靶，逐靶结算减伤与异常。以有效伤害除以窗口秒数，包含所有靶。覆盖数按平均有效伤害大于零的靶位统计。赋能按事件触发。上方单体窗口的手动层数、削甲、额外增益与自定义防御独立生效。|WFSim f8f0bf5c 分別模擬單靶和所選陣形，使用相同配置、瞄準比例、距離和固定種子。瞄準前排中央靶，逐靶計算減傷和異常。覆蓋數計入有平均有效傷害的靶位。上方單體的手動層數、削甲、額外增益與自訂防禦獨立生效。|WFSim f8f0bf5c runs one target and the formation with the same build, aim, distance and seed. Aim starts at front center. Each target handles its own mitigation and status. Effective DPS includes all targets. Coverage counts positions with positive mean damage. Arcanes use live triggers. Manual stacks, armor strip, external buffs and custom defenses above are separate."
  ).replaceAll("f8f0bf5c",book.mechanics?.updatedFormation?"b9cef412":"f8f0bf5c");
}

function renderFields() {
  const s = draft.settings;
  formationFields();
  const root = $("baseFields"), more = $("advancedFields");
  [root,more,$("toggles"),$("extraToggles")].forEach(el=>el.replaceChildren());
  function add(parent,label,key,input) {
    input.id = "field-"+key;
    const box = node("label",t(label));
    box.append(input);
    parent.append(box);
  }
  function number(parent,label,key,min,max,step=1,optional=false) {
    const input = node("input");
    input.type="number"; input.min=min; input.max=max; input.step=step; input.required=!optional;
    input.value=s[key]??"";
    if (optional) input.placeholder=t("默认|預設|Auto");
    input.oninput=()=>{
      if (!input.validity.valid) {
        renderMetrics();
        $("resultState").textContent=t("请检查数值范围|請檢查數值範圍|Check values");
        feedback(t(label)+" · "+min+" – "+max,true);
        return;
      }
      s[key]=input.value==="" ? null : input.valueAsNumber;
      changed();
    };
    add(parent,label,key,input);
  }
  function toggle(parent,key,label,refresh=false) {
    const btn=button(t(label),()=>{
      s[key]=!s[key];
      btn.setAttribute("aria-pressed",String(s[key]));
      if (refresh) renderFields();
      changed();
    });
    btn.id="field-"+key;
    btn.setAttribute("aria-pressed",String(s[key]));
    parent.append(btn);
  }
  add(root,"射击模式|射擊模式|Fire mode","mode", dropdown(weapon()[3].map(m=>[m[0],modeTitle(m)]),s.mode,v=>{
    s.mode=Number(v);
    if (isBurston()) {
      if (s.mode!==1) Object.assign(s,terminalDefaults);
      renderFields();
    }
    if (isLizzie()) {
      if (!s.mode) s.lizzieOnBeat=false;
      renderFields();
    }
    changed();
  }));
  const terminal=$("terminalFields");
  terminal.replaceChildren();
  $("terminal").hidden=!(isBurston() && s.mode===1 && "burstonBlastOffset" in s);
  if (!$("terminal").hidden) {
    number(terminal,"爆点偏移 (m)|爆點偏移 (m)|Blast offset (m)","burstonBlastOffset",0,20,0.01);
    add(terminal,"致命苦痛 · 4-3|致命苦難 · 4-3|Fatal Affliction · IV-3","burstonRadialEvolution",dropdown([
      ["direct",t("仅直击|僅直擊|Direct only")],
      ["both",t("直击与爆炸 · 待验证|直擊與爆炸 · 待驗證|Both · unverified")],
    ],s.burstonRadialEvolution?"both":"direct",v=>{s.burstonRadialEvolution=v==="both";changed()}));
  }
  const fuel=$("fuelSettings"), presets=$("fuelChanges");
  fuel.replaceChildren();
  presets.replaceChildren();
  $("backbeat").hidden=!isLizzie();
  if (isLizzie()) {
    add(fuel,"技能等级|技能等級|Ability rank","lizzieRank",dropdown(
      [0,8,15,25].map((n,k)=>[k,"R"+k+" · +"+n+"%"]),s.lizzieRank,v=>{s.lizzieRank=Number(v);changed()}));
    number(fuel,"初始燃料|初始燃料|Starting fuel","lizzieFuel",s.mode===0?1:2,275);
    number(fuel,"补充间隔（拍）|補充間隔（拍）|Refill every (beats)","lizzieRefillBeats",0,128);
    for (const value of [55,110,165,220,275]) {
      const b=button(fmt(value),()=>{
        s.lizzieFuel=value;
        $("field-lizzieFuel").value=String(value);
        changed();
      });
      b.dataset.fuel=value;
      b.setAttribute("aria-label",t("初始燃料 |初始燃料 |Starting fuel ")+value);
      presets.append(b);
    }
    if (s.mode!==0) {
      add(fuel,"音波节奏|音波節奏|Wave timing","lizzieOnBeat",dropdown([
        ["free",t("连续施放|連續施放|Full rate")],
        ["beat",t("反拍 · 每拍一次|反拍 · 每拍一次|On each Backbeat")],
      ],s.lizzieOnBeat?"beat":"free",v=>{s.lizzieOnBeat=v==="beat";changed()}));
    }
    updateFuel();
  }
  const transitions=$("transitionFields");
  transitions.replaceChildren();
  if (book.mechanics && s.cycle) {
    add(transitions,"形态循环|形態循環|Form cycle","cycle",dropdown(
      Object.entries(cycleNames).filter(([id])=>id!=="aimed" || book.mechanics.chargeAim).map(([id,label])=>[id,t(label)]),s.cycle,v=>{s.cycle=v;changed()}));
    add(transitions,"装填增伤 · 切入灵化|裝填增傷 · 切入應感|Plated Round on entry","plated",dropdown([
      ["reload",t(book.mechanics?.contactDefense
        ? "按补入量重算 · 野猪 Prime 实测|依補入量重算 · 野豬 Prime 實測|Refill · Boar Prime tested"
        : "按补入量重算 · Wiki|依補入量重算 · Wiki|Refill · Wiki")],
      ["clear",t("清除增幅 · WFSim 对照|清除增幅 · WFSim 對照|Clear · WFSim comparison")],
    ],s.plated,v=>{s.plated=v;changed()}));
  }
  updateTransition();
  number(root,"等级|等級|Level","level",0,9999);
  number(root,"爆头率 %|爆頭率 %|Headshots %","headshot",0,100,"any");
  number(root,"窗口 (s)|視窗 (s)|Window (s)","seconds",0.1,600,"any");
  toggle($("toggles"),"steel","钢铁之路|鋼韌之道|Steel Path");
  toggle($("toggles"),"eximus","卓越者|卓越者|Eximus");
  toggle($("toggles"),"guard","启用超宏防护|啟用超量防護|Overguard");
  toggle($("toggles"),isMelee()?"heavy":"aim",isMelee()?"重击|重擊|Heavy attack":"瞄准|瞄準|Aiming",!!talons());
  if (talons() && !s.heavy) {
    const choices=[
      ["auto","自动 · 地面|自動 · 地面|Auto · ground"],
      ["CC_GROUND","中立|中立|Neutral"],["CC_GROUND_BRANCH_A","前进|前進|Forward"],
      ["CC_GROUND_BRANCH_B","前进格挡|前進格擋|Block + forward"],
      ["CC_GROUND_BRANCH_C","格挡|格擋|Block"],
      ["CC_AIR","空中 · 仅单体|空中 · 僅單體|Aerial · solo"],
      ["CC_SLIDING","滑行|滑行|Slide"],
    ];
    add(root,"Hysteria","talonsCombo",dropdown(choices.map(([k,v])=>[k,t(v)]),s.talonsCombo,v=>{
      s.talonsCombo=v; changed();
    }));
  }
  if (isLizzie() && s.mode!==0) {
    const aim=$("field-aim");
    aim.textContent=t("音波需瞄准|音波需瞄準|Waves require aiming");
    aim.setAttribute("aria-pressed","true");
    aim.disabled=true;
  }
  const stats=$("frameFields"), flags=$("frameFlags");
  stats.replaceChildren();
  flags.replaceChildren();
  $("frameState").hidden=!("energyPool" in s);
  if (!$("frameState").hidden) {
    number(stats,"战甲护甲|戰甲護甲|Warframe armor","frameArmor",0,100000,"any",true);
    number(stats,"当前护盾|目前護盾|Current shields","frameShield",0,100000,"any",true);
    number(stats,"最大能量|最大能量|Max energy","energyPool",0,100000,"any",true);
    number(stats,"冲刺速度 ×|衝刺速度 ×|Sprint speed ×","sprintMultiplier",0,100,"any",true);
    toggle(flags,"overshields","过载护盾|超載護盾|Overshields");
    toggle(flags,"channeling","引导技能生效|引導技能生效|Channeling ability");
  }
  number(more,"削甲 %|削甲 %|Armor strip %","strip",0,100,"any");
  number(more,"元素削甲 %|元素削甲 %|Elemental strip %","elementStrip",0,100,"any");
  number(more,"磁力层数|磁力層數|Magnetic stacks","magnetic",0,10);
  number(more,"距离 (m)|距離 (m)|Distance (m)","distance",0,10000,"any",true);
  number(more,"最近敌人 (m)|最近敵人 (m)|Nearest (m)","nearest",0,10000,"any",true);
  if (isMelee()) number(more,"连击阶级|連擊階級|Combo tier","combo",0,11);
  if (s.empowered) number(more,"队伍人数|隊伍人數|Players","players",1,4);
  add(more,"触发策略|觸發策略|Trigger policy","trigger",dropdown([
    ["default",t("引擎默认|引擎預設|Default")],["emergent",t("按实战累积|按實戰累積|Build up")],["assumed_max",t("假定叠满|假設疊滿|Max stacks")],
  ],s.trigger,v=>{s.trigger=v;changed()}));
  toggle($("extraToggles"),"empowered","强化|強化|Empowered",true);
  toggle($("extraToggles"),"deep","深层科研|深層科研|Archimedea");
  toggle($("extraToggles"),"stealth","隐身|隱身|Cloaked");
  if (!isMelee()) toggle($("extraToggles"),"spread","模拟散布|模擬散布|Model spread");
}

const rival = () => current === "a" ? "b" : "a";
const slotValue = (side, kind, index) => kind === "mods" || kind === "arcanes" ? side[kind][index] ?? null : side[kind];
function slotTitle(kind, index) {
  if (kind === "mods") return "MOD " + String(index+1).padStart(2,"0");
  return title(kind) + (kind === "arcanes" && weapon()[5] > 1 ? " " + (index+1) : "");
}
const arcLabels = {
  "层数":"层数|層數|Stacks", "超过 1000 的护甲":"超过 1000 的护甲|超過 1000 的護甲|Armor above 1,000",
  "最大能量":"最大能量|最大能量|Max energy", "冰冻层数":"冰冻层数|冰凍層數|Cold stacks",
  "消耗的连击倍率":"消耗的连击倍率|消耗的連擊倍率|Combo spent", "每 200 护盾":"每 200 护盾|每 200 護盾|Shield / 200",
  "施放技能次数":"施放技能次数|施放技能次數|Ability casts",
};
function arcaneInputs(pair,index,box) {
  const state = data.arcaneControls?.[pair[0]];
  if (!state) return;
  const wrap = node("div",null,"manual");
  const side = draft[current], other = draft[rival()];
  const cap = state.byRank?.[pair[1]] ?? state.max;
  const inputs = [];
  function manual(label, key, limit, scale, step) {
    const outer = node("label",t(label));
    const el = node("input");
    el.dataset.state=key;
    el.type="number";el.min="0";el.max=limit;el.step=step;
    el.placeholder=t("自动|自動|Auto")+" · 0–"+limit;
    el.value=pair[key]==null?"":Number((pair[key]*scale).toFixed(8));
    const change=()=>{
      if (!el.validity.valid) {
        renderMetrics();
        feedback(t(label)+" · 0 – "+limit,true);
        return;
      }
      const numbers=inputs.map(([input,factor])=>input.value==="" ? null : input.valueAsNumber/factor);
      if (inputs.some(([input])=>!input.validity.valid)) return;
      pair.splice(2);
      if (numbers.some(n=>n!==null)) pair.push(...numbers);
      box.classList.toggle("changed",!same(pair,other.arcanes[index]??null));
      box.querySelector("small").textContent=slotTitle("arcanes",index)+(box.classList.contains("changed")?" · Δ":"");
      $("copySide").disabled=same(side,other);
      changed();
    };
    inputs.push([el,scale]);
    el.oninput=change;
    outer.append(el);
    wrap.append(outer);
  }
  manual(arcLabels[state.label]||arcLabels["层数"],2,cap,1,1);
  manual("覆盖率 %|覆蓋率 %|Uptime %",3,100,100,"any");
  const toggle = button(t("满层|滿層|Max"),()=>{
    inputs[0][0].value=cap;
    inputs[1][0].value=100;
    inputs[0][0].oninput();
  });
  const clear = button(t("自动|自動|Auto"),()=>{
    for (const [el] of inputs) el.value="";
    inputs[0][0].oninput();
  });
  const buttons=node("div",null,"chips");
  buttons.append(toggle,clear);
  wrap.append(buttons);
  if (state.note) wrap.append(node("span",state.note,"trail"));
  if ("energyPool" in draft.settings) {
    wrap.append(node("span",t("只填覆盖率时，按当前等级的满层效果折算。|只填覆蓋率時，依目前等級的滿層效果折算。|Uptime alone uses max stacks at the selected rank."),"trail"));
  }
  $("arcStates").append(wrap);
}
function renderEvolutions(side,other) {
  const root = $("evo");
  root.replaceChildren();
  const notes = data.evolutionEffects?.[field("weapon")];
  for (const [key,[,choices]] of Object.entries(routes())) {
    const box = node("div",null,"evolution");
    const label = node("label");
    const caption = node("span");
    const descriptions = node("div",null,"effects");
    descriptions.id = "explain-"+key;
    descriptions.setAttribute("aria-live","polite");
    function explain() {
      const delta = side.evo[key]!==other.evo[key];
      box.classList.toggle("different",delta);
      caption.textContent = t("进化|進化|Evolution")+" "+key.replace("tier","")+(delta?" · Δ":"");
      const selected = choices.find(row=>row[0]===side.evo[key]);
      const lines = notes?.[side.evo[key]] || [];
      descriptions.replaceChildren();
      if (!lines.length) {
        const fallback = !data.evolutionEffects ? t("复算后加载效果|重算後載入效果|Compare to load effects") :
          t("引擎暂未提供效果说明|引擎暫未提供效果說明|No description available");
        descriptions.append(node("p",fallback,"trail"));
      }
      for (const [text,calculation,modeled] of lines) {
        const effect = node("div",null,"effect");
        effect.append(node("p",text));
        const note = calculation && calculation!=="已计入" ? calculation :
          modeled===false ? t("未计入试算|未計入試算|Not modeled") : "";
        if (note) effect.append(node("span",note,"trail"+(modeled===false?" limited":"")));
        descriptions.append(effect);
      }
      if (!selected?.[2] && !lines.some(line=>line[2]===false)) {
        descriptions.append(node("span",t("部分效果未计入|部分效果未計入|Partially modeled"),"trail limited"));
      }
    }
    const menu = dropdown(choices.map(([id,text,complete])=>[id,text+(complete?"":" · "+t("部分|部分|Partial"))]),side.evo[key],
      value=>{side.evo[key]=value; explain(); $("copySide").disabled=same(side,other); changed()});
    menu.dataset.tier = key;
    menu.setAttribute("aria-describedby",descriptions.id);
    label.append(caption,menu);
    box.append(label,descriptions);
    root.append(box);
    explain();
  }
}
const elementNames = {
  DT_FIRE:"火焰|火焰|Heat", DT_FREEZE:"冰冻|冰凍|Cold", DT_ELECTRICITY:"电击|電擊|Electricity",
  DT_POISON:"毒素|毒素|Toxin", DT_IMPACT:"冲击|衝擊|Impact", DT_MAGNETIC:"磁力|磁力|Magnetic",
  DT_RADIATION:"辐射|輻射|Radiation",
};
const bonusOptions = () => data.bonusElements?.[field("weapon")] || [];
function renderBonus(side, other) {
  const block = $("bonus");
  block.replaceChildren();
  const allowed = bonusOptions();
  if (!side.bonus || !allowed.length) return;
  const header = node("div",null,"line");
  const title = node("h2"), opposite=node("small");
  const [otherElement,otherValue] = other.bonus;
  opposite.textContent = rival().toUpperCase()+" · "+t(elementNames[otherElement])+" "+pct(otherValue);
  header.append(title,opposite);
  function highlight() {
    const diff = !same(side.bonus,other.bonus);
    title.textContent = t("元素加成|元素加成|Progenitor bonus")+(diff?" · Δ":"");
    block.classList.toggle("different",diff);
    $("copySide").disabled = same(side,other);
  }
  const pick = dropdown(allowed.map(k=>[k,t(elementNames[k])]),side.bonus[0],v=>{
    side.bonus[0]=v;
    highlight();
    changed();
  });
  pick.id="element";
  pick.setAttribute("aria-label",t("加成属性|加成屬性|Bonus element"));
  const range=node("input"), percent=node("input");
  range.type="range"; range.id="bonusRange"; range.step=".1";
  percent.type="number"; percent.id="bonusPercent"; percent.step="any"; percent.required=true;
  for (const el of [range,percent]) {
    el.min=25;
    el.max=60;
    el.value=side.bonus[1];
    el.setAttribute("aria-label",t("加成比例 25–60%|加成比例 25–60%|Bonus 25–60%"));
    el.oninput=()=>{
      if (!el.validity.valid) {
        renderMetrics();
        feedback(t("元素加成范围为 25%–60%|元素加成範圍為 25%–60%|Bonus must be 25–60%"),true);
        return;
      }
      side.bonus[1]=el.valueAsNumber;
      (el===range?percent:range).value=el.value;
      highlight();
      changed();
    };
  }
  const group=node("div",null,"bonusInputs");
  const max=button("60%",()=>{
    percent.value=60;
    percent.oninput();
  });
  group.append(pick,range,percent,node("b","%"),max);
  block.append(header,group);
  highlight();
}
function renderTickRule() {
  for (const [key,available,block,toggle,label] of [
    ["measuredTicks",book.mechanics?.tickOption,$("tickRules"),$("toggleTicks"),"M58"],
    ["radialClock",book.mechanics?.radialOption,$("radialRules"),$("toggleRadial"),t("共享计时|共享計時|Shared clock")],
  ]) {
    block.hidden=!available || typeof draft[current][key]!=="boolean";
    if (block.hidden) continue;
    const enabled=draft[current][key];
    toggle.setAttribute("aria-pressed",String(enabled));
    toggle.textContent=current.toUpperCase()+" · "+(enabled?label:t("默认|預設|Default"))+
      (enabled!==draft[rival()][key]?" · Δ":"");
    toggle.onclick=()=>{
      draft[current][key]=!enabled;
      renderTickRule();
      $("copySide").disabled=same(draft[current],draft[rival()]);
      changed();
    };
  }
}
const rivenName=()=>t("紫卡|裂罅 MOD|Riven");
function rivenType() {
  const rules=book.rivenRules, index=field("weapon");
  const type=rules?.types?.[rules.byWeapon[index]];
  const pool=rules?.pools?.[rules.poolByWeapon?.[index]];
  if (!type || !pool) return null;
  const allowed={};
  for (const [code,rule] of Object.entries(type)) {
    const positive=rule[1] && pool.positive.includes(code);
    const negative=rule[2] && pool.negative.includes(code);
    if (!positive && !negative) continue;
    allowed[code]=[rule[0]*(pool.multipliers?.[code]??1),positive,negative,...rule.slice(3),
      pool.positiveUnknown?.includes(code),pool.negativeUnknown?.includes(code)];
  }
  return allowed;
}
function originalRiven() {
  const card=data.original?.riven;
  return field("weapon")===data.reset?.settings?.weapon &&
    Number.isInteger(card?.slot) && card.slot>=0 && card.slot<8 ? card : null;
}
function activeRiven(side) {
  if (Object.hasOwn(side,"riven")) return side.riven;
  const source=originalRiven();
  return source ? {slot:source.slot,roll:null,replaced:null} : null;
}
function asCard(roll) {
  return roll ? {rank:8,stats:roll.stats.map(([code,value,negative])=>({code,value,negative}))} : originalRiven();
}
function traitUnit(code) {
  if (["C","G","I","FO","FT","FS"].includes(code)) return "×";
  if (code==="N") return "s";
  if (code==="T" || code==="P") return "m";
  if (code==="PA") return "°";
  return code==="B" ? "" : "%";
}
function rivenStat(stat) {
  const label=data.rivenLabels?.[stat?.code] || (stat?.code==="3" && data.rivenDurationLabel);
  if (!label || !Number.isFinite(stat.value)) return "";
  const unit=traitUnit(stat.code);
  const amount=(!!stat.negative !== (stat.code==="Z") ? -1:1)*Math.abs(stat.value);
  return label+" "+(unit==="×" ? "×"+fmt(1+amount/100) : signed(amount)+unit);
}
function rivenLines(card) {
  const stats=card?.stats||[];
  const lines=stats.map(rivenStat).filter(Boolean);
  if (lines.length<stats.length)
    lines.push(t("仅显示已核对词条|只顯示已核對詞條|Verified stats only"));
  return lines;
}
function replacementName(pair) {
  return pair ? name(book.items[pair[0]])+" · R"+pair[1] : t("空槽|空欄|Empty slot");
}
function restoreRiven() {
  const side=draft[current], previous=activeRiven(side);
  if (!previous) return;
  if (previous.replaced && conflict("mods",previous.slot,previous.replaced[0])) return;
  side.mods[previous.slot]=previous.replaced;
  side.riven=null;
  if (picker) closePicker(true);
  else renderLoadout();
  changed();
  $("tryRiven").focus({preventScroll:true});
}
function renderRivenSummary(side) {
  const equipped=activeRiven(side), summary=$("rivenSummary");
  const open=$("tryRiven");
  open.hidden=!(equipped || originalRiven() || rivenType());
  open.textContent=equipped ? t("调整紫卡|調整裂罅|Edit Riven") : t("试装紫卡|試裝裂罅|Try Riven");
  open.onclick=()=>openRiven(undefined,open);
  summary.replaceChildren();
  summary.hidden=!equipped;
  if (!equipped) return;
  const previous=equipped.replaced;
  const label=current.toUpperCase()+" · "+slotTitle("mods",equipped.slot)+" · "+rivenName();
  const conflictAt=previous && conflict("mods",equipped.slot,previous[0]);
  const detail=previous ? t(" 替换了 | 取代了 | replaced ")+replacementName(previous) : "";
  const undo=button(previous ? t("换回|換回|Restore") : t("卸下|卸下|Remove"),restoreRiven,"subtle");
  undo.id="undoRiven";
  undo.disabled=!!conflictAt;
  summary.append(node("span",label+detail+(conflictAt?" · "+conflictAt:"")),undo);
}
function openRiven(index,origin) {
  if (picker || closed || busy) return;
  const side=draft[current], mounted=activeRiven(side);
  const source=originalRiven(), rules=rivenType();
  const example=rules && data.exampleRoll?.weapon===field("weapon") ? data.exampleRoll : null;
  let saved=mounted?.roll;
  if (!source && !rules) return;
  const free=side.mods.indexOf(null);
  const slot=index ?? mounted?.slot ?? (free>=0?free:7);
  picker={kind:"riven",index:slot,origin};
  $("workspace").hidden=true;
  $("rivenEditor").hidden=false;
  $("rivenTitle").textContent=current.toUpperCase()+" · "+name(weapon())+" · "+rivenName();
  const select=$("rivenTarget"), submit=$("rivenApply"), undo=$("rivenRemove");
  const tabs=$("rivenSources"), area=$("rivenInput"), message=$("rivenMessage");
  select.replaceChildren(...side.mods.map((pair,i)=>
    new Option(slotTitle("mods",i)+" · "+(i===mounted?.slot?rivenName():replacementName(pair)),i)));
  select.value=String(slot);
  undo.hidden=!mounted;
  undo.textContent=mounted?.replaced?t("换回原卡|換回原卡|Restore mod"):t("卸下紫卡|卸下裂罅|Unequip Riven");
  undo.disabled=!!(mounted?.replaced && conflict("mods",mounted.slot,mounted.replaced[0]));
  undo.onclick=restoreRiven;
  let read, previousTarget=-1;
  function evaluate() {
    const target=Number(select.value);
    const sameSlot=mounted?.slot===target;
    if (target!==previousTarget) {
      previousTarget=target;
      const outgoing=sameSlot ? mounted.replaced : side.mods[target];
      const detail=$("rivenOutgoing");
      detail.hidden=!outgoing;
      detail.replaceChildren();
      if (outgoing) {
        const label=sameSlot?t("已换下|已換下|Replaced"):t("将换下|將換下|Replacing");
        detail.append(node("strong",label+" · "+replacementName(outgoing)),
          cardEffect(outgoing[0],cardLines(...outgoing),false,outgoing[1]));
      }
      submit.textContent=(sameSlot?t("更新|更新|Update"):t("装入|裝入|Equip in"))+" "+current.toUpperCase()+" · "+slotTitle("mods",target);
    }
    const result=read();
    if (mounted?.replaced && !sameSlot && undo.disabled)
      result.reason=t("原槽有同系列冲突，先清空紫卡槽再换。|原欄有同系列衝突，請先清空裂罅欄。|Clear the Riven slot first. The replaced mod conflicts with another mod.");
    const text=result.reason||result.prompt||result.note||"";
    if (message.textContent!==text) message.textContent=text;
    message.classList.toggle("warning",!!result.reason);
    submit.disabled=!!(result.reason||result.prompt);
    return result;
  }
  const sources=[];
  if (source) sources.push(["original",t("原配紫卡|原配裂罅|Original Riven")]);
  if (example) sources.push(["example",t("示例 #55|範例 #55|Sample #55")]);
  if (rules) sources.push(["manual",t("录入词条 · R8|輸入詞條 · R8|Enter stats · R8")]);
  let typed;
  function draw(mode) {
    for (const b of tabs.children) b.setAttribute("aria-pressed",String(b.dataset.source===mode));
    area.replaceChildren();
    if (mode==="manual") {
      if (typed) {
        area.append(...typed.nodes);
        read=typed.read;
      } else {
        read=rivenEditorFields({
          area,rules,factorsByCount:book.rivenRules.factors,disposition:book.rivenRules.disposition,
          labels:data.rivenLabels,commandRanges:book.rivenRules.commandRanges,
          physicalScale:book.rivenRules.pools[book.rivenRules.poolByWeapon[field("weapon")]]?.multipliers?.["8"],
          weapon:field("weapon"),node,t,traitUnit,
        },saved,evaluate);
        const tools=node("div",null,"chips");
        function fill(roll) {
          typed=null;
          saved=roll;
          draw("manual");
        }
        if (example) tools.append(button(t("带入示例 #55|帶入範例 #55|Use sample #55"),()=>fill(example)));
        tools.append(button(t("清空词条|清空詞條|Clear stats"),()=>fill(null)));
        tools.append(node("small",t("极性匹配 · 消耗 9|極性匹配 · 消耗 9|Matched polarity · 9 drain"),"rollDrain"));
        area.append(tools);
        typed={read,nodes:[...area.children]};
      }
    } else {
      const roll=mode==="example" ? example:null;
      const card=asCard(roll);
      const panel=node("div"), traits=node("div",null,"rivenStats");
      panel.id="rivenIncoming";
      const label=mode==="example" ? t("WFSim #55 示例|WFSim #55 範例|WFSim #55 sample") : rivenName();
      panel.append(node("strong",label+(card.rank!=null?" · R"+card.rank:"")),traits);
      traits.append(effectText(rivenLines(card)));
      area.append(panel);
      read=()=>({roll});
    }
    evaluate();
  }
  tabs.replaceChildren();
  for (const [mode,title] of sources) {
    const b=button(title,()=>draw(mode));
    b.dataset.source=mode;
    tabs.append(b);
  }
  tabs.hidden=sources.length<2;
  draw(mounted?.roll && !same(mounted.roll,example) ? "manual" : sources[0][0]);
  select.onchange=evaluate;
  submit.onclick=()=>{
    if (busy || closed || picker?.kind!=="riven") return;
    const {roll,reason,prompt}=evaluate();
    if (reason || prompt) return;
    const target=Number(select.value);
    if (mounted) side.mods[mounted.slot]=mounted.replaced;
    side.riven={slot:target,replaced:side.mods[target],roll};
    side.mods[target]=null;
    closePicker(true);
    changed();
    document.querySelector(".rivenCard .pick")?.focus();
  };
  controls();
  $("rivenBack").focus({preventScroll:true});
  $("rivenEditor").scrollIntoView({block:"nearest"});
}
// Disclosure state stays in this view. It never dirties the A/B comparison or enters a request.
let expandEffects = false;
const effectExceptions = new Set();
const effectToggles = [];
function rankedText(id, rank) {
  const lines=book.research?.[id]?.effects || book.modEffects?.[id];
  if (!lines) return [];
  const physical=book.equippedPhysical?.[field("weapon")]?.[id];
  return lines.map((line,i)=>line.map(part=>{
    if (typeof part==="string") return part;
    const pair=physical?.[i];
    if (pair && Number(part[0])===pair[0] && Number(part[rank])===pair[0]*(rank+1))
      return String(Number((pair[1]*(rank+1)).toFixed(4)));
    return part[rank];
  }).join("")).filter(Boolean);
}
function cardLines(id, rank) {
  const lines=rankedText(id,rank);
  if (lines.length) return lines;
  // Older snapshots carry some *max-rank* search hints, and also model-specific notes.
  const hint=book.hints?.[id];
  return hint?.startsWith(t("满级 · |滿級 · |Max rank · "))
    ? [hint.replace(/^[^·]+· /,t("满级参考 · |滿級參考 · |Max rank only · "))] : [];
}
function effectText(lines, inline=false) {
  const content=document.createDocumentFragment();
  const lineNode=()=>node(inline?"span":"p",null,"effectLine");
  let condition="";
  for (const line of lines) {
    if (!condition && /[:：]$/.test(line)) {
      condition=line;
      continue;
    }
    const p=lineNode();
    if (condition) {
      p.append(node("span",condition+" ","triggerLabel"));
      condition="";
    }
    // Wrap short bonuses (e.g. +40% 直接伤害) and their time/stack clauses as units.
    const parts=/^([^:：]{1,36}[:：])\s*(.+)$/.exec(line);
    if (parts) p.append(node("span",parts[1]+" ","triggerLabel"));
    for (const phrase of (parts?.[2] || line).split(/(?<=[，。；])|(?=[+\-−]\d)/)) {
      const together=phrase.length<=16 && /[，。；]$|^[+\-−]\d/.test(phrase);
      const part=together ? node("span",null,"shortClause") : p;
      for (const token of phrase.split(/([+\-−]?\d+(?:,\d{3})*(?:\.\d+)?(?:[%％]|[x×sm]\b)?)/g)) {
        if (/^[+\-−]?\d/.test(token))
          part.append(node("span",token,"amount"+(/^[−-]/.test(token)?" loss":"")));
        else part.append(token);
      }
      if (part!==p) p.append(part);
    }
    content.append(p);
  }
  if (condition) {
    const p=lineNode();
    p.textContent=condition;
    content.append(p);
  }
  return content;
}
function researchNote(id,rank) {
  const record=book.research?.[id];
  if (!record) return "";
  return Array.isArray(record.note) ? record.note[rank] : record.note;
}
function cardEffect(id, lines, inline=false, rank=0) {
  const content=effectText(lines,inline);
  const note=researchNote(id,rank);
  if (note) {
    const detail=node("span",null,"modelNote");
    detail.append(node("strong",book.research[id].source,"evidenceSource")," ",note);
    content.append(detail);
    return content;
  }
  const hint=book.hints?.[id] || "";
  // Keep model-specific limits apart from the rank description. Chipflip's
  // existing search hint quotes R5, which would be misleading at R0–R4.
  const model=id===book.mechanics?.chipflip
    ? book.mechanics.measuredU45
      ? t("U45 · 各部位分别达标，再跨部位、跨靶、跨枪累计。|U45 · 各部位分別達標，再跨部位、跨靶、跨槍累計。|U45 · Separate part thresholds feed one counter across parts, targets and shots.")
      : book.mechanics.twoStage
      ? t("WFSim · 弱点、非弱点分开累计，计数可跨枪。|WFSim · 弱點、非弱點分開累計，計數可跨槍。|WFSim · Weak and other hits accumulate separately across shots.")
      : t("45.0.4 试算 · 按同次射击的期望直击数分别判定。|45.0.4 試算 · 依同一次射擊的預期直擊數分別判定。|45.0.4 model · Each threshold uses expected direct hits per shot.")
    : /^(试算|試算|Model) · /.test(hint) ? hint : "";
  if (model) content.append(node("span",model,"modelNote"));
  return content;
}
function updateEffectView() {
  const toggle=$("allEffects");
  toggle.hidden=!effectToggles.length;
  let count=0;
  for (const {key,box,button,detail} of effectToggles) {
    const open=expandEffects!==effectExceptions.has(key);
    if (open) count++;
    button.setAttribute("aria-expanded",String(open));
    detail.hidden=!open;
    box.classList.toggle("showEffect",open);
  }
  const all=count>0 && count===effectToggles.length;
  toggle.textContent=all ? t("收起效果|收合效果|Hide effects") : t("展开效果|展開效果|Show effects");
  toggle.setAttribute("aria-expanded",String(all));
  $("effectNote").hidden=!count;
  $("mods").classList.toggle("reading",expandEffects && count>0);
}
function attachEffect(box, slot, label, id, lines, rank=0) {
  if (!lines.length) return;
  const key=[current,field("weapon"),slot,id].join("/");
  const detail=node("div",null,"modEffect");
  detail.id="effect-"+slot;
  detail.append(cardEffect(id,lines,false,rank));
  const toggle=button("",()=>{
    if (!effectExceptions.delete(key)) effectExceptions.add(key);
    updateEffectView();
  },"effectToggle");
  toggle.title=label+" · "+t("卡面效果|卡面效果|Card effects");
  toggle.setAttribute("aria-label",toggle.title);
  toggle.setAttribute("aria-controls",detail.id);
  box.classList.add("hasEffect");
  box.append(toggle,detail);
  effectToggles.push({key,box,button:toggle,detail});
  return detail;
}
function rivenSlot(selection,other) {
  const card=asCard(selection.roll),idx=selection.slot;
  const differs=idx!==other?.slot || !same(selection.roll,other.roll);
  const box=node("div",null,"slot rivenCard"+(differs?" changed":""));
  const content=button(null,()=>openPicker("mods",idx,content),"pick");
  content.dataset.kind="mods";
  content.dataset.slot=idx;
  const rank=Number.isInteger(card?.rank) ? " · R"+card.rank : "";
  content.append(node("small",slotTitle("mods",idx)+(differs?" · Δ":"")),
    node("span",rivenName()+rank));
  const duration=card?.stats?.find(s=>s?.code==="3");
  if (duration && rivenStat(duration)) content.append(node("span",rivenStat(duration),"trail"));
  box.append(content);
  attachEffect(box,"riven-"+idx,rivenName(),"riven",rivenLines(card));
  return box;
}
function renderLoadout() {
  effectToggles.length=0;
  const side = draft[current], other = draft[rival()];
  for (const letter of ["a","b"]) $(letter).setAttribute("aria-pressed",String(current===letter));
  $("copySide").textContent = t("复制|複製|Copy")+" "+rival().toUpperCase()+" → "+current.toUpperCase();
  $("copySide").disabled = same(side,other);
  renderBonus(side,other);
  const passive=book.passiveEffects?.[field("weapon")];
  const innate=$("innateCard");
  innate.hidden=!passive;
  innate.replaceChildren();
  if (passive) {
    innate.append(node("strong",passive[0]),
      node("small",t("武器固有 · 不占槽位|武器固有 · 不佔欄位|Innate · No slot used")),
      effectText([passive[1]]));
  }
  renderTickRule();
  const equipped=activeRiven(side), otherCard=activeRiven(other);
  renderRivenSummary(side);
  $("capacity").textContent = (side.mods.filter(Boolean).length + Number(!!equipped)) + " / 8";
  const total = kind => pool()[kind].length;
  $("specialHint").textContent = ["exilus","arcanes","stance"].filter(total).map(k=>title(k)+" "+total(k)).join(" · ");
  $("special").previousElementSibling.hidden = !$("specialHint").textContent;
  $("mods").replaceChildren();
  $("special").replaceChildren();
  $("arcStates").replaceChildren();
  function slot(kind, index = 0) {
    const pair = slotValue(side,kind,index);
    const chosen = kind === "stance" ? pair : pair?.[0];
    const row = book.items[chosen];
    const differs = !same(pair,slotValue(other,kind,index)) || (kind==="mods" && otherCard?.slot===index);
    const box = node("div",null,"slot" + (differs?" changed":"") + (row?"":" empty"));
    const b = button(null,()=>openPicker(kind,index,b),"pick");
    b.dataset.kind = kind;
    b.dataset.slot = index;
    const label = slotTitle(kind,index);
    b.append(node("small",label+(differs?" · Δ":"")),node("span",row ? name(row) : t("＋ 选卡|＋ 選卡|＋ Select")));
    if (kind === "mods" && book.guide?.items?.[chosen]?.advanced)
      b.append(entryBadge(book.guide.items[chosen]));
    box.append(b);
    let detail;
    if (row && kind !== "stance") {
      const ranks = Array.from({length:row[2]+1},(_,i)=>[i,"R"+i]);
      const chooser = dropdown(ranks,pair[1],v=>{
        pair[1] = Number(v);
        if (detail) detail.replaceChildren(cardEffect(chosen,cardLines(chosen,pair[1]),false,pair[1]));
        const limit = kind==="arcanes" && data.arcaneControls?.[pair[0]]?.byRank?.[pair[1]];
        if (limit) {
          if (pair[2] != null && pair[2]>limit) {
            pair[2]=limit;
            feedback(t("层数已调至当前等级上限|層數已調至目前等級上限|Stacks capped for this rank")+" · "+limit);
          }
          renderLoadout();
          changed();
          return;
        }
        box.classList.toggle("changed",!same(pair,slotValue(other,kind,index)));
        b.firstElementChild.textContent = label+(box.classList.contains("changed")?" · Δ":"");
        $("copySide").disabled = same(side,other);
        changed();
      });
      chooser.setAttribute("aria-label",label+" "+t("等级|等級|Rank"));
      box.append(chooser);
      if (kind==="arcanes") arcaneInputs(pair,index,box);
    }
    if (row) {
      const lines=cardLines(chosen,kind==="stance" ? 0 : pair[1]);
      detail=attachEffect(box,kind+"-"+index,name(row),chosen,lines,kind==="stance" ? 0 : pair[1]);
    }
    $(kind === "mods" ? "mods" : "special").append(box);
  }
  side.mods.forEach((_,i)=>{
    if (i===equipped?.slot) $("mods").append(rivenSlot(equipped,otherCard));
    else slot("mods",i);
  });
  if (total("exilus")) slot("exilus");
  if (total("stance")) slot("stance");
  if (talons()) {
    const fixed=node("div",null,"talonsSlot");
    fixed.append(node("small",t("固定架势 · 容量 +10|固定架勢 · 容量 +10|Fixed stance · +10 capacity")),
      node("b","Hysteria"),node("small",t("在模式与场景中选择连段|在模式與場景中選擇連段|Select a combo in Mode and scenario")));
    $("special").append(fixed);
    $("special").previousElementSibling.hidden=false;
  }
  if (total("arcanes")) for (let i=0;i<weapon()[5];i++) slot("arcanes",i);
  updateEffectView();
  renderEvolutions(side,other);
  $("advice").textContent = availableMods(pool().mods).length + t(" 张适配 MOD · 同系列互斥 · Δ 为两套差异| 張相容 MOD · 同系列互斥 · Δ 為兩套差異| compatible mods · One per family · Δ marks changes");
}

function conflict(kind,index,id) {
  if (kind==="arcanes" && id===book.mechanics?.influence && !groupActive())
    return t("请先开启群体试算|請先開啟群體試算|Enable Group test first");
  if (kind === "stance") return "";
  const side = draft[current];
  const pairs = kind === "arcanes" ? side.arcanes.map((p,i)=>["arcanes",i,p]) :
    [...side.mods.map((p,i)=>["mods",i,p]),["exilus",0,side.exilus]];
  for (const [key,i,pair] of pairs) {
    if (!pair || (key===kind && i===index)) continue;
    if (book.items[pair[0]][3] === book.items[id][3]) {
      return slotTitle(key,i) + (pair[0]===id ? t(" 已用| 已用| in use") : t(" 互斥| 互斥| conflict"));
    }
  }
  return "";
}
function changeWeapon(id) {
  if (id === field("weapon")) return "";
  effectExceptions.clear();
  let count = 0;
  for (const side of [draft.a,draft.b]) {
    const selected=activeRiven(side);
    if (selected) {
      const previous=selected.replaced;
      const conflict=previous && [...side.mods,side.exilus].some(p=>p && book.items[p[0]][3]===book.items[previous[0]][3]);
      if (!conflict) side.mods[selected.slot]=previous;
      count++;
    }
    if (selected || Object.hasOwn(side,"riven")) side.riven=null;
  }
  const s = draft.settings;
  s.weapon = id;
  if ("talonsCombo" in s) s.talonsCombo="auto";
  if (isBurston()) Object.assign(s,terminalDefaults);
  else for (const key of Object.keys(terminalDefaults)) delete s[key];
  if (isLizzie()) Object.assign(s,backbeatDefaults);
  else for (const key of Object.keys(backbeatDefaults)) delete s[key];
  s.mode = weapon()[3][0][0];
  if (isMelee()) { s.aim = false; s.spread = false; }
  else { s.combo = 0; s.heavy = false; }
  function retain(value,kind) {
    if (value == null || pool()[kind].includes(kind==="stance" ? value : value[0])) return value;
    count++;
    return null;
  }
  for (const side of [draft.a,draft.b]) {
    const elements=bonusOptions();
    if (data.bonusElements) side.bonus=elements.length ? [elements.includes("DT_FIRE") ? "DT_FIRE" : elements[0],60] : null;
    side.mods = side.mods.map(p=>retain(p,"mods"));
    if (rivenType() || originalRiven()) side.riven=null;
    else delete side.riven;
    side.exilus = retain(side.exilus,"exilus");
    side.stance = retain(side.stance,"stance");
    const arcs = side.arcanes.map(p=>retain(p,"arcanes")).filter(Boolean);
    count += Math.max(0,arcs.length-weapon()[5]);
    side.arcanes = arcs.slice(0,weapon()[5]);
    side.evo = Object.fromEntries(Object.entries(routes()).map(([k,[preferred,choices]])=>[k, preferred || choices[0][0]]));
  }
  return count ? t("已保留适配项，卸下不兼容项共 |已保留相容項，卸下不相容項共 |Kept compatible items. Unequipped across both builds · ")+count : "";
}
function choose(id) {
  if (!picker || busy || closed) return;
  const {kind,index,selected} = picker;
  if (id !== null && picker.readOnly.has(id)) return;
  const side = draft[current];
  let note = "";
  if (kind==="weapon") note = changeWeapon(id);
  else if (kind==="target") draft.settings.target = id;
  else if (id !== selected || (kind==="mods" && activeRiven(side)?.slot===index)) {
    if (id !== null && conflict(kind,index,id)) return;
    const pair = id===null ? null : [id,book.items[id][2]];
    if (kind==="arcanes") side.arcanes.splice(index,1,...(pair?[pair]:[]));
    else if (kind==="mods") {
      if (activeRiven(side)?.slot===index) side.riven=null;
      side.mods[index] = pair;
    }
    else if (kind==="stance") side.stance = id;
    else side.exilus = pair;
  }
  closePicker(true);
  changed(note);
}
function normalize(term) {
  return term.normalize("NFKC").toLowerCase().replace(/\btau(?=damage\b|[^a-z]|$)/g,"桃源")
    .replace(/[\s·\-._'’()]/g,"").replace(/重型机枪手/g,"重机枪手").replace(/桃源(?:damage|伤害)/g,"桃源傷害")
    .replace(/criticalchance|暴擊機率/g,"暴击几率").replace(/criticaldamage|暴擊傷害/g,"暴击伤害")
    .replace(/statuschance|觸發機率/g,"触发几率");
}
function entryBadge(entry) {
  return node("span",entryKind(entry),"entryBadge "+entry.kind);
}
function setScope(scope) {
  const p = picker;
  p.scope = scope;
  p.category = "";
  p.items = p.scopes[scope];
  for (const btn of $("catalogScopes").children)
    btn.setAttribute("aria-pressed", String(btn.dataset.scope===scope));
  $("guideInfo").hidden = scope==="default";
  $("guideHelp").textContent = scope==="advanced"
    ? t("内部记录，名称和实装情况待核。|內部記錄，名稱與實裝情況待核。|Internal entries. Names and availability are unconfirmed.")
    : t("按场景命名，仅用于区分目标。|按情境命名，僅用於區分目標。|Descriptive labels identify the encounter.");
  const special = scope==="special";
  const tags = special ? familyOrder.filter(f=>p.items.some(x=>x.entry.family===f)) :
    [...new Set(p.items.map(x=>x.tag).filter(Boolean))];
  const filters = $("filters");
  filters.classList.toggle("families",special);
  filters.replaceChildren();
  if (scope!=="advanced" && tags.length>1) for (const key of ["",...tags]) {
    const label = special && key ? t(families[key]) : title(key);
    const opt = button(key ? label : t("全部|全部|All"),()=>{
      p.category = key;
      for (const el of filters.children) el.setAttribute("aria-pressed",String(el===opt));
      listChoices();
    });
    opt.setAttribute("aria-pressed",String(!key));
    filters.append(opt);
  }
  filters.scrollLeft = 0;
  updateFilterEdges();
  listChoices();
}
function updateFilterEdges() {
  const bar=$("filters");
  bar.classList.toggle("more-left",bar.scrollLeft>1);
  bar.classList.toggle("more-right",bar.scrollWidth-bar.clientWidth-bar.scrollLeft>1);
}
$("filters").addEventListener("scroll",updateFilterEdges,{passive:true});
new ResizeObserver(updateFilterEdges).observe($("filters"));
function renderScopes(items) {
  const normal = items.filter(x=>!x.entry?.advanced);
  const scopes = {
    default:normal,
    // Group variants only in the special view. IDs are always the engine's indices.
    special:normal.filter(x=>x.entry).sort((a,b)=>
      familyOrder.indexOf(a.entry.family)-familyOrder.indexOf(b.entry.family) ||
      name(a.row).localeCompare(name(b.row),locale())),
    advanced:items.filter(x=>x.entry?.advanced),
  };
  picker.scopes = scopes;
  const tabs = $("catalogScopes");
  tabs.setAttribute("aria-label", t("目录范围|目錄範圍|Catalog scope"));
  tabs.replaceChildren();
  tabs.hidden = !(scopes.special.length || scopes.advanced.length);
  if (!tabs.hidden) {
    for (const [scope,label] of [
      ["default","常规目录|一般目錄|Standard"],
      ["special","特殊目标|特殊目標|Special"],
      ["advanced","高级|進階|Advanced"],
    ]) {
      if (scope!=="default" && !scopes[scope].length) continue;
      const btn=button(t(label),()=>setScope(scope));
      btn.dataset.scope=scope;
      if (scope!=="default") btn.append(node("span",scopes[scope].length));
      tabs.append(btn);
    }
  }
  $("showIds").checked=false;
  // Open on the current selection, even if the command already used an internal record.
  const selected = items.find(x=>x.id===picker.selected);
  setScope(selected?.entry?.advanced || (!normal.length && scopes.advanced.length) ? "advanced" : "default");
}
function listChoices() {
  const {kind,selected,index,items,category} = picker;
  // Keep fixed stat phrases together. Critical Damage plus Status Chance
  // must not count as Critical Chance.
  const field = $("pickerField").value || "all";
  const input = $("search").value.trim().normalize("NFKC");
  const keys = field==="name" ? [normalize(input)].filter(Boolean) : input
    .replace(/\b(?:tau\s*(?:伤害|傷害|damage\b)|critical\s+(?:damage|chance)\b|status\s+chance\b|ability\s+(?:strength|range|duration|efficiency)\b)/gi,normalize)
    .split(/\s+/).map(normalize).filter(Boolean);
  // A regular enemy ID can be the entire suffix of a challenge ID. A complete ID
  // selects the exact record, while the member name still finds both encounters.
  const exactId = input && field!=="effect" ? normalize(input) : "";
  const exact = exactId && items.find(x=>x.entry && normalize(x.entry.id)===exactId);
  const matches = x=>exact ? x===exact : keys.every(k=>x.words[field].some(word=>word.includes(k)));
  const categoryOf = x=>picker.scope==="special" ? x.entry.family : x.tag;
  const results = items.filter(x=>(!category || categoryOf(x)===category) && matches(x));
  // Keep variants discoverable, but place an exact mod title before a longer one.
  if (exactId && ["mods","exilus","stance","arcanes"].includes(kind))
    results.sort((a,b)=>Number(b.words.name.includes(exactId))-Number(a.words.name.includes(exactId)));
  const hiddenHits = keys.length && picker.scope==="default"
    ? picker.scopes.advanced.filter(matches).length : 0;
  $("advancedHits").hidden = !hiddenHits;
  if (hiddenHits) $("advancedHits").textContent =
    t("查看高级条目中的匹配项|查看進階項目中的相符結果|View matches in Advanced")+" · "+hiddenHits+" →";
  const list = $("choices");
  list.classList.toggle("many",results.length>5);
  list.replaceChildren();
  $("count").textContent = t("可检索|可搜尋|Results")+" · "+results.length+" / "+items.length;
  list.scrollTop = 0;
  if (!results.length) {
    if (!hiddenHits) list.append(node("p",t("没有匹配项，试试英文名或其他分类。|找不到相符項目，可試英文名或其他分類。|Try another name or category."),"muted"));
    return;
  }
  let start = 0;
  function more() {
    const block = document.createDocumentFragment();
    for (const {id,row,tag,entry,rank,lines} of results.slice(start,start+60)) {
      let reason = "", hint;
      if (kind==="weapon") hint = title(tag)+" · "+row[3].length+t(" 模式| 模式| modes");
      else if (kind==="target") hint = title(tag)+" · Lv."+row[3]+"+";
      else {
        reason = picker.readOnly.has(id)
          ? t("仅供查阅 · 不适配|僅供查閱 · 不相容|Reference only · Incompatible")
          : conflict(kind,index,id);
        hint = title(tag)+(kind!=="stance" ? " · R"+rank : "");
      }
      const choice = button(null,()=>choose(id));
      choice.dataset.id = id;
      choice.setAttribute("aria-current",String(selected===id));
      choice.disabled = !!reason;
      const caption = node("span",(id===selected ? "✓ " : "")+name(row));
      const meta = node("small",reason ? reason+(rank!=null?" · R"+rank:"") : hint);
      if (entry) {
        choice.classList.add("reviewed");
        meta.prepend(entryBadge(entry));
      }
      choice.append(caption,meta);
      if (entry && picker.scope!=="default" && $("showIds").checked)
        choice.append(node("code",entry.id,"entryId"));
      if (kind !== "weapon" && kind !== "target") {
        if (lines.length) {
          const detail=node("span",null,"trail choiceEffect");
          detail.append(cardEffect(id,lines,true,rank ?? 0));
          choice.append(detail);
        } else {
          const detail=book.hints?.[id] || row[5];
          if (detail && detail!==row[0] && detail!==row[1])
            choice.append(node("span",detail,"trail"));
        }
      }
      block.append(choice);
    }
    start+=60;
    if (start<results.length) {
      const next = button(t("显示更多|顯示更多|Show more")+" · "+(results.length-start),()=>{
        const sibling = next.previousElementSibling;
        next.remove();
        more();
        sibling.nextElementSibling?.focus({preventScroll:true});
      });
      next.dataset.more = "true";
      block.append(next);
    }
    list.append(block);
  }
  more();
}
function openPicker(kind,index,origin) {
  if (closed || busy || picker) return;
  const global = kind==="weapon" || kind==="target";
  const group = global ? kind+"s" : "items";
  const rows = book[group], guide = book.guide?.[group];
  // The original pools are immutable. Show incompatible reference entries only in
  // the ordinary mod picker's Advanced tab, without making them equippable.
  const ids = global ? rows.map((_,i)=>i) : pool()[kind];
  const readOnly = new Set();
  if (kind==="mods" && guide) for (const [key,entry] of Object.entries(guide)) {
    const id=Number(key);
    if (entry.advanced && rows[id] && !ids.includes(id)) readOnly.add(id);
  }
  const active = global ? field(kind) : slotValue(draft[current],kind,index);
  const selected = Array.isArray(active) ? active[0] : active;
  const items = [...ids,...readOnly].map(id=>{
    const row = rows[id], tag = row[global?2:4];
    const alias = book.aliases?.[group]?.[id];
    const entry = (global || kind==="mods") ? guide?.[id] : undefined;
    const terms = global ? null : book.terms?.[id];
    const rank=global || kind==="stance" ? null : id===selected ? active[1] : row[2];
    const lines=global ? [] : cardLines(id,rank ?? 0);
    const detail = global ? "" : book.hints?.[id] || (!lines.length && row[5]);
    // Typed labels keep search hints such as "Sump" out of the name-only results.
    const titles = terms?.names || [alias];
    const names = [row[0],row[1],entry?.id,...titles].filter(Boolean).map(normalize);
    const research=global ? null : book.research?.[id];
    const effects = [research?.source,research && researchNote(id,rank ?? 0),
      research ? null : detail,...lines,...(terms?.effects || [])].filter(Boolean).map(normalize);
    const tags = [tag,title(tag),alias,entry && entryKind(entry),...(terms?.kinds || [])].filter(Boolean).map(normalize);
    return {id,row,tag,entry,rank,lines,words:{name:names,effect:effects,all:[...names,...effects,...tags]}};
  });
  picker = {kind,index,origin,selected,readOnly};
  $("workspace").hidden = true;
  $("picker").hidden = false;
  $("choices").classList.toggle("cards",!global);
  $("pickerTitle").textContent = global ? title(kind) : current.toUpperCase()+" · "+slotTitle(kind,index);
  $("search").value = "";
  const scopeMenu = $("pickerField");
  scopeMenu.hidden = global;
  scopeMenu.setAttribute("aria-label",t("检索范围|檢索範圍|Search field"));
  scopeMenu.replaceChildren(new Option(t("综合|綜合|All"),"all"),new Option(t("名称|名稱|Name"),"name"),new Option(t("效果|效果|Effect"),"effect"));
  const searchHint = ()=>{
    $("search").placeholder = global || scopeMenu.value==="name"
      ? guide ? t("搜索名称或内部 ID|搜尋名稱或內部 ID|Name or internal ID")
        : t("搜索中文名或英文名|搜尋中文名或英文名|Search by name")
      : scopeMenu.value==="effect" ? t("搜索效果，如暴击几率|搜尋效果，如暴擊機率|Effect, e.g. Critical Chance")
      : t("搜索名称或效果|搜尋名稱或效果|Name or effect");
    $("search").setAttribute("aria-label",$("search").placeholder);
  };
  scopeMenu.onchange = ()=>{ if (picker) {searchHint();listChoices();} };
  searchHint();
  const mounted=kind==="mods" && activeRiven(draft[current])?.slot===index;
  $("unequip").hidden = global || (selected==null && !mounted);
  const riven=$("slotRiven");
  riven.hidden=kind!=="mods" || !(rivenType() || originalRiven());
  riven.textContent=mounted ? t("调整紫卡|調整裂罅|Edit Riven") : t("换成紫卡|換成裂罅|Try Riven");
  riven.onclick=()=>{closePicker();openRiven(index,origin);};
  renderScopes(items);
  controls();
  $("search").focus();
  $("picker").scrollIntoView({block:"nearest"});
}
function closePicker(redraw=false) {
  if (!picker) return;
  const {origin,kind,index} = picker;
  picker = null;
  $("picker").hidden = true;
  $("rivenEditor").hidden=true;
  $("rivenInput").replaceChildren();
  $("rivenSources").replaceChildren();
  $("rivenApply").onclick=$("rivenRemove").onclick=$("rivenTarget").onchange=null;
  $("workspace").hidden = false;
  $("choices").replaceChildren();
  if (redraw) {
    if (kind==="weapon"||kind==="target") renderFields();
    renderLoadout();
  }
  controls();
  const el = origin.isConnected ? origin : document.querySelector('.pick[data-kind="'+(kind==="riven"?"mods":kind)+'"][data-slot="'+index+'"]');
  el?.focus({preventScroll:false});
}

function redraw() {
  renderHeader();
  renderFields();
  renderLoadout();
  renderMetrics();
}
function receive(next) {
  if (closed || next.id!==contextKey || next.data?.revision!==next.revision ||
      (snap && next.revision<=snap.revision)) return;
  const keep = snap && !next.data.comparison && next.data.status && same(data.draft,next.data.draft);
  snap = next;
  data = next.data;
  globalThis.sdjkInterface?.sync("loadout-studio",data);
  book = data.book;
  if (!keep) draft = clone(data.draft);
  const root = document.documentElement;
  root.lang = locale();
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  if (picker) closePicker();
  $("notice").hidden = true;
  $("live").hidden = false;
  redraw();
  feedback([data.status,data.error].filter(Boolean).map(notice).join(" "),!!data.error);
  sdjkFlow.applied(next.revision, data);
}
async function send(kind) {
  if (!snap || busy || closed || picker || $(kind==="compare"?"run":kind).disabled) return;
  const initialScroll=window.scrollY;
  const payload = {revision:snap.revision};
  if (kind==="compare") payload.draft = clone(draft);
  busy = true;
  controls();
  feedback(kind==="compare" ? t("正在复算 A / B…|正在重算 A / B…|Comparing A / B…") : t("正在提交…|正在提交…|Sending…"));
  const changeTrace = sdjkFlow.start(payload.revision, $(kind==="compare"?"run":kind), kind==="compare"?"calculate":"pending");
  try {
    await bridge.view.action("astrbot_plugin_sdjk_void:studio_"+kind,payload);
    if (closed || snap.revision !== payload.revision) return;
    feedback(t("等待最新回执，请稍后查看。|等待最新回覆，請稍後查看。|Waiting for an updated result."));
  } catch {
    sdjkFlow.fail(changeTrace);
    if (!closed && snap.revision===payload.revision)
      feedback(t("操作未完成，已保留编辑。请稍后重试或重新查询。|操作未完成，已保留編輯。請稍後重試或重新查詢。|Action failed. Your edits are still here. Try again."),true);
  } finally {
    sdjkFlow.wait(changeTrace);
    if (!closed) {
      busy = false;
      controls();
      if (kind==="compare" && data.comparison && snap.revision>payload.revision) {
        sdjkFlow.mark($("comparison"));
        if (Math.abs(window.scrollY-initialScroll)<28 && ($("run")===document.activeElement || document.activeElement===document.body))
          $("comparison").scrollIntoView({block:"nearest"});
      }
    }
  }
}
function stop() {
  sdjkFlow.clear();
  if (closed) return;
  closed = true;
  for (const unsubscribe of off) if (typeof unsubscribe==="function") unsubscribe();
  $("live").hidden = true;
  $("notice").hidden = false;
  $("notice").textContent = t("请从 AstrBot 原聊天消息打开配装卡。|請從 AstrBot 原聊天訊息開啟配裝卡。|Open this card from its original chat.");
}
async function start() {
  const context = await bridge.ready();
  if (closed || context.target!=="chat_message" || !context.view?.id) return stop();
  contextKey = context.view.id;
  function applyContext(ctx) {
    if (ctx.view?.id!==contextKey) return stop();
    document.documentElement.toggleAttribute("data-dark",!!ctx.isDark);
  }
  applyContext(context);
  for (const letter of ["a","b"]) $(letter).onclick = ()=>{
    current = letter;
    renderLoadout();
    updateWeaponPanel();
    controls();
  };
  $("changeWeapon").onclick = ()=>openPicker("weapon",0,$("changeWeapon"));
  $("changeEnemy").onclick = ()=>openPicker("target",0,$("changeEnemy"));
  $("allEffects").onclick = ()=>{
    expandEffects=$("allEffects").getAttribute("aria-expanded")!=="true";
    effectExceptions.clear();
    updateEffectView();
  };
  $("copySide").onclick = ()=>{
    draft[current] = clone(draft[rival()]);
    renderLoadout();
    changed();
  };
  $("reset").onclick = ()=>{
    draft = clone(data.reset);
    redraw();
    feedback(t("已恢复原指令配装和场景。|已還原原指令配裝和場景。|Original command restored."));
  };
  $("search").oninput = ()=>{ if (picker) listChoices(); };
  $("showIds").onchange = ()=>{ if (picker) listChoices(); };
  $("advancedHits").onclick = ()=>{ if (picker) setScope("advanced"); };
  $("unequip").onclick = ()=>choose(null);
  $("back").onclick = ()=>closePicker();
  $("rivenBack").onclick = ()=>closePicker();
  document.onkeydown = event=>{
    if (event.isComposing || event.keyCode===229) return;
    if (picker && event.key==="Escape") {
      event.preventDefault();
      closePicker();
    }
  };
  $("run").onclick = ()=>send("compare");
  $("explain").onclick = ()=>send("explain");
  $("cancel").onclick = ()=>send("cancel");
  off.push(bridge.onContext(applyContext));
  off.push(bridge.view.subscribe(receive));
}
window.addEventListener("pagehide",stop,{once:true});
start().catch(stop);
