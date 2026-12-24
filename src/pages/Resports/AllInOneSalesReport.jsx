import React, { useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";
import * as XLSX from "xlsx-js-style";

// Plain HTML equivalents for the original report controls.
// No reactstrap or react-toastify dependency is required.
function Button({ color = "primary", size, outline, className = "", type = "button", children, ...props }) {
    return <button type={type} className={`btn btn-${outline ? "outline-" : ""}${color} ${size ? "btn-" + size : ""} ${className}`} {...props}>{children}</button>;
}
function Card({ className = "", children }) {
    return <div className={`card ${className}`}>{children}</div>;
}
function CardBody({ className = "", children }) {
    return <div className={`card-body ${className}`}>{children}</div>;
}
function Row({ className = "", children }) {
    return <div className={`row ${className}`}>{children}</div>;
}
function Col({ sm, lg, className = "", children }) {
    return <div className={`${sm ? "col-sm-" + sm : ""} ${lg ? "col-lg-" + lg : ""} ${className}`}>{children}</div>;
}
function Label({ children, ...props }) {
    return <label className="form-label" {...props}>{children}</label>;
}
function Alert({ color = "danger", children }) {
    return <div className={`alert alert-${color}`} role="alert">{children}</div>;
}
function Spinner({ color, size, className = "" }) {
    return <span className={`spinner-border ${color ? "text-" + color : ""} ${size === "sm" ? "spinner-border-sm" : ""} ${className}`} role="status" aria-label="Loading" />;
}
function Table({ bordered, className = "", children }) {
    return <table className={`table ${bordered ? "table-bordered" : ""} ${className}`}>{children}</table>;
}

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

// F. Sales charts. The API returns the first 50 rows sorted by volume
// (states/BDOs/customers) or quantity (products). Top-N charts therefore
// do not require extra API requests or depend on scrolling the tables.
const CHART_COLORS = ["#102F47", "#E87D24", "#147044", "#BF141C", "#377EAC", "#7253A2"];
const CHART_WIDTH = 1000;
const CHART_HEIGHT = 620;

function salesChartData(rows, summary) {
    const pick = (key, label, field, limit) => (rows[key] || []).slice(0, limit)
        .map(row => ({ name: String(row[label] || "Unknown"), value: number(row[field]) }));
    const share = (value, total) => number(total) === 0 ? 0 : 100 * number(value) / number(total);
    return [
        {
            type: "bar", title: "State-wise sales volume", subtitle: "Top 6 states by invoice volume (Rs)",
            unit: "Rs", rows: pick("state_wise", "state_name", "volume", 6),
        },
        {
            type: "column", title: "Product-wise quantity", subtitle: "Top 6 products by sold quantity",
            unit: "Qty", rows: pick("product_wise", "product_name", "qty", 6),
        },
        {
            type: "radar", title: "BDO performance", subtitle: "Top 3 BDOs by sales volume | Share of report totals (%)",
            unit: "%", axes: ["Bills", "Quantity", "Invoice volume"],
            rows: (rows.bdo_wise || []).slice(0, 3).map(row => ({
                name: String(row.bdo_name || "Unknown"),
                values: [
                    share(row.bills, summary.total_bills),
                    share(row.qty, summary.total_qty),
                    share(row.volume, summary.total_volume),
                ],
            })),
        },
        {
            type: "radial", title: "Customer bill share", subtitle: "Top 5 customers by invoice volume | % of total bills",
            unit: "%", rows: (rows.customer_wise || []).slice(0, 5).map(row => ({
                name: String(row.customer_name || "Unknown"),
                value: share(row.bills, summary.total_bills),
            })),
        },
    ];
}

// Same canvas renderer is used in the React page and in the Excel export.
// All labels are rendered as text, not as untrusted HTML.
function renderSalesChart(chart) {
    const canvas = document.createElement("canvas");
    canvas.width = CHART_WIDTH * 2;
    canvas.height = CHART_HEIGHT * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser could not render the report charts.");
    ctx.scale(2, 2);
    const W = CHART_WIDTH, H = CHART_HEIGHT;
    const ink = "#102F47", muted = "#536476", grid = "#DFE6ED";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = grid; ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);
    function write(value, x, y, size = 19, color = ink, align = "left", bold = false) {
        ctx.font = `${bold ? "700" : "400"} ${size}px Arial, sans-serif`;
        ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
        ctx.fillText(String(value), x, y);
    }
    function fit(value, maxWidth, size = 18) {
        const full = String(value);
        ctx.font = `400 ${size}px Arial, sans-serif`;
        if (ctx.measureText(full).width <= maxWidth) return full;
        let s = full;
        while (s.length > 1 && ctx.measureText(s + "…").width > maxWidth) s = s.slice(0, -1);
        return s + "…";
    }
    function line(x1, y1, x2, y2, color = grid, width = 1.5) {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
    }
    function rect(x, y, w, h, color) {
        ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, w), Math.max(0, h));
    }
    function compact(v) {
        const abs = Math.abs(v);
        if (abs >= 10000000) return (v / 10000000).toFixed(1).replace(/\.0$/, "") + " Cr";
        if (abs >= 100000) return (v / 100000).toFixed(1).replace(/\.0$/, "") + " L";
        if (abs >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, "") + " K";
        return Number(v.toFixed(1)).toLocaleString("en-IN");
    }
    function domain(values) {
        let min = Math.min(0, ...values), max = Math.max(0, ...values);
        if (min === max) max = min + 1;
        const raw = (max - min) / 4;
        const power = 10 ** Math.floor(Math.log10(raw));
        const step = ([1, 2, 2.5, 5, 10].find(n => n >= raw / power) || 10) * power;
        min = Math.floor(min / step) * step;
        max = Math.ceil(max / step) * step;
        const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
        return { min, max, ticks };
    }
    write(chart.title, 30, 38, 30, ink, "left", true);
    write(chart.subtitle, 30, 77, 19, muted);
    line(30, 103, W - 30, 103);
    if (!chart.rows.length) {
        write("No records found for this period", W / 2, H / 2, 24, muted, "center");
        return canvas;
    }

    if (chart.type === "bar") {
        const { min, max, ticks } = domain(chart.rows.map(r => r.value));
        const left = 275, right = 770, top = 135, bottom = 543;
        const x = v => left + (v - min) * (right - left) / (max - min);
        ticks.forEach(t => { line(x(t), top, x(t), bottom); write(compact(t), x(t), bottom + 25, 16, muted, "center"); });
        line(x(0), top, x(0), bottom, muted, 2);
        const step = (bottom - top) / chart.rows.length;
        chart.rows.forEach((r, i) => {
            const y = top + step * (i + 0.5);
            const end = x(r.value);
            write(fit(r.name, 235, 20), left - 15, y, 20, ink, "right");
            rect(Math.min(x(0), end), y - 15, Math.abs(end - x(0)), 30, CHART_COLORS[0]);
            write(fit(money(r.value), 190, 17), 970, y, 17, ink, "right", true);
        });
        write("Invoice volume (Rs)", (left + right) / 2, 593, 17, muted, "center");
    } else if (chart.type === "column") {
        // Numbered category keys keep long product names readable.
        const { min, max, ticks } = domain(chart.rows.map(r => r.value));
        const left = 85, right = 960, top = 132, bottom = 405;
        const y = v => bottom - (v - min) * (bottom - top) / (max - min);
        ticks.forEach(t => { line(left, y(t), right, y(t)); write(compact(t), left - 12, y(t), 17, muted, "right"); });
        line(left, y(0), right, y(0), muted, 2);
        const step = (right - left) / chart.rows.length;
        chart.rows.forEach((r, i) => {
            const x = left + step * (i + .5);
            const end = y(r.value);
            const width = Math.min(78, step * .58);
            rect(x - width / 2, Math.min(y(0), end), width, Math.abs(end - y(0)), CHART_COLORS[1]);
            write(integer(r.value), x, end + (r.value < 0 ? 17 : -17), 20, ink, "center", true);
            write(String(i + 1), x, bottom + 24, 19, ink, "center", true);
            const col = i % 2, row = Math.floor(i / 2);
            const lx = 40 + col * 485, ly = 480 + row * 42;
            rect(lx, ly - 9, 16, 16, CHART_COLORS[1]);
            write(`${i + 1}. ${fit(r.name, 425, 18)}`, lx + 25, ly, 18);
        });
    } else if (chart.type === "radar") {
        const { min, max, ticks } = domain(chart.rows.flatMap(r => r.values));
        const center = { x: 500, y: 320 }, radius = 157;
        const angle = i => -Math.PI / 2 + i * Math.PI * 2 / 3;
        const point = (i, value) => {
            const distance = radius * (value - min) / (max - min);
            return [center.x + Math.cos(angle(i)) * distance, center.y + Math.sin(angle(i)) * distance];
        };
        const polygon = (values, color, fill, width = 2) => {
            ctx.beginPath();
            values.forEach((v, i) => { const [x, y] = point(i, v); if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y); });
            ctx.closePath();
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
        };
        ticks.forEach(t => {
            polygon([t, t, t], t === 0 ? muted : grid, null);
            write(compact(t) + "%", center.x + 10, point(0, t)[1], 15, muted);
        });
        chart.axes.forEach((axis, i) => {
            const [x,y] = point(i, max);
            line(center.x, center.y, x, y);
            write(axis, x + Math.cos(angle(i)) * 62, y + Math.sin(angle(i)) * 30, 20, ink, "center", true);
        });
        chart.rows.forEach((r, index) => {
            const color = CHART_COLORS[index];
            polygon(r.values, color, color + "20", 3);
            r.values.forEach((v, i) => {
                const [x,y] = point(i,v);
                ctx.beginPath(); ctx.arc(x,y,5,0,Math.PI*2); ctx.fillStyle = color; ctx.fill();
            });
            const y = 495 + index * 36;
            rect(35,y-8,15,15,color);
            write(fit(r.name, 265, 18), 59,y,18,ink,"left",true);
            r.values.forEach((v,i) => write(pct(v), 420 + i*235,y,18,ink,"center"));
        });
        ["Bills", "Qty", "Volume"].forEach((v,i) => write(v,420+i*235,462,16,muted,"center",true));
    } else if (chart.type === "radial") {
        const cx = 265, cy = 352;
        const outer = 192, band = 24;
        chart.rows.forEach((r, i) => {
            const radius = outer - i * (band + 9);
            const color = CHART_COLORS[i];
            const share = Math.max(0, Math.min(100, r.value));
            ctx.lineWidth = band; ctx.lineCap = "round";
            ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2 + 0.0001);
            ctx.strokeStyle = grid; ctx.stroke();
            if (share > 0) {
                ctx.beginPath(); ctx.arc(cx,cy,radius,-Math.PI/2,-Math.PI/2+2*Math.PI*share/100);
                ctx.strokeStyle = color; ctx.stroke();
            }
            const y = 174 + i*83;
            rect(535,y-10,20,20,color);
            write(fit(r.name, 325, 20), 568,y,20,ink,"left",true);
            write(pct(r.value), 955,y+26,22,color,"right",true);
        });
        ctx.lineCap = "butt";
        write("100%",cx,cy-11,22,ink,"center",true);
        write("= all bills",cx,cy+17,16,muted,"center");
    }
    return canvas;
}

