import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx-js-style";

const API_URL = `${import.meta.env.VITE_APP_KEY.replace(/\/?$/, "/")}daily/return/summary/`;
const TITLE = "MEXPO - DAILY RETURN SUMMARY";
const n = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const qty = v => n(v).toLocaleString("en-IN");
const money = v => n(v).toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2});
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const sections = d => {
    const s = d.summary || {}, p = d.product_wise_total || {}, r = d.reason_wise_total || {};
    return [
        {title:"A. TOTAL RETURN SUMMARY", color:"102F47", header:"D8E1F0", headers:["Total Bills Returned","Total Qty","Total Value (Rs)","Refund Value (Rs)","Exchange Value (Rs)"], types:["qty","qty","money","money","money"], rows:[[n(s.total_bills_returned),n(s.total_qty),n(s.total_value),n(s.refund_paid),n(s.exchange_value)]], widths:[8,8,8,8,8]},
        {title:"B. PRODUCT WISE RETURN", color:"102F47", header:"D8E1F0", headers:["Product Name","Qty Returned","Value (Rs)","% of Total"], types:["text","qty","money","pct"], rows:(d.product_wise_return || []).map(x=>[x.product_name,n(x.qty_returned),n(x.value),n(x.percentage_of_total)/100]), total:["TOTAL",n(p.qty_returned),n(p.value),n(p.percentage_of_total)/100], widths:[8,4,5,3]},
        {title:"C. REASON WISE RETURN", color:"BF141C", header:"F8E1E2", headers:["Return Reason / Condition","Qty","Value (Rs)"], types:["text","qty","money"], rows:(d.reason_wise_return || []).map(x=>[x.reason_name,n(x.qty),n(x.value)]), total:["TOTAL",n(r.qty),n(r.value)], widths:[9,4,6]},
        {title:"D. CONDITION & ACTION WISE", color:"147044", header:"D9EBD3", headers:["Condition / Action","Qty","Value (Rs)","Next Step"], types:["text","qty","money","text"], rows:(d.condition_action_wise || []).map(x=>[x.condition_action,n(x.qty),n(x.value),x.next_step]), widths:[14,6,8,12]}
    ];
};
function display(v,t) { return t==="money"?money(v):t==="qty"?qty(v):t==="pct"?`${(n(v)*100).toFixed(2)}%`:v ?? ""; }
function ReportTable({section, minRows=0}) {
    const {title,color,header,headers,types,rows,total}=section;
    return <section className="dr-section" style={{"--dr-header":`#${header}`}}>
        <h5 className="dr-heading" style={{background:`#${color}`}}>{title}</h5>
        <div className="dr-scroll"><table className="dr-table"><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j} className={types[j]!=="text"?"dr-num":""}>{display(v,types[j])}</td>)}</tr>)}
        {!rows.length && <tr><td colSpan={headers.length} className="text-center text-muted">No records found</td></tr>}
        {Array.from({length:Math.max(0,minRows-Math.max(1,rows.length))},(_,i)=><tr key={`blank-${i}`}>{headers.map(h=><td key={h}>&nbsp;</td>)}</tr>)}</tbody>
        {total && <tfoot><tr>{total.map((v,j)=><td key={j} className={types[j]!=="text"?"dr-num":""}>{display(v,types[j])}</td>)}</tr></tfoot>}</table></div>
    </section>;
}
function ReturnChart({title,rows,color}) {
    const max=Math.max(1,...rows.map(x=>Math.abs(n(x[1]))));
    return <div className="dr-chart"><h6>{title}</h6>{!rows.length?<p>No records found</p>:rows.map(([name,value],i)=><div key={i} className="dr-chart-row"><div className="dr-chart-label"><span>{name}</span><strong>{qty(value)}</strong></div><div className="dr-track"><div style={{width:`${Math.abs(n(value))/max*100}%`,background:color}} /></div></div>)}</div>;
}
function exportReport(report,dates,details) {
    const d=report.data, blocks=sections(d), sheet={}, merges=[], heights=[];
    const edge={style:"thin",color:{rgb:"222222"}};
    const style=(fill="FFFFFF",bold=false,color="222222",align="left",size=11,bordered=true)=>({font:{name:"Arial",sz:size,bold,color:{rgb:color}},fill:{patternType:"solid",fgColor:{rgb:fill}},alignment:{horizontal:align,vertical:"center",wrapText:true},...(bordered?{border:{top:edge,bottom:edge,left:edge,right:edge}}:{})});
    function span(row,col,width,value,s,format) {
        for(let j=0;j<width;j++) {const v=j===0?(value??""):"";sheet[XLSX.utils.encode_cell({r:row,c:col+j})]={t:typeof v==="number"?"n":"s",v,s,...(format&&typeof v==="number"?{z:format}:{})};}
        if(width>1)merges.push({s:{r:row,c:col},e:{r:row,c:col+width-1}});
    }
    function line(row,b,values,kind,offset=0) {
        let c=offset;
        b.widths.forEach((w,i)=>{const t=b.types[i], v=values[i]??"", header=kind==="header", total=kind==="total";span(row,c,w,v,style(header?b.header:total?"FFF2CC":"FFFFFF",header||total,total&&i===0?"A90000":"222222",header?"center":t==="text"?"left":"right"),header?undefined:t==="money"?"#,##0.00":t==="pct"?"0.00%":t==="qty"?"#,##0":undefined);c+=w;});
        heights[row]={hpt:30};
    }
    function heading(row,b,offset=0){span(row,offset,b.widths.reduce((a,x)=>a+x,0),b.title,style(b.color,true,"FFFFFF","left",13));heights[row]={hpt:26};}
    let row=0;
    span(row,0,40,TITLE,style("FFFFFF",true,"111111","center",20,false));heights[row++]={hpt:36};
    span(row,0,40,`Date: ${dates.start} to ${dates.end} | Branch: ${details.branch||"Not specified"} | Prepared By: ${report.prepared_by||""}`,style("FFFFFF",true,"111111","center",11,false));heights[row++]={hpt:28};row++;
    heading(row++,blocks[0]);line(row++,blocks[0],blocks[0].headers,"header");line(row++,blocks[0],blocks[0].rows[0],"body");row++;
    const b=blocks[1],c=blocks[2];heading(row,b);heading(row++,c,21);line(row,b,b.headers,"header");line(row++,c,c.headers,"header",21);
    for(let i=0;i<Math.max(8,b.rows.length,c.rows.length);i++,row++){line(row,b,b.rows[i]||[],"body");line(row,c,c.rows[i]||[],"body",21);}
    line(row,b,b.total,"total");line(row++,c,c.total,"total",21);row++;
    const a=blocks[3];heading(row++,a);line(row++,a,a.headers,"header");a.rows.forEach(x=>line(row++,a,x,"body"));row++;
    const top=d.top_return_product;
    span(row,0,40,"E. TOP RETURN PRODUCT",style("102F47",true,"FFFFFF","left",13));heights[row++]={hpt:26};
    span(row,0,40,top?`${top.product_name} | Qty: ${qty(top.qty)} | Reason: ${top.reason_name||"-"} | Value (Rs): ${money(top.value)}`:"No records found",style("FFFFFF",true));heights[row++]={hpt:32};
    if(row>1048576)throw new Error("Report exceeds Excel row limit.");
    sheet["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:row-1,c:39}});sheet["!merges"]=merges;sheet["!rows"]=heights;sheet["!cols"]=Array.from({length:40},()=>({wch:4.8}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,sheet,"Daily Return Summary");XLSX.writeFile(wb,`MEXPO_Daily_Return_Summary_${dates.start}_to_${dates.end}.xlsx`);
}
export default function DailyReturnSummary(){
    const token=localStorage.getItem("token");
    const [from,setFrom]=useState(today);const [to,setTo]=useState(()=>from);
    const [applied,setApplied]=useState(()=>({start:from,end:to,version:0}));const [report,setReport]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
    const [details,setDetails]=useState({branch:""});
    const version=useRef(0);
    useEffect(()=>{
        if(!applied)return;
        const controller=new AbortController();setLoading(true);setReport(null);setError("");
        (async()=>{try{if(!token)throw new Error("Please log in again.");const res=await axios.get(API_URL,{headers:{Authorization:`Bearer ${token}`},params:{start_date:applied.start,end_date:applied.end},signal:controller.signal});if(res.data?.status!=="success"||!res.data?.data||res.data.date_selected===false)throw new Error(res.data?.message||"Invalid report response.");if(!controller.signal.aborted)setReport(res.data);}catch(e){if(!controller.signal.aborted)setError(e.response?.data?.message||e.message||"Unable to fetch return report.");}finally{if(!controller.signal.aborted)setLoading(false);}})();
        return ()=>controller.abort();
    },[applied,token]);
    function apply(start,end){if(!start||!end){setError("Please select both dates.");return;}if(start>end){setError("Start Date cannot be greater than End Date.");return;}setError("");setReport(null);setLoading(true);setApplied({start,end,version:++version.current});}
    function reset(){setApplied(null);setFrom("");setTo("");setReport(null);setLoading(false);setError("");setDetails({branch:""});}
    const blocks=report?sections(report.data):null,top=report?.data?.top_return_product;
    return <div className="page-content mexpo-return-report"><style>{`
        .mexpo-return-report .dr-paper{background:#fff;color:#222;padding:26px 22px;border:1px solid #e2e2e2;font-family:Arial,sans-serif}.mexpo-return-report .dr-title{text-align:center;color:#111;font-weight:800;font-size:clamp(19px,2.1vw,29px);margin-bottom:20px}.mexpo-return-report .dr-meta{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px;margin-bottom:18px;font-weight:700}.mexpo-return-report .dr-layout{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.mexpo-return-report .dr-wide{grid-column:1/-1}.mexpo-return-report .dr-section{min-width:0}.mexpo-return-report .dr-heading{display:inline-block;color:#fff;font-size:15px;font-weight:700;border:1px solid #111;padding:7px 12px;margin:0 0 3px}.mexpo-return-report .dr-scroll{overflow:auto;max-height:460px}.mexpo-return-report .dr-table{width:100%;min-width:380px;border-collapse:separate;border-spacing:0;font-size:13px;color:#222}.mexpo-return-report .dr-table th,.mexpo-return-report .dr-table td{border-right:1px solid #222;border-bottom:1px solid #222;padding:8px 9px;vertical-align:middle;background:#fff}.mexpo-return-report .dr-table tr>:first-child{border-left:1px solid #222}.mexpo-return-report .dr-table th{position:sticky;top:0;z-index:2;background:var(--dr-header);border-top:1px solid #222;text-align:center}.mexpo-return-report .dr-table tfoot td{position:sticky;bottom:0;background:#fff2cc;font-weight:700;z-index:1}.mexpo-return-report .dr-table tfoot td:first-child{color:#a90000}.mexpo-return-report .dr-num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.mexpo-return-report .dr-top{margin-top:20px}.mexpo-return-report .dr-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:12px}.mexpo-return-report .dr-chart{border:1px solid #dfe6ed;padding:16px;min-width:0}.mexpo-return-report .dr-chart h6{font-weight:700;color:#102f47}.mexpo-return-report .dr-chart-row{margin-top:12px}.mexpo-return-report .dr-chart-label{display:flex;justify-content:space-between;gap:12px;font-size:13px;overflow-wrap:anywhere}.mexpo-return-report .dr-track{height:12px;background:#edf1f5;margin-top:4px}.mexpo-return-report .dr-track>div{height:100%}.mexpo-return-report .dr-input{border:1px solid #ccc;border-radius:4px;padding:5px 8px;max-width:100%;color:#222;background:white}@media(max-width:991px){.mexpo-return-report .dr-layout,.mexpo-return-report .dr-charts,}@media(max-width:767px){.mexpo-return-report .dr-paper{padding:14px 10px}}
    `}</style>
    <div className="card mb-4"><div className="card-body"><form onSubmit={e=>{e.preventDefault();apply(from,to);}}><div className="row align-items-end g-3">
    <div className="col-sm-6 col-lg-3"><label className="form-label" htmlFor="dr-from">Start Date</label><input id="dr-from" type="date" required className="form-control" value={from} onChange={e=>setFrom(e.target.value)}/></div>
    <div className="col-sm-6 col-lg-3"><label className="form-label" htmlFor="dr-to">End Date</label><input id="dr-to" type="date" required min={from||undefined} className="form-control" value={to} onChange={e=>setTo(e.target.value)}/></div>
    <div className="col-lg-6 d-flex flex-wrap gap-2"><button className="btn btn-primary" type="submit">Filter</button><button className="btn btn-outline-secondary" type="button" onClick={()=>{const d=today();setFrom(d);setTo(d);apply(d,d);}}>Today</button><button className="btn btn-outline-secondary" type="button" onClick={reset}>Reset</button><button className="btn btn-success" type="button" disabled={!report||loading} onClick={()=>{try{exportReport(report,applied,details);}catch(e){setError(e.message||"Excel export failed.");}}}>Export Excel</button></div></div></form></div></div>
    {error&&<div className="alert alert-danger" role="alert">{error} {applied&&!report&&!loading&&<button className="btn btn-sm btn-danger ms-2" onClick={()=>apply(applied.start,applied.end)}>Retry</button>}</div>}
    {loading&&<div className="card"><div className="card-body text-center py-5"><span className="spinner-border text-primary" role="status"/><div className="mt-3">Loading return summary...</div></div></div>}
    {!applied&&!loading&&<div className="alert alert-info">Select a start date and end date, then click Filter to view the return summary.</div>}
    {report&&blocks&&<div className="dr-paper"><h2 className="dr-title">{TITLE}</h2><div className="dr-meta"><span>Date: {applied.start} to {applied.end}</span></div>
    <div className="dr-layout"><div className="dr-wide"><ReportTable section={blocks[0]}/></div><ReportTable section={blocks[1]} minRows={8}/><ReportTable section={blocks[2]} minRows={8}/><div className="dr-wide"><ReportTable section={blocks[3]}/></div></div>
    <div className="dr-top"><h5 className="dr-heading" style={{background:"#102F47"}}>E. TOP RETURN PRODUCT</h5><div className="dr-meta" style={{justifyContent:"flex-start"}}>{top?<><span>{top.product_name}</span><span>Qty: {qty(top.qty)}</span><span>Reason: {top.reason_name||"-"}</span><span>Value (Rs): {money(top.value)}</span></>:<span>No records found</span>}</div></div>
    <h5 className="dr-heading" style={{background:"#102F47"}}>F. RETURN ANALYSIS CHARTS</h5><div className="dr-charts"><ReturnChart title="Top 6 products by returned quantity" rows={blocks[1].rows.slice(0,6).map(x=>[x[0],x[1]])} color="#102F47"/><ReturnChart title="Return quantity by recorded condition" rows={blocks[2].rows.map(x=>[x[0],x[1]])} color="#BF141C"/></div></div>}
    </div>;
}
