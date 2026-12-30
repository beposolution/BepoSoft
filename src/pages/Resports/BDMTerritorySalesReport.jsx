import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import * as XLSX from "xlsx-js-style";
import { Table, Row, Col, Card, CardBody, CardTitle, Button, Input, FormGroup, Label, Badge, Spinner, Alert } from "reactstrap";
import Breadcrumbs from "../../components/Common/Breadcrumb";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const BASE = import.meta.env.VITE_APP_KEY;
const INITIAL_FILTERS = { start_date: "", end_date: "", family_id: "", territory_id: "", state_id: "", staff_id: "", department: "" };
const list = d => Array.isArray(d) ? d : d?.results?.data ?? d?.data ?? d?.results ?? [];
const num = v => Number(v ?? 0).toLocaleString("en-IN");
const money = v => Number(v ?? 0).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const pct = v => `${Number(v ?? 0).toFixed(2)}%`;
const metrics = r => [num(r.total_orders), num(r.total_quantity), money(r.total_sales)];
const rawMetrics = r => [r.total_orders ?? 0, r.total_quantity ?? 0, r.total_sales ?? 0];
const metricHeaders = ["Orders", "Quantity", "Sales (INR)"];
const gsdp = v => v == null ? "—" : num(v);

function ReportTable({ headers, rows }) {
    return <div className="table-responsive"><Table bordered hover size="sm" className="align-middle mb-0">
        <thead style={{ backgroundColor: "#17365D", color: "white" }}><tr>{headers.map((h,i) => <th key={i} style={{whiteSpace:"nowrap", backgroundColor:"#17365D",color:"white"}}>{h}</th>)}</tr></thead>
        <tbody>{rows.length ? rows.map((r,i) => <tr key={i}>{r.map((v,j) => <td key={j}>{v ?? "—"}</td>)}</tr>) : <tr><td colSpan={headers.length} className="text-center text-muted py-3">No records found</td></tr>}</tbody>
    </Table></div>;
}
function SummaryCard({ label, value, color = "primary" }) {
    return <Col xl={3} md={6}><Card><CardBody><p className="text-muted mb-2">{label}</p><h3 className={`text-${color} mb-1`}>{value}</h3></CardBody></Card></Col>;
}
function StateDetails({ state }) {
    return <div className="p-3 border rounded mb-2"><h6>{state.state_name || "Unknown state"} — {money(state.total_sales)}</h6>
        <ReportTable headers={["Staff", "Department", ...metricHeaders, "Family details"]} rows={(state.staff_details || []).map(s => [s.staff_name,s.department,...metrics(s),<details><summary>View families ({s.families?.length || 0})</summary><ReportTable headers={["Family",...metricHeaders]} rows={(s.families || []).map(f => [f.family_name,...metrics(f)])}/></details>])}/>
    </div>;
}

