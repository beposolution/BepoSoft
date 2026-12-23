import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { Alert, Button, Card, CardBody, Col, Label, Row, Spinner, Table } from "reactstrap";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import XLSX from "xlsx-js-style";

const API_URL = `${import.meta.env.VITE_APP_KEY.replace(/\/?$/, "/")}reports/sales/all-in-one/`;
const SECTIONS = [
    { key: "invoice_wise", title: "A. Invoice Wise (Master)", color: "#102F47", header: "#102F47", width: 12 },
    { key: "state_wise", title: "B. State Wise", color: "#E87D24", header: "#FCE8D0", width: 4, nameKey: "state_name", name: "State" },
    { key: "bdo_wise", title: "C. BDO Wise", color: "#BF141C", header: "#F8E1E2", width: 4, nameKey: "bdo_name", name: "BDO Name" },
    { key: "customer_wise", title: "D. Customer Wise (Top)", color: "#147044", header: "#D9EBD3", width: 4, nameKey: "customer_name", name: "Customer Name" },
    { key: "product_wise", title: "E. Product Wise", color: "#102F47", header: "#D8E1F0", width: 12, nameKey: "product_name", name: "Product" },
];

const REPORT_TITLE = "MEXPO - SALES REPORT - ALL IN ONE SHEET";
const REPORT_SUBTITLE = "Invoice Wise + State Wise + BDO Wise + Customer Wise | Bills | Qty | Volume";

const localToday = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const number = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
const integer = (value) => number(value).toLocaleString("en-IN");
const money = (value) => number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (value) => `${number(value).toFixed(2)}%`;
const dateText = (value) => String(value || "").slice(0, 10);
const errorText = (error) => error?.response?.data?.message || error?.message || "Unable to fetch the sales report.";

const getReport = async (token, dates, section, page, signal, familyId = null) => {
    const response = await axios.get(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
            start_date: dates.start,
            end_date: dates.end,
            section,
            ...(section !== "all" ? { page } : {}),
            ...(familyId != null ? { family_id: familyId } : {}),
        },
        signal,
    });
    if (response.data?.status !== "success" || !response.data?.data) {
        throw new Error(response.data?.message || "Invalid sales report response.");
    }
    return response.data;
};

const normalizePage = (page, pageNumber = 1) => {
    if (!page || !Array.isArray(page.results)) throw new Error("Invalid pagination response.");
    return {
        rows: page.results,
        count: number(page.count),
        next: page.next || null,
        page: pageNumber,
    };
};

const rowId = (section, row) => section === "invoice_wise" ? row.order_id
    : section === "product_wise" ? row.product_id : row.id;

const headersFor = (section) => section.key === "invoice_wise"
    ? ["S.No", "Invoice No", "Date", "Customer Name", "State", "BDO Name", "Product Name", "Qty", "Price (Rs)", "Volume (Rs)"]
    : section.key === "product_wise"
        ? ["Rank", "Product Name", "Bills", "Qty", "Volume (Rs)", "% Volume", "Avg Price (Rs)"]
        : [section.name, "Bills", "Qty", "Volume (Rs)", "%"];

function exportRows(section, rows) {
    if (section.key === "invoice_wise") {
        return rows.flatMap((order) => {
            const items = order.items?.length ? order.items : [null];
            return items.map((item, index) => [
                index === 0 ? order.rank : "",
                index === 0 ? order.invoice_no : "",
                index === 0 ? dateText(order.date) : "",
                index === 0 ? order.customer_name : "",
                index === 0 ? order.state : "",
                index === 0 ? order.bdo_name : "",
                item?.product_name || "",
                item ? number(item.qty) : "",
                item ? number(item.price) : "",
                item ? number(item.volume) : "",
            ]);
        });
    }

    return rows.map((row) => [
        ...(section.key === "product_wise" ? [row.rank] : []), row[section.nameKey], number(row.bills), number(row.qty),
        number(row.volume), number(row.percentage) / 100,
        ...(section.key === "product_wise" ? [number(row.avg_price)] : []),
    ]);
}

function totalsFor(section, summary) {
    if (section.key === "invoice_wise") {
        return ["", "TOTAL", "", "", "", "", "", number(summary.total_qty), "", number(summary.product_line_volume)];
    }
    const product = section.key === "product_wise";
    const volume = number(product ? summary.product_line_volume : summary.total_volume);
    return [
        ...(product ? [""] : []), "TOTAL", number(summary.total_bills), number(summary.total_qty), volume,
        volume !== 0 ? 1 : 0,
        ...(product ? [number(summary.total_qty) ? volume / number(summary.total_qty) : 0] : []),
    ];
}