function chartDescription(chart) {
    return chart.title + ". " + chart.subtitle + ". " + chart.rows.map(row =>
        row.values ? row.name + ": " + row.values.map(pct).join(", ")
            : row.name + ": " + (chart.unit === "%" ? pct(row.value) : chart.unit === "Rs" ? money(row.value) : integer(row.value))
    ).join("; ");
}

function SalesCharts({ pages, summary }) {
    const charts = useMemo(() => salesChartData(Object.fromEntries(SECTIONS.map(({ key }) => [key, pages[key].rows])), summary), [pages, summary]);
    const chartKey = JSON.stringify(charts);
    const [images, setImages] = useState([]);
    const [chartError, setChartError] = useState("");
    useEffect(() => {
        try {
            setImages(JSON.parse(chartKey).map(chart => renderSalesChart(chart).toDataURL("image/png")));
            setChartError("");
        } catch (error) {
            setImages([]);
            setChartError(error.message || "Unable to render charts.");
        }
    }, [chartKey]);
    return (
        <section className="sales-chart-section" aria-label="Sales charts">
            <div className="sales-section-heading" style={{ backgroundColor: "#102F47" }}><h5 className="m-0">F. SALES CHARTS</h5></div>
            {chartError ? <Alert color="warning">{chartError}</Alert> :
                <div className="sales-chart-grid">
                    {charts.map((chart, index) => <div className="sales-chart-card" key={chart.type}>
                        {images[index] && <img src={images[index]} alt={chartDescription(chart)} className="sales-chart-image" />}
                        <details className="sales-chart-data">
                            <summary>View chart values</summary>
                            <ul>
                                {chart.rows.map((row, i) => <li key={i}>{row.name}: {row.values
                                    ? row.values.map((v, j) => chart.axes[j] + " " + pct(v)).join(" · ")
                                    : chart.unit === "%" ? pct(row.value) : chart.unit === "Rs" ? money(row.value) + " Rs" : integer(row.value)}</li>)}
                            </ul>
                        </details>
                    </div>)}
                </div>}
        </section>
    );
}

