/* Endurance Lab 360 — offline calculations; no network calls or persistent storage. */
(function (root) {
  "use strict";
  const presets = {
    sprint: { swim: 750, bike: 20, run: 5 },
    standard: { swim: 1500, bike: 40, run: 10 },
    middle: { swim: 1900, bike: 90, run: 21.1 },
    long: { swim: 3800, bike: 180, run: 42.195 }
  };
  const timeSeconds = (h,m,s) => h*3600 + m*60 + s;
  function calculate(type, v) {
    switch (type) {
      case 'ftp': return { ftp: v.power * 0.95, test: v.power };
      case 'wkg': return { ratio: v.ftp / v.weight, ftp: v.ftp, weight: v.weight };
      case 'zones': {
        const limits = [0.55,0.75,0.90,1.05,1.20,1.50].map(n => Math.floor(v.ftp * n + 1e-8));
        return { zones: limits.map((max,i) => ({min:i===0?0:limits[i-1]+1,max})), above: limits[5]+1 };
      }
      case 'run': {
        const seconds = timeSeconds(v.hours,v.minutes,v.seconds);
        if (seconds <= 0) return null;
        return { pace: seconds/v.distance, speed: v.distance/(seconds/3600), time: seconds };
      }
      case 'swim': {
        const seconds = timeSeconds(v.hours,v.minutes,v.seconds);
        if (seconds <= 0) return null;
        return { pace: seconds/(v.distance/100), time: seconds, distance: v.distance };
      }
      case 'triathlon': {
        const swimPace = 60*v.swimMin + v.swimSec;
        const runPace = 60*v.runMin + v.runSec;
        if (swimPace <= 0 || runPace <= 0) return null;
        const parts = [
          v.swimDistance/100 * swimPace, v.t1*60,
          v.bikeDistance/v.bikeSpeed*3600, v.t2*60,
          v.runDistance*runPace
        ];
        return { parts, total: parts.reduce((a,b)=>a+b,0) };
      }
      default: return null;
    }
  }
  function duration(seconds, hoursAlways=false) {
    const n=Math.max(0,Math.round(seconds)), h=Math.floor(n/3600), m=Math.floor(n%3600/60), s=n%60;
    if (hoursAlways || h) return h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
    return m+':'+String(s).padStart(2,'0');
  }
  const pace = seconds => { const n=Math.max(0,Math.round(seconds)); return Math.floor(n/60)+':'+String(n%60).padStart(2,'0'); };
  function render(form) {
    const de=form.dataset.lang!=='en', locale=de?'de-DE':'en-GB';
    const num=(n,d=0)=>n.toLocaleString(locale,{minimumFractionDigits:d,maximumFractionDigits:d});
    const v={};
    const inputs=[...form.querySelectorAll('input[type="number"]')];
    const valid=inputs.every(el=>el.value!=='' && el.validity.valid && Number.isFinite(el.valueAsNumber));
    if(valid) inputs.forEach(el=>{v[el.name]=el.valueAsNumber;});
    const result=valid?calculate(form.dataset.calculator,v):null;
    const set=(name,value)=>{const el=form.querySelector('[data-output="'+name+'"]');if(el) el.textContent=value;};
    const message=form.querySelector('[data-message]');
    if(message) {
      message.hidden=!!result;
      message.textContent=de?'Bitte prüfe die Eingaben. Distanz, Leistung und Gesamtzeit müssen positiv sein.':'Please check your inputs. Distance, power and total time must be positive.';
    }
    const bar=form.querySelector('[data-splits]');
    if(!result) {
      form.querySelectorAll('[data-output]').forEach(el=>el.textContent='—');
      if(bar) bar.hidden=true;
      return;
    }
    switch(form.dataset.calculator) {
      case 'ftp': set('main',num(Math.round(result.ftp)));set('test',num(result.test));break;
      case 'wkg':set('main',num(result.ratio,2));set('ftp',num(result.ftp));set('weight',num(result.weight,1));break;
      case 'zones':
        set('main',num(v.ftp));
        result.zones.forEach((zone,i)=>set('zone'+i, num(zone.min)+' – '+num(zone.max)+' W'));
        set('above',num(result.above)+' W');break;
      case 'run':set('main',pace(result.pace));set('speed',num(result.speed,1));set('time',duration(result.time,true));break;
      case 'swim':set('main',pace(result.pace));set('time',duration(result.time,true));set('distance',num(result.distance));break;
      case 'triathlon':
        set('main',duration(result.total,true));
        result.parts.forEach((part,i)=>set('part'+i,duration(part,true)));
        if(bar){bar.hidden=false;[...bar.children].forEach((el,i)=>el.style.flexGrow=String(result.parts[i]));}
        break;
    }
  }
  function init(scope=document) {
    scope.querySelectorAll('form[data-calculator]').forEach(form=>{
      if(form.dataset.bound!=='yes'){
        form.dataset.bound='yes';
        form.addEventListener('submit',e=>e.preventDefault());
        form.addEventListener('input',e=>{
          if(e.target.matches('[data-distance]')) form.querySelector('[name="preset"]').value='custom';
          render(form);
        });
        form.addEventListener('change',e=>{
          if(e.target.name==='preset' && presets[e.target.value]){
            const p=presets[e.target.value];
            form.elements.swimDistance.value=p.swim;
            form.elements.bikeDistance.value=p.bike;
            form.elements.runDistance.value=p.run;
          }
          render(form);
        });
        form.addEventListener('reset',()=>setTimeout(()=>render(form),0));
      }
      render(form);
    });
  }
  const api={calculate,duration,pace,presets,init};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  if(root && root.document){
    root.EnduranceAnalytics=api;
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>init());
    else init();
  }
})(typeof window!=='undefined'?window:null);
