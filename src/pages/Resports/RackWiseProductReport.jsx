import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Card, CardBody, Col, Row, Table, Button, Input, Badge, Alert, Spinner, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import axios from "axios";
import { toast } from "react-toastify";
import XLSX from "xlsx-js-style";
import { saveAs } from "file-saver";
const DEFAULT = { warehouseId: "", rackName: "", start: "", end: "", pageSize: 50 };
const SUMMARY = {
    total_warehouses: "Warehouses", total_racks: "Racks", total_products: "Products",
    total_records: "Records", total_rack_stock: "Rack Stock", total_rack_lock: "Quantities in Invoices",
    total_available_stock: "Available Stock", total_usable_stock: "Usable Stock",
    total_damaged_stock: "Damaged Stock", total_partially_damaged_stock: "Partially Damaged Stock",
    total_liquidation_stock: "Liquidation Stock", total_orders: "Orders",
    total_order_items: "Order Items", total_order_quantity: "Order Quantity",
    total_lock_order_difference: "Lock / Order Difference",
};
const PRODUCT_FIELDS = {
    warehouse_id: "Warehouse ID",
    size: "Size", color: "Color", unit: "Unit", hsn_code: "HSN Code",
    order_quantity: "Order Quantity", total_orders: "Orders", total_order_items: "Order Items",
    lock_order_difference: "Lock / Order Difference",
};
const RACK_FIELDS = ["warehouse_id", "warehouse_name", "rack_id", "rack_name", "total_products", "total_columns", "column_names", "total_rack_stock", "total_rack_lock", "total_available_stock", "total_orders", "total_order_quantity"];
const STOCK_FIELDS = ["rack_id", "rack_name", "column_name", "usability", "rack_stock", "rack_lock", "available_stock"];
const ORDER_FIELDS = ["invoice", "order_date", "status", "customer_name", "order_id", "order_item_id", "product_name", "product_id", "size", "color", "order_item_quantity", "quantity", "rack_name", "column_name"];
const PRODUCT_EXPORT = ["report_row", "warehouse_id", "warehouse_name", "rack_id", "rack_name", "column_name", "product_id", "product_name", "size", "color", "unit", "hsn_code", "rack_stock", "rack_lock", "available_stock", "order_quantity", "total_orders", "total_order_items", "lock_order_difference", "has_inventory_record"];
const CONTEXT_FIELDS = ["warehouse_id", "warehouse_name", "rack_id", "rack_name", "column_name", "product_id", "product_name", "size", "color"];
const text = (v, fallback = "—") => v == null || String(v).trim() === "" ? fallback : String(v);
const count = (v) => v == null ? "—" : String(v).trim() !== "" && Number.isFinite(Number(v)) ? Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 }) : text(v);
const nonZero = v => Number.isFinite(Number(v)) && Number(v) !== 0;
const dateDisplay = v => {
    if (!v)
        return "—"; const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v); return Number.isNaN(d.getTime()) ? text(v) : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const list = v => {
    if (!Array.isArray(v) || v.some(x => !x || typeof x !== "object" || Array.isArray(x)))
        throw new Error("Invalid record list in API response."); return v;
};
const query = f => Object.fromEntries(Object.entries({ warehouse_id: f.warehouseId, rack_name: f.rackName.trim(), start_date: f.start, end_date: f.end }).filter(([, v]) => v !== ""));
const sameFilters = (a, b) => JSON.stringify(query(a)) === JSON.stringify(query(b)) && a.pageSize === b.pageSize;
const message = e => e?.response?.status === 401 || e?.response?.status === 403 ? "Session expired or access restricted. Please log in again." : e?.code === "ECONNABORTED" ? "Request timed out. Please check your connection and try again." : e?.response?.data?.message || e?.response?.data?.detail || e?.message || "Request failed.";
function parseReport(body, requested) {
    if (body?.status !== "success" || !body.pagination || !body.summary || typeof body.summary !== "object" || Array.isArray(body.summary))
        throw new Error("Invalid rack report response.");
    const p = body.pagination;
    const read = k => {
        const v = p[k]; if (v == null || !/^\d+$/.test(String(v)) || !Number.isSafeInteger(Number(v)))
            throw new Error(`Invalid pagination field: ${k}.`); return Number(v);
    };
    const page = read("current_page"), pageSize = read("page_size"), totalRecords = read("total_records"), totalPages = read("total_pages");
    if (page !== requested || page < 1 || pageSize < 1 || (totalPages > 0 && page > totalPages) || typeof p.has_next !== "boolean" || typeof p.has_previous !== "boolean")
        throw new Error("Invalid report pagination.");
    const records = list(body.data);
    records.forEach(r => { list(r.stock_details ?? []); list(r.orders ?? []); });
    if (records.length > totalRecords || (p.has_next && (!records.length || page >= totalPages)))
        throw new Error("Invalid report record count.");
    return { summary: body.summary, racks: list(body.rack_summary ?? []), records, page, pageSize, totalRecords, totalPages, hasNext: p.has_next, hasPrevious: p.has_previous };
}
function checkPage(first, next) {
    if (first.totalRecords !== next.totalRecords || first.totalPages !== next.totalPages || first.pageSize !== next.pageSize)
        throw new Error("The report changed while loading. Refresh and retry.");
}
const fingerprint = rows => JSON.stringify(rows);
function workbook(report, records, filters) {
    const wb = XLSX.utils.book_new();
    const products = [], stock = [], orders = [];
    records.forEach((row, i) => {
        const { stock_details, orders: related, ...rest } = row;
        const context = { report_row: i + 1, ...Object.fromEntries(CONTEXT_FIELDS.map(k => [`report_${k}`, row[k]])) };
        products.push({ ...rest, report_row: i + 1 });
        (stock_details ?? []).forEach(item => stock.push({ ...context, ...item }));
        (related ?? []).forEach(item => orders.push({ ...context, ...item }));
    });
    const scalar = (v, k) => v == null ? "" : Array.isArray(v) ? v.map(x => typeof x === "object" && x !== null ? JSON.stringify(x) : String(x)).join(", ") : typeof v === "object" ? JSON.stringify(v) : (k === "id" || k.endsWith("_id") || k === "hsn_code") ? String(v) : v;
    const add = (name, rows, headers, filter = true) => {
        if (rows.length > 1048576 || headers.length > 16384)
            throw new Error(`${name} exceeds Excel limits. Narrow the filters.`);
        const sheet = XLSX.utils.aoa_to_sheet(rows);
        sheet["!cols"] = headers.map(k => ({ wch: name === "Summary" ? 52 : /name|invoice/.test(k) ? 32 : 22 }));
        if (filter && rows.length > 1)
            sheet["!autofilter"] = { ref: sheet["!ref"] };
        // Excel styling only — keep the original data and export logic.
        const headerColors = {
            "Summary": "172554",
            "Rack Summary": "1D4ED8",
            "Products": "0F766E",
            "Stock Details": "15803D",
            "Related Orders": "6D28D9",
        };
        const headerColor = headerColors[name] || "172554";
        const range = XLSX.utils.decode_range(sheet["!ref"]);
        const borderSide = { style: "thin", color: { rgb: "DCE3EB" } };
        const border = {
            top: borderSide,
            bottom: borderSide,
            left: borderSide,
            right: borderSide,
        };

        for (let r = range.s.r; r <= range.e.r; r++) {
            const isHeader = r === 0 || (name === "Summary" && rows[r]?.[0] === "API SUMMARY FIELD");

            for (let c = range.s.c; c <= range.e.c; c++) {
                const address = XLSX.utils.encode_cell({ r, c });
                const cell = sheet[address];
                if (!cell) continue;

                const field = name === "Summary" ? rows[r]?.[0] : headers[c];
                let background = r % 2 === 0 ? "F1F5F9" : "FFFFFF";
                let foreground = "1E293B";
                let bold = name === "Summary" && c === 0;

                if (!isHeader && (name !== "Summary" || c === 1)) {
                    if (["rack_stock", "total_rack_stock"].includes(field)) {
                        background = "DBEAFE";
                        foreground = "1D4ED8";
                        bold = true;
                    } else if (["rack_lock", "total_rack_lock"].includes(field)) {
                        background = "FEF3C7";
                        foreground = "92400E";
                        bold = true;
                    } else if (["available_stock", "total_available_stock"].includes(field)) {
                        background = "DCFCE7";
                        foreground = "166534";
                        bold = true;
                    } else if (["order_quantity", "total_order_quantity", "order_item_quantity", "quantity"].includes(field)) {
                        background = "EDE9FE";
                        foreground = "6D28D9";
                        bold = true;
                    } else if (["lock_order_difference", "total_lock_order_difference"].includes(field) && nonZero(cell.v)) {
                        background = "FEE2E2";
                        foreground = "B91C1C";
                        bold = true;
                    }
                }

                cell.s = {
                    font: {
                        name: "Calibri",
                        sz: isHeader ? 12 : 11,
                        bold: isHeader || bold,
                        color: { rgb: isHeader ? "FFFFFF" : foreground },
                    },
                    fill: {
                        patternType: "solid",
                        fgColor: { rgb: isHeader ? headerColor : background },
                    },
                    alignment: {
                        vertical: "center",
                        horizontal: isHeader ? "center" : cell.t === "n" ? "right" : "left",
                        wrapText: isHeader,
                    },
                    border,
                };
            }
        }
        // Rename Excel display labels after styling, preserving original data keys.
        const invoiceRackLabel = field => ({
            rack_lock: "Invoice Products in Rack",
            total_rack_lock: "Total Invoice Products in Rack",
        }[field] || field);

        if (name === "Summary") {
            rows.forEach((row, r) => {
                const label = invoiceRackLabel(row[0]);
                if (label !== row[0]) {
                    sheet[XLSX.utils.encode_cell({ r, c: 0 })].v = label;
                }
            });
        } else {
            headers.forEach((field, c) => {
                const label = invoiceRackLabel(field);
                if (label !== field) {
                    sheet[XLSX.utils.encode_cell({ r: 0, c })].v = label;
                    sheet["!cols"][c].wch = 34;
                }
            });
        }
        XLSX.utils.book_append_sheet(wb, sheet, name);
    };
    const excludeExcelField = key => /^(?:report_)?(?:warehouse|rack|product)_id$/i.test(key);
    const q = query(filters);
    add("Summary", [["BEPOSOFT · RACK WISE PRODUCT AND ORDER REPORT", ""], ["Generated At", new Date().toLocaleString("en-GB")], ["Rack Name Filter", q.rack_name || "All racks"], ["From Date", q.start_date || "All dates"], ["To Date", q.end_date || "All dates"], ["Exported Product Records", products.length], ["Exported Stock Detail Rows", stock.length], ["Exported Related Order Rows", orders.length], ["API SUMMARY FIELD", "VALUE"], ...Object.entries(report.summary).filter(([k]) => !excludeExcelField(k)).map(([k, v]) => [k, scalar(v, k)])], ["Field", "Value"], false);
    const table = (name, rows, defaults) => { const keys = [...new Set([...defaults, ...rows.flatMap(Object.keys)])].filter(k => !excludeExcelField(k)); add(name, [keys, ...rows.map(r => keys.map(k => scalar(r[k], k)))], keys); };
    table("Rack Summary", report.racks, RACK_FIELDS);
    table("Products", products, PRODUCT_EXPORT);
    table("Stock Details", stock, ["report_row", "report_warehouse_name", "report_product_id", "report_product_name", ...STOCK_FIELDS]);
    table("Related Orders", orders, ["report_row", "report_warehouse_name", "report_product_id", "report_product_name", ...ORDER_FIELDS]);
    return wb;
}
function ReportTable({ headers, rows }) {
    return <div className="table-responsive">
        <Table bordered striped hover className="mb-0" style={{ fontSize: 13 }}>
            <thead style={{ background: "#f1f5f9", whiteSpace: "nowrap" }}>
                <tr>
                    {headers.map((h, i) => <th key={i}>
                        {h}
                    </th>)}
                </tr>
            </thead>
            <tbody>
                {rows.map((r, i) => <tr key={i}>
                    {r.map((v, j) => <td key={j} style={{ minWidth: 90, maxWidth: 250, overflowWrap: "anywhere" }}>
                        {v}
                    </td>)}
                </tr>)}
            </tbody>
        </Table>
    </div>;
}
function Panel({ title, trailing, children }) {
    return <Card className="mb-3">
        <CardBody>
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <h5 className="mb-0" style={{ color: "#172554", fontWeight: 700 }}>
                    {title}
                </h5>
                {trailing}
            </div>
            {children}
        </CardBody>
    </Card>;
}
function Value({ label, value, warning }) {
    return <Col xs={6} md={4} xl={3} className="mb-3">
        <small className="text-muted">
            {label}
        </small>
        <div className={warning ? "fw-bold text-danger" : "fw-bold"} style={{ overflowWrap: "anywhere" }}>
            {value}
        </div>
    </Col>;
}
function Product({ row }) {
    const stock = row.stock_details ?? [], orders = row.orders ?? [];
    return <details className="border rounded mb-2 p-3">
        <summary style={{ cursor: "pointer", color: "#172554" }}>
            <strong>
                {text(row.product_name)}
            </strong>
            <div className="text-muted small mt-1">
                {text(row.warehouse_name)}
                · Rack
                {text(row.rack_name)}
                ·
                {text(row.column_name)}
            </div>
            <div className="d-flex flex-wrap gap-2 mt-2">
                <Badge color="primary">Stock
                    {count(row.rack_stock)}
                </Badge>
                <Badge color="warning">Quantities in Invoices
                    {count(row.rack_lock)}
                </Badge>
                <Badge color="success">Available
                    {count(row.available_stock)}
                </Badge>
                {nonZero(row.lock_order_difference) && <Badge color="danger">Difference
                    {count(row.lock_order_difference)}
                </Badge>}
            </div>
        </summary>
        <hr />
        <Row>
            {Object.entries(PRODUCT_FIELDS).map(([k, v]) => <Value key={k} label={v} value={text(row[k])} warning={k === "lock_order_difference" && nonZero(row[k])} />)}
            <Value label="Inventory Record" value={row.has_inventory_record === true ? "Present" : row.has_inventory_record === false ? "Missing" : "—"} />
        </Row>
        <h6>Stock Details (
            {stock.length}
            )
        </h6>
        {stock.length ? <ReportTable headers={["Rack", "Column", "Usability", "Stock", "Quantities in Invoices", "Available"]} rows={stock.map(s => STOCK_FIELDS.filter(k => k !== "rack_id").map(k => text(s[k])))} /> : <p className="text-muted">No stock details available.</p>}
        <h6 className="mt-4">Related Orders (
            {orders.length}
            )
        </h6>
        {orders.length ? <ReportTable headers={["Invoice", "Date", "Status", "Customer", "Order ID", "Order Item ID", "Product", "Size", "Color", "Item Qty", "Quantity", "Rack", "Column"]} rows={orders.map(o => ORDER_FIELDS.filter(k => k !== "product_id").map(k => k === "order_date" ? dateDisplay(o[k]) : ["quantity", "order_item_quantity"].includes(k) ? count(o[k]) : text(o[k], ["product_name", "product_id", "size", "color", "rack_name", "column_name"].includes(k) ? text(row[k]) : "—")))} /> : <p className="text-muted">No related orders in the selected date range.</p>}
    </details>;
}
function Choice({ title, options, selected, clearLabel, onClose, onChoose }) {
    const [search, setSearch] = useState("");
    const filtered = options.filter(o => o.label.toLowerCase().includes(search.trim().toLowerCase()));
    return <Modal isOpen toggle={onClose}>
        <ModalHeader toggle={onClose}>
            {title}
        </ModalHeader>
        <ModalBody>
            <Input autoFocus placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
            <div className="list-group mt-3" style={{ maxHeight: "55vh", overflowY: "auto" }}>
                <button type="button" className="list-group-item list-group-item-action" onClick={() => onChoose("")}>
                    {clearLabel}
                </button>
                {filtered.map(o => <button type="button" key={o.value} className={`list-group-item list-group-item-action ${selected === o.value ? "active" : ""}`} onClick={() => onChoose(o.value)}>
                    {o.label}
                    {selected === o.value ? " ✓" : ""}
                </button>)}
                {!filtered.length && <p className="text-muted p-3">No matching options.</p>}
            </div>
        </ModalBody>
        <ModalFooter>
            <Button color="secondary" onClick={onClose}>Cancel</Button>
        </ModalFooter>
    </Modal>;
}
export default function RackWiseProductReport({ onBack }) {
    const token = localStorage.getItem("token")?.trim() || "";
    const base = String(import.meta.env.VITE_APP_KEY || "").replace(/\/+$/, "");
    const root = base.endsWith("/api") ? base : `${base}/api`;
    const [draft, setDraft] = useState({ ...DEFAULT }), [applied, setApplied] = useState({ ...DEFAULT });
    const [warehouses, setWarehouses] = useState([]), [racks, setRacks] = useState([]);
    const [report, setReport] = useState(null), [loading, setLoading] = useState(true), [loadingMore, setLoadingMore] = useState(false), [exporting, setExporting] = useState(false), [exportPages, setExportPages] = useState(0);
    const [lookupsLoading, setLookupsLoading] = useState(true), [lookupError, setLookupError] = useState(""), [error, setError] = useState(""), [moreError, setMoreError] = useState(""), [choice, setChoice] = useState("");
    const generation = useRef(0), mounted = useRef(false), busy = useRef(false), fingerprints = useRef(new Set()), sentinel = useRef(null), controllers = useRef(new Set());
    const disabled = loading || loadingMore || exporting || !token;
    const invalidDates = !!(draft.start && draft.end && draft.start > draft.end);
    const update = (k, v) => setDraft(f => ({ ...f, [k]: v, ...(k === "warehouseId" && v !== f.warehouseId ? { rackName: "" } : {}) }));
    const get = useCallback(async (path, params) => {
        if (!token)
            throw new Error("Authentication required. Please log in again.");
        const controller = new AbortController();
        controllers.current.add(controller);
        try {
            const { data } = await axios.get(`${root}/${path}`, { params, headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, timeout: 45000, signal: controller.signal });
            if (!data || typeof data !== "object")
                throw new Error("Invalid server response.");
            if (data.status != null && data.status !== "success")
                throw new Error(data.message || data.detail || "Request failed.");
            return data;
        }
        finally {
            controllers.current.delete(controller);
        }
    }, [root, token]);
    const requestPage = useCallback(async (page, filters) => parseReport(await get("reports/rack/wise/products/", { ...query(filters), page, page_size: filters.pageSize }), page), [get]);
    const loadLookups = useCallback(async () => {
        setLookupsLoading(true);
        setLookupError("");
        const results = await Promise.allSettled([get("warehouse/add/"), get("rack/add/")]);
        if (!mounted.current)
            return;
        const errors = [];
        results.forEach((r, i) => {
            try {
                if (r.status === "rejected")
                    throw r.reason;
                const body = r.value;
                const rows = list(Array.isArray(body) ? body : body.data ?? body.results);
                const unique = [...new Map(rows.map(x => [i === 0 ? String(x.id) : `${x.warehouse_name}:${x.rack_name}:${x.id}`, x])).values()];
                if (i === 0)
                    setWarehouses(unique);
                else
                    setRacks(unique);
            }
            catch (e) {
                errors.push(`${i === 0 ? "Warehouses" : "Racks"}: ${message(e)}`);
            }
        });
        setLookupError(errors.join("\n"));
        setLookupsLoading(false);
    }, [get]);
    const fetchReport = useCallback(async (filters) => {
        const id = ++generation.current;
        busy.current = true;
        fingerprints.current.clear();
        setLoading(true);
        setLoadingMore(false);
        setError("");
        setMoreError("");
        setReport(null);
        setApplied({ ...filters, rackName: filters.rackName.trim() });
        try {
            const next = await requestPage(1, filters);
            if (!mounted.current || id !== generation.current)
                return;
            if (!next.hasNext && next.records.length !== next.totalRecords)
                throw new Error("The API returned an inconsistent record count.");
            if (next.records.length)
                fingerprints.current.add(fingerprint(next.records));
            setReport(next);
        }
        catch (e) {
            if (mounted.current && id === generation.current)
                setError(message(e));
        }
        finally {
            if (mounted.current && id === generation.current) {
                busy.current = false;
                setLoading(false);
            }
        }
    }, [requestPage]);
    useEffect(() => { document.title = "Rack Wise Product Report | Beposoft"; mounted.current = true; loadLookups(); fetchReport(DEFAULT); return () => { mounted.current = false; generation.current++; controllers.current.forEach(c => c.abort()); controllers.current.clear(); }; }, [loadLookups, fetchReport]);
    const loadMore = useCallback(async (retry = false) => {
        if (busy.current || disabled || !report?.hasNext || (moreError && !retry))
            return;
        const id = generation.current;
        busy.current = true;
        setLoadingMore(true);
        setMoreError("");
        try {
            const next = await requestPage(report.page + 1, applied);
            if (!mounted.current || id !== generation.current)
                return;
            checkPage(report, next);
            const fp = fingerprint(next.records);
            if (!next.records.length || fingerprints.current.has(fp))
                throw new Error("Pagination did not advance. Refresh and try again.");
            const records = [...report.records, ...next.records];
            if (records.length > next.totalRecords || (!next.hasNext && records.length !== next.totalRecords))
                throw new Error("The API returned an inconsistent record count. Refresh and try again.");
            fingerprints.current.add(fp);
            setReport({ ...report, ...next, summary: report.summary, racks: report.racks, records, hasPrevious: false });
        }
        catch (e) {
            if (mounted.current && id === generation.current)
                setMoreError(message(e));
        }
        finally {
            if (mounted.current && id === generation.current) {
                busy.current = false;
                setLoadingMore(false);
            }
        }
    }, [disabled, report, moreError, requestPage, applied]);
    useEffect(() => {
        if (!sentinel.current || !report?.hasNext || disabled || moreError || typeof IntersectionObserver === "undefined")
            return; const observer = new IntersectionObserver(entries => {
                if (entries.some(e => e.isIntersecting))
                    loadMore();
            }, { rootMargin: "350px" }); observer.observe(sentinel.current); return () => observer.disconnect();
    }, [report, disabled, moreError, loadMore]);
    const warehouseOptions = useMemo(() => warehouses.map(w => ({ value: String(w.id), label: `${text(w.name)}${text(w.location, "") ? ` · ${w.location}` : ""}` })), [warehouses]);
    const rackOptions = useMemo(() => {
        const name = text(warehouses.find(w => String(w.id) === draft.warehouseId)?.name, ""); const matches = racks.filter(r => {
            if (!draft.warehouseId)
                return true; const id = r.warehouse_id ?? r.warehouse; if (id != null && typeof id !== "object")
                return String(id) === draft.warehouseId; if (id?.id != null)
                return String(id.id) === draft.warehouseId; return !!name && text(r.warehouse_name, "").trim().toLowerCase() === name.trim().toLowerCase();
        }); return [...new Map(matches.filter(r => text(r.rack_name, "").trim()).map(r => { const value = String(r.rack_name).trim(); const detail = Array.isArray(r.column_names) ? r.column_names.join(", ") : text(r.column_names, ""); return [value, { value, label: `${value}${detail ? ` · ${detail}` : ""}` }]; })).values()];
    }, [warehouses, racks, draft.warehouseId]);
    const apply = () => {
        if (disabled || busy.current)
            return; if (invalidDates) {
                toast.error("From Date cannot be later than To Date.");
                return;
            } fetchReport(draft);
    };
    const clear = () => {
        if (disabled || busy.current)
            return; setDraft({ ...DEFAULT }); fetchReport(DEFAULT);
    };
    const exportExcel = async () => {
        if (disabled || busy.current || !report?.totalRecords)
            return;
        busy.current = true;
        setExporting(true);
        setExportPages(0);
        try {
            const all = [], seen = new Set();
            let first = null, page = 1;
            while (mounted.current) {
                const next = await requestPage(page, applied);
                if (!mounted.current)
                    return;
                if (!first)
                    first = next;
                else
                    checkPage(first, next);
                const fp = fingerprint(next.records);
                if (next.records.length && seen.has(fp))
                    throw new Error("The API repeated a page. Export stopped to avoid duplicate data.");
                if (next.records.length)
                    seen.add(fp);
                all.push(...next.records);
                setExportPages(page);
                if (all.length > first.totalRecords)
                    throw new Error("Invalid export record count.");
                if (!next.hasNext)
                    break;
                if (!next.records.length || page >= next.totalPages)
                    throw new Error("Invalid pagination received. Export stopped.");
                page++;
            }
            if (!mounted.current || !first)
                return;
            if (all.length !== first.totalRecords)
                throw new Error(`Fetched ${all.length} of ${first.totalRecords} records. Please refresh and retry.`);
            if (!all.length) {
                toast.warning("No products to export for the applied filters.");
                return;
            }
            const wb = workbook(first, all, applied);
            const bytes = XLSX.write(wb, { bookType: "xlsx", type: "array" });
            const now = new Date(), pad = n => String(n).padStart(2, "0");
            const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
            saveAs(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Rack_Wise_Products_${stamp}.xlsx`);
            toast.success("Excel exported successfully.");
        }
        catch (e) {
            if (mounted.current)
                toast.error(`Excel export failed. ${message(e)}`);
        }
        finally {
            if (mounted.current) {
                busy.current = false;
                setExporting(false);
            }
        }
    };
    return <div className="page-content">
        <div className="container-fluid" style={{ paddingBottom: 100 }}>
            <Card className="mb-3">
                <CardBody>
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div>
                            <Button color="light" size="sm" className="mb-2" onClick={() => onBack ? onBack() : window.history.back()}>← Back</Button>
                            <h4 className="mb-1">Rack Wise Product Report</h4>
                            <div className="text-muted small">Review rack availability and compare Quantities in Invoices with order quantities.</div>
                        </div>
                        <Button color="success" onClick={exportExcel} disabled={disabled || !report?.totalRecords}>
                            {exporting ? "Exporting…" : "Export Excel"}
                        </Button>
                    </div>
                </CardBody>
            </Card>

            <div className="rounded p-4 mb-3 text-white" style={{ background: "linear-gradient(110deg,#172554,#2563eb)" }}>
                <small style={{ letterSpacing: 1.4 }}>WAREHOUSE INTELLIGENCE</small>
                <h4 className="text-white mt-2">Stock, locks & related orders</h4>
                <div>Review rack availability and compare Quantities in Invoices with order quantities.</div>
            </div>

            <Panel title="Report Filters" trailing={<Badge color="primary">
                {Object.keys(query(applied)).length}
                applied
            </Badge>}>
                {lookupsLoading && <div className="text-muted small mb-2">
                    <Spinner size="sm" />
                    Loading warehouse and rack options…
                </div>}
                {lookupError && <Alert color="warning" style={{ whiteSpace: "pre-line" }}>
                    {lookupError}
                    <div>
                        <Button size="sm" color="link" disabled={lookupsLoading || !token} onClick={loadLookups}>Reload warehouse and rack options</Button>
                    </div>
                </Alert>}

                <Row className="g-3 mb-3">
                    <Col md={3}>
                        <label>Warehouse</label>
                        <Button block outline color="secondary" className="text-start" disabled={disabled || lookupsLoading} onClick={() => setChoice("warehouse")}>
                            {warehouseOptions.find(o => o.value === draft.warehouseId)?.label || "All warehouses"}
                            ▾
                        </Button>
                    </Col>
                    <Col md={3}>
                        <label>Rack Name</label>
                        <div className="d-flex gap-1">
                            <Input value={draft.rackName} placeholder="All racks" disabled={disabled} onChange={e => update("rackName", e.target.value)} onKeyDown={e => {
                                if (e.key === "Enter")
                                    apply();
                            }} />
                            <Button outline color="secondary" disabled={disabled || lookupsLoading} onClick={() => setChoice("rack")}>Choose</Button>
                        </div>
                    </Col>
                    {[["start", "From Date"], ["end", "To Date"]].map(([k, label]) => <Col md={3} key={k}>
                        <label>
                            {label}
                        </label>
                        <div className="d-flex gap-1">
                            <Input type="date" min="1900-01-01" max="2200-12-31" value={draft[k]} disabled={disabled} onChange={e => update(k, e.target.value)} />
                            {draft[k] && <Button outline color="secondary" disabled={disabled} onClick={() => update(k, "")}>×</Button>}
                        </div>
                    </Col>)}
                </Row>

                {invalidDates && <Alert color="danger">From Date cannot be later than To Date.</Alert>}
                {!sameFilters(draft, applied) && !loading && <Alert color="info">Filters have changed. Apply them to update the report. Excel exports the applied report.</Alert>}

                <div className="d-flex gap-2 flex-wrap">
                    <Button color="primary" disabled={disabled || invalidDates} onClick={apply}>Apply Filters</Button>
                    <Button color="secondary" outline disabled={disabled} onClick={clear}>Clear Filters</Button>
                    <Button color="link" disabled={disabled} onClick={() => fetchReport(applied)}>Refresh</Button>
                </div>

            </Panel>

            {exporting && <Alert color="info">
                <Spinner size="sm" />
                Exporting Excel —
                {exportPages}
                page(s) fetched.
            </Alert>}

            {loading ? <Panel title="Loading report">
                <div className="text-center p-4">
                    <Spinner color="primary" />
                    <p className="mt-2">Fetching rack stock and related orders…</p>
                </div>
            </Panel> : error ? <Panel title="Unable to load report">
                <Alert color="danger">
                    {error}
                </Alert>
                <Button color="primary" onClick={() => fetchReport(applied)}>Retry</Button>
            </Panel> : report && <>
                <Row className="g-3 mb-3">
                    {[["total_rack_stock", "Rack Stock", "#2563eb"], ["total_rack_lock", "Quantities in Invoices", "#b45309"], ["total_available_stock", "Available Stock", "#15803d"], ["total_order_quantity", "Order Quantity", "#7c3aed"]].map(([k, label, color]) => <Col xs={6} lg={3} key={k}>
                        <Card className="h-100">
                            <CardBody>
                                <small className="text-muted">
                                    {label}
                                </small>
                                <div style={{ fontSize: 25, fontWeight: 800, color }}>
                                    {count(report.summary[k])}
                                </div>
                            </CardBody>
                        </Card>
                    </Col>)}
                </Row>

                <Panel title="Report Overview" trailing={<Badge color="primary">API summary</Badge>}>
                    <Row>
                        {Object.entries(SUMMARY).map(([k, label]) => <Value key={k} label={label} value={count(report.summary[k])} warning={k === "total_lock_order_difference" && nonZero(report.summary[k])} />)}
                    </Row>
                </Panel>

                <Panel title="Rack Summary">
                    {report.racks.length ? <ReportTable headers={["Warehouse", "Rack", "Products", "Columns", "Column Names", "Stock", "Quantities in Invoices", "Available", "Orders", "Order Qty"]} rows={report.racks.map(r => [text(r.warehouse_name), text(r.rack_name), count(r.total_products), count(r.total_columns), Array.isArray(r.column_names) ? r.column_names.join(", ") : text(r.column_names), count(r.total_rack_stock), count(r.total_rack_lock), count(r.total_available_stock), count(r.total_orders), count(r.total_order_quantity)])} /> : <p className="text-muted">No rack summary returned for this report.</p>}
                </Panel>

                <Panel title="Products & Related Orders" trailing={<Badge color="primary">
                    {report.records.length}
                    shown
                </Badge>}>
                    {report.records.length ? <>
                        <p className="text-muted small">Expand a product to view stock conditions and related orders.</p>
                        {report.records.map((r, i) => <Product key={`${generation.current}:${i}:${r.product_id}:${r.column_name}`} row={r} />)}
                    </> : <div className="text-center p-4">
                        <strong>No products found</strong>
                        <p className="text-muted">Adjust the filters and apply again.</p>
                    </div>}
                    <div className="text-center text-muted small my-3">Showing
                        {report.records.length}
                        of
                        {report.totalRecords}
                        records
                    </div>
                    <div ref={sentinel} className="text-center">
                        {loadingMore ? <div>
                            <Spinner size="sm" />
                            Loading more products…
                        </div> : moreError ? <>
                            <Alert color="danger">
                                {moreError}
                            </Alert>
                            <Button outline color="primary" disabled={disabled} onClick={() => loadMore(true)}>Retry loading more</Button>
                        </> : report.hasNext ? <Button color="link" disabled={disabled} onClick={() => loadMore()}>Scroll down to load more</Button> : report.records.length > 0 ? <small className="text-muted">All matching products loaded.</small> : null}
                    </div>
                </Panel>

            </>}

            <Button color="success" disabled={disabled || !report?.totalRecords} onClick={exportExcel} title="Export all matching records to Excel" style={{ position: "fixed", right: 24, bottom: 24, zIndex: 1030, borderRadius: 28, padding: "12px 22px", boxShadow: "0 4px 14px #0003" }}>
                {exporting ? <>
                    <Spinner size="sm" />
                    Exporting…
                </> : "↓ Excel"}
            </Button>

            {choice && <Choice key={choice} title={choice === "warehouse" ? "Select Warehouse" : "Select Rack"} options={choice === "warehouse" ? warehouseOptions : rackOptions} selected={choice === "warehouse" ? draft.warehouseId : draft.rackName} clearLabel={choice === "warehouse" ? "All warehouses" : "All racks"} onClose={() => setChoice("")} onChoose={v => { update(choice === "warehouse" ? "warehouseId" : "rackName", v); setChoice(""); }} />}

        </div>
    </div>;
}
