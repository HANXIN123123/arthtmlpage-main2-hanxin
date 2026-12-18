const selectedItems=new Map();
let selectedUsageName='비상업용';
const money=value=>value===null?'별도 견적':value.toLocaleString()+'원';
function estimateSummary(){const items=[...selectedItems.values()];return {items,total:items.reduce((sum,item)=>sum+(item.price||0),0),inquiry:items.some(item=>item.price===null)};}
const estList=document.getElementById('estCatList');
function showPriceStatus(message) {
  const status=document.createElement('p');
  status.className='estimate-note';
  status.setAttribute('role','status');
  status.textContent=message;
  estList.replaceChildren(status);
}
function connectPrices() {
  if (window.parent === window) {
    showPriceStatus('가격 옵션은 아트머그 상세페이지에서 확인하실 수 있습니다. ');
    const link=document.createElement('a');
    link.href='https://artmug.kr/index.php?channel=view&uid=54223';
    link.textContent='상세페이지 열기';
    estList.firstChild.append(link);
    return;
  }
  showPriceStatus('아트머그 가격 옵션을 불러오는 중입니다.');
  const timeout=setTimeout(()=>showPriceStatus('가격 옵션을 불러오지 못했습니다. 아트머그 주문란에서 확인해 주세요.'),10000);
  let lastPrices;
  window.addEventListener('message',event=>{
    if(event.source!==window.parent || !/^https:\/\/(?:www\.|m\.)?artmug\.kr$/.test(event.origin))return;
    const data=event.data;
    if(data?.channel!=='artmug-embed-v1'||data.type!=='price-options')return;
    const groups=data.groups;
    if(!Array.isArray(groups)||!groups.every(group=>Array.isArray(group)&&typeof group[0]==='string'&&Array.isArray(group[1])&&
      group[1].every(item=>Array.isArray(item)&&typeof item[0]==='string'&&(item[1]===null||Number.isSafeInteger(item[1])))))return;
    clearTimeout(timeout);
    const signature=JSON.stringify(groups);
    if(signature===lastPrices)return;
    lastPrices=signature;
    selectedItems.clear();
    updateReceipt();
    estList.replaceChildren();
    if(groups.length)renderPrices(groups);
    else showPriceStatus('등록된 가격 옵션이 없습니다. 필요한 작업은 신청 양식에 적어 주세요.');
  });
  window.parent.postMessage({channel:'artmug-embed-v1',type:'request-prices'},'*');
}
function renderPrices(workCategories) {
workCategories.forEach(([category,items],ci)=>{
 const wrap=document.createElement('div');
 const button=document.createElement('button');button.type='button';button.className='est-cat-header';button.style.width='100%';button.setAttribute('aria-expanded','false');
 button.innerHTML=`<span class="est-cat-header-left"><span class="est-cat-emoji">${String(ci+1).padStart(2,'0')}</span><span class="est-cat-name"></span></span><span class="est-cat-arrow">+</span>`;
 button.querySelector('.est-cat-name').textContent=category;
 const body=document.createElement('div');body.className='est-cat-body';body.hidden=true;
 button.onclick=()=>{const open=body.hidden;body.hidden=!open;body.classList.toggle('open',open);button.classList.toggle('open',open);button.setAttribute('aria-expanded',String(open));button.lastChild.textContent=open?'−':'+';};
 items.forEach(([name,price],ii)=>{
   const key=ci+'-'+ii,row=document.createElement('label');row.className='est-item-row';
   const left=document.createElement('span');left.className='est-item-left';
   const input=document.createElement('input');input.type='checkbox';input.value=key;
   const label=document.createElement('span');label.className='est-item-name';label.textContent=name;
   const cost=document.createElement('span');cost.className='est-item-price';cost.textContent=money(price);
   input.onchange=()=>{if(input.checked)selectedItems.set(key,{category,name,price});else selectedItems.delete(key);row.classList.toggle('checked',input.checked);updateReceipt();};
   left.append(input,label);row.append(left,cost);body.append(row);
 });
 wrap.append(button,body);estList.append(wrap);
});
}
connectPrices();
const note=document.createElement('p');note.className='estimate-note';note.textContent='표시 가격은 기본 견적입니다. 당일·빠른 마감의 추가 비율, 길이·난이도와 별도 견적 항목은 상담 후 확정합니다.';estList.after(note);
['비상업용','방송/상업용','외주','양도'].forEach((name,i)=>{
 const label=document.createElement('label');label.className='usage-radio-label';const input=document.createElement('input');input.type='radio';input.name='usageOpt';input.value=name;input.checked=i===0;input.onchange=()=>{selectedUsageName=name;updateReceipt();};label.append(input,document.createTextNode(name));document.getElementById('usageGroup').append(label);
});
function updateReceipt(){
 const box=document.getElementById('receiptBox');box.replaceChildren();const {items,total,inquiry}=estimateSummary();
 if(!items.length){const empty=document.createElement('p');empty.className='receipt-empty';empty.textContent='선택한 항목이 없습니다';box.append(empty);return;}
 items.forEach(({category,name,price})=>{const row=document.createElement('div');row.className='receipt-item';const title=document.createElement('span');title.className='receipt-item-name';title.textContent=category+' / '+name;const cost=document.createElement('span');cost.className='receipt-item-price';cost.textContent=money(price);row.append(title,cost);box.append(row);});
 const sum=document.createElement('div');sum.className='receipt-total';const label=document.createElement('span');label.textContent=inquiry?'금액 표시 항목 합계':'예상 합계';const value=document.createElement('span');value.textContent=money(total);sum.append(label,value);box.append(sum);
 if(inquiry){const p=document.createElement('p');p.className='estimate-note';p.textContent='별도 견적 및 마감 추가금은 위 합계에 포함되지 않습니다.';box.append(p);}
}
function buildApplication(){
 const {items,total,inquiry}=estimateSummary();
 const receipt=items.length?items.map(({category,name,price})=>`- ${category} / ${name}: ${money(price)}`).join('\n')+`\n${inquiry?'금액 표시 항목 합계':'예상 합계'}: ${money(total)}${inquiry?'\n※ 별도 견적 및 마감 추가금 제외':''}`:'선택 없음';
 const value=id=>document.getElementById(id).value.trim() || '(미입력)';
 return `디자인 한신 · 작업 신청서\n━━━━━━━━━━━━━━━━━━━━\n견적 내역\n${receipt}\n사용 범위: ${selectedUsageName}\n━━━━━━━━━━━━━━━━━━━━\n작업 유형: ${value('fWorkType')}\n사용 용도: ${value('fUsage')}\n작업 내용: ${value('fDetail')}\n참고 자료: ${value('fRef')}\n기타 요청: ${value('fEtc')}\n━━━━━━━━━━━━━━━━━━━━\n※ 최종 견적은 상담 후 확정됩니다.`;
}
async function copyApplication(text){
 try{await navigator.clipboard.writeText(text);return true;}catch(_){}
 const area=document.createElement('textarea');area.value=text;area.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(area);area.select();let done=false;try{done=document.execCommand('copy');}catch(_){}area.remove();return done;
}
document.getElementById('formCopyBtn').onclick=async()=>{
 document.dispatchEvent(new Event('application-copied'));
 const text=buildApplication();const copied=await copyApplication(text);
 const toast=document.getElementById('copyToast');toast.textContent=copied?'양식과 견적을 복사했습니다.':'자동 복사가 차단되었습니다. 아래 창에서 내용을 직접 복사할 수 있습니다.';toast.classList.add('show');
 window.requestArtmugInquiry(text,copied);
};
updateReceipt();
