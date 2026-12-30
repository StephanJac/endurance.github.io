function initEnduranceLab(){
  const de=document.documentElement.lang==='de', locale=de?'de-DE':'en-GB';
  const menu=document.querySelector('.menu-toggle'), nav=document.querySelector('.nav');
  menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
  nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu?.setAttribute('aria-expanded','false');}));
  const ftp=document.querySelector('#ftp'),weight=document.querySelector('#weight'),out=document.querySelector('#wattskg');
  const distance=document.querySelector('#distance'),minutes=document.querySelector('#minutes'),pace=document.querySelector('#pace-result');
  const valid=(...inputs)=>inputs.every(el=>el.value!==''&&el.validity.valid&&Number(el.value)>0);
  function calcPower(){out.textContent=valid(ftp,weight)?(Number(ftp.value)/Number(weight.value)).toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2}):'—';}
  function calcPace(){if(!valid(distance,minutes)){pace.textContent='—';return;}const total=Math.round(Number(minutes.value)*60/Number(distance.value));pace.textContent=Math.floor(total/60)+':'+String(total%60).padStart(2,'0');}
  if(ftp&&weight&&out){ftp.addEventListener('input',calcPower);weight.addEventListener('input',calcPower);calcPower();}
  if(distance&&minutes&&pace){distance.addEventListener('input',calcPace);minutes.addEventListener('input',calcPace);calcPace();}
  const filters=Array.from(document.querySelectorAll('.filter-btn')),cards=Array.from(document.querySelectorAll('.gear[data-category]'));
  filters.forEach(btn=>btn.addEventListener('click',()=>{const category=btn.dataset.filter;filters.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));cards.forEach(card=>card.hidden=category!=='all'&&card.dataset.category!==category);}));
  const copy=document.querySelector('.copy-prompt'),prompt=document.querySelector('#ai-prompt'),status=document.querySelector('.copy-status');
  copy?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(prompt.value);status.textContent=de?'Kopiert!':'Copied!';}catch{prompt.focus();prompt.select();status.textContent=de?'Text ausgewählt. Bitte Strg+C oder Cmd+C drücken.':'Text selected. Press Ctrl+C or Cmd+C.';}});
  function renderPartners(data){
    const german=document.documentElement.lang==='de';
    document.querySelectorAll('[data-partner]').forEach(el=>{
      const list=data?.[el.dataset.partner];if(!Array.isArray(list)||!list.length)return;
      el.replaceChildren();
      for(const partner of list){
        if(!partner?.name)continue;
        const row=document.createElement('div');row.className='partner-item';
        const name=document.createElement('span');name.textContent=partner.name;row.append(name);
        let url;try{const u=new URL(partner.url);if(partner.enabled===true&&u.protocol==='https:')url=u.href;}catch{}
        if(url){
          const ad=document.createElement('div');ad.className='advertising';
          const label=document.createElement('strong');label.textContent=german?'Werbung':'Advertisement';
          const a=document.createElement('a');a.href=url;a.rel='sponsored nofollow noopener';a.target='_blank';a.textContent=german?'Zum Partnerangebot':'View partner offer';
          ad.append(label,a);row.append(ad);
          const note=document.createElement('p');note.className='affiliate-note';note.textContent=german?'Bei einem qualifizierten Kauf kann eine Provision anfallen.':'A qualifying purchase may generate a commission.';row.append(note);
        }else{
          const state=document.createElement('span');state.className='partner-state';state.textContent=german?'Kandidat · kein Werbelink':'Candidate · no affiliate link';row.append(state);
        }
        el.append(row);
      }
    });
  }
  const embedded=document.querySelector('#partner-data-json');
  const file=document.querySelector('meta[name="partner-data"]')?.content;
  if(embedded){try{renderPartners(JSON.parse(embedded.textContent));}catch{}}
  else if(file){fetch(file).then(r=>r.ok?r.json():null).then(renderPartners).catch(()=>{});}
}
initEnduranceLab();
