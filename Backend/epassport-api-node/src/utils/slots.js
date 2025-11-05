export function slotsFor(dateStr) {
    const base = ["09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","01:00 PM","01:30 PM","02:00 PM","02:30 PM","03:00 PM"];
    const hash = [...dateStr].reduce((a,c)=>a+c.charCodeAt(0),0);
    return base.filter((_,i)=> (hash+i)%5 !== 0);
  }
  