// One Excel worksheet matching the reference: A across the top, B/C/D
// side by side, E across the bottom. 41 narrow columns form a common grid.
function buildSalesWorksheet(allRows, summary, dates, familyName) {
    const sheet = {};
    const merges = [];
    const heights = [];
    const LAST_COL = 40;
    const border = { style: "thin", color: { rgb: "000000" } };
    const grid = { top: border, bottom: border, left: border, right: border };
    const colors = { total: "FFF2CC", alternate: "F2F2F2", text: "222222", red: "A90000" };

    function cellStyle({ fill = "FFFFFF", bold = false, color = colors.text, align = "left", size = 10, bordered = true } = {}) {
        return {
            font: { name: "Arial", sz: size, bold, color: { rgb: color } },
            fill: { patternType: "solid", fgColor: { rgb: fill } },
            alignment: { horizontal: align, vertical: "center", wrapText: true },
            ...(bordered ? { border: grid } : {}),
        };
    }

    function writeCell(r, c, value, style, format) {
        const cell = { t: typeof value === "number" ? "n" : "s", v: value ?? "", s: style };
        if (format && cell.t === "n") cell.z = format;
        sheet[XLSX.utils.encode_cell({ r, c })] = cell;
    }

    function mergeRect(r1, c1, r2, c2) {
        if (r2 > r1 || c2 > c1) merges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
    }

    function writeSpan(r, start, end, value, style, format, merge = true) {
        for (let c = start; c <= end; c++) writeCell(r, c, c === start ? value : "", style, format);
        if (merge) mergeRect(r, start, r, end);
    }

    function spans(section, offset = 0) {
        const widths = section.key === "invoice_wise" ? [2,4,3,6,4,5,6,2,4,5]
            : section.key === "product_wise" ? [3,12,4,4,7,5,6]
                : [4,2,2,3,2];
        let col = offset;
        return widths.map((width) => {
            const result = [col, col + width - 1];
            col += width;
            return result;
        });
    }

    function writeTableRow(r, section, values, kind, offset = 0, alternate = false, skipMerge = []) {
        const labels = headersFor(section);
        spans(section, offset).forEach(([start, end], i) => {
            const value = values[i] ?? "";
            const header = kind === "header";
            const total = kind === "total";
            const invoice = section.key === "invoice_wise";
            const fill = header ? section.header.slice(1) : total ? colors.total
                : invoice && i === 9 ? colors.total : alternate ? colors.alternate : "FFFFFF";
            const style = cellStyle({
                fill, bold: header || total,
                color: header && invoice ? "FFFFFF" : total && value === "TOTAL" ? colors.red : colors.text,
                align: header ? "center" : typeof value === "number" ? "right" : "left",
            });
            const format = !header && labels[i].includes("%") ? "0.00%"
                : !header && labels[i].includes("(Rs)") ? "#,##0.00" : undefined;
            writeSpan(r, start, end, value, style, format, !skipMerge.includes(i));
        });
        heights[r] = { hpt: kind === "header" ? 30 : 27 };
    }

    function title(r, section, offset = 0, width = 13) {
        writeSpan(r, offset, offset + width - 1, section.title.toUpperCase(),
            cellStyle({ fill: section.color.slice(1), bold: true, color: "FFFFFF", size: 12 }));
        heights[r] = { hpt: 26 };
    }

    let row = 0;
    writeSpan(row, 0, LAST_COL, `MEXPO - SALES REPORT - ${familyName.toUpperCase()}`, cellStyle({ bold: true, size: 19, align: "center", bordered: false }));
    heights[row++] = { hpt: 35 };
    writeSpan(row, 0, LAST_COL, REPORT_SUBTITLE, cellStyle({ bold: true, color: colors.red, align: "center", bordered: false }));
    heights[row++] = { hpt: 26 };
    writeSpan(row, 0, LAST_COL, `Date: ${dates.start} to ${dates.end} | Department: ${familyName}`,
        cellStyle({ bold: true, align: "center", bordered: false }));
    heights[row++] = { hpt: 24 };
    row++;

    // A. Invoice master. One physical row per product; invoice metadata is
    // merged across that invoice's rows (never duplicate a bill amount).
    const invoice = SECTIONS[0];
    title(row++, invoice, 0, 14);
    writeTableRow(row++, invoice, headersFor(invoice), "header");
    const invoiceStart = row;
    const grouped = allRows.invoice_wise || [];
    grouped.forEach((order, index) => {
        const first = row;
        const metadata = [0,1,2,3,4,5];
        const lines = exportRows(invoice, [order]);
        lines.forEach((values) => writeTableRow(row++, invoice, values, "body", 0, index % 2 === 1, metadata));
        metadata.forEach((i) => {
            const [c1,c2] = spans(invoice)[i];
            mergeRect(first,c1,row-1,c2);
        });
    });
    while (row - invoiceStart < 10) writeTableRow(row++, invoice, [], "body", 0, (row - invoiceStart - 1) % 2 === 1);
    writeTableRow(row++, invoice, totalsFor(invoice, summary), "total");
    row++;

    // B/C/D share the same rows and finish on the same total line.
    const middle = SECTIONS.slice(1,4);
    const middleRows = middle.map((section) => exportRows(section, allRows[section.key] || []));
    const middleHeight = Math.max(8, ...middleRows.map((rows) => rows.length));
    middle.forEach((section,i) => title(row,section,i * 14,13));
    row++;
    middle.forEach((section,i) => writeTableRow(row,section,headersFor(section),"header",i*14));
    row++;
    for (let i=0;i<middleHeight;i++,row++) {
        middle.forEach((section,j) => writeTableRow(row,section,middleRows[j][i] || [],"body",j*14));
    }
    middle.forEach((section,i) => writeTableRow(row,section,totalsFor(section,summary),"total",i*14));
    row += 2;

    // E. Product ranking across the full width.
    const product = SECTIONS[4];
    title(row++,product,0,11);
    writeTableRow(row++,product,headersFor(product),"header");
    const products = exportRows(product,allRows.product_wise || []);
    for (let i=0;i<Math.max(7,products.length);i++) writeTableRow(row++,product,products[i] || [],"body");
    writeTableRow(row++,product,totalsFor(product,summary),"total");
    row++;

    const totalStyle = cellStyle({ bold:true, color:colors.red, bordered:false, size:11 });
    const amountStyle = cellStyle({ bold:true, color:colors.red, bordered:false, align:"right", size:11 });
    writeSpan(row,0,4,"TOTAL BILLS:",totalStyle);
    writeSpan(row,5,8,number(summary.total_bills),amountStyle);
    writeSpan(row,9,13,"TOTAL QTY:",totalStyle);
    writeSpan(row,14,17,number(summary.total_qty),amountStyle);
    writeSpan(row,18,29,"TOTAL VOLUME (Rs):",totalStyle);
    writeSpan(row,30,LAST_COL,number(summary.total_volume),amountStyle,"#,##0.00");
    heights[row++]={hpt:27};
    writeSpan(row,0,LAST_COL,`${summary.volumes_match ? "All volume totals match" : "Volume reconciliation"} | Product line volume (Rs): ${money(summary.product_line_volume)} | Invoice minus product volume (Rs): ${money(summary.volume_difference)}`,totalStyle);
    heights[row++]={hpt:24};
    writeSpan(row,0,LAST_COL,"A/E volume = Qty × Price | B/C/D volume = invoice total | % = section volume ÷ corresponding grand volume × 100. Product bill counts may overlap.",
        cellStyle({ bordered:false, bold:true }));
    heights[row++]={hpt:28};
    if (row > 1048576) throw new Error("Report exceeds the Excel worksheet row limit. Select a shorter date range.");

    sheet["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:row-1,c:LAST_COL}});
    sheet["!merges"]=merges;
    sheet["!rows"]=heights;
    sheet["!cols"]=Array.from({length:41},()=>({wch:4.8}));
    return sheet;
}

function ReportTotalRow({ section, summary }) {
    const values = totalsFor(section, summary);
    const headers = headersFor(section);
    return (
        <tr className="sales-table-total">
            {values.map((value, index) => (
                <td key={index} className={typeof value === "number" ? "sales-number" : ""}>
                    {value === "" ? "" : typeof value !== "number" ? value
                        : headers[index].includes("%") ? pct(value * 100)
                            : headers[index].includes("(Rs)") ? money(value) : integer(value)}
                </td>
            ))}
        </tr>
    );
}

function InvoiceRows({ rows }) {
    return rows.map((order) => {
        const items = order.items?.length ? order.items : [null];
        return (
            <React.Fragment key={rowId("invoice_wise", order)}>
                {items.map((item, index) => (
                    <tr key={index} className={`${number(order.rank) % 2 === 0 ? "sales-alt" : ""} ${index > 0 ? "sales-invoice-cont" : ""}`}>
                        {index === 0 && <>
                            <td rowSpan={items.length}>{order.rank}</td>
                            <td rowSpan={items.length} className="fw-semibold">{order.invoice_no || "-"}</td>
                            <td rowSpan={items.length}>{dateText(order.date)}</td>
                            <td rowSpan={items.length}>{order.customer_name}</td>
                            <td rowSpan={items.length}>{order.state}</td>
                            <td rowSpan={items.length}>{order.bdo_name}</td>
                        </>}
                        <td>{item?.product_name || "-"}</td>
                        <td className="sales-number">{item ? integer(item.qty) : "-"}</td>
                        <td className="sales-number">{item ? money(item.price) : "-"}</td>
                        <td className="sales-number sales-invoice-total">{item ? money(item.volume) : "-"}</td>
                    </tr>
                ))}
            </React.Fragment>
        );
    });
}

function GroupRows({ section, rows }) {
    return rows.map((row) => (
        <tr key={rowId(section.key, row)}>
            {section.key === "product_wise" && <td>{row.rank}</td>}
            <td>{row[section.nameKey]}</td>
            <td className="sales-number">{integer(row.bills)}</td>
            <td className="sales-number">{integer(row.qty)}</td>
            <td className="sales-number fw-semibold">{money(row.volume)}</td>
            <td className="sales-number">{pct(row.percentage)}</td>
            {section.key === "product_wise" && <td className="sales-number">{money(row.avg_price)}</td>}
        </tr>
    ));
}

function ReportSection({ section, page, summary, busy, error, onLoad }) {
    const scrollRef = useRef(null);
    const sentinelRef = useRef(null);
    const hasNext = Boolean(page.next);

    // Each table has an independent vertical scroll container.
    // IntersectionObserver prefetches the next page near the bottom.
    useEffect(() => {
        if (!hasNext || busy || error || !scrollRef.current || !sentinelRef.current) return;
        if (typeof IntersectionObserver === "undefined") return;
        const observer = new IntersectionObserver(
            (entries) => { if (entries.some((entry) => entry.isIntersecting)) onLoad(section.key); },
            { root: scrollRef.current, rootMargin: "0px 0px 160px 0px", threshold: 0 }
        );
        observer.observe(sentinelRef.current);
        return () => observer.disconnect();
    }, [hasNext, busy, error, onLoad, section.key, page.rows.length]);

    const handleScroll = (event) => {
        const element = event.currentTarget;
        if (!busy && !error && hasNext &&
            element.scrollHeight - element.scrollTop - element.clientHeight < 160) {
            onLoad(section.key);
        }
    };
    const product = section.key === "product_wise";
    const invoice = section.key === "invoice_wise";
    const headers = headersFor(section);
    const lineCount = invoice
        ? page.rows.reduce((sum, order) => sum + Math.max(1, order.items?.length || 0), 0)
        : page.rows.length;
    const widths = invoice ? [4,10,8,16,9,12,16,6,9,10]
        : product ? [7,30,11,11,18,9,14] : [36,14,14,24,12];
    const minRows = invoice ? 10 : product ? 7 : 8;
    const blankRows = hasNext ? 0 : Math.max(0, minRows - Math.max(1, lineCount));

    return (
        <section className={`sales-section ${section.width === 4 ? "sales-middle" : "sales-wide"} sales-${section.key}`}
            style={{ "--sales-header": section.header, "--sales-header-text": invoice ? "#FFFFFF" : "#333333" }}>
                <div className="sales-section-heading" style={{ backgroundColor: section.color }}>
                    <h5 className="m-0">{section.title.toUpperCase()}</h5>
                </div>
                <div>
                    <div ref={scrollRef} onScroll={handleScroll} className="sales-scroll" tabIndex={0}
                        aria-label={`${section.title} scrollable report`}>
                        <Table bordered className={`sales-table mb-0 ${invoice ? "sales-invoice-table" : ""}`}>
                            <colgroup>{widths.map((width,i) => <col key={i} style={{width:`${width}%`}} />)}</colgroup>
                            <thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
                            <tbody>
                                {page.rows.length === 0 ? <tr><td colSpan={headers.length} className="text-center py-4 text-muted">No records found</td></tr>
                                    : invoice ? <InvoiceRows rows={page.rows} /> : <GroupRows section={section} rows={page.rows} />}
                                {Array.from({length:blankRows},(_,i) => <tr className="sales-blank" aria-hidden="true" key={`blank-${i}`}>
                                    {headers.map((header) => <td key={header}>&nbsp;</td>)}
                                </tr>)}
                            </tbody>
                            <tfoot><ReportTotalRow section={section} summary={summary} /></tfoot>
                        </Table>
                        <div ref={sentinelRef} className="sales-scroll-status" aria-live="polite">
                            {busy ? <><Spinner size="sm" className="me-2" />Loading more...</>
                                : error ? <><span className="text-danger me-2">{error}</span><Button size="sm" color="outline-danger" onClick={() => onLoad(section.key)}>Retry</Button></>
                                    : hasNext ? <Button color="link" size="sm" onClick={() => onLoad(section.key)}>Load more</Button>
                                        : page.rows.length > 0 ? "All records loaded" : ""}
                        </div>
                    </div>
                    <div className="px-1 py-2 small sales-count">
                        Showing {integer(page.rows.length)} of {integer(page.count)} {invoice ? "invoices" : "records"}
                        {product && " · Product bill counts may overlap"}
                    </div>
                </div>
        </section>
    );
}

function ReportResults({ token, dates, familyId, familyName }) {
    const [pages, setPages] = useState(null);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [initialError, setInitialError] = useState("");
    const [busy, setBusy] = useState({});
    const [errors, setErrors] = useState({});
    const [attempt, setAttempt] = useState(0);
    const controller = useRef(null);
    const locks = useRef(new Set());

    useEffect(() => {
        const current = new AbortController();
        controller.current = current;
        locks.current.clear();
        setLoading(true);
        setInitialError("");
        setPages(null);
        setSummary(null);
        setBusy({});
        setErrors({});

        const fetchInitial = async () => {
            try {
                if (!token) throw new Error("Please log in again.");
                const report = await getReport(token, dates, "all", 1, current.signal, familyId);
                const firstPages = Object.fromEntries(SECTIONS.map(({ key }) => [key, normalizePage(report.data[key])]));
                if (!current.signal.aborted) {
                    setSummary(report.summary || {});
                    setPages(firstPages);
                }
            } catch (error) {
                if (!current.signal.aborted) setInitialError(errorText(error));
            } finally {
                if (!current.signal.aborted) setLoading(false);
            }
        };
        fetchInitial();
        return () => current.abort();
    }, [token, dates.start, dates.end, familyId, attempt]);

    const loadMore = useCallback(async (section) => {
        const old = pages?.[section];
        const current = controller.current;
        if (!old?.next || !current || current.signal.aborted || locks.current.has(section)) return;
        locks.current.add(section);
        setBusy((previous) => ({ ...previous, [section]: true }));
        setErrors((previous) => ({ ...previous, [section]: "" }));
        try {
            // Switch to single-section pagination. Do not follow arbitrary
            // absolute next URLs or send the token to a different host.
            const nextPage = old.page + 1;
            const report = await getReport(token, dates, section, nextPage, current.signal, familyId);
            const next = normalizePage(report.data[section], nextPage);
            if (current.signal.aborted) return;
            setPages((previous) => {
                const existing = previous[section];
                if (existing.page >= nextPage) return previous;
                const seen = new Set(existing.rows.map((row) => rowId(section, row)));
                const appended = next.rows.filter((row) => {
                    const id = rowId(section, row);
                    if (seen.has(id)) return false;
                    seen.add(id);
                    return true;
                });
                return { ...previous, [section]: { ...next, rows: [...existing.rows, ...appended] } };
            });
        } catch (error) {
            if (!current.signal.aborted) setErrors((previous) => ({ ...previous, [section]: errorText(error) }));
        } finally {
            if (!current.signal.aborted) {
                locks.current.delete(section);
                setBusy((previous) => ({ ...previous, [section]: false }));
            }
        }
    }, [pages, token, dates.start, dates.end, familyId]);

    if (loading) return <Card><CardBody className="text-center py-5"><Spinner color="primary" /><div className="mt-3">Loading sales report...</div></CardBody></Card>;
    if (initialError) return <Alert color="danger">{initialError} <Button color="danger" size="sm" className="ms-2" onClick={() => setAttempt((value) => value + 1)}>Retry</Button></Alert>;
    if (!pages || !summary) return null;

    return (
        <>
            <div className="sales-paper">
                <header className="sales-paper-header">
                    <h2>{REPORT_TITLE}</h2>
                    <h3 className="sales-family-title">{familyName}</h3>
                    <p className="sales-paper-subtitle">{REPORT_SUBTITLE}</p>
                    <div className="sales-paper-period">Date: {dates.start} to {dates.end} | Department: {familyName}</div>
                </header>
                <div className="sales-layout">
                    {SECTIONS.map((section) => <ReportSection key={section.key} section={section}
                        page={pages[section.key]} summary={summary}
                        busy={Boolean(busy[section.key])} error={errors[section.key]}
                        onLoad={loadMore} />)}
                </div>
                <div className="sales-grand-total">
                    <span>TOTAL BILLS: {integer(summary.total_bills)}</span>
                    <span>TOTAL QTY: {integer(summary.total_qty)}</span>
                    <span>TOTAL VOLUME (Rs): {money(summary.total_volume)}</span>
                    <span>{summary.volumes_match ? "All volume totals match" : "See volume difference below"}</span>
                </div>
                <p className="sales-reconciliation">
                    Product line volume (Rs): {money(summary.product_line_volume)}
                    {" | "}Invoice minus product volume (Rs): {money(summary.volume_difference)}
                </p>
                <p className="sales-report-note">
                    A/E volume = Qty × Price | B/C/D volume = invoice total | % = section volume ÷ corresponding grand volume × 100.
                    Product bill counts can overlap.
                </p>
            </div>
        </>
    );
}


// Discover every family with matching sales, using the same visibility and
// date filters as the report. The API returns 50 families at a time.
async function fetchFamilies(token, dates, signal) {
    let pageNumber = 1;
    const families = new Map();
    while (true) {
        const report = await getReport(token, dates, "family_wise", pageNumber, signal);
        const page = normalizePage(report.data.family_wise, pageNumber);
        for (const row of page.rows) {
            const id = row.family_id ?? row.id;
            if (id == null) throw new Error("Family report is missing a family ID.");
            families.set(String(id), { id, name: row.family_name || `Family ${id}` });
        }
        if (!page.next) break;
        pageNumber++;
    }
    return [...families.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// Fetch every page for one family independently of what is visible on screen.
async function fetchFamilyExport(token, dates, familyId, signal) {
    const first = await getReport(token, dates, "all", 1, signal, familyId);
    const allRows = {};
    for (const section of SECTIONS) {
        let page = normalizePage(first.data[section.key]);
        const seen = new Set();
        const rows = [];
        while (true) {
            for (const row of page.rows) {
                const id = rowId(section.key, row);
                if (!seen.has(id)) {
                    seen.add(id);
                    rows.push(row);
                }
            }
            if (!page.next) break;
            const nextPage = page.page + 1;
            const next = await getReport(token, dates, section.key, nextPage, signal, familyId);
            page = normalizePage(next.data[section.key], nextPage);
        }
        allRows[section.key] = rows;
    }
    return { allRows, summary: first.summary || {} };
}

// Excel limits sheet names to 31 characters and does not allow duplicates
// (even if the capitalization differs) or these punctuation characters.
function uniqueSheetName(name, used) {
    const clean = String(name || "Department").replace(/[\\/:?*\[\]]/g, " ")
        .replace(/[\u0000-\u001f]/g, " ").trim().replace(/^'+|'+$/g, "").trim();
    const base = !clean || clean.toLowerCase() === "history" ? "Department" : clean;
    let result = base.slice(0, 31).replace(/'+$/g, "").trim() || "Department";
    let index = 2;
    while (used.has(result.toLowerCase())) {
        const suffix = ` (${index++})`;
        result = base.slice(0, 31 - suffix.length).trimEnd() + suffix;
    }
    used.add(result.toLowerCase());
    return result;
}

function FamilySalesReports({ token, dates }) {
    const [families, setFamilies] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [familyError, setFamilyError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [exporting, setExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState("");
    const controller = useRef(null);
    const exportLock = useRef(false);

    useEffect(() => {
        const current = new AbortController();
        controller.current = current;
        setLoading(true);
        setFamilyError("");
        setFamilies([]);
        setSelectedId(null);

        const load = async () => {
            try {
                if (!token) throw new Error("Please log in again.");
                const result = await fetchFamilies(token, dates, current.signal);
                if (!current.signal.aborted) setFamilies(result);
            } catch (error) {
                if (!current.signal.aborted) setFamilyError(errorText(error));
            } finally {
                if (!current.signal.aborted) setLoading(false);
            }
        };
        load();
        return () => current.abort();
    }, [token, dates.start, dates.end, attempt]);

    const selected = families.find((family) => String(family.id) === String(selectedId));
    const familyName = selected?.name || "ALL DEPARTMENTS";

    const exportReport = async () => {
        const current = controller.current;
        if (!current || current.signal.aborted || !families.length || exportLock.current) return;
        exportLock.current = true;
        setExporting(true);
        const workbook = XLSX.utils.book_new();
        const used = new Set();
        try {
            // Export all eligible families, not only the selected tab.
            for (let i = 0; i < families.length; i++) {
                const family = families[i];
                setExportProgress(`Exporting ${i + 1}/${families.length}: ${family.name}`);
                const { allRows, summary } = await fetchFamilyExport(token, dates, family.id, current.signal);
                if (current.signal.aborted) return;
                const worksheet = buildSalesWorksheet(allRows, summary, dates, family.name);
                XLSX.utils.book_append_sheet(workbook, worksheet, uniqueSheetName(family.name, used));
            }
            if (current.signal.aborted) return;
            XLSX.writeFile(workbook, `MEXPO_Sales_Report_${dates.start}_to_${dates.end}.xlsx`);
            toast.success("Department-wise report exported successfully");
        } catch (error) {
            if (!current.signal.aborted) toast.error(errorText(error));
        } finally {
            exportLock.current = false;
            if (!current.signal.aborted) {
                setExporting(false);
                setExportProgress("");
            }
        }
    };

    if (loading) return <Card><CardBody className="text-center py-4"><Spinner color="primary" /><div className="mt-2">Loading departments...</div></CardBody></Card>;
    if (familyError) return <Alert color="danger">{familyError} <Button color="danger" size="sm" className="ms-2" onClick={() => setAttempt((value) => value + 1)}>Retry</Button></Alert>;

    return (
        <>
            <div className="sales-family-toolbar mb-3">
                <div className="sales-family-buttons" role="group" aria-label="Sales department">
                    <Button type="button" color={selectedId == null ? "primary" : "light"}
                        aria-pressed={selectedId == null} onClick={() => setSelectedId(null)}>
                        All Departments
                    </Button>
                    {families.map((family) => {
                        const active = String(selectedId) === String(family.id);
                        return <Button key={family.id} type="button" color={active ? "primary" : "light"}
                            aria-pressed={active} onClick={() => setSelectedId(family.id)}>
                            {family.name}
                        </Button>;
                    })}
                </div>
                <Button type="button" color="success" disabled={exporting || !families.length} onClick={exportReport}>
                    {exporting ? "Exporting..." : "Export Excel"}
                </Button>
            </div>
            {exportProgress && <div className="text-muted mb-2" role="status">{exportProgress}</div>}
            {/* Remount on family change: abort older requests and reset scroll/pagination. */}
            <ReportResults key={selectedId == null ? "all" : `family-${selectedId}`}
                token={token} dates={dates} familyId={selected?.id ?? null} familyName={familyName} />
        </>
    );
}

export default function AllInOneSalesReport() {
    const token = localStorage.getItem("token");
    const [today] = useState(localToday);
    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);
    const [applied, setApplied] = useState({ start: today, end: today, version: 0 });

    const applyFilter = (event) => {
        event.preventDefault();
        if (!fromDate || !toDate) return toast.error("Please select both dates.");
        if (fromDate > toDate) return toast.error("Start Date cannot be greater than End Date.");
        setApplied((previous) => ({ start: fromDate, end: toDate, version: previous.version + 1 }));
    };

    const resetToday = () => {
        const date = localToday();
        setFromDate(date);
        setToDate(date);
        setApplied((previous) => ({ start: date, end: date, version: previous.version + 1 }));
    };

    return (
        <div className="page-content mexpo-sales-report">
            <style>{`
                .mexpo-sales-report .sales-family-toolbar { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:12px; }
                .mexpo-sales-report .sales-family-buttons { display:flex; flex:1 1 280px; flex-wrap:wrap; gap:8px; }
                .mexpo-sales-report .sales-family-buttons .btn { font-weight:600; white-space:normal; text-align:center; }
                .mexpo-sales-report .sales-family-title { color:#102f47; font-size:20px; font-weight:700; margin:0 0 10px; }
                .mexpo-sales-report .sales-paper { background:#fff; color:#222; padding:26px 22px; border:1px solid #e2e2e2; font-family:Arial,sans-serif; }
                .mexpo-sales-report .sales-paper-header { text-align:center; margin-bottom:19px; }
                .mexpo-sales-report .sales-paper-header h2 { color:#111; font-size:clamp(19px,2.1vw,29px); font-weight:800; margin:0 0 16px; }
                .mexpo-sales-report .sales-paper-subtitle { color:#a90000; font-size:13px; font-weight:700; margin:0 0 5px; }
                .mexpo-sales-report .sales-paper-period { color:#111; font-size:14px; font-weight:700; }
                .mexpo-sales-report .sales-layout { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; align-items:start; }
                .mexpo-sales-report .sales-section { background:#fff; color:#222; min-width:0; }
                .mexpo-sales-report .sales-wide { grid-column:1/-1; }
                .mexpo-sales-report .sales-middle { min-width:0; }
                .mexpo-sales-report .sales-middle .sales-scroll { max-height:380px; }
                .mexpo-sales-report .sales-middle .sales-table { min-width:330px; font-size:11px; }
                .mexpo-sales-report .sales-middle .sales-table th,.mexpo-sales-report .sales-middle .sales-table td { padding:6px 4px; }
                .mexpo-sales-report .sales-middle .sales-table thead th { white-space:normal; height:38px; }
                .mexpo-sales-report .sales-middle .sales-table td { height:32px; }
                .mexpo-sales-report .sales-middle .sales-table td:first-child { min-width:90px; overflow-wrap:anywhere; }
                .mexpo-sales-report .sales-blank td { height:32px; }
                .mexpo-sales-report .sales-section-heading { display:inline-block; max-width:100%; border:1px solid #111; color:#fff; padding:7px 12px; margin-bottom:2px; }
                .mexpo-sales-report .sales-section-heading h5 { color:#fff; font-size:15px; font-weight:700; }
                .mexpo-sales-report .sales-scroll { overflow:auto; max-height:460px; }
                .mexpo-sales-report .sales-table { width:100%; font-size:13px; vertical-align:middle; table-layout:fixed; min-width:560px; border-collapse:separate; border-spacing:0; border:0; color:#222; }
                .mexpo-sales-report .sales-invoice-table { min-width:1150px; }
                .mexpo-sales-report .sales-table th,.mexpo-sales-report .sales-table td { padding:7px 9px; border:0!important; border-right:1px solid #222!important; border-bottom:1px solid #222!important; vertical-align:middle; box-shadow:none; }
                .mexpo-sales-report .sales-table tr > :first-child { border-left:1px solid #222!important; }
                .mexpo-sales-report .sales-table .sales-invoice-cont > :first-child { border-left:0!important; }
                .mexpo-sales-report .sales-table thead th { position:sticky; top:0; z-index:2; background:var(--sales-header)!important; color:var(--sales-header-text)!important; border-top:1px solid #222!important; font-weight:700; white-space:nowrap; text-align:center; }
                .mexpo-sales-report .sales-table tbody td { background:#fff; color:#222; overflow-wrap:anywhere; }
                .mexpo-sales-report .sales-alt > td,.mexpo-sales-report .sales-invoice-table .sales-blank:nth-child(even) td { background:#f2f2f2!important; }
                .mexpo-sales-report .sales-table .sales-number { text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; }
                .mexpo-sales-report .sales-table .sales-invoice-total,.mexpo-sales-report .sales-invoice-table .sales-blank td:last-child { background:#fff2cc!important; color:#222; }
                .mexpo-sales-report .sales-table-total td { position:sticky; bottom:0; background:#fff2cc!important; color:#a90000!important; font-weight:700; z-index:1; }
                .mexpo-sales-report .sales-table-total td.sales-number { color:#222!important; }
                .mexpo-sales-report .sales-scroll-status { min-height:30px; display:flex; align-items:center; justify-content:center; padding:4px; font-size:12px; color:#555; }
                .mexpo-sales-report .sales-count { color:#555; }
                .mexpo-sales-report .sales-grand-total { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px 22px; background:#fff; color:#a90000; padding:16px 0 8px; font-size:14px; font-weight:700; }
                .mexpo-sales-report .sales-reconciliation { color:#a90000; margin:10px 0 4px; font-size:13px; font-weight:700; }
                .mexpo-sales-report .sales-report-note { color:#333; font-size:12px; margin:0; }
                @media(max-width:1199px) { .mexpo-sales-report .sales-layout { grid-template-columns:1fr; } }
                @media(max-width:767px) { .mexpo-sales-report .sales-paper { padding:14px 10px; } }
            `}</style>
            <ToastContainer position="top-right" autoClose={3000} />
            <Card className="mb-4">
                <CardBody>
                    <form onSubmit={applyFilter}>
                        <Row className="align-items-end g-3">
                            <Col sm={6} lg={3}>
                                <Label htmlFor="sales-from">Start Date</Label>
                                <input id="sales-from" required className="form-control" type="date"
                                    value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
                            </Col>
                            <Col sm={6} lg={3}>
                                <Label htmlFor="sales-to">End Date</Label>
                                <input id="sales-to" required className="form-control" type="date"
                                    value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} />
                            </Col>
                            <Col lg={3} className="d-flex flex-wrap gap-2">
                                <Button type="submit" color="primary">Filter</Button>
                                <Button type="button" color="secondary" outline onClick={resetToday}>Today</Button>
                            </Col>
                        </Row>
                    </form>
                </CardBody>
            </Card>
            {/* Remounting cancels stale requests and resets all pagination
                and scroll positions whenever the user applies a filter. */}
            <FamilySalesReports key={`${applied.start}:${applied.end}:${applied.version}`} token={token} dates={applied} />
        </div>
    );
}
