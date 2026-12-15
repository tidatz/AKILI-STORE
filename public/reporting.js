// Export only the current user's authorized wallet records. All cells are
// quoted, and untrusted text is neutralized for spreadsheet applications.
const cell=value=>{
 const raw=String(value??'');
 const safe=typeof value==='number'&&Number.isFinite(value)?raw:/^[\s]*[=+\-@\t\r\n]/.test(raw)?"'"+raw:raw;
 return '"'+safe.replace(/"/g,'""')+'"';
};
export function walletStatement(data){
 const rows=[['Tarehe','Aina','Oda/Kitambulisho','Kiasi TZS','Ada TZS','Hali']];
 for(const t of data.transactions||[])rows.push([t.created_at,t.account,t.order_id||t.id,t.amount_tzs,0,'recorded']);
 for(const w of data.withdrawals||[])rows.push([w.created_at,'withdrawal',w.id,w.amount_tzs,w.fee_tzs,w.status]);
 return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
}

export function salesStatement(summary){
 const rows=[['Kuanzia','Hadi','Kitabu','Mauzo yaliyolipwa','Thamani TZS']];
 for(const b of summary.sales||[])rows.push([summary.period?.from||'',summary.period?.to||'',b.title,b.orders,b.gross_tzs]);
 return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
}
