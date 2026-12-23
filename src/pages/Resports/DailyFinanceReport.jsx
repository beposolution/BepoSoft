import React, { useEffect, useState } from "react";
import axios from "axios";
import { Alert, Button, Card, CardBody, Col, Label, Row, Spinner, Table } from "reactstrap";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import XLSX from "xlsx-js-style";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";

// VITE_APP_KEY is the API base URL, e.g. https://bepocart.in/api/.
const API_BASE = (import.meta.env.VITE_APP_KEY || "https://bepocart.in/api/").replace(/\/+$/, "");
const DEFAULT_ENDPOINT = `${API_BASE}/finance/report/company/all/`;
const FIELDS = ["opening_balance", "credit", "debit", "closing_balance"];
const SUMMARY_ROWS = [
  ["Opening Balance (Cash + Bank + UPI)", "opening_balance"],
  ["Income / Collection (+)", "credit"],
  ["Expense / Payment (-)", "debit"],
  ["CLOSING BALANCE = Opening + Income - Expense", "closing_balance"],
  ["Customer Receivable (Lena Hai)", "customer_receivable"],
  ["Supplier Payable (Dena Hai)", "supplier_payable"],
];
const BANK_HEADERS = ["S.No", "Bank Name", "A/c No (Last 4)", "Opening (Rs)", "Income (+)", "Expense (-)", "Closing (Rs)"];
const COLORS = ["#102F47", "#147044", "#E87D24", "#605A84"];
const today = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};
const numeric = v => {
  if (v == null || typeof v === "boolean" || String(v).trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const money = v => {
  const n = numeric(v);
  return n === null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
const cents = v => numeric(v) === null ? null : Math.round(numeric(v) * 100);
const last4 = v => v == null || String(v).trim() === "" ? "—" : String(v).slice(-4);
const errorMessage = e => e?.response?.data?.message || e?.message || "Unable to fetch finance report.";
const letter = i => i < 26 ? String.fromCharCode(65 + i) : letter(Math.floor(i / 26) - 1) + letter(i % 26);
const companyPriority = name => {
  const s = String(name || "").toUpperCase();
  return s.includes("MEXPO GLOBAL") ? 0 : s.includes("BEPOSITIVE") ? 1 : s.includes("MICHAEL EXPORT") ? 2 : 3;
};
const companyColor = (company, i) => COLORS[companyPriority(company.company_name)] || COLORS[i % COLORS.length];
const bankTitle = (company, i) => `${letter(i + 1)}. ${company.company_name} - BANK ACCOUNTS (${company.banks.length})`;
const dayText = (start, end) => start === end
  ? new Date(`${start}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long" }) : "Date range";
const optionalTotal = (report, field) => {
  if (numeric(report[field]) !== null) return numeric(report[field]);
  const values = report.companies.map(c => cents(c[field]));
  return values.length && values.every(v => v !== null) ? values.reduce((a, b) => a + b, 0) / 100 : null;
};
function normalizeReport(result) {
  if (result?.status !== "success" || !result.data || !Array.isArray(result.data.companies)) {
    throw new Error(result?.message || "Invalid finance report response.");
  }
  const data = result.data;
  // Exclude the test company before rendering, exporting or calculating totals.
  const companies = data.companies
    .filter(company =>
      String(company.company_id) !== "4" &&
      String(company.company_name || "").trim().toLowerCase() !== "test company"
    )
    .map(company => {
      if (!Array.isArray(company.banks)) throw new Error("Invalid bank details in finance report.");
      return { ...company, banks: [...company.banks] };
    })
    .sort((a,b) => companyPriority(a.company_name) - companyPriority(b.company_name));

  const report = { ...data, companies, start_date: result.start_date, end_date: result.end_date };

  if (companies.length !== data.companies.length) {
    report.total_companies = companies.length;
    report.total_banks = companies.reduce((sum, company) => sum + company.banks.length, 0);

    // Recompute visible-company totals, including any non-zero hidden balances.
    // Unknown amounts remain unavailable rather than silently becoming zero.
    for (const field of [...FIELDS, "customer_receivable", "supplier_payable"]) {
      const values = companies.map(company => cents(company[field]));
      report[field] = values.every(value => value !== null)
        && (values.length > 0 || FIELDS.includes(field))
        ? values.reduce((sum, value) => sum + value, 0) / 100
        : null;
    }
  }
  return report;
}

// Check monetary amounts in integer paise to avoid floating-point discrepancies.
function reconciliation(report) {
  const issues = [];
  const checkEquation = (row, label) => {
    const [o,c,d,b] = FIELDS.map(f => cents(row[f]));
    if ([o,c,d,b].some(v => v === null)) issues.push(`${label}: missing or invalid balance.`);
    else if (o+c-d !== b) issues.push(`${label}: closing balance does not reconcile.`);
  };
  const checkTotals = (parent, children, label) => {
    for (const field of FIELDS) {
      const total = cents(parent[field]);
      const values = children.map(row => cents(row[field]));
      if (total === null || values.some(v => v === null)) continue;
      if (values.reduce((sum,v) => sum+v,0) !== total) issues.push(`${label}: ${field.replaceAll("_"," ")} differs from detail total.`);
    }
  };
  checkEquation(report, "Grand total");
  checkTotals(report, report.companies, "Grand total");
  if (numeric(report.total_companies) !== null && Number(report.total_companies) !== report.companies.length)
    issues.push("Company count differs from the returned company list.");
  if (numeric(report.total_banks) !== null && Number(report.total_banks) !== report.companies.reduce((n,c)=>n+c.banks.length,0))
    issues.push("Bank count differs from the returned account list.");
  report.companies.forEach(company => {
    checkEquation(company, company.company_name);
    checkTotals(company, company.banks, company.company_name);
    if (numeric(company.total_banks) !== null && Number(company.total_banks) !== company.banks.length)
      issues.push(`${company.company_name}: bank count differs from the account list.`);
    company.banks.forEach(bank => checkEquation(bank, `${company.company_name} / ${bank.name}`));
  });
  return issues;
}

function buildWorkbook(report, dates, preparedBy, checkedBy, remarks) {
  const sheet = {}, merges = [], heights = [], widths = [];
  const n = report.companies.length;
  const totalCols = Math.max(24, n + 9);
  const bankSpans = [1, 5, 3, 4, 3, 4, totalCols - 20];
  const summarySpans = [8, ...Array.from({length:n+1}, (_, i) =>
    Math.floor((totalCols-8)/(n+1)) + (i < (totalCols-8)%(n+1) ? 1 : 0))];
  const border = { style:"thin", color:{rgb:"222222"} };
  const grid = {top:border,bottom:border,left:border,right:border};
  const style = ({fill="FFFFFF", color="222222", bold=false, align="left", size=11, bordered=true}={}) => ({
    font:{name:"Arial",sz:size,bold,color:{rgb:color}},
    fill:{patternType:"solid",fgColor:{rgb:fill}},
    alignment:{horizontal:align,vertical:"center",wrapText:true},
    ...(bordered ? {border:grid} : {}),
  });
  let r=0;
  const span = (start, length, value, s, format) => {
    for(let c=start; c<start+length; c++){
      const v=c===start ? (value ?? "—") : "";
      const cell={t:typeof v==="number"?"n":"s",v,s};
      if(format && cell.t==="n") cell.z=format;
      sheet[XLSX.utils.encode_cell({r,c})]=cell;
    }
    if(length>1) merges.push({s:{r,c:start},e:{r,c:start+length-1}});
  };
  const full=(v,s,h=26)=>{span(0,totalCols,v,s);heights[r++]={hpt:h};};
  const title=(v,color)=>full(v,style({fill:color.replace("#",""),color:"FFFFFF",bold:true,size:12}),28);
  const tableRow=(spans, values, kind="body", amountStart=1)=>{
    let c=0;
    spans.forEach((w,i)=>{
      const header=kind==="header", total=kind==="total";
      const numericColumn=!header && i>=amountStart;
      span(c,w,values[i],style({
        fill:header?"D8E1F0":total?"FFF2CC":"FFFFFF",
        bold:header||total,
        color:total&&i<amountStart?"A90000":"222222",
        align:header?"center":numericColumn?"right":"left"
      }),numericColumn?'#,##0.00;[Red](#,##0.00);0.00':undefined);
      c+=w;
    });
    heights[r++]={hpt:kind==="header"?38:27};
  };
  full(`DAILY FINANCE REPORT - ${n} COMPANIES`,style({bold:true,size:19,align:"center",bordered:false}),36);
  full(report.companies.map(c=>c.company_name).join(" | "),style({bold:true,color:"A90000",align:"center",bordered:false}),38);
  full(`Date: ${dates.start} to ${dates.end} | Day: ${dayText(dates.start,dates.end)} | Prepared By: ${preparedBy || "________"} | Checked By: ${checkedBy || "________"}`,style({bold:true,align:"center",bordered:false}),36);
  r++;
  title("A. COMPANY WISE SUMMARY","#102F47");
  tableRow(summarySpans,["Particulars",...report.companies.map(c=>c.company_name),"TOTAL"],"header");
  SUMMARY_ROWS.forEach(([label,field])=>tableRow(summarySpans,[label,...report.companies.map(c=>numeric(c[field])),optionalTotal(report,field)],field==="closing_balance"?"total":"body"));
  r++;
  report.companies.forEach((company,i)=>{
    title(bankTitle(company,i),companyColor(company,i));
    tableRow(bankSpans,BANK_HEADERS,"header",3);
    company.banks.forEach((bank,j)=>tableRow(bankSpans,[j+1,bank.name,last4(bank.account_number),...FIELDS.map(f=>numeric(bank[f]))],"body",3));
    tableRow(bankSpans,["","TOTAL","",...FIELDS.map(f=>numeric(company[f]))],"total",3);
    r++;
  });
  const issues=reconciliation(report);
  full("Closing = Opening + Income - Expense | Each company detail total must match Section A.",style({color:"A90000",bold:true,bordered:false}),28);
  full(issues.length ? "RECONCILIATION: "+issues.length+" issue(s) found" : "RECONCILIATION: All reported totals match",style({color:issues.length?"A90000":"147044",bold:true,bordered:false}));
  issues.forEach(issue=>full(issue,style({color:"A90000",bordered:false}),32));
  full("Remarks: "+(remarks || "________________________________________"),style({bold:true,bordered:false}),32);
  report.companies.forEach(c=>full(`Signature - ${c.company_name}: ________________________`,style({bold:true,bordered:false})));
  full("Manager: ________________________",style({bold:true,bordered:false}));
  sheet["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:r-1,c:totalCols-1}});
  sheet["!merges"]=merges; sheet["!rows"]=heights;
  for(let i=0;i<totalCols;i++) widths.push({wch:6});
  sheet["!cols"]=widths;
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,sheet,"Daily Finance Report");
  return wb;
}

// Direct PDF download. The same normalized (filtered) data drives all exports.
function buildFinancePdf(report, dates, preparedBy, checkedBy, remarks) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;
  const pdfMoney = value => numeric(value) === null ? "-" : money(value);
  const rgb = hex => (hex.match(/[a-f\d]{2}/gi) || []).map(value => parseInt(value,16));
  let y = 12;

  const ensureSpace = height => {
    if (y + height > pageHeight - 15) { doc.addPage(); y = 12; }
  };
  const paragraph = (value, { size=9, bold=false, color=[34,34,34] }={}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(value), contentWidth);
    const lineHeight = size * 0.45;
    for (const line of lines) {
      ensureSpace(lineHeight + 2);
      doc.text(line, margin, y);
      y += lineHeight;
    }
    y += 2;
  };
  const sectionTitle = (title, color) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(title, contentWidth - 6);
    const h = 6 + lines.length * 4.6;
    // Reserve space for the heading, table header and at least one row.
    ensureSpace(h + 26);
    doc.setFillColor(...rgb(color));
    doc.rect(margin, y, contentWidth, h, "F");
    doc.setTextColor(255,255,255);
    doc.text(lines, margin+3, y+5.3, {lineHeightFactor:1.18});
    y += h + 2;
  };
  const table = (head, body, { columns, amountStart=1, closingRow=-1, foot }={}) => {
    autoTable(doc,{
      startY:y,
      margin:{top:12,right:margin,bottom:16,left:margin},
      tableWidth:contentWidth,
      head:[head],
      body,
      ...(foot ? {foot:[foot], showFoot:"lastPage"} : {}),
      theme:"grid",
      showHead:"everyPage",
      rowPageBreak:"avoid",
      styles:{font:"helvetica",fontSize:8.5,cellPadding:2.5,overflow:"linebreak",lineWidth:0.22,lineColor:[37,37,37],textColor:[34,34,34],valign:"middle"},
      headStyles:{fillColor:[216,225,240],textColor:[34,34,34],fontStyle:"bold",halign:"center"},
      footStyles:{fillColor:[255,242,204],textColor:[34,34,34],fontStyle:"bold"},
      columnStyles:columns,
      didParseCell:({section,row,column,cell})=>{
        if (section==="body" || section==="foot") {
          if (column.index >= amountStart) {
            cell.styles.halign="right";
            if (String(cell.raw).startsWith("-") && String(cell.raw)!=="-") cell.styles.textColor=[169,0,0];
          }
          if (section==="body" && row.index===closingRow) {
            cell.styles.fillColor=[255,242,204];
            cell.styles.fontStyle="bold";
            if (column.index===0) cell.styles.textColor=[169,0,0];
          }
          if (section==="foot" && column.index===1) cell.styles.textColor=[169,0,0];
        }
      }
    });
    y = doc.lastAutoTable.finalY + 6;
  };

  doc.setFont("helvetica","bold");
  doc.setFontSize(17);
  doc.setTextColor(17,17,17);
  doc.text(`DAILY FINANCE REPORT - ${report.companies.length} COMPANIES`,pageWidth/2,y,{align:"center"});
  y+=9;
  paragraph(report.companies.map(c=>c.company_name).join(" | "),{size:10,bold:true,color:[169,0,0]});
  paragraph(`Date: ${dates.start} to ${dates.end} | Day: ${dayText(dates.start,dates.end)} | Prepared By: ${preparedBy || "________"} | Checked By: ${checkedBy || "________"}`,{bold:true});
  y+=2;

  sectionTitle("A. COMPANY WISE SUMMARY","#102F47");
  const companyWidth=(contentWidth-92)/(report.companies.length+1);
  const summaryColumns={0:{cellWidth:92}};
  for(let i=1;i<=report.companies.length+1;i++) summaryColumns[i]={cellWidth:companyWidth};
  table(
    ["Particulars",...report.companies.map(c=>c.company_name),"TOTAL"],
    SUMMARY_ROWS.map(([label,field])=>[label,...report.companies.map(c=>pdfMoney(c[field])),pdfMoney(optionalTotal(report,field))]),
    {columns:summaryColumns,closingRow:SUMMARY_ROWS.findIndex(([,field])=>field==="closing_balance")}
  );
  report.companies.forEach((company,i)=>{
    sectionTitle(bankTitle(company,i),companyColor(company,i));
    const shares=[0.06,0.24,0.14,0.14,0.14,0.14,0.14];
    const columns=Object.fromEntries(shares.map((share,index)=>[index,{cellWidth:contentWidth*share}]));
    columns[0].halign="center";
    columns[2].halign="center";
    table(BANK_HEADERS,
      company.banks.length
        ? company.banks.map((bank,j)=>[j+1,bank.name,last4(bank.account_number)==="—"?"-":last4(bank.account_number),...FIELDS.map(f=>pdfMoney(bank[f]))])
        : [["","No accounts found","","","","",""]],
      {columns,amountStart:3,foot:["","TOTAL","",...FIELDS.map(f=>pdfMoney(company[f]))]}
    );
  });

  paragraph("Closing = Opening + Income - Expense | Each company total closing must match Section A closing.",{bold:true,color:[169,0,0]});
  const issues=reconciliation(report);
  paragraph(issues.length ? `RECONCILIATION: ${issues.length} issue(s) found` : "All reported balances and detail totals reconcile.",{bold:true,color:issues.length?[169,0,0]:[20,112,68]});
  issues.forEach(issue=>paragraph(issue,{color:[169,0,0]}));
  paragraph("Remarks: "+(remarks||"________________________________________"),{bold:true});
  report.companies.forEach(company=>paragraph(`Signature - ${company.company_name}: ________________________`,{bold:true}));
  paragraph("Manager: ________________________",{bold:true});

  const pages=doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){
    doc.setPage(i);
    doc.setFont("helvetica","normal");
    doc.setFontSize(8);
    doc.setTextColor(100,100,100);
    doc.text(`Page ${i} of ${pages}`,pageWidth-margin,pageHeight-7,{align:"right"});
  }
  return doc;
}

function Amount({value}) {
  return <td className={`finance-amount ${numeric(value)<0?"finance-negative":""}`}>{money(value)}</td>;
}
function BankTable({company,index}) {
  return <section className="finance-section">
    <h5 className="finance-section-title" style={{background:companyColor(company,index)}}>{bankTitle(company,index)}</h5>
    <div className="finance-table-scroll">
      <Table bordered className="finance-table finance-bank mb-0">
        <colgroup>{[6,24,14,14,14,14,14].map((w,i)=><col key={i} style={{width:`${w}%`}}/>)}</colgroup>
        <thead><tr>{BANK_HEADERS.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {company.banks.map((bank,i)=><tr key={bank.id ?? i}>
            <td className="finance-center">{i+1}</td><td>{bank.name}</td><td className="finance-center">{last4(bank.account_number)}</td>
            {FIELDS.map(f=><Amount key={f} value={bank[f]}/>)}
          </tr>)}
          {!company.banks.length && <tr><td colSpan={7} className="finance-center">No accounts found</td></tr>}
        </tbody>
        <tfoot><tr className="finance-total"><td></td><td>TOTAL</td><td></td>{FIELDS.map(f=><Amount key={f} value={company[f]}/>)}</tr></tfoot>
      </Table>
    </div>
  </section>;
}

export default function DailyFinanceReport({endpoint=DEFAULT_ENDPOINT}) {
  const token=localStorage.getItem("token");
  const [fromDate,setFromDate]=useState(today);
  const [toDate,setToDate]=useState(today);
  const [applied,setApplied]=useState(()=>({start:today(),end:today(),version:0}));
  const [report,setReport]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [preparedBy,setPreparedBy]=useState("");
  const [checkedBy,setCheckedBy]=useState("");
  const [remarks,setRemarks]=useState("");

  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true); setError(""); setReport(null);
    (async()=>{
      try {
        if(!endpoint) throw new Error("Set VITE_FINANCE_REPORT_ENDPOINT to your finance report API URL.");
        if(!token) throw new Error("Please log in again.");
        const res=await axios.get(endpoint,{
          headers:{Authorization:`Bearer ${token}`},
          params:{start_date:applied.start,end_date:applied.end},
          signal:controller.signal,
        });
        const normalized=normalizeReport(res.data);
        if(!controller.signal.aborted) setReport(normalized);
      } catch(e) {
        if(!controller.signal.aborted) setError(errorMessage(e));
      } finally {
        if(!controller.signal.aborted) setLoading(false);
      }
    })();
    return ()=>controller.abort();
  },[endpoint,token,applied]);

  const applyFilter=e=>{
    e.preventDefault();
    if(!fromDate || !toDate) return toast.error("Please select both dates.");
    if(fromDate>toDate) return toast.error("Start date cannot be after end date.");
    setApplied(p=>({start:fromDate,end:toDate,version:p.version+1}));
  };
  const resetToday=()=>{
    const date=today(); setFromDate(date);setToDate(date);
    setApplied(p=>({start:date,end:date,version:p.version+1}));
  };
  const dates={start:report?.start_date || applied.start,end:report?.end_date || applied.end};
  const exportExcel=()=>{
    if(!report) return;
    try {
      const wb=buildWorkbook(report,dates,preparedBy,checkedBy,remarks);
      XLSX.writeFile(wb,`MEXPO_Finance_Report_${dates.start}_to_${dates.end}.xlsx`);
      toast.success("Finance report exported successfully");
    } catch(e){toast.error(errorMessage(e));}
  };
  const exportPdf=()=>{
    if(!report) return;
    try {
      const pdf=buildFinancePdf(report,dates,preparedBy,checkedBy,remarks);
      pdf.save(`MEXPO_Finance_Report_${dates.start}_to_${dates.end}.pdf`);
      toast.success("Finance PDF downloaded successfully");
    } catch(e){toast.error(errorMessage(e));}
  };
  const issues=report?reconciliation(report):[];
  return <div className="page-content mexpo-finance-report">
    <style>{`
      .mexpo-finance-report .finance-paper{background:#fff;color:#222;border:1px solid #ddd;padding:26px 22px;font-family:Arial,sans-serif}
      .finance-paper .finance-header{text-align:center;margin-bottom:22px}
      .finance-paper .finance-header h2{color:#111;font-size:clamp(20px,2.4vw,30px);font-weight:800;margin:0 0 20px}
      .finance-paper .finance-company-line{font-size:14px;font-weight:700;color:#a90000;margin:0 0 8px;overflow-wrap:anywhere}
      .finance-paper .finance-meta{font-size:13px;font-weight:700;color:#111;line-height:1.6}
      .finance-paper .finance-section{margin:0 0 19px;min-width:0}
      .finance-paper .finance-section-title{display:inline-block;color:white;border:1px solid #111;padding:8px 12px;margin:0 0 2px;font-size:15px;font-weight:700;max-width:100%;overflow-wrap:anywhere}
      .finance-paper .finance-table-scroll{overflow-x:auto}
      .finance-paper .finance-table{border-collapse:collapse;table-layout:fixed;width:100%;min-width:780px;font-size:13px;color:#222}
      .finance-paper .finance-table th,.finance-paper .finance-table td{border:1px solid #252525!important;padding:8px;vertical-align:middle;overflow-wrap:anywhere;box-shadow:none;background:#fff;color:#222}
      .finance-paper .finance-table th{background:#d8e1f0!important;font-weight:700;text-align:center}
      .finance-paper .finance-table .finance-amount{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
      .finance-paper .finance-table .finance-amount.finance-negative{color:#a90000}
      .finance-paper .finance-table .finance-center{text-align:center}
      .finance-paper .finance-table .finance-total td{background:#fff2cc!important;font-weight:700}
      .finance-paper .finance-table .finance-total td:first-child,.finance-paper .finance-bank .finance-total td:nth-child(2){color:#a90000}
      .finance-paper .finance-note{font-size:13px;font-weight:700;color:#a90000;margin:2px 0 12px}
      .finance-paper .finance-signatures{display:flex;flex-wrap:wrap;gap:20px;font-size:13px;font-weight:700;margin-top:22px}
      .finance-paper .finance-remarks{white-space:pre-wrap;overflow-wrap:anywhere}
      @media(max-width:767px){.mexpo-finance-report .finance-paper{padding:14px 10px}}
      @media print{
        body *{visibility:hidden}
        .mexpo-finance-report .finance-paper,.mexpo-finance-report .finance-paper *{visibility:visible}
        .mexpo-finance-report .finance-paper{position:absolute;left:0;top:0;width:100%;padding:0;border:0;color:#000}
        .finance-paper .finance-table-scroll{overflow:visible}
        .finance-paper .finance-table{min-width:0!important;font-size:9px}
        .finance-paper .finance-table .finance-amount{white-space:normal}
        .finance-paper .finance-table td,.finance-paper .finance-table th{padding:4px}
        .finance-paper .finance-table thead{display:table-header-group}
        .finance-paper .finance-table tr{break-inside:avoid}
        .finance-paper .finance-section-title{break-after:avoid}
        .finance-paper{print-color-adjust:exact;-webkit-print-color-adjust:exact}
      }
    `}</style>
    <ToastContainer position="top-right" autoClose={3000}/>
    <Card className="mb-4"><CardBody><form onSubmit={applyFilter}>
      <Row className="align-items-end g-3">
        <Col sm={6} lg={3}><Label htmlFor="finance-start">Start Date</Label><input id="finance-start" className="form-control" type="date" required value={fromDate} onChange={e=>setFromDate(e.target.value)}/></Col>
        <Col sm={6} lg={3}><Label htmlFor="finance-end">End Date</Label><input id="finance-end" className="form-control" type="date" required min={fromDate} value={toDate} onChange={e=>setToDate(e.target.value)}/></Col>
        <Col lg={3} className="d-flex gap-2"><Button color="primary" type="submit">Filter</Button><Button color="secondary" outline type="button" onClick={resetToday}>Today</Button></Col>
      </Row>
     
    </form></CardBody></Card>
    {loading?<Card><CardBody className="text-center py-5"><Spinner color="primary"/><div className="mt-3">Loading finance report...</div></CardBody></Card>:
      error?<Alert color="danger">{error} <Button color="danger" size="sm" onClick={()=>setApplied(p=>({...p,version:p.version+1}))}>Retry</Button></Alert>:
      report&&<>
        <div className="d-flex flex-wrap justify-content-end gap-2 mb-3"><Button color="secondary" onClick={()=>window.print()}>Print</Button><Button color="success" onClick={exportExcel}>Export Excel</Button><Button color="danger" onClick={exportPdf}>Download PDF</Button></div>
        <div className="finance-paper">
          <header className="finance-header">
            <h2>DAILY FINANCE REPORT - {report.companies.length} COMPANIES</h2>
            <p className="finance-company-line">{report.companies.map(c=>c.company_name).join(" | ")}</p>
            <div className="finance-meta">Date: {dates.start}{dates.start!==dates.end?` to ${dates.end}`:""} | Day: {dayText(dates.start,dates.end)} | Prepared By: {preparedBy||"________"} | Checked By: {checkedBy||"________"}</div>
          </header>
          <section className="finance-section">
            <h5 className="finance-section-title" style={{background:"#102F47"}}>A. COMPANY WISE SUMMARY</h5>
            <div className="finance-table-scroll"><Table bordered className="finance-table mb-0" style={{minWidth:Math.max(780,300+150*(report.companies.length+1))}}>
              <colgroup><col style={{width:"32%"}}/>{Array.from({length:report.companies.length+1},(_,i)=><col key={i} style={{width:`${68/(report.companies.length+1)}%`}}/>)}</colgroup>
              <thead><tr><th scope="col">Particulars</th>{report.companies.map((c,i)=><th scope="col" key={c.company_id??i}>{c.company_name}</th>)}<th scope="col">TOTAL</th></tr></thead>
              <tbody>{SUMMARY_ROWS.map(([label,field])=><tr key={field} className={field==="closing_balance"?"finance-total":""}>
                <td>{label}</td>{report.companies.map((c,i)=><Amount key={c.company_id??i} value={c[field]}/>)}<Amount value={optionalTotal(report,field)}/>
              </tr>)}</tbody>
            </Table></div>
          </section>
          {report.companies.map((company,index)=><BankTable key={company.company_id??index} company={company} index={index}/>)}
          <p className="finance-note">Closing = Opening + Income - Expense | Each company total closing must match Section A closing.</p>
          {issues.length?<Alert color="warning"><strong>Reconciliation issues ({issues.length})</strong><ul className="mb-0">{issues.map((issue,i)=><li key={i}>{issue}</li>)}</ul></Alert>:<p className="text-success fw-bold">All reported balances and detail totals reconcile.</p>}
          <p className="finance-remarks"><strong>Remarks:</strong> {remarks||"________________________________________"}</p>
          <div className="finance-signatures">{report.companies.map((c,i)=><span key={c.company_id??i}>{c.company_name}: __________</span>)}<span>Manager: __________</span></div>
        </div>
      </>}
  </div>;
}
