const Core = (() => {
  function day(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  }
  const dateAt = s => new Date(s+'T12:00:00');
  function shift(s,n){const d=dateAt(s);d.setDate(d.getDate()+n);return day(d)}
  function occurs(r,d){
    if(!r.date || d<r.date) return false;
    if(d===r.date) return true;
    if(!r.repeat || !r.until || d>r.until) return false;
    const a=dateAt(r.date), b=dateAt(d);
    if(r.repeat==='Daily') return true;
    if(r.repeat==='Weekly') return a.getDay()===b.getDay();
    return a.getDate()===b.getDate() && (r.repeat==='Monthly' || a.getMonth()===b.getMonth());
  }
  function score(items,d,weighted){
    let total=0,done=0;
    for(const r of items.filter(r=>r.eligible&&!r.canceled)){
      const points=weighted?({High:3,Normal:2,Low:1}[r.priority]||1):1;
      total+=points;
      if(r.done?.[d]) done+=points;
    }
    return total?Math.round(100*done/total):null;
  }
  const pct=(m,a)=>a?Math.round(m/a*1000)/10:null;
  function overlaps(a,b){
    return !a.canceled&&!b.canceled&&a.time&&a.end&&b.time&&b.end&&
      a.time<b.end&&b.time<a.end;
  }
  const drills = s => s.split(/\r?\n/).map(line=>line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean);
  function reconcile(rows,today){
    let changed=false;
    for(const r of rows) if(r.kind==='Song'&&r.date&&r.date<=today&&r.status==='Unreleased'){
      r.status='Released';changed=true;
    }
    return changed;
  }
  function balance(rows,anchor){
    const cents=rows.filter(r=>r.kind==='Transaction'&&(!anchor.ids.includes(r.id))).reduce((sum,r)=>sum+Math.round(Number(r.amount)*100)*(r.direction==='Expense'?-1:1),0);
    return (Math.round(Number(anchor.amount)*100)+cents)/100;
  }
  return {day,dateAt,shift,occurs,score,pct,overlaps,drills,reconcile,balance};
})();
if(typeof module!=='undefined')module.exports=Core;