// A small ZIP container implementation for XLSX files generated by xlsx-js-style.
// It accepts STORE entries only, which is why XLSX.write uses compression:false.
// The export is a standard ZIP32 archive. No external ZIP or chart library.
function openStoredWorkbookZip(raw) {
    const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const read16 = offset => view.getUint16(offset, true);
    const read32 = offset => view.getUint32(offset, true);
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const entries = new Map();
    const MAX32 = 0xffffffff;
    const check = (condition, message) => {
        if (!condition) throw new Error(message);
    };
    let end = -1;
    for (let p = bytes.length - 22; p >= Math.max(0, bytes.length - 65557); p--) {
        if (read32(p) === 0x06054b50 && p + 22 + read16(p + 20) === bytes.length) {
            end = p; break;
        }
    }
    check(end !== -1, "Invalid Excel ZIP archive.");
    check(read16(end + 4) === 0 && read16(end + 6) === 0, "Multi-disk Excel archives are unsupported.");
    const count = read16(end + 10);
    let cursor = read32(end + 16);
    check(count < 65535 && cursor + read32(end + 12) <= end, "Excel file exceeds the supported ZIP32 size.");
    for (let i = 0; i < count; i++) {
        check(cursor + 46 <= end && read32(cursor) === 0x02014b50, "Invalid Excel ZIP directory.");
        const flags = read16(cursor + 8);
        const method = read16(cursor + 10);
        const length = read32(cursor + 20);
        const nameLength = read16(cursor + 28);
        const extraLength = read16(cursor + 30);
        const commentLength = read16(cursor + 32);
        const local = read32(cursor + 42);
        check(method === 0 && !(flags & 1) && length === read32(cursor + 24),
            "Excel writer must produce an uncompressed archive.");
        check(local + 30 <= bytes.length && read32(local) === 0x04034b50, "Invalid Excel ZIP entry.");
        const dataStart = local + 30 + read16(local + 26) + read16(local + 28);
        check(dataStart + length <= bytes.length, "Incomplete Excel ZIP entry.");
        const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
        entries.set(name, bytes.subarray(dataStart, dataStart + length));
        cursor += 46 + nameLength + extraLength + commentLength;
    }

    // Standard CRC-32 for ZIP local and central headers.
    const table = Uint32Array.from({ length: 256 }, (_, index) => {
        let c = index;
        for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        return c >>> 0;
    });
    const crc32 = data => {
        let crc = 0xffffffff;
        for (const b of data) crc = table[(crc ^ b) & 255] ^ (crc >>> 8);
        return (crc ^ 0xffffffff) >>> 0;
    };
    const write16 = (target, offset, value) => new DataView(target.buffer).setUint16(offset, value, true);
    const write32 = (target, offset, value) => new DataView(target.buffer).setUint32(offset, value, true);

    return {
        file(name, data, options = {}) {
            if (data === undefined) {
                const entry = entries.get(name);
                return entry === undefined ? null : { async: async () => decoder.decode(entry) };
            }
            const content = options.base64
                ? Uint8Array.from(atob(data), char => char.charCodeAt(0))
                : typeof data === "string" ? encoder.encode(data) : data;
            entries.set(name, content);
        },
        generateBlob() {
            check(entries.size < 65535, "The Excel report has too many ZIP entries.");
            const parts = [];
            const central = [];
            let offset = 0, centralSize = 0;
            for (const [name, content] of entries) {
                const filename = encoder.encode(name);
                const length = content.byteLength;
                check(filename.length <= 65535 && length < MAX32 && offset + length + 30 + filename.length < MAX32,
                    "The Excel report is too large. Select a shorter date range.");
                const crc = crc32(content);
                const local = new Uint8Array(30 + filename.length);
                write32(local, 0, 0x04034b50);
                write16(local, 4, 20);
                write16(local, 6, 0x0800); // UTF-8 filename
                write16(local, 8, 0); // STORE
                write16(local, 12, 0x0021); // DOS date: 1980-01-01
                write32(local, 14, crc);
                write32(local, 18, length);
                write32(local, 22, length);
                write16(local, 26, filename.length);
                local.set(filename, 30);
                const directory = new Uint8Array(46 + filename.length);
                write32(directory, 0, 0x02014b50);
                write16(directory, 4, 20);
                write16(directory, 6, 20);
                write16(directory, 8, 0x0800);
                write16(directory, 10, 0);
                write16(directory, 14, 0x0021);
                write32(directory, 16, crc);
                write32(directory, 20, length);
                write32(directory, 24, length);
                write16(directory, 28, filename.length);
                write32(directory, 42, offset);
                directory.set(filename, 46);
                parts.push(local, content);
                central.push(directory);
                offset += local.length + length;
                centralSize += directory.length;
            }
            check(offset + centralSize + 22 < MAX32, "The Excel report is too large. Select a shorter date range.");
            const endRecord = new Uint8Array(22);
            write32(endRecord, 0, 0x06054b50);
            write16(endRecord, 8, entries.size);
            write16(endRecord, 10, entries.size);
            write32(endRecord, 12, centralSize);
            write32(endRecord, 16, offset);
            return new Blob([...parts, ...central, endRecord], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
        },
    };
}

// xlsx-js-style cannot embed images. Add standard OOXML DrawingML PNG
// relationships after it writes the existing styled workbook, preserving
// its worksheet cells, merges, styles and numeric values.
async function writeWorkbookWithCharts(workbook, drawings, filename, signal) {
    const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array", compression: false });
    const zip = openStoredWorkbookZip(bytes);
    const read = async path => {
        const file = zip.file(path);
        if (!file) throw new Error("Missing Excel package part: " + path);
        return file.async("string");
    };
    const PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
    const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const XDR = "http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing";
    const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const relDoc = entries => xml + `<Relationships xmlns="${PKG}">${entries.join("")}</Relationships>`;
    let contentTypes = await read("[Content_Types].xml");
    const typeEntries = [];
    if (!/Extension=["']png["']/i.test(contentTypes)) typeEntries.push('<Default Extension="png" ContentType="image/png"/>');

    for (let i = 0; i < drawings.length; i++) {
        if (signal?.aborted) return;
        const n = i + 1;
        const { startRow, charts } = drawings[i];
        const sheetPath = `xl/worksheets/sheet${n}.xml`;
        const sheetRelPath = `xl/worksheets/_rels/sheet${n}.xml.rels`;
        const drawingPath = `xl/drawings/drawing${n}.xml`;
        const drawingRelPath = `xl/drawings/_rels/drawing${n}.xml.rels`;
        const imageRels = [];
        const anchors = [];
        const marker = (tag, col, row) => `<xdr:${tag}><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
        charts.forEach((chart, j) => {
            const picId = j + 1;
            const imageName = `sales_chart_${n}_${picId}.png`;
            const imageData = renderSalesChart(chart).toDataURL("image/png").split(",")[1];
            zip.file(`xl/media/${imageName}`, imageData, { base64: true });
            imageRels.push(`<Relationship Id="rId${picId}" Type="${REL}/image" Target="../media/${imageName}"/>`);
            const col = (j % 2) * 21;
            const row = startRow + Math.floor(j / 2) * 21;
            anchors.push(`<xdr:twoCellAnchor editAs="oneCell">${marker("from", col, row)}${marker("to", col + 20, row + 20)}<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${picId}" name="Sales Chart ${picId}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${picId}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`);
        });
        zip.file(drawingPath, xml + `<xdr:wsDr xmlns:xdr="${XDR}" xmlns:a="${A}" xmlns:r="${REL}">${anchors.join("")}</xdr:wsDr>`);
        zip.file(drawingRelPath, relDoc(imageRels));
        const rel = `<Relationship Id="rIdSalesCharts" Type="${REL}/drawing" Target="../drawings/drawing${n}.xml"/>`;
        const existing = zip.file(sheetRelPath);
        zip.file(sheetRelPath, existing ? (await existing.async("string")).replace("</Relationships>", rel + "</Relationships>") : relDoc([rel]));
        const sheetXml = await read(sheetPath);
        if (/<drawing\b/.test(sheetXml)) throw new Error("The worksheet already contains drawings.");
        zip.file(sheetPath, sheetXml.replace("</worksheet>", `<drawing xmlns:r="${REL}" r:id="rIdSalesCharts"/></worksheet>`));
        typeEntries.push(`<Override PartName="/${drawingPath}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
    }
    zip.file("[Content_Types].xml", contentTypes.replace("</Types>", typeEntries.join("") + "</Types>"));
    const blob = zip.generateBlob();
    if (signal?.aborted) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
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
    // F. Reserve a two-by-two chart area below the original report notes.
    row++;
    writeSpan(row, 0, LAST_COL, "F. SALES CHARTS", cellStyle({ fill: "102F47", bold: true, color: "FFFFFF", size: 13 }));
    heights[row++] = { hpt: 29 };
    const chartStart = row;
    for (let i = 0; i < 41; i++, row++) heights[row] = { hpt: 18 };
    if (row > 1048576) throw new Error("Report exceeds the Excel worksheet row limit. Select a shorter date range.");

    sheet["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:row-1,c:LAST_COL}});
    sheet["!merges"]=merges;
    sheet["!rows"]=heights;
    sheet["!cols"]=Array.from({length:41},()=>({wch:4.8}));
    return { sheet, chartStart };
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
    const scrollRef = React.useRef(null);
    const sentinelRef = React.useRef(null);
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
    const controller = React.useRef(null);
    const locks = React.useRef(new Set());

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
                <SalesCharts pages={pages} summary={summary} />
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

function FamilySalesReports({ token, dates, notify }) {
    const [families, setFamilies] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [familyError, setFamilyError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [exporting, setExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState("");
    const controller = React.useRef(null);
    const exportLock = React.useRef(false);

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
        const drawings = [];
        try {
            // Export all eligible families, not only the selected tab.
            for (let i = 0; i < families.length; i++) {
                const family = families[i];
                setExportProgress(`Exporting ${i + 1}/${families.length}: ${family.name}`);
                const { allRows, summary } = await fetchFamilyExport(token, dates, family.id, current.signal);
                if (current.signal.aborted) return;
                const { sheet, chartStart } = buildSalesWorksheet(allRows, summary, dates, family.name);
                XLSX.utils.book_append_sheet(workbook, sheet, uniqueSheetName(family.name, used));
                drawings.push({ startRow: chartStart, charts: salesChartData(allRows, summary) });
            }
            if (current.signal.aborted) return;
            setExportProgress("Building final Excel file with sales charts...");
            await writeWorkbookWithCharts(workbook, drawings, `MEXPO_Sales_Report_${dates.start}_to_${dates.end}.xlsx`, current.signal);
            if (current.signal.aborted) return;
            notify("success", "Department-wise report exported successfully");
        } catch (error) {
            if (!current.signal.aborted) notify("danger", errorText(error));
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
    const [notification, setNotification] = useState(null);
    const notify = useCallback((color, message) => setNotification({ color, message }), []);
    useEffect(() => {
        if (!notification) return;
        const timeout = setTimeout(() => setNotification(null), 3000);
        return () => clearTimeout(timeout);
    }, [notification]);


    const applyFilter = (event) => {
        event.preventDefault();
        if (!fromDate || !toDate) return notify("danger", "Please select both dates.");
        if (fromDate > toDate) return notify("danger", "Start Date cannot be greater than End Date.");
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
                .mexpo-sales-report .sales-notification { position:fixed; top:22px; right:22px; z-index:1100; display:flex; align-items:center; justify-content:space-between; gap:18px; max-width:calc(100vw - 44px); width:340px; padding:15px 17px; border:1px solid #d8dfe7; border-radius:6px; background:#fff; color:#102f47; box-shadow:0 4px 18px #0002; font-size:14px; }
                .mexpo-sales-report .sales-notification-success { border-left:5px solid #147044; }
                .mexpo-sales-report .sales-notification-danger { border-left:5px solid #bf141c; }
                .mexpo-sales-report .sales-notification button { background:none; color:inherit; border:0; font-size:21px; cursor:pointer; }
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
                .mexpo-sales-report .sales-chart-section { margin-top:24px; }
                .mexpo-sales-report .sales-chart-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-top:10px; }
                .mexpo-sales-report .sales-chart-card { min-width:0; background:#fff; border:1px solid #e2e2e2; }
                .mexpo-sales-report .sales-chart-image { display:block; width:100%; height:auto; }
                .mexpo-sales-report .sales-chart-data { padding:8px 12px; font-size:12px; color:#536476; }
                .mexpo-sales-report .sales-chart-data summary { cursor:pointer; font-weight:600; }
                .mexpo-sales-report .sales-chart-data ul { margin:8px 0 0; padding-left:20px; overflow-wrap:anywhere; }
                @media(max-width:900px) { .mexpo-sales-report .sales-chart-grid { grid-template-columns:1fr; } }
                @media(max-width:1199px) { .mexpo-sales-report .sales-layout { grid-template-columns:1fr; } }
                @media(max-width:767px) { .mexpo-sales-report .sales-paper { padding:14px 10px; } }
            `}</style>
            {notification && <div className={`sales-notification sales-notification-${notification.color}`}
                role={notification.color === "danger" ? "alert" : "status"}>
                <span>{notification.message}</span>
                <button type="button" onClick={() => setNotification(null)} aria-label="Dismiss notification">×</button>
            </div>}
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
            <FamilySalesReports key={`${applied.start}:${applied.end}:${applied.version}`} token={token} dates={applied} notify={notify} />
        </div>
    );
}
