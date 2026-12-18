const selectedItems=new Map();
let selectedUsageName='비상업용';
const rushOptions = [
  {label:'빠른마감 X', rate:0},
  {label:'1일 (+100%)', rate:100},
  {label:'3일 (+50%)', rate:50},
  {label:'5일 (+30%)', rate:30}
];
let rush = rushOptions[0];
const money = value => value.toLocaleString('ko-KR') + '원';
function estimateSummary() {
  const items = [...selectedItems.values()];
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const extra = Math.round(subtotal * rush.rate / 100);
  return {items, subtotal, extra, total:subtotal + extra};
}
rushOptions.forEach(option => {
  const label = document.createElement('label');
  label.className = 'usage-radio-label';
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'rushOpt';
  input.value = String(option.rate);
  input.checked = option === rush;
  input.onchange = () => { if (input.checked) { rush = option; updateReceipt(); } };
  label.append(input, document.createTextNode(option.label));
  document.getElementById('rushGroup').append(label);
});
const estList=document.getElementById('estCatList');
connectArtmugPrices(estList, workCategories => {
  selectedItems.clear();
  updateReceipt();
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
});
['비상업용','방송/상업용','외주','양도'].forEach((name,i)=>{
 const label=document.createElement('label');label.className='usage-radio-label';const input=document.createElement('input');input.type='radio';input.name='usageOpt';input.value=name;input.checked=i===0;input.onchange=()=>{selectedUsageName=name;updateReceipt();};label.append(input,document.createTextNode(name));document.getElementById('usageGroup').append(label);
});
function updateReceipt(){
 const box=document.getElementById('receiptBox');box.replaceChildren();const {items,total,extra}=estimateSummary();
 if(!items.length){const empty=document.createElement('p');empty.className='receipt-empty';empty.textContent='선택한 항목이 없습니다';box.append(empty);return;}
 items.forEach(({category,name,price})=>{const row=document.createElement('div');row.className='receipt-item';const title=document.createElement('span');title.className='receipt-item-name';title.textContent=category+' / '+name;const cost=document.createElement('span');cost.className='receipt-item-price';cost.textContent=money(price);row.append(title,cost);box.append(row);});
 if(rush.rate){
   const fee=document.createElement('div');fee.className='receipt-item';
   const name=document.createElement('span');name.className='receipt-item-name';name.textContent='빠른마감 '+rush.label;
   const cost=document.createElement('span');cost.className='receipt-item-price';cost.textContent=money(extra);
   fee.append(name,cost);box.append(fee);
 }
 const sum=document.createElement('div');sum.className='receipt-total';const label=document.createElement('span');label.textContent='예상 합계';const value=document.createElement('span');value.textContent=money(total);sum.append(label,value);box.append(sum);
}
function buildApplication(){
 const {items,total,extra}=estimateSummary();
 const lines=items.map(({category,name,price})=>`- ${category} / ${name}: ${money(price)}`);
 if(!lines.length) lines.push('선택 없음');
 lines.push('빠른마감 문의: '+rush.label+(rush.rate?' · 추가금 '+money(extra):''), '예상 합계: '+money(total));
 const receipt=lines.join('\n');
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