const BDMTerritorySalesReport = () => {
    const token = localStorage.getItem("token");
    const [filters,setFilters] = useState({...INITIAL_FILTERS});
    const [applied,setApplied] = useState({...INITIAL_FILTERS});
    const [report,setReport] = useState(null);
    const [states,setStates] = useState([]);
    const [families,setFamilies] = useState([]);
    const [staff,setStaff] = useState([]);
    const [loading,setLoading] = useState(true);
    const [loadingFilters,setLoadingFilters] = useState(true);
    const [error,setError] = useState("");
    const [filterError,setFilterError] = useState("");
    const [refresh,setRefresh] = useState(0);
    const [exporting,setExporting] = useState(false);
    const getHeaders = useCallback(() => ({Authorization:`Bearer ${token}`}),[token]);
    useEffect(() => { document.title = "BDM Territory Sales Report | Beposoft"; },[]);
    useEffect(() => {
        const controller = new AbortController();
        const config = {headers:getHeaders(),signal:controller.signal};
        async function fetchFilterData() {
            setLoadingFilters(true); setFilterError("");
            try {
                const fetchStaff = async () => {
                    let page=1, all=[], hasNext=true;
                    while(hasNext) {
                        const {data} = await axios.get(`${BASE}get/staffs/`,{...config,params:{page}});
                        all.push(...list(data)); hasNext=Boolean(data.next); page++;
                    }
                    return [...new Map(all.map(s=>[s.id,s])).values()];
                };
                const [s,f,u] = await Promise.all([axios.get(`${BASE}states/`,config),axios.get(`${BASE}familys/`,config),fetchStaff()]);
                if(controller.signal.aborted) return;
                setStates(list(s.data)); setFamilies(list(f.data).filter(x=>String(x.name).toLowerCase()!=="bepocart"));
                setStaff(u.filter(x=>["BDM","BDO"].includes(String(x.department_name ?? x.department ?? "").toUpperCase())));
            } catch(e) { if(!controller.signal.aborted) setFilterError(e.response?.data?.message || "Failed to load filter data"); }
            finally { if(!controller.signal.aborted) setLoadingFilters(false); }
        }
        if(token) fetchFilterData(); else setLoadingFilters(false);
        return ()=>controller.abort();
    },[token,getHeaders]);
    useEffect(()=>{
        const controller=new AbortController();
        async function fetchReport(){
            setLoading(true);setError("");setReport(null);
            try {
                if(!token) throw new Error("Please log in again.");
                const params=Object.fromEntries(Object.entries(applied).filter(([,v])=>v!=="" && v!=null));
                const {data}=await axios.get(`${BASE}reports/bdm/territory/sales/`,{headers:getHeaders(),params,signal:controller.signal});
                if(data.status!=="success") throw new Error(data.message || "Unable to fetch report");
                if(!controller.signal.aborted) setReport(data);
            } catch(e){if(!controller.signal.aborted) setError(e.response?.data?.message || e.message || "Unable to fetch report");}
            finally {if(!controller.signal.aborted) setLoading(false);}
        }
        fetchReport();return ()=>controller.abort();
    },[applied,refresh,token,getHeaders]);
    const apply = e => {e.preventDefault(); if(filters.start_date && filters.end_date && filters.start_date>filters.end_date){toast.error("Start date cannot exceed end date");return;} setApplied({...filters});};
    const reset=()=>{setFilters({...INITIAL_FILTERS});setApplied({...INITIAL_FILTERS});};
    const summary=report?.sales_summary || {};
    const market=report?.india_market_summary || {};
    const territories=report?.territories || [];
    const unmapped=report?.unmapped_states || [];
    const select=(key,label,options)=><Col lg={3} md={6}><FormGroup><Label for={key}>{label}</Label><Input id={key} type="select" value={filters[key]} onChange={e=>setFilters(p=>({...p,[key]:e.target.value,...(key==="department"?{staff_id:""}:{})}))}><option value="">All {label}</option>{options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</Input></FormGroup></Col>;
    const exportToExcel=()=>{
        if(!report)return;setExporting(true);
        try{
            const wb=XLSX.utils.book_new();
            const add=(name,headers,rows)=>{
                const ws=XLSX.utils.aoa_to_sheet([headers,...rows]);
                ws["!cols"]=headers.map((h,i)=>({wch:Math.min(55,Math.max(15,h.length+2,...rows.map(r=>String(r[i]??"").length+2)))}));
                ws["!autofilter"]={ref:ws["!ref"]};
                headers.forEach((h,i)=>{ws[XLSX.utils.encode_cell({r:0,c:i})].s={font:{bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:"17365D"}},alignment:{vertical:"center"}};});
                rows.forEach((r,ri)=>r.forEach((v,ci)=>{const cell=ws[XLSX.utils.encode_cell({r:ri+1,c:ci})];if(cell && typeof v==="number" && /Sales \(INR\)|Mapped Sales|Unmapped Sales/.test(headers[ci]))cell.z='#,##0.00';}));
                XLSX.utils.book_append_sheet(wb,ws,name);
            };
            add("Summary",["Metric","Value"],[...Object.entries(report.filters || {}),...Object.entries(market),...Object.entries(summary)]);
            add("Territories",["Territory","Zone","GSDP (lakh crore)","Market Share %","Allocated BDO","Micro Packs","Selling Points","Allocated States","Active States","Active BDM","Active BDO",...metricHeaders,"Sales Share %"],territories.map(t=>[t.territory_name,t.zone,t.gsdp_lakh_crore,t.market_share_percentage,t.allocated_bdo,t.allocated_micro_packs,t.allocated_selling_points,t.total_allocated_states,t.active_states,t.active_bdm_count,t.active_bdo_count,...rawMetrics(t),t.sales_share_percentage]));
            const stateRows=[],staffRows=[],familyRows=[],stateStaffRows=[];
            const appendState=(territory,s)=>{stateRows.push([territory,s.state_name,s.gsdp_lakh_crore??null,...rawMetrics(s),s.sales_share_percentage??null]);(s.staff_details||[]).forEach(u=>{stateStaffRows.push([territory,s.state_name,u.staff_id,u.staff_name,u.department,...rawMetrics(u)]);(u.families||[]).forEach(f=>familyRows.push([territory,s.state_name,u.staff_id,u.staff_name,u.department,f.family_id,f.family_name,...rawMetrics(f)]));});};
            territories.forEach(t=>{(t.states||[]).forEach(s=>appendState(t.territory_name,s));(t.staff_performance||[]).forEach(u=>staffRows.push([t.territory_name,u.rank,u.staff_id,u.staff_name,u.department,...rawMetrics(u),u.sales_share_percentage]));});
            unmapped.forEach(s=>appendState("Unmapped",s));
            add("States",["Territory","State","GSDP (lakh crore)",...metricHeaders,"Sales Share %"],stateRows);
            add("Staff Performance",["Territory","Rank","Staff ID","Staff","Department",...metricHeaders,"Sales Share %"],staffRows);
            add("State Staff",["Territory","State","Staff ID","Staff","Department",...metricHeaders],stateStaffRows);
            add("Family Sales",["Territory","State","Staff ID","Staff","Department","Family ID","Family",...metricHeaders],familyRows);
            XLSX.writeFile(wb,`BDM_Territory_Sales_${applied.start_date||"All"}_to_${applied.end_date||"All"}.xlsx`);toast.success("Excel exported successfully");
        }catch(e){toast.error("Excel export failed: "+e.message);}finally{setExporting(false);}
    };
    return <React.Fragment><div className="page-content"><div className="container-fluid">
        <Breadcrumbs title="Reports" breadcrumbItem="BDM Territory Sales Report"/>
        <Card><CardBody><CardTitle tag="h5">Report Filters</CardTitle>{filterError&&<Alert color="warning">{filterError}</Alert>}
            <form onSubmit={apply}><Row>
                {[["start_date","Start Date"],["end_date","End Date"]].map(([key,label])=><Col lg={3} md={6} key={key}><FormGroup><Label for={key}>{label}</Label><Input id={key} type="date" value={filters[key]} onChange={e=>setFilters(p=>({...p,[key]:e.target.value}))}/></FormGroup></Col>)}
                {select("family_id","Families",families)}{select("territory_id","Territories",[1,2,3,4].map(id=>({id,name:`Territory-${id}`})))}
                {select("state_id","States",states)}{select("department","Departments",["BDM","BDO"].map(id=>({id,name:id})))}
                {select("staff_id","Staff",staff.filter(s=>!filters.department||String(s.department_name??s.department).toUpperCase()===filters.department))}
                <Col lg={3} md={6} className="d-flex align-items-center gap-2"><Button color="primary" type="submit" disabled={loadingFilters}>Apply</Button><Button color="secondary" type="button" onClick={reset}>Reset</Button><Button color="info" type="button" onClick={()=>setRefresh(x=>x+1)}>Refresh</Button></Col>
            </Row></form>{loadingFilters&&<small className="text-muted">Loading filter options...</small>}
        </CardBody></Card>
        {loading?<div className="text-center py-5"><Spinner color="primary"/> <p>Loading territory sales report...</p></div>:error?<Alert color="danger">{error} <Button size="sm" onClick={()=>setRefresh(x=>x+1)}>Retry</Button></Alert>:report&&<>
            <Row><SummaryCard label="Total Sales" value={money(summary.total_sales)} color="success"/><SummaryCard label="Total Orders" value={num(summary.total_orders)}/><SummaryCard label="Total Quantity" value={num(summary.total_quantity)} color="info"/><SummaryCard label="Territories" value={num(summary.total_territories)}/><SummaryCard label="Mapped Sales" value={money(summary.mapped_sales)} color="success"/><SummaryCard label="Unmapped Sales" value={money(summary.unmapped_sales)} color="danger"/></Row>
            <Card><CardBody><CardTitle tag="h5">India Market Summary ({market.gsdp_year})</CardTitle><ReportTable headers={["GSDP (₹ lakh crore)","BDM","BDO","Micro Packs","Selling Points"]} rows={[[num(market.total_gsdp_lakh_crore),num(market.total_bdm),num(market.total_bdo),num(market.total_micro_packs),num(market.total_selling_points)]]}/></CardBody></Card>
            <Card><CardBody><CardTitle tag="h5">Territory Sales Overview</CardTitle><ReportTable headers={["Territory","Zone","GSDP (₹ lakh crore)","Market Share","Active States","Active BDM","Active BDO",...metricHeaders,"Sales Share"]} rows={territories.map(t=>[<Badge style={{backgroundColor:t.color}}>{t.territory_name}</Badge>,t.zone,gsdp(t.gsdp_lakh_crore),pct(t.market_share_percentage),`${t.active_states}/${t.total_allocated_states}`,num(t.active_bdm_count),num(t.active_bdo_count),...metrics(t),pct(t.sales_share_percentage)])}/></CardBody></Card>
            {territories.map(t=><Card key={t.territory_id}><CardBody><details open><summary style={{color:t.color,fontWeight:700,fontSize:18}}>{t.territory_name} — {t.zone} | {money(t.total_sales)}</summary>
                <p className="text-muted mt-3">Allocated BDO: {t.allocated_bdo} | Micro Packs: {t.allocated_micro_packs} | Selling Points: {t.allocated_selling_points}</p>
                <h5 className="mt-3">State-wise Sales</h5><ReportTable headers={["State","GSDP (₹ lakh crore)",...metricHeaders,"Sales Share","Staff Details"]} rows={(t.states||[]).map(s=>[s.state_name,gsdp(s.gsdp_lakh_crore),...metrics(s),pct(s.sales_share_percentage),<details><summary>View staff ({s.staff_details?.length||0})</summary><StateDetails state={s}/></details>])}/>
                <h5 className="mt-4">Staff Performance Ranking</h5><ReportTable headers={["Rank","Staff","Department",...metricHeaders,"Sales Share"]} rows={(t.staff_performance||[]).map(s=>[s.rank,s.staff_name,s.department,...metrics(s),pct(s.sales_share_percentage)])}/>
            </details></CardBody></Card>)}
            {unmapped.length>0&&<Card><CardBody><CardTitle tag="h5" className="text-danger">Unmapped States</CardTitle>{unmapped.map((s,i)=><StateDetails key={i} state={s}/>)}</CardBody></Card>}
        </>}
    </div></div><Button color="success" disabled={exporting||loading||!report} onClick={exportToExcel} style={{position:"fixed",right:25,bottom:25,zIndex:9999,borderRadius:50,padding:"12px 22px",fontWeight:600,boxShadow:"0 4px 12px rgba(0,0,0,0.2)"}}>{exporting?<><Spinner size="sm"/> Exporting...</>:"Excel"}</Button></React.Fragment>;
};
export default BDMTerritorySalesReport;
