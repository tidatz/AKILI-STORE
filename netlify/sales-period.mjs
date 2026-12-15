import {HttpError} from './lib.mjs';
// Explicit calendar days in Tanzania. The upper boundary is exclusive.
function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new HttpError(400,'Tarehe si sahihi.');
 const t=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==value)throw new HttpError(400,'Tarehe si sahihi.');
 return t-3*3600000;
}
export function salesPeriod(query={}){
 const from=query.from||null,to=query.to||null;
 const start=from?day(from):null,end=to?day(to)+86400000:null;
 if(start!==null&&end!==null&&start>=end)throw new HttpError(400,'Tarehe ya mwisho iwe baada ya tarehe ya mwanzo.');
 return {from,to,start,end,scope:(start!==null?'&paid_at=gte.'+encodeURIComponent(new Date(start).toISOString()):'')+(end!==null?'&paid_at=lt.'+encodeURIComponent(new Date(end).toISOString()):'')};
}
export function inSalesPeriod(order,period){
 if(period.start===null&&period.end===null)return true;
 const time=Date.parse(order.paid_at);
 return Number.isFinite(time)&&(period.start===null||time>=period.start)&&(period.end===null||time<period.end);
}
