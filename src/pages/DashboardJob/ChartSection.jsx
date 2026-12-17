import React, { useState, useEffect } from 'react';
import { Card, CardBody, Col, Row, Button } from 'reactstrap';
import ReactApexChart from "react-apexcharts"
import axios from 'axios';
import { JobWidgetCharts } from './JobCharts';
// import { cryptoReports } from '../../common/data'
import { useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
    FaTrophy,
    FaCrown,
    FaMedal,
    FaAward,
    FaArrowRight,
    FaChartLine,
    FaUsers,
} from "react-icons/fa";


const dashboardResponsiveCSS = `
.dashboard-status-col {
  min-width: 0;
}

.dashboard-status-col .card {
  width: 100%;
  min-width: 0;
  overflow: hidden;
}

.dashboard-status-col .card p,
.dashboard-status-col .card h2,
.dashboard-status-col .card span {
  overflow-wrap: break-word;
  word-break: normal;
}

@media (min-width: 1200px) {
  .dashboard-status-col {
    flex: 0 0 20%;
    max-width: 20%;
  }
}

@media (max-width: 575.98px) {
  .dashboard-status-col .card {
    min-height: 145px !important;
  }

  .dashboard-status-col .card-body {
    padding: 16px !important;
  }
}
`;


const AttendanceCalendar = ({ token }) => {
    const [month, setMonth] = useState(
        () => new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            1
        )
    );

    const [records, setRecords] = useState([]);
    const [loadingCalendar, setLoadingCalendar] = useState(false);
    const [calendarError, setCalendarError] = useState("");

    const dateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const year = month.getFullYear();
    const monthIndex = month.getMonth();

    const monthStart = new Date(year, monthIndex, 1);
    const monthEnd = new Date(year, monthIndex + 1, 0);

    const todayKey = dateKey(new Date());

    // Fetch attendance records for the selected month
    useEffect(() => {
        if (!token) return;

        const controller = new AbortController();

        const fetchMonthlyAttendance = async () => {
            setLoadingCalendar(true);
            setCalendarError("");

            try {
                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}staff/attendance/my/details/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            start_date: dateKey(
                                new Date(year, monthIndex, 1)
                            ),
                            end_date: dateKey(
                                new Date(year, monthIndex + 1, 0)
                            ),
                        },
                        signal: controller.signal,
                    }
                );

                const payload = response.data?.data;

                const attendanceRecords = Array.isArray(payload)
                    ? payload
                    : payload?.results || [];

                setRecords(attendanceRecords);

            } catch (error) {
                if (error.code !== "ERR_CANCELED") {
                    setRecords([]);
                    setCalendarError("Unable to load attendance");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingCalendar(false);
                }
            }
        };

        fetchMonthlyAttendance();

        return () => controller.abort();

    }, [token, year, monthIndex]);

    // Convert attendance API records into date-wise data
    const attendanceByDate = new Map();

    records.forEach((item) => {
        const date = String(
            item.attendance_date || item.date || ""
        ).slice(0, 10);

        if (date) {
            attendanceByDate.set(
                date,
                String(item.status || "").toLowerCase()
            );
        }
    });

    // Create Monday-first calendar
    const leadingEmptyDays = (monthStart.getDay() + 6) % 7;

    const calendarDays = [
        ...Array.from(
            { length: leadingEmptyDays },
            () => null
        ),
        ...Array.from(
            { length: monthEnd.getDate() },
            (_, index) => index + 1
        ),
    ];

    // Calendar navigation
    const previousMonth = () => {
        setMonth(new Date(year, monthIndex - 1, 1));
    };

    const nextMonth = () => {
        setMonth(new Date(year, monthIndex + 1, 1));
    };

    return (
        <Card
            className="border-0 shadow-sm h-100"
            style={{
                borderRadius: "18px",
                background:
                    "linear-gradient(135deg, #56b0ff, #2873f7)",
                color: "#ffffff",
            }}
        >
            <CardBody style={{ padding: "14px" }}>

                {/* Calendar Header */}
                <div
                    className="d-flex justify-content-between align-items-center mb-2"
                    style={{ gap: "8px" }}
                >
                    <h5
                        className="fw-bold mb-0"
                        style={{
                            color: "#ffffff",
                            fontSize: "18px",
                        }}
                    >
                        Attendance
                    </h5>

                    <div
                        className="d-flex align-items-center"
                        style={{ gap: "4px" }}
                    >
                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={previousMonth}
                            aria-label="Previous month"
                        >
                            ‹
                        </button>

                        <span
                            className="fw-semibold text-center"
                            style={{
                                minWidth: "74px",
                                fontSize: "12px",
                            }}
                        >
                            {month.toLocaleDateString("en-US", {
                                month: "short",
                                year: "numeric",
                            })}
                        </span>

                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={nextMonth}
                            aria-label="Next month"
                        >
                            ›
                        </button>
                    </div>
                </div>

                <p
                    className="mb-2"
                    style={{
                        fontSize: "11px",
                        color: "#ffffff",
                    }}
                >
                    Monthly Attendance Tracking
                </p>

                {/* Calendar White Container */}
                <div
                    style={{
                        background: "#ffffff",
                        color: "#111827",
                        borderRadius: "14px",
                        padding: "11px 8px",
                    }}
                >
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(7, minmax(0, 1fr))",
                            gap: "3px",
                        }}
                    >
                        {/* Weekday headings */}
                        {[
                            "Mon",
                            "Tue",
                            "Wed",
                            "Thu",
                            "Fri",
                            "Sat",
                            "Sun",
                        ].map((day) => (
                            <div
                                key={day}
                                className="text-center fw-semibold"
                                style={{
                                    fontSize: "10px",
                                    color: "#526780",
                                    paddingBottom: "7px",
                                }}
                            >
                                {day}
                            </div>
                        ))}

                        {/* Calendar Dates */}
                        {calendarDays.map((day, index) => {
                            if (day === null) {
                                return (
                                    <div
                                        key={`empty-${index}`}
                                    />
                                );
                            }

                            const date = new Date(
                                year,
                                monthIndex,
                                day
                            );

                            const key = dateKey(date);

                            const isToday = key === todayKey;
                            const isSunday = date.getDay() === 0;

                            const isAbsent =
                                attendanceByDate.get(key) === "absent";

                            // Colour priority:
                            // Today > Sunday > Absent > Regular
                            let background = "#ffffff";
                            let color = "#111827";

                            if (isAbsent) {
                                background = "#111827";
                                color = "#ffffff";
                            }

                            if (isSunday) {
                                background = "#1762ad";
                                color = "#ffffff";
                            }

                            if (isToday) {
                                background = "#ef4a9c";
                                color = "#ffffff";
                            }

                            return (
                                <div
                                    key={key}
                                    title={`${key}: ${attendanceByDate.get(key) ||
                                        "No attendance record"
                                        }`}
                                    className="d-flex align-items-center justify-content-center fw-bold"
                                    style={{
                                        width: "100%",
                                        maxWidth: "37px",
                                        aspectRatio: "1 / 1",
                                        margin: "auto",
                                        borderRadius: "50%",
                                        background,
                                        color,
                                        boxShadow:
                                            background === "#ffffff"
                                                ? "0 1px 5px #00000012"
                                                : "none",
                                        fontSize: "12px",
                                    }}
                                >
                                    {day}
                                </div>
                            );
                        })}
                    </div>

                    {/* Loading */}
                    {loadingCalendar && (
                        <small className="d-block text-center mt-2 text-muted">
                            Loading attendance...
                        </small>
                    )}

                    {/* Error */}
                    {calendarError && (
                        <small className="d-block text-center mt-2 text-danger">
                            {calendarError}
                        </small>
                    )}

                    {/* Colour Legend */}
                    <div
                        className="d-flex flex-wrap justify-content-center mt-2"
                        style={{
                            gap: "5px 11px",
                            fontSize: "10px",
                            color: "#475569",
                        }}
                    >
                        {[
                            ["#111827", "Absent"],
                            ["#ef4a9c", "Today"],
                            ["#1762ad", "Sunday"],
                            ["#ffffff", "Regular"],
                        ].map(([legendColor, name]) => (
                            <span
                                key={name}
                                className="d-inline-flex align-items-center"
                                style={{ gap: "4px" }}
                            >
                                <i
                                    style={{
                                        width: "9px",
                                        height: "9px",
                                        borderRadius: "50%",
                                        display: "inline-block",
                                        background: legendColor,
                                        border:
                                            legendColor === "#ffffff"
                                                ? "1px solid #cbd5e1"
                                                : "none",
                                    }}
                                />

                                {name}
                            </span>
                        ))}
                    </div>
                </div>
            </CardBody>
        </Card>
    );
};


const MySalaryCard = ({ token, fullWidth = false }) => {
    const navigate = useNavigate();

    const [period, setPeriod] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);

    const month = period.getMonth() + 1;
    const year = period.getFullYear();

    const now = new Date();

    const isCurrentMonth =
        year === now.getFullYear() &&
        month === now.getMonth() + 1;

    // =====================================================
    // FETCH MONTHLY SALARY
    // =====================================================

    useEffect(() => {
        const controller = new AbortController();

        const fetchSalary = async () => {
            setLoading(true);
            setError("");
            setRecords([]);

            try {
                if (!token) {
                    throw new Error("Please log in again.");
                }

                const configuredBase = import.meta.env.VITE_APP_KEY;

                if (!configuredBase) {
                    throw new Error("API configuration is missing.");
                }

                const base = configuredBase.trim().replace(/\/+$/, "");

                const apiUrl = `${base}/staff/my/monthly/salary/`;

                const response = await axios.get(apiUrl, {
                    headers: {
                        Authorization: `Bearer ${token.trim()}`,
                        Accept: "application/json",
                    },
                    params: {
                        month: Number(month),
                        year: Number(year),
                    },
                    timeout: 120000,
                    signal: controller.signal,
                });

                if (controller.signal.aborted) return;

                const body = response.data;

                if (
                    response.status !== 200 ||
                    body?.status !== "success" ||
                    !Array.isArray(body?.data)
                ) {
                    throw new Error(
                        body?.message || "Invalid salary API response."
                    );
                }

                const salaryRecords = body.data.filter(
                    (record) =>
                        record &&
                        Number(record.month) === Number(month) &&
                        Number(record.year) === Number(year)
                );

                setRecords(salaryRecords);
                setError("");

            } catch (err) {
                if (
                    controller.signal.aborted ||
                    err.code === "ERR_CANCELED"
                ) {
                    return;
                }

                setRecords([]);

                const responseData = err.response?.data;

                if (
                    err.response?.status === 404 &&
                    responseData?.message ===
                    "Salary has not been added for this staff"
                ) {
                    setError("");
                    return;
                }

                console.error("SALARY API ERROR:", {
                    url: err.config?.url,
                    params: err.config?.params,
                    code: err.code,
                    status: err.response?.status,
                    message: err.message,
                });

                if (
                    err.code === "ECONNABORTED" ||
                    err.code === "ETIMEDOUT"
                ) {
                    setError("Salary server timeout. Please try again.");

                } else if (err.response?.status === 401) {
                    setError("Please log in again.");

                } else if (err.response?.status === 403) {
                    setError("Access denied.");

                } else if (err.response?.status === 404) {
                    setError(
                        responseData?.message ||
                        responseData?.detail ||
                        "Salary details not found."
                    );

                } else if (err.response?.status >= 500) {
                    setError("Salary server error. Please try again.");

                } else if (err.code === "ERR_NETWORK") {
                    setError("Network connection error.");

                } else {
                    setError(
                        responseData?.message ||
                        err.message ||
                        "Unable to load salary details."
                    );
                }

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchSalary();

        return () => controller.abort();

    }, [token, month, year, refresh]);

    // =====================================================
    // MONTH NAVIGATION
    // =====================================================

    const moveMonth = (delta) => {
        const next = new Date(
            year,
            month - 1 + delta,
            1
        );

        const currentMonth = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        if (
            next.getFullYear() >= 1900 &&
            next <= currentMonth
        ) {
            setPeriod(next);
        }
    };

    // =====================================================
    // FORMAT SALARY VALUES
    // =====================================================

    const formatValue = (value, money = true) => {
        if (
            value == null ||
            String(value).trim() === "" ||
            !Number.isFinite(Number(value))
        ) {
            return "—";
        }

        return Number(value).toLocaleString(
            "en-IN",
            money
                ? {
                    style: "currency",
                    currency: "INR",
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                }
                : {
                    maximumFractionDigits: 2,
                }
        );
    };

    // =====================================================
    // SALARY FIELDS
    // =====================================================

    const fields = [
        ["Monthly Salary", "monthly_salary"],
        ["Gross Salary", "gross_salary"],
        ["Total Additions", "total_additions"],
        ["Total Deductions", "total_deductions"],
        ["Absent Days", "absent", false],
    ];

    // =====================================================
    // FULL WIDTH SALARY CARD FOR ADMIN & CEO
    // =====================================================

    if (fullWidth) {
        return (
            <Card
                className="border-0 shadow-sm mb-0"
                onClick={() => navigate("/my/monthly/salary/")}
                style={{
                    width: "100%",
                    borderRadius: "18px",
                    background:
                        "linear-gradient(135deg, #56b0ff, #2873f7)",
                    color: "#ffffff",
                    cursor: "pointer",
                }}
            >
                <CardBody
                    style={{
                        padding: "12px 16px",
                        minWidth: 0,
                    }}
                >
                    {/* HEADER */}
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">

                        <div>
                            <h5
                                className="fw-bold mb-1"
                                style={{
                                    color: "#ffffff",
                                    fontSize: "18px",
                                }}
                            >
                                My Salary
                            </h5>

                            <p
                                className="mb-0"
                                style={{
                                    fontSize: "11px",
                                    color: "#ffffff",
                                }}
                            >
                                Monthly Salary Summary
                            </p>
                        </div>

                        {/* MONTH NAVIGATION */}
                        <div className="d-flex align-items-center gap-2">

                            <button
                                type="button"
                                className="btn btn-sm btn-light"
                                aria-label="Previous salary month"
                                disabled={
                                    year === 1900 && month === 1
                                }
                                onClick={(e) => {
                                    e.stopPropagation();
                                    moveMonth(-1);
                                }}
                            >
                                ‹
                            </button>

                            <span
                                className="fw-semibold text-center"
                                style={{
                                    fontSize: "12px",
                                    minWidth: "85px",
                                    color: "#ffffff",
                                }}
                            >
                                {period.toLocaleDateString("en-IN", {
                                    month: "short",
                                    year: "numeric",
                                })}
                            </span>

                            <button
                                type="button"
                                className="btn btn-sm btn-light"
                                aria-label="Next salary month"
                                disabled={isCurrentMonth}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    moveMonth(1);
                                }}
                            >
                                ›
                            </button>

                        </div>
                    </div>

                    {/* LOADING STATE */}
                    {loading ? (
                        <div
                            className="d-flex justify-content-center align-items-center gap-2"
                            style={{
                                background: "#ffffff",
                                borderRadius: "12px",
                                padding: "14px",
                                color: "#64748b",
                                fontSize: "12px",
                            }}
                        >
                            <div
                                className="spinner-border spinner-border-sm text-primary"
                                role="status"
                            />

                            Loading salary details...
                        </div>

                    ) : error ? (

                        /* ERROR STATE */
                        <div
                            className="d-flex justify-content-between align-items-center flex-wrap gap-2"
                            style={{
                                background: "#ffffff",
                                borderRadius: "12px",
                                padding: "12px 16px",
                            }}
                        >
                            <span
                                style={{
                                    color: "#dc2626",
                                    fontSize: "12px",
                                }}
                            >
                                {error}
                            </span>

                            <Button
                                size="sm"
                                color="primary"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setRefresh((prev) => prev + 1);
                                }}
                            >
                                Try Again
                            </Button>
                        </div>

                    ) : records.length === 0 ? (

                        /* EMPTY STATE */
                        <div
                            className="text-center"
                            style={{
                                background: "#ffffff",
                                borderRadius: "12px",
                                padding: "12px",
                            }}
                        >
                            <div
                                style={{
                                    fontSize: "13px",
                                    fontWeight: "700",
                                    color: "#334155",
                                }}
                            >
                                Salary Not Available
                            </div>

                            <div
                                style={{
                                    fontSize: "11px",
                                    color: "#64748b",
                                    marginTop: "3px",
                                }}
                            >
                                Salary details have not been added yet.
                            </div>
                        </div>

                    ) : (

                        /* HORIZONTAL SALARY SUMMARY */
                        records.map((salary, index) => (
                            <div
                                key={salary.id ?? index}
                                className={index > 0 ? "mt-2" : ""}
                            >
                                {records.length > 1 && (
                                    <div
                                        className="mb-2"
                                        style={{
                                            fontSize: "12px",
                                            fontWeight: "600",
                                        }}
                                    >
                                        Salary Record {index + 1}
                                    </div>
                                )}

                                <Row className="g-2">

                                    {[
                                        [
                                            "Final Salary",
                                            "final_salary",
                                            true,
                                        ],
                                        ...fields,
                                    ].map(
                                        ([label, key, money = true]) => (
                                            <Col
                                                key={key}
                                                xs={6}
                                                sm={4}
                                                md={4}
                                                lg={2}
                                                xl={2}
                                            >
                                                <div
                                                    style={{
                                                        background:
                                                            key === "final_salary"
                                                                ? "#eff6ff"
                                                                : "#ffffff",
                                                        borderRadius: "12px",
                                                        padding: "10px 14px",
                                                        height: "100%",
                                                        minHeight: "72px",
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        justifyContent: "center",
                                                        borderLeft:
                                                            key === "final_salary"
                                                                ? "4px solid #16a34a"
                                                                : "none",
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            fontSize: "11px",
                                                            fontWeight: "600",
                                                            color: "#64748b",
                                                            marginBottom: "5px",
                                                        }}
                                                    >
                                                        {label}
                                                    </div>

                                                    <div
                                                        style={{
                                                            fontSize:
                                                                key === "final_salary"
                                                                    ? "clamp(18px, 1.6vw, 26px)"
                                                                    : "clamp(15px, 1.3vw, 22px)",
                                                            fontWeight: "800",
                                                            lineHeight: "1.3",
                                                            overflowWrap: "anywhere",
                                                            color:
                                                                key === "final_salary" ||
                                                                    key === "total_additions"
                                                                    ? "#15803d"
                                                                    : key === "total_deductions" ||
                                                                        key === "absent"
                                                                        ? "#dc2626"
                                                                        : "#1e40af",
                                                        }}
                                                    >
                                                        {formatValue(
                                                            salary[key],
                                                            money
                                                        )}
                                                    </div>
                                                </div>
                                            </Col>
                                        )
                                    )}

                                </Row>
                            </div>
                        ))
                    )}

                </CardBody>
            </Card>
        );
    }

    // =====================================================
    // EXISTING SALARY CARD FOR OTHER STAFF
    // =====================================================

    return (
        <Card
            className="border-0 shadow-sm h-100"
            onClick={() => navigate("/my/monthly/salary/")}
            style={{
                borderRadius: "18px",
                background:
                    "linear-gradient(135deg, #56b0ff, #2873f7)",
                color: "#ffffff",
                cursor: "pointer",
            }}
        >
            <CardBody
                style={{
                    padding: "14px",
                    minWidth: 0,
                }}
            >
                {/* HEADER */}
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">

                    <h5
                        className="fw-bold mb-0"
                        style={{
                            color: "#ffffff",
                            fontSize: "18px",
                        }}
                    >
                        My Salary
                    </h5>

                    {/* MONTH NAVIGATION */}
                    <div className="d-flex align-items-center gap-1">

                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            aria-label="Previous salary month"
                            disabled={year === 1900 && month === 1}
                            onClick={(e) => {
                                e.stopPropagation();
                                moveMonth(-1);
                            }}
                        >
                            ‹
                        </button>

                        <span
                            className="fw-semibold text-center"
                            style={{
                                fontSize: "12px",
                                minWidth: "74px",
                                color: "#ffffff",
                            }}
                        >
                            {period.toLocaleDateString("en-IN", {
                                month: "short",
                                year: "numeric",
                            })}
                        </span>

                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            aria-label="Next salary month"
                            disabled={isCurrentMonth}
                            onClick={(e) => {
                                e.stopPropagation();
                                moveMonth(1);
                            }}
                        >
                            ›
                        </button>

                    </div>
                </div>

                <p
                    className="mb-2"
                    style={{
                        fontSize: "11px",
                        color: "#ffffff",
                    }}
                >
                    Monthly Salary Summary
                </p>

                {/* SALARY CONTAINER */}
                <div
                    style={{
                        background: "#ffffff",
                        color: "#334155",
                        borderRadius: "14px",
                        padding: "12px",
                    }}
                >
                    {/* LOADING STATE */}
                    {loading ? (
                        <div className="text-center py-3">

                            <div
                                className="spinner-border spinner-border-sm text-primary mb-2"
                                role="status"
                            />

                            <div className="small text-muted">
                                Loading salary...
                            </div>

                        </div>

                    ) : error ? (

                        /* ERROR STATE */
                        <div className="text-center py-2">

                            <div className="text-danger small mb-2">
                                {error}
                            </div>

                            <Button
                                size="sm"
                                color="primary"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setRefresh((prev) => prev + 1);
                                }}
                            >
                                Try Again
                            </Button>

                        </div>

                    ) : records.length === 0 ? (

                        /* EMPTY STATE */
                        <div className="text-center py-3 small text-muted">
                            No salary record available for this month.
                        </div>

                    ) : (

                        /* SALARY RECORDS */
                        records.map((salary, index) => (
                            <div
                                key={salary.id ?? index}
                                className={
                                    index
                                        ? "mt-3 pt-3 border-top"
                                        : ""
                                }
                            >
                                {records.length > 1 && (
                                    <div className="small text-muted mb-2">
                                        Salary Record {index + 1}
                                    </div>
                                )}

                                {/* FINAL SALARY */}
                                <div
                                    className="text-center mb-2"
                                    style={{
                                        background: "#eff6ff",
                                        borderRadius: "10px",
                                        padding: "12px",
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: "12px",
                                            fontWeight: "600",
                                            color: "#64748b",
                                            marginBottom: "4px",
                                        }}
                                    >
                                        Final Salary
                                    </div>

                                    <div
                                        style={{
                                            fontSize: "26px",
                                            fontWeight: "800",
                                            color: "#1e40af",
                                            overflowWrap: "anywhere",
                                            lineHeight: "1.3",
                                        }}
                                    >
                                        {formatValue(
                                            salary.final_salary
                                        )}
                                    </div>
                                </div>

                                {/* SALARY BREAKDOWN */}
                                {fields.map(
                                    ([label, key, money = true]) => (
                                        <div
                                            key={key}
                                            className="d-flex justify-content-between align-items-center gap-2"
                                            style={{
                                                fontSize: "12px",
                                                padding: "6px 2px",
                                                borderBottom:
                                                    "1px solid #f1f5f9",
                                            }}
                                        >
                                            <span
                                                style={{
                                                    color: "#64748b",
                                                    fontWeight: "500",
                                                }}
                                            >
                                                {label}
                                            </span>

                                            <strong
                                                className="text-end"
                                                style={{
                                                    color:
                                                        key === "total_deductions" ||
                                                            key === "absent"
                                                            ? "#dc2626"
                                                            : key === "bonus" ||
                                                                key === "incentives" ||
                                                                key === "total_additions" ||
                                                                key === "present"
                                                                ? "#16a34a"
                                                                : "#334155",
                                                    overflowWrap: "anywhere",
                                                    minWidth: 0,
                                                    fontWeight: "700",
                                                }}
                                            >
                                                {formatValue(
                                                    salary[key],
                                                    money
                                                )}
                                            </strong>
                                        </div>
                                    )
                                )}
                            </div>
                        ))
                    )}
                </div>
            </CardBody>
        </Card>
    );
};


const MyGRVCard = ({ token }) => {
    const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const getCurrentMonthRange = () => {
        const today = new Date();

        return {
            start: formatDate(
                new Date(today.getFullYear(), today.getMonth(), 1)
            ),
            end: formatDate(
                new Date(today.getFullYear(), today.getMonth() + 1, 0)
            ),
        };
    };

    const [dateRange, setDateRange] = useState(getCurrentMonthRange);
    const [draftRange, setDraftRange] = useState(getCurrentMonthRange);
    const [showCalendar, setShowCalendar] = useState(false);

    const [grvData, setGrvData] = useState({
        bill: 0,
        value: 0,
        actualSales: 0,
    });

    const [loadingGRV, setLoadingGRV] = useState(false);
    const [grvError, setGrvError] = useState("");

    useEffect(() => {
        if (!token) return;

        const controller = new AbortController();

        const fetchMyGRV = async () => {
            setLoadingGRV(true);
            setGrvError("");

            try {
                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}my/grv/data/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            start_date: dateRange.start,
                            end_date: dateRange.end,
                        },
                        signal: controller.signal,
                    }
                );

                const results = response.data?.results || {};

                const orderSummary = results.order_summary || {};
                const grvSummary = results.summary || {};


                const bill = Number(
                    grvSummary.total_grv_count || 0
                );

                const grvAmount = Number(
                    grvSummary.total_grv_amount || 0
                );

                const invoiceAmount = Number(
                    orderSummary.total_order_amount || 0
                );

                setGrvData({
                    bill: bill,
                    value: grvAmount,
                    actualSales: invoiceAmount - grvAmount,
                });

            } catch (error) {
                if (
                    error.code !== "ERR_CANCELED" &&
                    !controller.signal.aborted
                ) {
                    setGrvError("Unable to load GRV data");
                    setGrvData({
                        bill: 0,
                        value: 0,
                        actualSales: 0,
                    });
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingGRV(false);
                }
            }
        };

        fetchMyGRV();

        return () => controller.abort();
    }, [token, dateRange.start, dateRange.end]);

    const formatAmount = (value) => {
        const amount = Number(value) || 0;
        const absolute = Math.abs(amount);
        const sign = amount < 0 ? "-" : "";

        if (absolute >= 10000000) {
            return `${sign}${(absolute / 10000000).toFixed(2)} Cr`;
        }

        if (absolute >= 100000) {
            return `${sign}${(absolute / 100000).toFixed(2)} L`;
        }

        if (absolute >= 1000) {
            return `${sign}${(absolute / 1000).toFixed(2)} K`;
        }

        return `${sign}${absolute.toFixed(2)}`;
    };

    const applyDateFilter = () => {
        if (
            !draftRange.start ||
            !draftRange.end ||
            draftRange.start > draftRange.end
        ) {
            setGrvError("Please select a valid date range");
            return;
        }

        setDateRange({ ...draftRange });
        setShowCalendar(false);
    };

    const resetToCurrentMonth = () => {
        const range = getCurrentMonthRange();
        setDraftRange(range);
        setDateRange(range);
        setShowCalendar(false);
    };

    const dataRow = (label, value) => (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "rgba(255,255,255,0.13)",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: "8px",
                padding: "5px 9px",
                minHeight: "25px",
                gap: "5px",
            }}
        >
            <span
                style={{
                    fontSize: "10px",
                    color: "#ffffff",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                }}
            >
                {label}
            </span>

            <strong
                style={{
                    fontSize: "12px",
                    color: "#ffffff",
                    whiteSpace: "nowrap",
                }}
            >
                {loadingGRV ? "..." : value}
            </strong>
        </div>
    );



    return (
        <Card
            className="border-0 shadow-sm h-100"
            style={{
                borderRadius: "16px",
                background: "linear-gradient(135deg, #55adff 0%, #2878f7 100%)",
                overflow: "visible",
                color: "#ffffff",
            }}
        >
            <CardBody
                style={{
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                    gap: "14px",
                }}
            >
                {/* HEADER */}
                <div className="d-flex justify-content-between align-items-center">
                    <div>
                        <h5
                            className="mb-1"
                            style={{
                                fontSize: "18px",
                                fontWeight: "800",
                                color: "#ffffff",
                            }}
                        >
                            My GRV
                        </h5>

                        <div
                            style={{
                                fontSize: "12px",
                                color: "#ffffff",
                                opacity: 0.9,
                            }}
                        >
                            GRV & Sales Summary
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setDraftRange({ ...dateRange });
                            setShowCalendar(!showCalendar);
                        }}
                        title="Select date range"
                        aria-label="Select date range"
                        style={{
                            width: "38px",
                            height: "38px",
                            borderRadius: "10px",
                            border: "1px solid rgba(255,255,255,0.5)",
                            background: "rgba(255,255,255,0.2)",
                            color: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                        }}
                    >
                        <svg
                            width="21"
                            height="21"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <rect x="3" y="5" width="18" height="16" rx="2" />
                            <path d="M16 3v4M8 3v4M3 10h18" />
                            <path d="m9 16 2 2 4-4" />
                        </svg>
                    </button>
                </div>

                {/* SELECTED PERIOD */}
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "7px",
                        fontSize: "12px",
                        fontWeight: "600",
                        color: "#ffffff",
                        background: "rgba(255,255,255,0.15)",
                        borderRadius: "8px",
                        padding: "8px 10px",
                    }}
                >
                    <span>Period:</span>
                    <span>
                        {new Date(dateRange.start + "T00:00:00")
                            .toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                            })}
                        {" - "}
                        {new Date(dateRange.end + "T00:00:00")
                            .toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                            })}
                    </span>
                </div>

                {/* DATE FILTER */}
                {showCalendar && (
                    <div
                        style={{
                            background: "#ffffff",
                            color: "#334155",
                            borderRadius: "12px",
                            padding: "14px",
                            boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
                        }}
                    >
                        <div className="row g-2">
                            <div className="col-6">
                                <label
                                    style={{
                                        fontSize: "12px",
                                        fontWeight: "600",
                                        marginBottom: "5px",
                                    }}
                                >
                                    From Date
                                </label>

                                <input
                                    type="date"
                                    className="form-control form-control-sm"
                                    style={{ minWidth: 0 }}
                                    value={draftRange.start}
                                    onChange={(e) =>
                                        setDraftRange({
                                            ...draftRange,
                                            start: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="col-6">
                                <label
                                    style={{
                                        fontSize: "12px",
                                        fontWeight: "600",
                                        marginBottom: "5px",
                                    }}
                                >
                                    To Date
                                </label>

                                <input
                                    type="date"
                                    className="form-control form-control-sm"
                                    style={{ minWidth: 0 }}
                                    value={draftRange.end}
                                    onChange={(e) =>
                                        setDraftRange({
                                            ...draftRange,
                                            end: e.target.value,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="d-flex gap-2 mt-3">
                            <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={applyDateFilter}
                            >
                                Apply Filter
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                onClick={resetToCurrentMonth}
                            >
                                This Month
                            </button>
                        </div>
                    </div>
                )}

                {/* GRV COUNT & VALUE */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: "12px",
                    }}
                >
                    {/* GRV COUNT */}
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "12px",
                            padding: "15px",
                            boxShadow: "0 3px 8px rgba(0,0,0,0.08)",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "7px",
                                marginBottom: "10px",
                                color: "#64748b",
                                fontSize: "13px",
                                fontWeight: "600",
                            }}
                        >
                            <i
                                className="ri-file-list-3-line"
                                style={{
                                    color: "#2563eb",
                                    fontSize: "17px",
                                }}
                            />
                            Bill
                        </div>

                        <div
                            style={{
                                color: "#1e40af",
                                fontSize: "30px",
                                fontWeight: "800",
                                lineHeight: "1.2",
                            }}
                        >
                            {loadingGRV ? "..." : grvData.bill}
                        </div>

                        <div
                            style={{
                                fontSize: "11px",
                                color: "#64748b",
                                marginTop: "7px",
                            }}
                        >
                            Total GRV Count
                        </div>
                    </div>

                    {/* GRV AMOUNT */}
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "12px",
                            padding: "15px",
                            boxShadow: "0 3px 8px rgba(0,0,0,0.08)",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "7px",
                                marginBottom: "10px",
                                color: "#64748b",
                                fontSize: "13px",
                                fontWeight: "600",
                            }}
                        >
                            <i
                                className="ri-money-rupee-circle-line"
                                style={{
                                    color: "#2563eb",
                                    fontSize: "17px",
                                }}
                            />
                            Value
                        </div>

                        <div
                            style={{
                                color: "#1e40af",
                                fontSize: "27px",
                                fontWeight: "800",
                                lineHeight: "1.2",
                                overflowWrap: "anywhere",
                            }}
                        >
                            {loadingGRV
                                ? "..."
                                : formatAmount(grvData.value)}
                        </div>

                        <div
                            style={{
                                fontSize: "11px",
                                color: "#64748b",
                                marginTop: "7px",
                            }}
                        >
                            Total GRV Amount
                        </div>
                    </div>
                </div>

                {/* ACTUAL SALES - HIGHLIGHT */}
                <div
                    style={{
                        background: "#ffffff",
                        borderRadius: "12px",
                        padding: "18px",
                        boxShadow: "0 3px 8px rgba(0,0,0,0.08)",
                        borderLeft: "5px solid #16a34a",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                        }}
                    >
                        <div>
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "7px",
                                    color: "#334155",
                                    fontSize: "14px",
                                    fontWeight: "700",
                                }}
                            >
                                <i
                                    className="ri-line-chart-line"
                                    style={{
                                        color: "#16a34a",
                                        fontSize: "19px",
                                    }}
                                />
                                Actual Sales
                            </div>

                            <div
                                style={{
                                    color: "#64748b",
                                    fontSize: "11px",
                                    marginTop: "5px",
                                }}
                            >
                                Invoice Amount - GRV Amount
                            </div>
                        </div>

                        <div
                            style={{
                                fontSize: "clamp(22px, 2vw, 30px)",
                                fontWeight: "800",
                                color: "#15803d",
                                lineHeight: "1.2",
                                overflowWrap: "anywhere",
                            }}
                        >
                            {loadingGRV
                                ? "..."
                                : formatAmount(grvData.actualSales)}
                        </div>
                    </div>
                </div>

                {/* ERROR */}
                {grvError && (
                    <div
                        style={{
                            background: "#fee2e2",
                            color: "#b91c1c",
                            borderRadius: "8px",
                            padding: "8px 10px",
                            fontSize: "12px",
                        }}
                    >
                        {grvError}
                    </div>
                )}
            </CardBody>
        </Card>
    );
};



const ChartSection = () => {
    const [chartsData, setChartsData] = useState();
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem("token")
    const [role, setRole] = useState(null)
    const [id, setId] = useState(localStorage.getItem("id"));
    const [orders, setOrders] = useState([]);
    const [userData, setUserData] = useState();
    const [orderCount, setOrderCount] = useState();
    const [myOrderData, setMyOrderData] = useState();
    const [todayOrderData, setTodayOrderData] = useState({});
    const [monthOrderData, setMonthOrderData] = useState({});
    const [proforma, setProforma] = useState([]);
    const [uniqueProforma, setUniqueProforma] = useState([]);
    const [grvCount, setGrvCount] = useState([]);
    const navigate = useNavigate();
    const [expense, setExpense] = useState([])
    const [teamSummary, setTeamSummary] = useState(null);
    const [teamLoading, setTeamLoading] = useState(false);
    const [teamAttendance, setTeamAttendance] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [beposoftSummary, setBeposoftSummary] = useState({});
    const [isFinanceLoading, setIsFinanceLoading] = useState(false);
    const [financeError, setFinanceError] = useState(null);

    // Sales Point Ranking
    const [salesRankingData, setSalesRankingData] = useState([]);
    const [salesRankingLoading, setSalesRankingLoading] = useState(false);
    const [salesRankingError, setSalesRankingError] = useState(false);

    // MY SALES RANK AND POINTS
    const [mySalesRankData, setMySalesRankData] = useState(null);
    const [mySalesRankLoading, setMySalesRankLoading] = useState(false);
    const [mySalesRankError, setMySalesRankError] = useState("");

    const [salesSummary, setSalesSummary] = useState({});
    const [salesLoading, setSalesLoading] = useState(false);
    const [salesError, setSalesError] = useState("");

    const [dgmTodaySummary, setDgmTodaySummary] = useState({});
    const [dgmMonthSummary, setDgmMonthSummary] = useState({});
    const [dgmTodayRows, setDgmTodayRows] = useState([]);
    const [dgmLoading, setDgmLoading] = useState(false);
    const [dgmError, setDgmError] = useState("");


    // GST DASHBOARD STATES 
    const [gstPeriod, setGstPeriod] = useState("today");
    const [gstTodayByCompany, setGstTodayByCompany] = useState({});
    const [gstMonthByCompany, setGstMonthByCompany] = useState({});
    const [gstLoading, setGstLoading] = useState(false);
    const [gstError, setGstError] = useState("");
    const [gstRefreshKey, setGstRefreshKey] = useState(0);


    useEffect(() => {
        const role = localStorage.getItem("active");
        setRole(role);
    }, []);

    // SALES POINT RANKING - TOP 3 STAFF

    useEffect(() => {
        const fetchSalesPointRanking = async () => {
            if (!token) return;

            try {
                setSalesRankingLoading(true);
                setSalesRankingError(false);

                const now = new Date();

                const year = now.getFullYear();

                const month = String(
                    now.getMonth() + 1
                ).padStart(2, "0");

                const firstDay = `${year}-${month}-01`;

                const day = String(now.getDate()).padStart(2, "0");

                const currentDate = `${year}-${month}-${day}`;

                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}sales/point/ranking/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            start_date: firstDay,
                            end_date: currentDate,
                        },
                    }
                );

                const rankingData = Array.isArray(
                    response?.data?.data
                )
                    ? response.data.data
                    : [];

                // Sort by API rank, then total points
                const sortedRanking = [...rankingData].sort(
                    (a, b) => {
                        const rankA = Number(a.rank ?? Infinity);
                        const rankB = Number(b.rank ?? Infinity);

                        if (rankA !== rankB) {
                            return rankA - rankB;
                        }

                        return (
                            Number(b.total_points || 0) -
                            Number(a.total_points || 0)
                        );
                    }
                );

                // Only first three staff
                const topThreeRanking = sortedRanking.slice(0, 3).map(
                    (staff, index) => ({
                        ...staff,
                        displayRank: index + 1,
                    })
                );

                setSalesRankingData(topThreeRanking);

            } catch (error) {
                console.error(
                    "Error fetching sales point ranking:",
                    error
                );

                setSalesRankingData([]);
                setSalesRankingError(true);

                toast.error("Failed to fetch sales point ranking");

            } finally {
                setSalesRankingLoading(false);
            }
        };

        fetchSalesPointRanking();

    }, [token]);


    useEffect(() => {
        if (!["BDM", "BDO", "SD"].includes(role)) {
            setMySalesRankData(null);
            return;
        }

        const controller = new AbortController();

        const fetchMySalesRanking = async () => {
            setMySalesRankLoading(true);
            setMySalesRankError("");
            setMySalesRankData(null);

            try {
                const storedId =
                    localStorage.getItem("id") ||
                    localStorage.getItem("staff_id") ||
                    localStorage.getItem("user_id");

                let staffId = storedId;

                // Fall back to authenticated profile if ID is not stored.
                if (!staffId) {
                    const profileResponse = await axios.get(
                        `${import.meta.env.VITE_APP_KEY}profile/`,
                        {
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                            signal: controller.signal,
                        }
                    );

                    const profile = profileResponse.data?.data;

                    staffId =
                        profile?.id ??
                        profile?.user_id ??
                        profile?.staff_id ??
                        profile?.user?.id;
                }

                if (!staffId) {
                    throw new Error(
                        "Unable to identify the logged-in staff member"
                    );
                }

                const now = new Date();

                const formatDate = (date) => {
                    const year = date.getFullYear();
                    const month = String(
                        date.getMonth() + 1
                    ).padStart(2, "0");
                    const day = String(
                        date.getDate()
                    ).padStart(2, "0");

                    return `${year}-${month}-${day}`;
                };

                const firstDay = formatDate(
                    new Date(now.getFullYear(), now.getMonth(), 1)
                );

                const currentDate = formatDate(now);

                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}sales/point/ranking/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            start_date: firstDay,
                            end_date: currentDate,
                            staff_id: staffId,
                        },
                        signal: controller.signal,
                    }
                );

                const rankingData = response.data?.data || [];

                const myRanking = rankingData.find(
                    (staff) =>
                        String(staff.staff_id) === String(staffId)
                );

                if (!controller.signal.aborted) {
                    setMySalesRankData(myRanking || null);
                }

            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error("My ranking error:", error);

                    setMySalesRankError(
                        error.response?.data?.message ||
                        error.message ||
                        "Unable to load rank and points"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setMySalesRankLoading(false);
                }
            }
        };

        if (token) {
            fetchMySalesRanking();
        } else {
            setMySalesRankError("Login token not found");
        }

        return () => controller.abort();

    }, [token, role]);

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}profile/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUserData(response?.data?.data?.family);
            } catch (error) {
                toast.error('Error fetching user data:');
            }
        };
        fetchUserData();
    }, []);


    useEffect(() => {
        const fetchCompanies = async () => {
            try {
                const token = localStorage.getItem("token");

                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}company/data/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (response.status === 200) {
                    setCompanies(
                        (response.data.data || []).filter(
                            company => company.id === 5 || company.id === 6
                        )
                    );
                }
            } catch (error) {
                console.error("Error fetching companies", error);
            }
        };

        fetchCompanies();
    }, []);

    useEffect(() => {
        const fetchBeposoftSummary = async () => {
            setIsFinanceLoading(true);
            setFinanceError(null);

            try {
                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in again to view finance.");
                }

                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}beposoft/summary/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                        timeout: 30000,
                    }
                );

                if (response.status === 200) {
                    setBeposoftSummary(response.data);
                }

            } catch (error) {
                console.error("FINANCE SUMMARY ERROR:", error);

                setFinanceError(
                    error.response?.data?.message ||
                    error.message ||
                    "Unable to load finance summary."
                );

            } finally {
                setIsFinanceLoading(false);
            }
        };

        fetchBeposoftSummary();

    }, []);


    useEffect(() => {
        const fetchTeamAttendance = async () => {
            try {
                setTeamLoading(true);

                const today = new Date().toISOString().split("T")[0];

                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}staff/attendance/team/wise/count/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            start_date: today,
                            end_date: today,
                        },
                    }
                );

                setTeamAttendance(response.data.data || []);
                setTeamSummary(response.data.summary || null);

            } catch (error) {
                toast.error("Failed to fetch team attendance");
            } finally {
                setTeamLoading(false);
            }
        };

        if (token) {
            fetchTeamAttendance();
        }
    }, [token]);

    useEffect(() => {
        const fetchMyOrderData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}my/order/summary/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setMyOrderData(response?.data);
            } catch (error) {
                toast.error('Error fetching order count:');
            }
        };
        fetchMyOrderData();
    }, []);

    useEffect(() => {
        const formatDate = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        };

        const fetchOrderData = async () => {
            try {
                const todayDate = new Date();

                const today = formatDate(todayDate);

                const monthStart = formatDate(
                    new Date(
                        todayDate.getFullYear(),
                        todayDate.getMonth(),
                        1
                    )
                );

                // =====================================================
                // TODAY STATUS COUNT
                // =====================================================

                const todayResponse = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}shipping/status/history/summary/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            date: today,
                        },
                    }
                );

                setTodayOrderData(
                    todayResponse?.data?.data?.status_counts || {}
                );

                // =====================================================
                // CURRENT MONTH STATUS COUNT
                // =====================================================

                const monthResponse = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}shipping/status/history/summary/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        params: {
                            start_date: monthStart,
                            end_date: today,
                        },
                    }
                );

                setMonthOrderData(monthResponse?.data?.data?.status_counts || {});

            } catch (error) {
                console.error(
                    "Error fetching order count:",
                    error
                );

                toast.error("Error fetching order count");
            }
        };

        if (token) {
            fetchOrderData();
        }
    }, [token]);


    const todayToPrint =
        todayOrderData?.["To Print"] ?? 0;

    const todayPackingunderprogress =
        todayOrderData?.["Packing under progress"] ?? 0;

    const todayPendingForPacking =
        todayOrderData?.["Pending For Packing"] ?? 0;

    const todayPackedForDelivery =
        todayOrderData?.["Packed"] ?? 0;

    const todayOutForDelivery =
        todayOrderData?.["Ready to ship"] ?? 0;

    const todayReturnFromDelivery =
        todayOrderData?.["Return From Delivery"] ?? 0;

    const todayShipped =
        todayOrderData?.["Shipped"] ?? 0;


    const toPrintThisMonth =
        monthOrderData?.["To Print"] ?? 0;

    const PackingunderprogressThisMonth =
        monthOrderData?.["Packing under progress"] ?? 0;

    const pendingForPackingThisMonth =
        monthOrderData?.["Pending For Packing"] ?? 0;

    const packedForDeliveryThisMonth =
        monthOrderData?.["Packed"] ?? 0;

    const outForDeliveryThisMonth =
        monthOrderData?.["Ready to ship"] ?? 0;

    const returnFromDeliveryThisMonth =
        monthOrderData?.["Return From Delivery"] ?? 0;

    const shippedThisMonth =
        monthOrderData?.["Shipped"] ?? 0;



    useEffect(() => {
        const fetchOrderCount = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}orders/status/count/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setOrderCount(response?.data);
            } catch (error) {
                toast.error('Error fetching order count:');
            }
        };
        fetchOrderCount();
    }, []);

    const getTodayStatusCount = (status) =>
        orderCount?.today?.find(item => item.status === status)?.count || 0;

    const getAllStatusCount = (status) =>
        orderCount?.all?.find(item => item.status === status)?.count || 0;


    // WAITING FOR APPROVAL
    const waitingForApprovalToday =
        getTodayStatusCount("Invoice Created");

    const waitingForApprovalAll =
        getAllStatusCount("Invoice Created");


    // INVOICE APPROVED
    const invoiceApprovedToday =
        getTodayStatusCount("Invoice Approved");

    const invoiceApprovedAll =
        getAllStatusCount("Invoice Approved");


    // PRE BOOKED
    const preBookedToday =
        getTodayStatusCount("Pre Booked");

    const preBookedAll =
        getAllStatusCount("Pre Booked");


    // WAITING FOR CONFIRMATION
    const waitingForConfirmationStatusToday =
        getTodayStatusCount("Waiting For Confirmation");

    const waitingForConfirmationStatusAll =
        getAllStatusCount("Waiting For Confirmation");


    // DELIVERY ORDER
    const toPrintToday =
        getTodayStatusCount("To Print");

    const toPrintAll =
        getAllStatusCount("To Print");


    // PACKING UNDER PROGRESS
    const packingUnderProgressToday =
        getTodayStatusCount("Packing under progress");

    const packingUnderProgressAll =
        getAllStatusCount("Packing under progress");


    // PACKED FOR DELIVERY
    const packedForDeliveryToday =
        getTodayStatusCount("Packed");

    const packedForDeliveryAll =
        getAllStatusCount("Packed");


    // OUT FOR DELIVERY
    const outForDeliveryToday =
        getTodayStatusCount("Ready to ship");

    const outForDeliveryAll =
        getAllStatusCount("Ready to ship");


    // RETURN FROM DELIVERY
    const returnFromDeliveryToday =
        getTodayStatusCount("Return From Delivery");

    const returnFromDeliveryAll =
        getAllStatusCount("Return From Delivery");


    // SHIPPED
    const shippedToday =
        getTodayStatusCount("Shipped");

    const shippedAll =
        getAllStatusCount("Shipped");


    // INVOICE REJECTED
    const invoiceRejectedToday =
        getTodayStatusCount("Invoice Rejected");

    const invoiceRejectedAll =
        getAllStatusCount("Invoice Rejected");


    useEffect(() => {
        const fetchOrdersData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}orders/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                let ordersData = [];

                if (Array.isArray(response.data)) {
                    ordersData = response.data;
                }
                else if (Array.isArray(response.data.results)) {
                    ordersData = response.data.results;
                }
                else if (Array.isArray(response.data.results?.results)) {
                    ordersData = response.data.results.results;
                }

                setOrders(ordersData);


            } catch (error) {
                toast.error("Error fetching order data");
            }
        };

        fetchOrdersData();
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('token');

        axios.get(`${import.meta.env.VITE_APP_KEY}expense/add/`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
            .then((response) => {
                setExpense(response.data.data);
                // setFilteredData(response.data.data);
                // setLoading(false);
            })
            .catch((error) => {
                toast.error("There was an error fetching the data!");
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        const fetchChartData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}dashboard/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setChartsData(response?.data?.data);
                setLoading(false);
            } catch (error) {
                toast.error('Error fetching chart data:');
                setLoading(false);
            }
        };
        fetchChartData();
    }, []);

    useEffect(() => {
        const fetchProformaData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}perfoma/invoices/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setProforma(response?.data?.data);
            } catch (error) {
                toast.error("Error fetching proforma data");
            }
        };
        fetchProformaData();
    }, []);

    useEffect(() => {
        const fetchUniqueProformaData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}performa/invoice/staff/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUniqueProforma(response?.data?.data);
            } catch (error) {
                toast.error("Error fetching proforma data");
            }
        };
        fetchUniqueProformaData();
    }, []);

    useEffect(() => {
        const fetchGRVCount = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}grv/data/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setGrvCount(response?.data?.data);
            } catch (error) {
                toast.error("Error fetching GRV count");
            }
        };
        fetchGRVCount();
    }, []);


    const asNumber = (value) => {
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    };

    const asMap = (value) =>
        value && typeof value === "object" && !Array.isArray(value)
            ? value
            : {};

    const formatSummaryAmount = (value) => {
        const number = asNumber(value);
        const absolute = Math.abs(number);
        const sign = number < 0 ? "-" : "";

        if (absolute >= 10000000)
            return `${sign}₹${(absolute / 10000000).toFixed(2)} Cr`;

        if (absolute >= 100000)
            return `${sign}₹${(absolute / 100000).toFixed(2)} L`;

        if (absolute >= 1000)
            return `${sign}₹${(absolute / 1000).toFixed(2)} K`;

        return `${sign}₹${absolute.toFixed(2)}`;
    };

    useEffect(() => {
        const allowedRoles = [
            "ADMIN", "COO", "CEO", "CMO", "Accounts / Accounting"
        ];

        if (!token || !allowedRoles.includes(role)) return;

        const controller = new AbortController();

        const fetchSalesSummary = async () => {
            setSalesLoading(true);
            setSalesError("");

            try {
                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}orders/summary/family/data/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        signal: controller.signal,
                    }
                );

                if (!controller.signal.aborted) {
                    setSalesSummary(asMap(response.data?.overall));
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error("Sales summary error:", error);
                    setSalesSummary({});
                    setSalesError("Unable to load sales summary");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setSalesLoading(false);
                }
            }
        };

        const fetchDgmSummary = async () => {
            setDgmLoading(true);
            setDgmError("");

            try {
                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}warehouse/get/summary/`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        signal: controller.signal,
                    }
                );

                if (controller.signal.aborted) return;

                const data = asMap(response.data?.data);

                const rows = Object.entries(data)
                    .map(([serviceName, serviceValue]) => {
                        const today = asMap(
                            asMap(serviceValue).today
                        );

                        return {
                            service: serviceName,
                            boxes: asNumber(today.total_boxes),
                            orders: asNumber(today.total_orders),
                            actual_weight: asNumber(
                                today.total_actual_weight_kg
                            ),
                            post_office_weight: asNumber(
                                today.total_weight_field_kg ??
                                today.total_weight_field
                            ),
                            volume: asNumber(today.total_volume),
                            parcel_amount: asNumber(
                                today.total_parcel_amount
                            ),
                            average: asNumber(today.average),
                        };
                    })
                    .filter((row) => row.boxes > 0)
                    .sort((a, b) =>
                        a.service.localeCompare(b.service)
                    );

                setDgmTodaySummary(
                    asMap(response.data?.today_summary)
                );
                setDgmMonthSummary(
                    asMap(response.data?.current_month_summary)
                );
                setDgmTodayRows(rows);
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error("DGM summary error:", error);
                    setDgmTodaySummary({});
                    setDgmMonthSummary({});
                    setDgmTodayRows([]);
                    setDgmError("Unable to load logistics summary");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setDgmLoading(false);
                }
            }
        };

        fetchSalesSummary();
        fetchDgmSummary();

        return () => controller.abort();
    }, [token, role]);


    // ================= GST DASHBOARD API =================

    const gstFormatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const gstFormatAmount = (value) => {
        const amount = Number(value) || 0;

        return `₹${amount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const gstRefresh = () => {
        setGstRefreshKey((prev) => prev + 1);
    };

    useEffect(() => {
        if (!token) return;

        const controller = new AbortController();

        const loadGSTCompanyTotals = async (startDate, endDate) => {
            const response = await axios.get(
                `${import.meta.env.VITE_APP_KEY}orders/tax/report/`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    params: {
                        start_date: startDate,
                        end_date: endDate,
                    },
                    signal: controller.signal,
                    timeout: 30000,
                }
            );

            if (
                response.data?.status !== "success" ||
                !Array.isArray(response.data?.data)
            ) {
                throw new Error("Invalid GST report response");
            }

            if (response.data?.next) {
                throw new Error(
                    "GST report contains additional pages. Cannot display partial totals."
                );
            }

            const totals = {};

            response.data.data.forEach((item) => {
                const companyName = String(
                    item.company_name || "Unnamed company"
                ).trim();

                if (companyName.toLowerCase() === "test company") {
                    return;
                }

                const companyId = String(
                    item.company_id ?? `name:${companyName}`
                );

                if (!totals[companyId]) {
                    totals[companyId] = {
                        name: companyName,
                        net: 0,
                        gst: 0,
                        withoutTax: 0,
                    };
                }

                const parseAmount = (value) => {
                    const number = Number(
                        String(value ?? "0").replace(/,/g, "")
                    );
                    return Number.isFinite(number) ? number : 0;
                };

                totals[companyId].net += parseAmount(
                    item.net_amount
                );

                totals[companyId].gst += parseAmount(
                    item.tax_amount
                );

                totals[companyId].withoutTax += parseAmount(
                    item.amount_before_tax
                );
            });

            return totals;
        };

        const fetchGSTDashboard = async () => {
            setGstLoading(true);
            setGstError("");

            try {
                const now = new Date();

                const today = gstFormatDate(now);

                const monthStart = gstFormatDate(
                    new Date(now.getFullYear(), now.getMonth(), 1)
                );

                const [todayData, monthData] = await Promise.all([
                    loadGSTCompanyTotals(today, today),
                    loadGSTCompanyTotals(monthStart, today),
                ]);

                if (!controller.signal.aborted) {
                    setGstTodayByCompany(todayData);
                    setGstMonthByCompany(monthData);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error("GST DASHBOARD ERROR:", error);

                    setGstError(
                        error.response?.data?.message ||
                        error.message ||
                        "Unable to load GST summary"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setGstLoading(false);
                }
            }
        };

        fetchGSTDashboard();

        return () => controller.abort();

    }, [token, role, gstRefreshKey]);

    // GST DISPLAY DATA 

    const gstSelectedData =
        gstPeriod === "month"
            ? gstMonthByCompany
            : gstTodayByCompany;

    const gstCompanyNames = {};

    companies.forEach((company) => {
        const name = String(company.name || "").trim();

        if (name && name.toLowerCase() !== "test company") {
            gstCompanyNames[String(company.id)] = name;
        }
    });

    Object.entries(gstMonthByCompany).forEach(([key, value]) => {
        gstCompanyNames[key] = value.name;
    });

    Object.entries(gstTodayByCompany).forEach(([key, value]) => {
        gstCompanyNames[key] = value.name;
    });

    const gstCompanyKeys = Object.keys(gstCompanyNames).sort(
        (a, b) => gstCompanyNames[a].localeCompare(gstCompanyNames[b])
    );


    if (loading) {
        return <p>Loading...</p>;
    }

    const todayBills = chartsData?.find(item => item?.title === "Today Bills");
    const waitingForConfirmation = chartsData?.find(item => item?.title === "Waiting For Confirmation");
    const shipped = chartsData?.find(item => item?.title === "Shipped");
    const proformaInvoices = chartsData?.find(item => item?.title === "Proforma Invoices");
    const goodsReturn = chartsData?.find(item => item?.title === "Goods Return");
    const grvWaitingForConfirmation = chartsData?.find(item => item?.title === "GRV waiting for confirmation");
    const waitingForApproval = chartsData?.find(item => item?.title === "Waiting For Approval");

    const invoiceApprovedCount = orders?.filter(order => order?.status === "Invoice Approved")?.length;

    const proformaCountAdmin = proforma?.length || 0;
    const uniqueProformaCount = uniqueProforma?.length || 0;

    const today = new Date().toISOString().split('T')[0];

    const totalAmountForCurrentUserFamilyToday = orders
        ?.filter(order =>
            order.family_id === userData &&
            order.order_date?.slice(0, 10) === today
        )
        ?.reduce((sum, order) => sum + (order.total_amount || 0), 0);

    const allTodayOrdersCount = orders?.filter(
        order => order?.order_date === today
    )?.length || 0;

    // Destructure from orders
    const familyIds = orders?.map(order => order.family_id);
    const orderDates = orders?.map(order => order.order_date);
    const waitingForConfirmationToday = orders?.filter(
        order => order?.status === "Waiting For Confirmation"
    )?.length;
    const shippedOrdersToday = orders?.filter(
        order => order?.status === "Shipped" && order.order_date === today
    )?.length;
    const shippedOrdersTodayStaff = orders?.filter(
        order =>
            order?.status === "Shipped" &&
            order?.order_date === today &&
            order?.family_id === userData
    ).length;

    const waitingForApprovalStaff = orders?.filter(
        order => order?.status === "Invoice Created" && order?.family_id === userData
    ).length;

    // from grv/data api
    const pendingGRVCount = grvCount?.filter(item => item?.status === "pending" && item?.family === userData)?.length;

    // Filter orders where family_id matches userData AND order_date matches today
    const userFamilyTodayOrderCount = orders?.filter(
        order => order?.family_id === userData && order?.order_date === today
    )?.length;

    const totalAmountSkatingAndCyclingToday = orders?.reduce((sum, order) => {
        const orderDate = order?.order_date?.slice(0, 10);
        if (
            (order.family_name === "skating" || order.family_name === "cycling") &&
            orderDate === today
        ) {
            return sum + (parseFloat(order.total_amount) || 0);
        }
        return sum;
    }, 0);

    const skatingAndCyclingTodayCount = orders?.filter(order =>
        (order.family_name === "skating" || order.family_name === "cycling") &&
        order.order_date === today
    )?.length || 0;

    const skatingTodayCount = orders?.filter(order =>
        (order.family_name === "skating") &&
        order.order_date === today
    )?.length || 0;

    const cyclingTodayCount = orders?.filter(order =>
        (order.family_name === "cycling") &&
        order.order_date === today
    )?.length || 0;

    const totalSkatingTodayAmount = orders?.reduce((sum, order) => {
        const orderDate = order?.order_date?.slice(0, 10);
        if (order.family_name === "skating" && orderDate === today) {
            return sum + (parseFloat(order.total_amount) || 0);
        }
        return sum;
    }, 0);

    const totalCyclingTodayAmount = orders?.reduce((sum, order) => {
        const orderDate = order?.order_date?.slice(0, 10);
        if (order.family_name === "cycling" && orderDate === today) {
            return sum + (parseFloat(order.total_amount) || 0);
        }
        return sum;
    }, 0);

    // ================= FINANCE DATA =================

    const bankSummary = beposoftSummary?.bank_summary || {};

    const todayData = bankSummary?.today_data || {};

    const monthData = bankSummary?.current_month_data || {};

    const todayBank = todayData?.with_internal_transfer || {};

    const monthBank = monthData?.with_internal_transfer || {};


    // ================= TODAY =================

    const todayClosingBalance =
        Number(todayBank?.closing_balance || 0);

    const todayCredit =
        Number(todayBank?.credit || 0);

    const todayDebit =
        Number(todayBank?.debit || 0);

    const todayAmountChange =
        todayCredit - todayDebit;


    // ================= CURRENT MONTH =================

    const monthCredit =
        Number(monthBank?.credit || 0);

    const monthDebit =
        Number(monthBank?.debit || 0);

    const monthAmountChange =
        monthCredit - monthDebit;


    // ================= AMOUNT FORMAT =================

    const formatFinanceAmount = (value) => {

        const number = Number(value) || 0;

        const absolute = Math.abs(number);

        const sign = number < 0 ? "-" : "";

        if (absolute >= 10000000) {
            return `${sign}₹${(absolute / 10000000).toFixed(2)} Cr`;
        }

        if (absolute >= 100000) {
            return `${sign}₹${(absolute / 100000).toFixed(2)} L`;
        }

        if (absolute >= 1000) {
            return `${sign}₹${(absolute / 1000).toFixed(2)}K`;
        }

        return `${sign}₹${absolute.toFixed(2)}`;
    };


    const currentMonthLabel = new Date()
        .toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
        })
        .toUpperCase();

    // Navigate to complete Sales Point Ranking page
    const goToAllSalesPointRanking = () => {
        navigate("/staff/point/ranking/");
    };


    return (
        <React.Fragment>

            <style>{dashboardResponsiveCSS}</style>

            <Row>


                {/* Other roles retain their attendance calendar. For ADMIN,
                    Accounts and COO it is placed in the same grid as the
                    Company Reports and Finance cards below. */}
                <Row className="g-3 mb-3">
                    {!(role === "ADMIN" ||
                        role === "Accounts / Accounting" ||
                        role === "COO" ||
                        role === "CMO" ||
                        role === "CEO" ||
                        role === "CSO") && (
                            <Col xs={12} sm={6} md={6} lg={4} xl={3}>
                                <AttendanceCalendar token={token} />
                            </Col>
                        )}

                    {/* MY MONTHLY SALARY */}
                    {role && !(role === "ADMIN" ||
                        role === "Accounts / Accounting" ||
                        role === "Warehouse Admin" ||
                        role === "COO" ||
                        role === "CMO" ||
                        role === "CEO" ||
                        role === "CSO") && (
                            <Col xs={12} sm={6} md={6} lg={4} xl={3}>
                                <MySalaryCard token={token} />
                            </Col>
                        )}

                    {(role === "BDM" || role === "BDO") && (
                        <Col xs={12} sm={6} md={6} lg={3} xl={3}>
                            <MyGRVCard token={token} />
                        </Col>
                    )}

                    {/* MY RANK & POINTS - BDM, BDO AND SD */}
                    {["BDM", "BDO", "SD"].includes(role) && (
                        <Col xs={12} sm={6} md={6} lg={3} xl={3}>
                            <Card
                                className="border-0 shadow-sm h-100"
                                style={{
                                    borderRadius: "16px",
                                    background:
                                        "linear-gradient(135deg, #55adff 0%, #2878f7 100%)",
                                    color: "#ffffff",
                                    overflow: "hidden",
                                }}
                            >
                                <CardBody
                                    style={{
                                        padding: "18px",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "14px",
                                    }}
                                >
                                    {/* HEADER */}
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div>
                                            <h5
                                                className="mb-1"
                                                style={{
                                                    color: "#ffffff",
                                                    fontSize: "18px",
                                                    fontWeight: "800",
                                                }}
                                            >
                                                My Rank & Points
                                            </h5>

                                            <span
                                                style={{
                                                    fontSize: "12px",
                                                    color: "#ffffff",
                                                    opacity: 0.9,
                                                }}
                                            >
                                                Current Month Performance
                                            </span>
                                        </div>

                                        <FaTrophy
                                            size={26}
                                            color="#ffffff"
                                        />
                                    </div>

                                    {/* LOADING */}
                                    {mySalesRankLoading ? (
                                        <div className="text-center py-4">
                                            Loading your ranking...
                                        </div>
                                    ) : mySalesRankError ? (
                                        <div
                                            style={{
                                                background: "rgba(255,255,255,0.15)",
                                                borderRadius: "10px",
                                                padding: "12px",
                                                fontSize: "12px",
                                            }}
                                        >
                                            {mySalesRankError}
                                        </div>
                                    ) : (
                                        <>
                                            {/* RANK AND POINTS */}
                                            <div
                                                style={{
                                                    display: "grid",
                                                    gridTemplateColumns:
                                                        "repeat(2, minmax(0, 1fr))",
                                                    gap: "12px",
                                                }}
                                            >
                                                {/* RANK */}
                                                <div
                                                    style={{
                                                        background: "#ffffff",
                                                        borderRadius: "12px",
                                                        padding: "15px",
                                                        textAlign: "center",
                                                    }}
                                                >
                                                    <FaMedal
                                                        size={22}
                                                        color="#2563eb"
                                                    />

                                                    <div
                                                        style={{
                                                            color: "#64748b",
                                                            fontSize: "12px",
                                                            fontWeight: "600",
                                                            marginTop: "8px",
                                                        }}
                                                    >
                                                        My Rank
                                                    </div>

                                                    <div
                                                        style={{
                                                            color: "#1e40af",
                                                            fontSize: "30px",
                                                            fontWeight: "800",
                                                            marginTop: "5px",
                                                        }}
                                                    >
                                                        {mySalesRankData?.rank ?? "--"}
                                                    </div>
                                                </div>

                                                {/* POINTS */}
                                                <div
                                                    style={{
                                                        background: "#ffffff",
                                                        borderRadius: "12px",
                                                        padding: "15px",
                                                        textAlign: "center",
                                                    }}
                                                >
                                                    <FaAward
                                                        size={22}
                                                        color="#2563eb"
                                                    />

                                                    <div
                                                        style={{
                                                            color: "#64748b",
                                                            fontSize: "12px",
                                                            fontWeight: "600",
                                                            marginTop: "8px",
                                                        }}
                                                    >
                                                        Total Points
                                                    </div>

                                                    <div
                                                        style={{
                                                            color: "#1e40af",
                                                            fontSize: "30px",
                                                            fontWeight: "800",
                                                            marginTop: "5px",
                                                        }}
                                                    >
                                                        {mySalesRankData?.total_points ?? "--"}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* NO DATA */}
                                            {!mySalesRankData && (
                                                <div
                                                    className="text-center"
                                                    style={{
                                                        fontSize: "12px",
                                                        color: "#ffffff",
                                                    }}
                                                >
                                                    No ranking data available for this month
                                                </div>
                                            )}

                                            {/* VIEW DETAILS */}
                                            {/* <Button
                                                color="light"
                                                className="w-100 fw-semibold"
                                                style={{
                                                    borderRadius: "10px",
                                                    fontSize: "13px",
                                                }}
                                                onClick={() =>
                                                    navigate("/staff/point/ranking/")
                                                }
                                            >
                                                View Ranking
                                                <FaArrowRight
                                                    className="ms-2"
                                                    size={12}
                                                />
                                            </Button> */}
                                        </>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    )}

                </Row>


                {/* warehouse & Warehouse Admin dashboard */}

                {(role === "warehouse" || role === "Warehouse Admin") && (
                    <>
                        <Row className="g-3 mb-3">

                            {/* DELIVERY ORDER */}
                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/toprint")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#f8fbff",
                                        borderLeft: "5px solid #3b82f6"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Delivery Order (DO)
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#1e3a8a",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {toPrintThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#dbeafe",
                                                    color: "#1d4ed8",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayToPrint}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>


                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/packingunderprogress")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#f8fbff",
                                        borderLeft: "5px solid #3b82f6"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Printed List
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#1e3a8a",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {PackingunderprogressThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#dbeafe",
                                                    color: "#1d4ed8",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayPackingunderprogress}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>

                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/pendingforpacking")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#f8fbff",
                                        borderLeft: "5px solid #3b82f6"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Pending For Packing
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#1e3a8a",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {pendingForPackingThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#dbeafe",
                                                    color: "#1d4ed8",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayPendingForPacking}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>


                            {/* PACKED FOR DELIVERY */}
                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/packed")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#f5fdff",
                                        borderLeft: "5px solid #06b6d4"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Packed For Delivery (PFD)
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#155e75",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {packedForDeliveryThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#cffafe",
                                                    color: "#0e7490",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayPackedForDelivery}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                        <Row className="g-3 mb-3">
                            {/* DGM */}
                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/daily/good/movment/")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#fff7f7",
                                        borderLeft: "5px solid #ef4444"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Daily Goods Movement
                                        </p>

                                        <h2>DGM</h2>
                                        <span>Check daily goods movement</span>

                                    </CardBody>
                                </Card>
                            </Col>


                            {/* OUT FOR DELIVERY */}
                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/readytoship")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#fffaf3",
                                        borderLeft: "5px solid #f59e0b"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Out For Delivery (OFD)
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#92400e",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {outForDeliveryThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#fef3c7",
                                                    color: "#b45309",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayOutForDelivery}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>


                            {/* RETURN FROM DELIVERY */}
                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/returnfromdelivery")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#fff7f7",
                                        borderLeft: "5px solid #ef4444"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Return From Delivery (RFD)
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#991b1b",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {returnFromDeliveryThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#fee2e2",
                                                    color: "#b91c1c",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayReturnFromDelivery}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>


                            {/* SHIPPED */}
                            <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl>
                                <Card
                                    onClick={() => navigate("/orders/shipped")}
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        cursor: "pointer",
                                        borderRadius: "16px",
                                        minHeight: "155px",
                                        background: "#f5fff8",
                                        borderLeft: "5px solid #22c55e"
                                    }}
                                >
                                    <CardBody className="p-3 p-md-4">

                                        <p
                                            className="fw-semibold mb-2"
                                            style={{
                                                color: "#475569",
                                                fontSize: "14px"
                                            }}
                                        >
                                            Shipped
                                        </p>

                                        <div className="mb-3">
                                            <span
                                                style={{
                                                    color: "#334155",
                                                    fontSize: "clamp(13px, 1vw, 15px)",
                                                    fontWeight: "700",
                                                    letterSpacing: "0.4px",
                                                    lineHeight: "1.5",
                                                    display: "inline-block",
                                                    marginBottom: "4px",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                {currentMonthLabel}
                                            </span>

                                            <h2
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#166534",
                                                    fontSize: "30px"
                                                }}
                                            >
                                                {shippedThisMonth}
                                            </h2>

                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    backgroundColor: "#dcfce7",
                                                    color: "#15803d",
                                                    padding: "7px 12px",
                                                    borderRadius: "8px",
                                                    fontSize: "13px",
                                                    fontWeight: "500"
                                                }}
                                            >
                                                Today:&nbsp;
                                                <strong style={{ fontWeight: "700" }}>
                                                    {todayShipped}
                                                </strong>
                                            </span>

                                        </div>

                                    </CardBody>
                                </Card>
                            </Col>

                        </Row>
                    </>
                )}

                {(role === "OPERATIONS") && (
                    <Row>
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl={2}>
                            <Card
                                onClick={() => navigate("/dashboard/todaysbill-details")}
                                className="h-100 border-0 shadow-sm"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "#f8fbff",
                                    borderLeft: "5px solid #3b82f6"
                                }}
                            >
                                <CardBody className="p-3 p-md-4">

                                    <p
                                        className="fw-semibold mb-2"
                                        style={{
                                            color: "#475569",
                                            fontSize: "14px"
                                        }}
                                    >
                                        Today's Bill
                                    </p>

                                    <h2
                                        className="fw-bold mb-3"
                                        style={{
                                            color: "#1e3a8a",
                                            fontSize: "30px"
                                        }}
                                    >
                                        {allTodayOrdersCount}
                                    </h2>

                                    <span
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            backgroundColor: "#dbeafe",
                                            color: "#1d4ed8",
                                            padding: "7px 12px",
                                            borderRadius: "8px",
                                            fontSize: "13px",
                                            fontWeight: "500"
                                        }}
                                    >
                                        Today's Orders
                                    </span>

                                </CardBody>
                            </Card>
                        </Col>

                        <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl={2}>
                            <Card
                                onClick={() => navigate("/orders/invoicecreated")}
                                className="h-100 border-0 shadow-sm"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "#f8fbff",
                                    borderLeft: "5px solid #3b82f6"
                                }}
                            >
                                <CardBody className="p-3 p-md-4">

                                    <p
                                        className="fw-semibold mb-2"
                                        style={{
                                            color: "#475569",
                                            fontSize: "14px"
                                        }}
                                    >
                                        Waiting For Approval
                                    </p>

                                    <h2
                                        className="fw-bold mb-3"
                                        style={{
                                            color: "#1e3a8a",
                                            fontSize: "30px"
                                        }}
                                    >
                                        {waitingForApprovalAll}
                                    </h2>

                                    <span
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            backgroundColor: "#dbeafe",
                                            color: "#1d4ed8",
                                            padding: "7px 12px",
                                            borderRadius: "8px",
                                            fontSize: "13px",
                                            fontWeight: "500"
                                        }}
                                    >
                                        Today:&nbsp;
                                        <strong style={{ fontWeight: "700" }}>
                                            {waitingForApprovalToday}
                                        </strong>
                                    </span>

                                </CardBody>
                            </Card>
                        </Col>

                        <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl={2}>
                            <Card
                                onClick={() => navigate("/daily/good/movment/")}
                                className="h-100 border-0 shadow-sm"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "#fff7f7",
                                    borderLeft: "5px solid #ef4444"
                                }}
                            >
                                <CardBody className="p-3 p-md-4">

                                    <p
                                        className="fw-semibold mb-2"
                                        style={{
                                            color: "#475569",
                                            fontSize: "14px"
                                        }}
                                    >
                                        Daily Goods Movement
                                    </p>

                                    <h2>DGM</h2>
                                    <span>Check daily goods movement</span>

                                </CardBody>
                            </Card>
                        </Col>

                        <Col xs={12} sm={6} md={6} lg={4} xl={3} xxl={2}>
                            <Card
                                onClick={() => navigate("/beposoft/grv/view/")}
                                className="h-100 border-0 shadow-sm"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "#fffaf3",
                                    borderLeft: "5px solid #f59e0b"
                                }}
                            >
                                <CardBody className="p-3 p-md-4">

                                    <p
                                        className="fw-semibold mb-2"
                                        style={{
                                            color: "#475569",
                                            fontSize: "14px"
                                        }}
                                    >
                                        GRV Waiting for Confirmation
                                    </p>

                                    <h2
                                        className="fw-bold mb-3"
                                        style={{
                                            color: "#92400e",
                                            fontSize: "30px"
                                        }}
                                    >
                                        {(grvWaitingForConfirmation?.order || 0)}
                                    </h2>

                                    <span
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            backgroundColor: "#fef3c7",
                                            color: "#b45309",
                                            padding: "7px 12px",
                                            borderRadius: "8px",
                                            fontSize: "13px",
                                            fontWeight: "500"
                                        }}
                                    >
                                        View Pending GRV
                                    </span>

                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* ADMIN & Accounts / Accounting dashboard */}

                {(role === "ADMIN" || role === "Accounts / Accounting" || role === "COO" || role === "CMO" || role === "CEO") && (

                    <>

                        {/* FULL WIDTH MY SALARY CARD - ADMIN & CEO */}
                        {(role === "ADMIN" || role === "Accounts / Accounting") && (
                            <Row className="mb-3">
                                <Col xs={12}>
                                    <MySalaryCard
                                        token={token}
                                        fullWidth={true}
                                    />
                                </Col>
                            </Row>
                        )}

                        <Row className="mb-3">

                            {/* Calendar shares the same responsive row and gutters
                            as the other dashboard cards. */}
                            <Col xs={12} sm={6} md={6} lg={3} xl={3}>
                                <AttendanceCalendar token={token} />
                            </Col>

                            {/* One column containing two vertically stacked company cards */}
                            <Col xs={12} sm={6} md={6} lg={3} xl={3}>
                                <div className="d-flex flex-column gap-3 h-100">
                                    {companies.map((company) => (

                                        <Card
                                            key={company.id}
                                            onClick={() =>
                                                navigate(
                                                    `/finance/company-report/${company.id}`,
                                                    {
                                                        state: {
                                                            companyName: company.name
                                                        }
                                                    }
                                                )
                                            }

                                            className="flex-fill border-0 shadow-sm"

                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f8fbff",
                                                borderLeft: "5px solid #3b82f6"
                                            }}
                                        >

                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Company Reports
                                                </p>

                                                <h5
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#1e3a8a",
                                                        fontSize: "17px",
                                                        lineHeight: "1.5"
                                                    }}
                                                >
                                                    {company.name}
                                                </h5>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#dbeafe",
                                                        color: "#1d4ed8",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    View Finance Report →
                                                </span>

                                            </CardBody>

                                        </Card>

                                    ))}
                                </div>
                            </Col>

                            {/* ================= FINANCE CARD ================= */}

                            <Col xs={12} sm={12} md={12} lg={6} xl={6}>

                                <Card
                                    className="h-100 border-0 shadow-sm"
                                    style={{
                                        borderRadius: "20px",
                                        minHeight: "210px",
                                        background:
                                            "linear-gradient(135deg, #56AFFF 0%, #2C74FF 100%)",
                                        color: "#ffffff",
                                        boxShadow: "0 6px 15px rgba(44,116,255,0.25)",
                                    }}
                                >

                                    <CardBody className="p-3 d-flex flex-column">

                                        {/* HEADER */}

                                        <div className="d-flex justify-content-between align-items-center mb-2">

                                            <h5
                                                className="mb-0 fw-bold"
                                                style={{
                                                    color: "#ffffff",
                                                    fontSize: "16px",
                                                }}
                                            >
                                                Finance
                                            </h5>

                                            <div
                                                style={{
                                                    width: "35px",
                                                    height: "35px",
                                                    borderRadius: "11px",
                                                    background: "rgba(255,255,255,0.15)",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "19px",
                                                }}
                                            >
                                                ₹
                                            </div>

                                        </div>

                                        {/* LOADING */}

                                        {isFinanceLoading && !beposoftSummary?.bank_summary ? (

                                            <div className="text-center py-4">

                                                <div
                                                    className="spinner-border spinner-border-sm text-white"
                                                    role="status"
                                                />

                                                <p className="mt-2 mb-0 text-white">
                                                    Loading finance...
                                                </p>

                                            </div>

                                        ) : financeError && !beposoftSummary?.bank_summary ? (

                                            <div className="text-center py-4 text-white">
                                                Unable to load finance
                                            </div>

                                        ) : (

                                            <>

                                                {/* Closing balance hero */}
                                                <div style={{
                                                    background: "rgba(255,255,255,0.18)",
                                                    border: "1px solid rgba(255,255,255,0.22)",
                                                    borderRadius: 14,
                                                    padding: "15px 18px",
                                                    marginBottom: 14,
                                                }}>
                                                    <div className="d-flex justify-content-between align-items-center flex-wrap" style={{ gap: 8 }}>
                                                        <div>
                                                            <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.92 }}>Today's Closing Balance (TCB)</div>
                                                            <div style={{ fontSize: "clamp(22px, 2.2vw, 30px)", fontWeight: 800, lineHeight: 1.3, color: "#fff" }}>
                                                                {formatFinanceAmount(todayClosingBalance)}
                                                            </div>
                                                        </div>
                                                        <span style={{ fontSize: 11, background: "rgba(255,255,255,0.2)", padding: "6px 10px", borderRadius: 999 }}>Current balance</span>
                                                    </div>
                                                </div>

                                                {/* Separate today and monthly numbers for easier scanning */}
                                                <Row className="g-3 flex-grow-1">
                                                    {[
                                                        {
                                                            title: "Today",
                                                            items: [
                                                                ["TCT", "Total Credit", todayCredit],
                                                                ["TDT", "Total Debit", todayDebit],
                                                                ["DAC", "Amount Change", todayAmountChange],
                                                            ],
                                                        },
                                                        {
                                                            title: "This Month",
                                                            items: [
                                                                ["MCT", "Monthly Credit", monthCredit],
                                                                ["MDT", "Monthly Debit", monthDebit],
                                                                ["MAC", "Amount Change", monthAmountChange],
                                                            ],
                                                        },
                                                    ].map(group => (
                                                        <Col xs={12} sm={6} key={group.title}>
                                                            <div className="h-100" style={{
                                                                background: "rgba(14,55,139,0.13)",
                                                                border: "1px solid rgba(255,255,255,0.2)",
                                                                borderRadius: 14,
                                                                padding: "12px",
                                                            }}>
                                                                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10, opacity: 0.98 }}>
                                                                    {group.title}
                                                                </div>
                                                                <div className="d-flex flex-column" style={{ gap: 8 }}>
                                                                    {group.items.map(([code, label, value]) => (
                                                                        <div key={code} className="d-flex align-items-center justify-content-between" style={{
                                                                            gap: 10,
                                                                            padding: "8px 10px",
                                                                            background: "rgba(255,255,255,0.11)",
                                                                            borderRadius: 10,
                                                                        }}>
                                                                            <div style={{ minWidth: 0 }}>
                                                                                <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.75 }}>{code}</div>
                                                                                <div style={{ fontSize: 11, opacity: 0.95 }}>{label}</div>
                                                                            </div>
                                                                            <span style={{ fontSize: 13, fontWeight: 800, textAlign: "right", whiteSpace: "nowrap" }}>
                                                                                {formatFinanceAmount(value)}
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    ))}
                                                </Row>

                                            </>

                                        )}

                                    </CardBody>

                                </Card>

                            </Col>

                            {/* ================= END FINANCE CARD ================= */}

                            {["ADMIN", "CMO", "COO", "CEO", "Accounts / Accounting"].includes(role) && (

                                <Row className="g-3 mb-3">

                                    {/* ================= SALES CARD ================= */}

                                    <Col xs={12} sm={6} lg={4}>
                                        <Card
                                            className="border-0 shadow-sm h-100"
                                            onClick={() => navigate("/dashboard/family-date-summary")}
                                            style={{
                                                borderRadius: "16px",
                                                background:
                                                    "linear-gradient(135deg, #55adff 0%, #2878f7 100%)",
                                                color: "#fff",
                                                cursor: "pointer",
                                            }}
                                        >
                                            <CardBody style={{ padding: "14px" }}>

                                                <div className="d-flex justify-content-between align-items-center mb-2">
                                                    <div>
                                                        <h5 className="fw-bold mb-0"
                                                            style={{ color: "#fff", fontSize: "16px" }}>
                                                            Sales
                                                        </h5>
                                                        <small style={{ fontSize: "10px", opacity: 0.9 }}>
                                                            Monthly Sales Summary
                                                        </small>
                                                    </div>
                                                    <FaChartLine size={21} color="#fff" />
                                                </div>

                                                <div style={{
                                                    background: "#fff",
                                                    borderRadius: "10px",
                                                    padding: "9px 12px",
                                                    marginBottom: "9px",
                                                }}>
                                                    <div style={{
                                                        fontSize: "10px",
                                                        color: "#64748b",
                                                        fontWeight: 600,
                                                    }}>
                                                        Monthly Total Amount
                                                    </div>
                                                    <div style={{
                                                        fontSize: "23px",
                                                        fontWeight: 800,
                                                        color: "#15803d",
                                                    }}>
                                                        {salesLoading ? "..." : formatSummaryAmount(
                                                            salesSummary.month_total_amount
                                                        )}
                                                    </div>
                                                </div>

                                                {salesError && (
                                                    <small className="d-block mb-2 text-white">
                                                        {salesError}
                                                    </small>
                                                )}

                                                {(() => {
                                                    const payment = asMap(
                                                        salesSummary.payment_status_summary
                                                    );
                                                    const today = asMap(payment.today);
                                                    const month = asMap(payment.month);

                                                    const todayPaid = asMap(today.paid);
                                                    const todayCod = asMap(today.COD);
                                                    const monthPaid = asMap(month.paid);
                                                    const monthCod = asMap(month.COD);

                                                    const rows = [
                                                        ["Month Invoices", asNumber(salesSummary.month_count)],
                                                        ["Today Paid", `${asNumber(todayPaid.count)} | ${formatSummaryAmount(todayPaid.total)}`],
                                                        ["Today COD", `${asNumber(todayCod.count)} | ${formatSummaryAmount(todayCod.total)}`],
                                                        ["Month Paid", `${asNumber(monthPaid.count)} | ${formatSummaryAmount(monthPaid.total)}`],
                                                        ["Month COD", `${asNumber(monthCod.count)} | ${formatSummaryAmount(monthCod.total)}`],
                                                    ];

                                                    return (
                                                        <div style={{
                                                            display: "grid",
                                                            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                                            gap: "6px",
                                                        }}>
                                                            {rows.map(([label, value]) => (
                                                                <div key={label} style={{
                                                                    background: "rgba(255,255,255,0.15)",
                                                                    border: "1px solid rgba(255,255,255,0.2)",
                                                                    borderRadius: "8px",
                                                                    padding: "7px 9px",
                                                                    minWidth: 0,
                                                                }}>
                                                                    <div style={{
                                                                        fontSize: "10px",
                                                                        opacity: 0.9,
                                                                        marginBottom: "2px",
                                                                    }}>
                                                                        {label}
                                                                    </div>
                                                                    <div style={{
                                                                        fontSize: "12px",
                                                                        fontWeight: 800,
                                                                        overflowWrap: "anywhere",
                                                                    }}>
                                                                        {salesLoading ? "..." : value}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                })()}

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* ================= LOGISTICS CARD ================= */}

                                    <Col xs={12} sm={6} lg={4}>
                                        <Card
                                            className="border-0 shadow-sm h-100"
                                            onClick={() => navigate("/dashboard/daily-goods-movement")}
                                            style={{
                                                borderRadius: "16px",
                                                background:
                                                    "linear-gradient(135deg, #55adff 0%, #2878f7 100%)",
                                                color: "#fff",
                                                cursor: "pointer",
                                            }}
                                        >
                                            <CardBody style={{ padding: "14px" }}>

                                                <div className="d-flex justify-content-between align-items-center mb-2">
                                                    <div>
                                                        <h5 className="fw-bold mb-0"
                                                            style={{ color: "#fff", fontSize: "16px" }}>
                                                            Logistics (DGM)
                                                        </h5>
                                                        <small style={{ fontSize: "10px", opacity: 0.9 }}>
                                                            Daily Goods Movement
                                                        </small>
                                                    </div>
                                                    <FaChartLine size={21} color="#fff" />
                                                </div>

                                                <div style={{
                                                    background: "#fff",
                                                    borderRadius: "10px",
                                                    padding: "9px 12px",
                                                    marginBottom: "9px",
                                                }}>
                                                    <div style={{
                                                        fontSize: "10px",
                                                        color: "#64748b",
                                                        fontWeight: 600,
                                                    }}>
                                                        Monthly Total Order Amount
                                                    </div>
                                                    <div style={{
                                                        fontSize: "23px",
                                                        fontWeight: 800,
                                                        color: "#15803d",
                                                    }}>
                                                        {dgmLoading ? "..." : formatSummaryAmount(
                                                            dgmMonthSummary.total_order_amount
                                                        )}
                                                    </div>
                                                </div>

                                                {dgmError && (
                                                    <small className="d-block mb-2 text-white">
                                                        {dgmError}
                                                    </small>
                                                )}

                                                {(() => {
                                                    const rows = [
                                                        ["Today Invoices", asNumber(dgmTodaySummary.total_orders)],
                                                        ["Today Amount", formatSummaryAmount(dgmTodaySummary.total_order_amount)],
                                                        ["Today Weight", `${asNumber(dgmTodaySummary.total_weight_field_kg ?? dgmTodaySummary.total_weight_field).toFixed(3)} kg`],
                                                        ["Month Invoices", asNumber(dgmMonthSummary.total_orders)],
                                                        ["Month Amount", formatSummaryAmount(dgmMonthSummary.total_order_amount)],
                                                        ["Month Weight", `${asNumber(dgmMonthSummary.total_weight_field_kg ?? dgmMonthSummary.total_weight_field).toFixed(3)} kg`],
                                                        ["PO Amount", formatSummaryAmount(dgmMonthSummary.total_parcel_amount)],
                                                        ["Average", `₹${asNumber(dgmMonthSummary.average).toFixed(2)}/kg`],
                                                    ];

                                                    return (
                                                        <div style={{
                                                            display: "grid",
                                                            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                                            gap: "6px",
                                                        }}>
                                                            {rows.map(([label, value]) => (
                                                                <div key={label} style={{
                                                                    background: "rgba(255,255,255,0.15)",
                                                                    border: "1px solid rgba(255,255,255,0.2)",
                                                                    borderRadius: "8px",
                                                                    padding: "7px 9px",
                                                                    minWidth: 0,
                                                                }}>
                                                                    <div style={{
                                                                        fontSize: "10px",
                                                                        opacity: 0.9,
                                                                        marginBottom: "2px",
                                                                    }}>
                                                                        {label}
                                                                    </div>
                                                                    <div style={{
                                                                        fontSize: "12px",
                                                                        fontWeight: 800,
                                                                        overflowWrap: "anywhere",
                                                                    }}>
                                                                        {dgmLoading ? "..." : value}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                })()}

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col xs={12} sm={12} lg={4}>
                                        <div className="d-flex flex-column h-100" style={{ gap: "14px" }}>

                                            {/* PURCHASE CARD */}
                                            <Card
                                                className="border-0 shadow-sm"
                                                style={{
                                                    borderRadius: "16px",
                                                    background: "linear-gradient(135deg, #55adff 0%, #2878f7 100%)",
                                                    color: "#fff",
                                                }}
                                            >
                                                <CardBody style={{ padding: "16px" }}>
                                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                                        <div>
                                                            <h5 className="fw-bold mb-1" style={{
                                                                color: "#fff", fontSize: "17px"
                                                            }}>
                                                                Purchase
                                                            </h5>
                                                            <div style={{ fontSize: "11px", opacity: 0.9 }}>
                                                                Purchase Order Management
                                                            </div>
                                                        </div>
                                                        <div style={{
                                                            width: "38px",
                                                            height: "38px",
                                                            borderRadius: "11px",
                                                            background: "rgba(255,255,255,0.12)",
                                                            border: "1px solid rgba(255,255,255,0.25)",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                        }}>
                                                            <i
                                                                className="ri-shopping-cart-2-line"
                                                                style={{ fontSize: "20px", color: "#fff" }}
                                                            />
                                                        </div>
                                                    </div>

                                                    <Row className="g-2">
                                                        {[
                                                            ["PO - Local", "/lpo/all"],
                                                            ["PO - Internal", "/product/list/"],
                                                        ].map(([label, path]) => (
                                                            <Col xs={6} key={label}>
                                                                <div
                                                                    role="button"
                                                                    tabIndex={0}
                                                                    onClick={() => navigate(path)}
                                                                    onKeyDown={e => {
                                                                        if (e.key === "Enter" || e.key === " ") {
                                                                            e.preventDefault();
                                                                            navigate(path);
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        background: "rgba(255,255,255,0.14)",
                                                                        border: "1px solid rgba(255,255,255,0.3)",
                                                                        borderRadius: "11px",
                                                                        padding: "15px 8px",
                                                                        textAlign: "center",
                                                                        fontSize: "14px",
                                                                        fontWeight: 800,
                                                                        cursor: "pointer",
                                                                    }}
                                                                >
                                                                    {label}
                                                                </div>
                                                            </Col>
                                                        ))}
                                                    </Row>
                                                </CardBody>
                                            </Card>

                                            {/* GST CARD */}

                                            {/* ================= GST CARD ================= */}

                                            <Card
                                                className="border-0 shadow-sm"
                                                style={{
                                                    borderRadius: "16px",
                                                    background: "linear-gradient(135deg, #55adff 0%, #2878f7 100%)",
                                                    color: "#ffffff",
                                                    overflow: "hidden",
                                                }}
                                            >
                                                <CardBody
                                                    className="d-flex flex-column"
                                                    style={{
                                                        padding: "16px",
                                                        gap: "12px",
                                                    }}
                                                >
                                                    {/* ================= GST HEADER ================= */}

                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <h5
                                                                className="fw-bold mb-1"
                                                                style={{
                                                                    color: "#ffffff",
                                                                    fontSize: "17px",
                                                                }}
                                                            >
                                                                GST
                                                            </h5>

                                                            <div
                                                                style={{
                                                                    fontSize: "11px",
                                                                    color: "#ffffff",
                                                                    opacity: 0.9,
                                                                }}
                                                            >
                                                                Company Wise GST Summary
                                                            </div>
                                                        </div>

                                                        {/* REFRESH BUTTON */}

                                                        <button
                                                            type="button"
                                                            onClick={gstRefresh}
                                                            disabled={gstLoading}
                                                            aria-label="Refresh GST"
                                                            style={{
                                                                width: "36px",
                                                                height: "36px",
                                                                flexShrink: 0,
                                                                borderRadius: "10px",
                                                                border: "1px solid rgba(255,255,255,0.3)",
                                                                background: "rgba(255,255,255,0.14)",
                                                                color: "#ffffff",
                                                                cursor: gstLoading ? "wait" : "pointer",
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                            }}
                                                        >
                                                            <i
                                                                className="ri-refresh-line"
                                                                style={{
                                                                    fontSize: "18px",
                                                                    color: "#ffffff",
                                                                }}
                                                            />
                                                        </button>
                                                    </div>

                                                    {/* ================= PERIOD FILTER ================= */}

                                                    <div
                                                        style={{
                                                            display: "grid",
                                                            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                                            gap: "7px",
                                                            width: "100%",
                                                        }}
                                                    >
                                                        {[
                                                            ["Today", "today"],
                                                            ["This Month", "month"],
                                                        ].map(([label, value]) => (
                                                            <button
                                                                key={value}
                                                                type="button"
                                                                onClick={() => setGstPeriod(value)}
                                                                style={{
                                                                    border: "none",
                                                                    padding: "9px",
                                                                    borderRadius: "9px",
                                                                    fontSize: "12px",
                                                                    fontWeight: 800,
                                                                    cursor: "pointer",
                                                                    background:
                                                                        gstPeriod === value
                                                                            ? "#ffffff"
                                                                            : "rgba(255,255,255,0.15)",
                                                                    color:
                                                                        gstPeriod === value
                                                                            ? "#2878f7"
                                                                            : "#ffffff",
                                                                }}
                                                            >
                                                                {label}
                                                            </button>
                                                        ))}
                                                    </div>

                                                    {/* ================= GST CONTENT ================= */}

                                                    {gstLoading ? (
                                                        <div className="text-center py-4">
                                                            <div
                                                                className="spinner-border spinner-border-sm text-white"
                                                                role="status"
                                                            />

                                                            <div
                                                                className="mt-2"
                                                                style={{ fontSize: "12px" }}
                                                            >
                                                                Loading GST...
                                                            </div>
                                                        </div>
                                                    ) : gstError ? (
                                                        <div className="text-center py-3">
                                                            <div
                                                                style={{
                                                                    fontSize: "12px",
                                                                    color: "#ffffff",
                                                                    overflowWrap: "anywhere",
                                                                }}
                                                            >
                                                                {gstError}
                                                            </div>

                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-light mt-2"
                                                                onClick={gstRefresh}
                                                            >
                                                                Retry
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div
                                                            className="d-flex flex-column"
                                                            style={{
                                                                gap: "10px",
                                                                width: "100%",
                                                            }}
                                                        >
                                                            {gstCompanyKeys.length === 0 ? (
                                                                <div
                                                                    style={{
                                                                        textAlign: "center",
                                                                        padding: "15px",
                                                                        fontSize: "12px",
                                                                        color: "#ffffff",
                                                                    }}
                                                                >
                                                                    No company data
                                                                </div>
                                                            ) : (
                                                                gstCompanyKeys.map((companyId) => {
                                                                    const totals = gstSelectedData[companyId] || {};

                                                                    const amountRows = [
                                                                        {
                                                                            label: "Total Order Amount",
                                                                            value: totals.net,
                                                                        },
                                                                        {
                                                                            label: "Total GST",
                                                                            value: totals.gst,
                                                                        },
                                                                        {
                                                                            label: "Total Amount Without Tax",
                                                                            value: totals.withoutTax,
                                                                        },
                                                                    ];


                                                                    return (
                                                                        <div
                                                                            key={companyId}
                                                                            role="button"
                                                                            tabIndex={0}
                                                                            aria-label={`Open GST report for ${gstCompanyNames[companyId]}`}
                                                                            onClick={() => {
                                                                                const now = new Date();

                                                                                const formatDate = (date) => {
                                                                                    const year = date.getFullYear();
                                                                                    const month = String(
                                                                                        date.getMonth() + 1
                                                                                    ).padStart(2, "0");
                                                                                    const day = String(
                                                                                        date.getDate()
                                                                                    ).padStart(2, "0");

                                                                                    return `${year}-${month}-${day}`;
                                                                                };

                                                                                const today = formatDate(now);

                                                                                const startDate =
                                                                                    gstPeriod === "month"
                                                                                        ? formatDate(
                                                                                            new Date(
                                                                                                now.getFullYear(),
                                                                                                now.getMonth(),
                                                                                                1
                                                                                            )
                                                                                        )
                                                                                        : today;

                                                                                navigate(
                                                                                    `/company-gst-report/${encodeURIComponent(companyId)}`,
                                                                                    {
                                                                                        state: {
                                                                                            companyName:
                                                                                                gstCompanyNames[companyId],
                                                                                            startDate: startDate,
                                                                                            endDate: today,
                                                                                        },
                                                                                    }
                                                                                );
                                                                            }}
                                                                            onKeyDown={(event) => {
                                                                                if (
                                                                                    event.key === "Enter" ||
                                                                                    event.key === " "
                                                                                ) {
                                                                                    event.preventDefault();
                                                                                    event.currentTarget.click();
                                                                                }
                                                                            }}
                                                                            style={{
                                                                                cursor: "pointer",
                                                                                background: "rgba(15,65,150,0.16)",
                                                                                border:
                                                                                    "1px solid rgba(255,255,255,0.25)",
                                                                                borderRadius: "11px",
                                                                                padding: "10px",
                                                                                minWidth: 0,
                                                                                display: "flex",
                                                                                flexDirection: "column",
                                                                                gap: "10px",
                                                                            }}
                                                                        >

                                                                            {/* COMPANY NAME */}

                                                                            <div
                                                                                style={{
                                                                                    fontSize: "12px",
                                                                                    fontWeight: 800,
                                                                                    color: "#ffffff",
                                                                                    lineHeight: "1.4",
                                                                                    overflowWrap: "anywhere",
                                                                                }}
                                                                            >
                                                                                {gstCompanyNames[companyId]}
                                                                            </div>

                                                                            {/* COMPANY GST VALUES - COLUMN WISE */}

                                                                            <div
                                                                                style={{
                                                                                    display: "grid",
                                                                                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                                                                                    gap: "8px",
                                                                                    width: "100%",
                                                                                }}
                                                                            >
                                                                                {amountRows.map((item) => (
                                                                                    <div
                                                                                        key={item.label}
                                                                                        style={{
                                                                                            background: "rgba(255,255,255,0.12)",
                                                                                            border: "1px solid rgba(255,255,255,0.15)",
                                                                                            borderRadius: "8px",
                                                                                            padding: "8px",
                                                                                            minWidth: 0,
                                                                                        }}
                                                                                    >
                                                                                        <div
                                                                                            style={{
                                                                                                fontSize: "10px",
                                                                                                color: "#ffffff",
                                                                                                opacity: 0.9,
                                                                                                marginBottom: "4px",
                                                                                                lineHeight: "1.3",
                                                                                                overflowWrap: "anywhere",
                                                                                            }}
                                                                                        >
                                                                                            {item.label}
                                                                                        </div>

                                                                                        <div
                                                                                            style={{
                                                                                                fontSize: "13px",
                                                                                                fontWeight: 800,
                                                                                                color: "#ffffff",
                                                                                                lineHeight: "1.4",
                                                                                                overflowWrap: "anywhere",
                                                                                            }}
                                                                                        >
                                                                                            {gstFormatAmount(item.value)}
                                                                                        </div>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })
                                                            )}
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>

                                        </div>
                                    </Col>
                                </Row>
                            )}

                            {/* SALES & LOGISTICS - ADMIN / COO  / ACCOUNTS   */}
                            {role !== "CEO" && (
                                <>
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/dashboard/todaysbill-details")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f8fbff",
                                                borderLeft: "5px solid #3b82f6"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Today's Bill
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#1e3a8a",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {allTodayOrdersCount}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#dbeafe",
                                                        color: "#1d4ed8",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today's Orders
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    {/* WAITING FOR APPROVAL */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/invoicecreated")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f8fbff",
                                                borderLeft: "5px solid #3b82f6"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Waiting For Approval
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#1e3a8a",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {waitingForApprovalAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#dbeafe",
                                                        color: "#1d4ed8",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {waitingForApprovalToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* INVOICE APPROVED */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/invoiceapproved")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f5fdff",
                                                borderLeft: "5px solid #06b6d4"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Invoice Approved
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#155e75",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {invoiceApprovedAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#cffafe",
                                                        color: "#0e7490",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {invoiceApprovedToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    {/* Waiting For Confirmation */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/waitingforconfirmation")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fff7f7",
                                                borderLeft: "5px solid #ef4444"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Waiting For Confirmation
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#155e75",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {waitingForConfirmationStatusAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#cffafe",
                                                        color: "#0e7490",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {waitingForConfirmationStatusToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* Delivery Order */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/toprint")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fffaf3",
                                                borderLeft: "5px solid #f59e0b"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Delivery Order (DO)
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#92400e",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {toPrintAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fef3c7",
                                                        color: "#b45309",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {toPrintToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    {/* Packing Under Progress */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/packingunderprogress")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fffaf3",
                                                borderLeft: "5px solid #f59e0b"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Printed
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#92400e",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {packingUnderProgressAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fef3c7",
                                                        color: "#b45309",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {packingUnderProgressToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* PACKED FOR DELIVERY */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/packed")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f5fdff",
                                                borderLeft: "5px solid #06b6d4"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Packed For Delivery (PFD)
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#155e75",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {packedForDeliveryAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#cffafe",
                                                        color: "#0e7490",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {packedForDeliveryToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    {/* DGM */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/daily/good/movment/")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fff7f7",
                                                borderLeft: "5px solid #ef4444"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Daily Goods Movement
                                                </p>

                                                <h2>DGM</h2>
                                                <span>Check daily goods movement</span>

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* OUT FOR DELIVERY */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/readytoship")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fffaf3",
                                                borderLeft: "5px solid #f59e0b"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Out For Delivery (OFD)
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#92400e",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {outForDeliveryAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fef3c7",
                                                        color: "#b45309",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {outForDeliveryToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* RETURN FROM DELIVERY */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/returnfromdelivery")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fff7f7",
                                                borderLeft: "5px solid #ef4444"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Return From Delivery (RFD)
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#991b1b",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {returnFromDeliveryAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fee2e2",
                                                        color: "#b91c1c",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {returnFromDeliveryToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>


                                    {/* SHIPPED */}
                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/shipped")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f5fff8",
                                                borderLeft: "5px solid #22c55e"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Shipped
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#166534",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {shippedAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#dcfce7",
                                                        color: "#15803d",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {shippedToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/orders/returnfromdelivery")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fff7f7",
                                                borderLeft: "5px solid #ef4444"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Pre Booked
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#991b1b",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {preBookedAll}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fee2e2",
                                                        color: "#b91c1c",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    Today:&nbsp;
                                                    <strong style={{ fontWeight: "700" }}>
                                                        {preBookedToday}
                                                    </strong>
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/perfoma/invoices/")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#f5fdff",
                                                borderLeft: "5px solid #06b6d4"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Proforma Invoices
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#155e75",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {proformaCountAdmin}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#cffafe",
                                                        color: "#0e7490",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    View Proforma
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/beposoft/grv/view/")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fff7f7",
                                                borderLeft: "5px solid #ef4444"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    Goods Return
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#991b1b",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {goodsReturn?.order || 0}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fee2e2",
                                                        color: "#b91c1c",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    View Returns
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col xs={12} sm={6} md={6} lg={4} xl={true} xxl={true} className="dashboard-status-col">
                                        <Card
                                            onClick={() => navigate("/beposoft/grv/view/")}
                                            className="h-100 border-0 shadow-sm"
                                            style={{
                                                cursor: "pointer",
                                                borderRadius: "16px",
                                                minHeight: "155px",
                                                background: "#fffaf3",
                                                borderLeft: "5px solid #f59e0b"
                                            }}
                                        >
                                            <CardBody className="p-3 p-md-4">

                                                <p
                                                    className="fw-semibold mb-2"
                                                    style={{
                                                        color: "#475569",
                                                        fontSize: "14px"
                                                    }}
                                                >
                                                    GRV Waiting for Confirmation
                                                </p>

                                                <h2
                                                    className="fw-bold mb-3"
                                                    style={{
                                                        color: "#92400e",
                                                        fontSize: "30px"
                                                    }}
                                                >
                                                    {(grvWaitingForConfirmation?.order || 0)}
                                                </h2>

                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        backgroundColor: "#fef3c7",
                                                        color: "#b45309",
                                                        padding: "7px 12px",
                                                        borderRadius: "8px",
                                                        fontSize: "13px",
                                                        fontWeight: "500"
                                                    }}
                                                >
                                                    View Pending GRV
                                                </span>

                                            </CardBody>
                                        </Card>
                                    </Col>
                                </>
                            )}

                        </Row>
                    </>
                )}

                {(role === "Accounts / Accounting" || role === "CMO" || role === "ADMIN") && (
                    <Row className="mb-4">
                        <Col xs={12}>
                            <Card
                                className="border-0"
                                style={{
                                    borderRadius: 18,
                                    background:
                                        "linear-gradient(115deg,#4BA3FA,#2878F4)",
                                    boxShadow: "0 6px 20px rgba(40,120,244,0.12)",
                                    overflow: "hidden",
                                }}
                            >
                                <CardBody style={{ padding: "20px 22px" }}>

                                    {/* HEADER */}
                                    <div
                                        className="d-flex justify-content-between align-items-center flex-wrap"
                                        style={{
                                            gap: 12,
                                            marginBottom: 20,
                                        }}
                                    >
                                        <div
                                            className="d-flex align-items-center"
                                            style={{ gap: 12 }}
                                        >
                                            <div
                                                style={{
                                                    width: 44,
                                                    height: 44,
                                                    borderRadius: 12,
                                                    background: "rgba(255,255,255,0.18)",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    color: "#FFFFFF",
                                                    fontSize: 19,
                                                }}
                                            >
                                                <FaTrophy />
                                            </div>

                                            <div>
                                                <h5
                                                    style={{
                                                        color: "#FFFFFF",
                                                        fontSize: 17,
                                                        fontWeight: 800,
                                                        marginBottom: 4,
                                                    }}
                                                >
                                                    Sales Point Ranking
                                                </h5>

                                                <div
                                                    style={{
                                                        color: "#E5F1FF",
                                                        fontSize: 11,
                                                    }}
                                                >
                                                    Top 3 monthly performers
                                                </div>
                                            </div>
                                        </div>

                                        <Button
                                            onClick={goToAllSalesPointRanking}
                                            style={{
                                                background: "rgba(255,255,255,0.18)",
                                                border:
                                                    "1px solid rgba(255,255,255,0.30)",
                                                borderRadius: 10,
                                                color: "#FFFFFF",
                                                padding: "10px 16px",
                                                fontSize: 12,
                                                fontWeight: 700,
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 9,
                                            }}
                                        >
                                            See More
                                            <FaArrowRight size={11} />
                                        </Button>
                                    </div>

                                    {/* CONTENT */}
                                    {salesRankingLoading ? (
                                        <div
                                            className="d-flex justify-content-center align-items-center"
                                            style={{ minHeight: 170 }}
                                        >
                                            <div className="spinner-border text-light" />
                                        </div>
                                    ) : salesRankingError ? (
                                        <div
                                            className="text-center py-4"
                                            style={{ color: "#FFFFFF" }}
                                        >
                                            Unable to load sales ranking
                                        </div>
                                    ) : salesRankingData.length === 0 ? (
                                        <div
                                            className="text-center py-4"
                                            style={{ color: "#FFFFFF" }}
                                        >
                                            <FaUsers size={25} className="mb-2" />
                                            <div>No ranking data available</div>
                                        </div>
                                    ) : (
                                        <Row className="g-3 align-items-stretch">
                                            {[...salesRankingData]
                                                .sort((a, b) => a.displayRank - b.displayRank)
                                                .map((staff) => {
                                                    const rank = staff.displayRank;

                                                    const themeMap = {
                                                        1: {
                                                            icon: <FaCrown />,
                                                            accent: "#C28B19",
                                                            bg: "#FFF3D4",
                                                            border: "#FDE68A",
                                                        },
                                                        2: {
                                                            icon: <FaMedal />,
                                                            accent: "#64748B",
                                                            bg: "#F1F5F9",
                                                            border: "#CBD5E1",
                                                        },
                                                        3: {
                                                            icon: <FaAward />,
                                                            accent: "#B76A40",
                                                            bg: "#FFF0E5",
                                                            border: "#FED7AA",
                                                        },
                                                    };

                                                    const theme =
                                                        themeMap[rank] || themeMap[3];

                                                    const points = Number(
                                                        staff.total_points || 0
                                                    ).toLocaleString("en-IN", {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2,
                                                    });

                                                    return (
                                                        <Col
                                                            lg={4}
                                                            md={6}
                                                            xs={12}
                                                            key={staff.staff_id}
                                                        >
                                                            <div
                                                                style={{
                                                                    height: "100%",
                                                                    minHeight: 220,
                                                                    borderRadius: 15,
                                                                    background: "#FFFFFF",
                                                                    padding: "20px 16px",
                                                                    border:
                                                                        `2px solid ${rank === 1
                                                                            ? theme.border
                                                                            : "transparent"}`,
                                                                    boxShadow:
                                                                        rank === 1
                                                                            ? "0 6px 18px rgba(15,23,42,0.12)"
                                                                            : "0 3px 10px rgba(15,23,42,0.06)",
                                                                    display: "flex",
                                                                    flexDirection: "column",
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                    textAlign: "center",
                                                                    gap: 9,
                                                                }}
                                                            >
                                                                {/* MEDAL */}
                                                                <div
                                                                    style={{
                                                                        width: 52,
                                                                        height: 52,
                                                                        borderRadius: "50%",
                                                                        background: theme.bg,
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        justifyContent: "center",
                                                                        color: theme.accent,
                                                                        fontSize: 22,
                                                                    }}
                                                                >
                                                                    {theme.icon}
                                                                </div>

                                                                {/* RANK */}
                                                                <div
                                                                    style={{
                                                                        color: theme.accent,
                                                                        fontSize: 12,
                                                                        fontWeight: 800,
                                                                        letterSpacing: 0.7,
                                                                    }}
                                                                >
                                                                    RANK {rank}
                                                                </div>

                                                                {/* POINTS */}
                                                                <div
                                                                    style={{
                                                                        color: "#153A73",
                                                                        fontSize: 30,
                                                                        fontWeight: 900,
                                                                        lineHeight: 1.1,
                                                                    }}
                                                                >
                                                                    {points}
                                                                </div>

                                                                <div
                                                                    style={{
                                                                        color: "#94A3B8",
                                                                        fontSize: 10,
                                                                        fontWeight: 700,
                                                                        letterSpacing: 0.5,
                                                                    }}
                                                                >
                                                                    TOTAL POINTS
                                                                </div>

                                                                {/* DIVIDER */}
                                                                <div
                                                                    style={{
                                                                        width: "100%",
                                                                        height: 1,
                                                                        background: "#E8EDF5",
                                                                        margin: "5px 0",
                                                                    }}
                                                                />

                                                                {/* STAFF */}
                                                                <div
                                                                    style={{
                                                                        color: "#152C4C",
                                                                        fontSize: 13,
                                                                        fontWeight: 800,
                                                                        overflowWrap: "anywhere",
                                                                    }}
                                                                >
                                                                    {staff.staff_name}
                                                                </div>

                                                                <div
                                                                    style={{
                                                                        color: "#64748B",
                                                                        fontSize: 11,
                                                                        textTransform: "capitalize",
                                                                    }}
                                                                >
                                                                    {staff.department}
                                                                    {" · "}
                                                                    {staff.family}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    );
                                                })}
                                        </Row>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* HR dashboard */}
                {(role === "HR") && (
                    <Row className="g-3 mb-3">

                        <div className="p-3 border rounded-4 shadow-sm bg-white" onClick={() => navigate("/staff-attendance/")}>
                            <h5 className="text-center mb-3 text-primary fw-bold">
                                Daily Staff Attendance Summary
                            </h5>

                            {teamLoading ? (
                                <div className="text-center py-3">Loading...</div>
                            ) : (
                                <Row className="g-3">

                                    <Col md={3}>
                                        <div className="bg-light rounded p-3 text-center">
                                            <small className="text-muted">Attendance %</small>
                                            <h4 className="mb-0 text-success">
                                                {teamSummary?.attendance_percentage || 0}
                                            </h4>
                                        </div>
                                    </Col>

                                    <Col md={3}>
                                        <div className="bg-light rounded p-3 text-center">
                                            <small className="text-muted">No. of Staffs</small>
                                            <h4 className="mb-0 text-success">
                                                {teamSummary?.total_members || 0}
                                            </h4>
                                        </div>
                                    </Col>

                                    <Col md={2}>
                                        <div className="bg-light rounded p-3 text-center">
                                            <small className="text-muted">Present</small>
                                            <h4 className="mb-0 text-success">
                                                {teamSummary?.total_present || 0}
                                            </h4>
                                        </div>
                                    </Col>

                                    <Col md={2}>
                                        <div className="bg-light rounded p-3 text-center">
                                            <small className="text-muted">Absent</small>
                                            <h4 className="mb-0 text-danger">
                                                {teamSummary?.total_absent || 0}
                                            </h4>
                                        </div>
                                    </Col>

                                    <Col md={2}>
                                        <div className="bg-light rounded p-3 text-center">
                                            <small className="text-muted">Half Day</small>
                                            <h4 className="mb-0 text-warning">
                                                {teamSummary?.total_half_day || 0}
                                            </h4>
                                        </div>
                                    </Col>
                                </Row>
                            )}
                        </div>

                    </Row>
                )}

                {(role === 'Marketing') && (
                    <Row>
                        <Col lg={3}>
                            <div style={{ cursor: "pointer" }}
                                onClick={() => navigate("/dashboard/todaysbill-details")}>
                                <Card className="mini-stats-wid">
                                    <CardBody>
                                        <div className="d-flex">
                                            <div className="flex-grow-1">
                                                <p className="text-muted fw-medium">Todays Bill</p>
                                                <h4 className="mb-0">
                                                    {role === "CEO"
                                                        ? allTodayOrdersCount
                                                        : role === "CSO"
                                                            ? skatingAndCyclingTodayCount
                                                            : userFamilyTodayOrderCount}
                                                </h4>
                                            </div>
                                        </div>
                                    </CardBody>
                                    <div className="card-body border-top py-3">
                                        <p className="mb-0">
                                            <span className="badge badge-soft-success me-2">
                                                {/* <i className="bx bx-trending-up align-bottom me-1 text-success"></i> {todayBills?.percentageValue} */}
                                            </span>
                                            {/* Increase last month */}
                                        </p>
                                    </div>
                                </Card>
                            </div>
                        </Col>
                        <Col lg={3}>
                            <div style={{ cursor: "pointer" }}>
                                <Card className="mini-stats-wid">
                                    <CardBody>
                                        <div className="d-flex">
                                            <div className="flex-grow-1">
                                                <p className="text-muted fw-medium">Todays Total Volume</p>
                                                <h4>
                                                    ₹ {role === "CSO"
                                                        ? totalAmountSkatingAndCyclingToday
                                                        : totalAmountForCurrentUserFamilyToday}
                                                </h4>
                                            </div>
                                            <div className="flex-shrink-0 align-self-center">
                                                {/* Optional Chart */}
                                            </div>
                                        </div>
                                    </CardBody>
                                    <div className="card-body border-top py-3">
                                        <p className="mb-0">
                                            <span className="badge badge-soft-success me-2">
                                                {/* <i className="bx bx-trending-up align-bottom me-1 text-success"></i> {todayBills?.percentageValue} */}
                                            </span>
                                            {/* Increase last month */}
                                        </p>
                                    </div>
                                </Card>
                            </div>
                        </Col>
                    </Row>
                )}


                {role === "CSO" && (
                    <>

                        <Row className="g-3 align-items-stretch">
                            {/* ATTENDANCE CALENDAR */}
                            <Col xs={12} sm={12} md={12} lg={4} xl={3}>
                                <AttendanceCalendar token={token} />
                            </Col>

                            {/* SALES POINT RANKING */}
                            <Col xs={12} sm={12} md={12} lg={8} xl={9}>
                                <Card
                                    className="border-0 h-100"
                                    style={{
                                        borderRadius: 18,
                                        background: "linear-gradient(115deg,#4BA3FA,#2878F4)",
                                        boxShadow: "0 6px 20px rgba(40,120,244,0.12)",
                                        overflow: "hidden",
                                        width: "100%",
                                        minWidth: 0,
                                    }}
                                >
                                    <CardBody
                                        style={{
                                            padding: "clamp(14px, 2.5vw, 22px)",
                                        }}
                                    >
                                        {/* HEADER */}
                                        <div
                                            className="d-flex justify-content-between align-items-center flex-wrap"
                                            style={{
                                                gap: 12,
                                                marginBottom: 20,
                                            }}
                                        >
                                            <div
                                                className="d-flex align-items-center"
                                                style={{
                                                    gap: 12,
                                                    flex: "1 1 190px",
                                                    minWidth: 0,
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: 44,
                                                        height: 44,
                                                        minWidth: 44,
                                                        borderRadius: 12,
                                                        background: "rgba(255,255,255,0.18)",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        color: "#FFFFFF",
                                                        fontSize: 19,
                                                    }}
                                                >
                                                    <FaTrophy />
                                                </div>

                                                <div style={{ minWidth: 0 }}>
                                                    <h5
                                                        style={{
                                                            color: "#FFFFFF",
                                                            fontSize: "clamp(15px, 2vw, 17px)",
                                                            fontWeight: 800,
                                                            marginBottom: 4,
                                                            overflowWrap: "anywhere",
                                                        }}
                                                    >
                                                        Sales Point Ranking
                                                    </h5>

                                                    <div
                                                        style={{
                                                            color: "#E5F1FF",
                                                            fontSize: 11,
                                                        }}
                                                    >
                                                        Top 3 monthly performers
                                                    </div>
                                                </div>
                                            </div>

                                            <Button
                                                onClick={goToAllSalesPointRanking}
                                                style={{
                                                    background: "rgba(255,255,255,0.18)",
                                                    border: "1px solid rgba(255,255,255,0.30)",
                                                    borderRadius: 10,
                                                    color: "#FFFFFF",
                                                    padding: "10px 16px",
                                                    fontSize: 12,
                                                    fontWeight: 700,
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    gap: 9,
                                                    whiteSpace: "nowrap",
                                                    flexShrink: 0,
                                                    maxWidth: "100%",
                                                }}
                                            >
                                                See More
                                                <FaArrowRight size={11} />
                                            </Button>
                                        </div>

                                        {/* CONTENT */}
                                        {salesRankingLoading ? (
                                            <div
                                                className="d-flex justify-content-center align-items-center"
                                                style={{ minHeight: 170 }}
                                            >
                                                <div className="spinner-border text-light" />
                                            </div>
                                        ) : salesRankingError ? (
                                            <div
                                                className="text-center py-4"
                                                style={{ color: "#FFFFFF" }}
                                            >
                                                Unable to load sales ranking
                                            </div>
                                        ) : salesRankingData.length === 0 ? (
                                            <div
                                                className="text-center py-4"
                                                style={{ color: "#FFFFFF" }}
                                            >
                                                <FaUsers size={25} className="mb-2" />
                                                <div>No ranking data available</div>
                                            </div>
                                        ) : (
                                            <Row className="g-3 align-items-stretch">
                                                {[...salesRankingData]
                                                    .sort((a, b) => a.displayRank - b.displayRank)
                                                    .map((staff) => {
                                                        const rank = staff.displayRank;

                                                        const themeMap = {
                                                            1: {
                                                                icon: <FaCrown />,
                                                                accent: "#C28B19",
                                                                bg: "#FFF3D4",
                                                                border: "#FDE68A",
                                                            },
                                                            2: {
                                                                icon: <FaMedal />,
                                                                accent: "#64748B",
                                                                bg: "#F1F5F9",
                                                                border: "#CBD5E1",
                                                            },
                                                            3: {
                                                                icon: <FaAward />,
                                                                accent: "#B76A40",
                                                                bg: "#FFF0E5",
                                                                border: "#FED7AA",
                                                            },
                                                        };

                                                        const theme =
                                                            themeMap[rank] || themeMap[3];

                                                        const points = Number(
                                                            staff.total_points || 0
                                                        ).toLocaleString("en-IN", {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        });

                                                        return (
                                                            <Col
                                                                xs={12}
                                                                sm={6}
                                                                md={6}
                                                                lg={6}
                                                                xl={4}
                                                                key={staff.staff_id}
                                                                className="d-flex"
                                                            >
                                                                <div
                                                                    style={{
                                                                        width: "100%",
                                                                        height: "100%",
                                                                        minHeight: 220,
                                                                        minWidth: 0,
                                                                        borderRadius: 15,
                                                                        background: "#FFFFFF",
                                                                        padding:
                                                                            "clamp(14px, 2vw, 20px) clamp(12px, 1.5vw, 16px)",
                                                                        border: `2px solid ${rank === 1
                                                                            ? theme.border
                                                                            : "transparent"
                                                                            }`,
                                                                        boxShadow:
                                                                            rank === 1
                                                                                ? "0 6px 18px rgba(15,23,42,0.12)"
                                                                                : "0 3px 10px rgba(15,23,42,0.06)",
                                                                        display: "flex",
                                                                        flexDirection: "column",
                                                                        alignItems: "center",
                                                                        justifyContent: "center",
                                                                        textAlign: "center",
                                                                        gap: 9,
                                                                    }}
                                                                >
                                                                    {/* MEDAL */}
                                                                    <div
                                                                        style={{
                                                                            width: 52,
                                                                            height: 52,
                                                                            minWidth: 52,
                                                                            borderRadius: "50%",
                                                                            background: theme.bg,
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            justifyContent: "center",
                                                                            color: theme.accent,
                                                                            fontSize: 22,
                                                                        }}
                                                                    >
                                                                        {theme.icon}
                                                                    </div>

                                                                    {/* RANK */}
                                                                    <div
                                                                        style={{
                                                                            color: theme.accent,
                                                                            fontSize: 12,
                                                                            fontWeight: 800,
                                                                            letterSpacing: 0.7,
                                                                        }}
                                                                    >
                                                                        RANK {rank}
                                                                    </div>

                                                                    {/* POINTS */}
                                                                    <div
                                                                        style={{
                                                                            color: "#153A73",
                                                                            fontSize:
                                                                                "clamp(22px, 3vw, 30px)",
                                                                            fontWeight: 900,
                                                                            lineHeight: 1.1,
                                                                            maxWidth: "100%",
                                                                            overflowWrap: "anywhere",
                                                                            fontVariantNumeric:
                                                                                "tabular-nums",
                                                                        }}
                                                                    >
                                                                        {points}
                                                                    </div>

                                                                    <div
                                                                        style={{
                                                                            color: "#94A3B8",
                                                                            fontSize: 10,
                                                                            fontWeight: 700,
                                                                            letterSpacing: 0.5,
                                                                        }}
                                                                    >
                                                                        TOTAL POINTS
                                                                    </div>

                                                                    {/* DIVIDER */}
                                                                    <div
                                                                        style={{
                                                                            width: "100%",
                                                                            height: 1,
                                                                            background: "#E8EDF5",
                                                                            margin: "5px 0",
                                                                        }}
                                                                    />

                                                                    {/* STAFF */}
                                                                    <div
                                                                        style={{
                                                                            color: "#152C4C",
                                                                            fontSize: 13,
                                                                            fontWeight: 800,
                                                                            overflowWrap: "anywhere",
                                                                            maxWidth: "100%",
                                                                        }}
                                                                    >
                                                                        {staff.staff_name}
                                                                    </div>

                                                                    <div
                                                                        style={{
                                                                            color: "#64748B",
                                                                            fontSize: 11,
                                                                            textTransform: "capitalize",
                                                                            overflowWrap: "anywhere",
                                                                            maxWidth: "100%",
                                                                        }}
                                                                    >
                                                                        {staff.department}
                                                                        {" · "}
                                                                        {staff.family}
                                                                    </div>
                                                                </div>
                                                            </Col>
                                                        );
                                                    })}
                                            </Row>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        <Row className="g-3 mb-3">
                            {[
                                {
                                    title: "Today's Bill",
                                    value:
                                        role === "CEO"
                                            ? allTodayOrdersCount
                                            : role === "CSO"
                                                ? skatingAndCyclingTodayCount
                                                : userFamilyTodayOrderCount,
                                    onClick: () =>
                                        navigate("/dashboard/todaysbill-details"),
                                },
                                {
                                    title: "SKATING",
                                    stats: [
                                        {
                                            label: "Today's Bill",
                                            value: skatingTodayCount,
                                        },
                                        {
                                            label: "Today's Volume",
                                            value: `₹ ${totalSkatingTodayAmount?.toFixed(2)}`,
                                        },
                                    ],
                                },
                                {
                                    title: "CYCLING",
                                    stats: [
                                        {
                                            label: "Today's Bill",
                                            value: cyclingTodayCount,
                                        },
                                        {
                                            label: "Today's Volume",
                                            value: `₹ ${totalCyclingTodayAmount?.toFixed(2)}`,
                                        },
                                    ],
                                },
                                {
                                    title: "Today's Total Volume",
                                    value: `₹ ${role === "CSO"
                                        ? totalAmountSkatingAndCyclingToday
                                        : totalAmountForCurrentUserFamilyToday
                                        }`,
                                },
                            ].map((item, index) => (
                                <Col xs={12} sm={6} lg={3} key={index}>
                                    <Card
                                        className="h-100 border-0"
                                        onClick={item.onClick}
                                        style={{
                                            minHeight: "200px",
                                            borderRadius: "16px",
                                            background:
                                                "linear-gradient(135deg, #55AEFA 0%, #2874F8 100%)",
                                            boxShadow:
                                                "0 4px 10px rgba(0, 0, 0, 0.10)",
                                            cursor: item.onClick
                                                ? "pointer"
                                                : "default",
                                            overflow: "hidden",
                                        }}
                                    >
                                        <CardBody className="p-3">
                                            <p
                                                className="fw-bold mb-3"
                                                style={{
                                                    color: "#FFFFFF",
                                                    fontSize: "15px",
                                                }}
                                            >
                                                {item.title}
                                            </p>

                                            {item.stats ? (
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: "10px",
                                                    }}
                                                >
                                                    {item.stats.map((stat, statIndex) => (
                                                        <div
                                                            key={statIndex}
                                                            style={{
                                                                background:
                                                                    "rgba(255, 255, 255, 0.12)",
                                                                border:
                                                                    "1px solid rgba(255, 255, 255, 0.18)",
                                                                borderRadius: "9px",
                                                                padding: "10px 12px",
                                                            }}
                                                        >
                                                            <div
                                                                style={{
                                                                    color: "#EAF4FF",
                                                                    fontSize: "11px",
                                                                    fontWeight: "500",
                                                                    marginBottom: "3px",
                                                                }}
                                                            >
                                                                {stat.label}
                                                            </div>

                                                            <div
                                                                style={{
                                                                    color: "#FFFFFF",
                                                                    fontSize: "17px",
                                                                    fontWeight: "700",
                                                                }}
                                                            >
                                                                {stat.value}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div
                                                    style={{
                                                        background:
                                                            "rgba(255, 255, 255, 0.12)",
                                                        border:
                                                            "1px solid rgba(255, 255, 255, 0.18)",
                                                        borderRadius: "9px",
                                                        padding: "15px 12px",
                                                    }}
                                                >
                                                    <h2
                                                        className="fw-bold mb-0"
                                                        style={{
                                                            color: "#FFFFFF",
                                                            fontSize: "26px",
                                                            overflowWrap: "anywhere",
                                                        }}
                                                    >
                                                        {item.value}
                                                    </h2>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    </>
                )}


                {(role === "BDO" || role === "BDM" || role === "SD") && (
                    <>
                        <style>{`
                            .custom-dash-card {
                                transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
                            }
                            .custom-dash-card:hover {
                                transform: translateY(-4px);
                                box-shadow: 0 12px 24px -6px rgba(0, 0, 0, 0.1) !important;
                            }
                        `}</style>

                        {/* PERFORMANCE OVERVIEW CARD */}
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} className="mb-4">
                            <Card
                                className="h-100 border-0 shadow-sm custom-dash-card"
                                style={{
                                    borderRadius: "16px",
                                    background: "#ffffff",
                                    border: "1px solid #e8edf3",
                                    overflow: "hidden",
                                }}
                            >
                                <CardBody className="p-3 p-md-4 d-flex flex-column justify-content-between">
                                    {/* TOP HEADER */}
                                    <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                                        <div className="d-flex align-items-center gap-2">
                                            <div
                                                style={{
                                                    width: "34px",
                                                    height: "34px",
                                                    borderRadius: "10px",
                                                    background: "#eef2ff",
                                                    color: "#4f46e5",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontWeight: "700",
                                                    fontSize: "16px"
                                                }}
                                            >
                                                <i className="bx bx-trophy"></i>
                                            </div>
                                            <div>
                                                <span
                                                    style={{
                                                        fontSize: "10px",
                                                        color: "#94a3b8",
                                                        fontWeight: "700",
                                                        letterSpacing: "0.8px",
                                                        display: "block",
                                                        lineHeight: "1"
                                                    }}
                                                >
                                                    PERFORMANCE
                                                </span>
                                                <span
                                                    style={{
                                                        fontSize: "14px",
                                                        color: "#334155",
                                                        fontWeight: "700"
                                                    }}
                                                >
                                                    Overview
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* METRICS ROW */}
                                    <div className="d-flex align-items-center justify-content-between gap-2">
                                        {/* RANK */}
                                        <div
                                            className="flex-fill p-2 rounded-3"
                                            style={{ background: "#f8fafc", border: "1px solid #f1f5f9" }}
                                        >
                                            <div className="d-flex align-items-center justify-content-between mb-1">
                                                <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>
                                                    Rank
                                                </span>
                                                <div
                                                    style={{
                                                        width: "24px",
                                                        height: "24px",
                                                        borderRadius: "7px",
                                                        background: "#eef2ff",
                                                        color: "#4f46e5",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        fontWeight: "800",
                                                        fontSize: "12px",
                                                    }}
                                                >
                                                    #
                                                </div>
                                            </div>
                                            <div style={{ fontSize: "22px", fontWeight: "800", color: "#4f46e5", lineHeight: "1.1" }}>
                                                {myOrderData?.rank ?? 0}
                                            </div>
                                        </div>

                                        {/* POINTS */}
                                        <div
                                            className="flex-fill p-2 rounded-3"
                                            style={{ background: "#f8fafc", border: "1px solid #f1f5f9" }}
                                        >
                                            <div className="d-flex align-items-center justify-content-between mb-1">
                                                <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>
                                                    Points
                                                </span>
                                                <div
                                                    style={{
                                                        width: "24px",
                                                        height: "24px",
                                                        borderRadius: "7px",
                                                        background: "#ecfdf5",
                                                        color: "#059669",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        fontWeight: "800",
                                                        fontSize: "12px",
                                                    }}
                                                >
                                                    P
                                                </div>
                                            </div>
                                            <div style={{ fontSize: "22px", fontWeight: "800", color: "#059669", lineHeight: "1.1" }}>
                                                {myOrderData?.points ?? 0}
                                            </div>
                                        </div>
                                    </div>
                                </CardBody>
                                {/* BOTTOM ACCENT GRADIENT */}
                                <div
                                    style={{
                                        height: "4px",
                                        width: "100%",
                                        background: "linear-gradient(90deg, #4f46e5 0%, #818cf8 48%, #10b981 52%, #34d399 100%)",
                                    }}
                                />
                            </Card>
                        </Col>

                        {/* WAITING FOR APPROVAL */}
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} className="mb-4">
                            <Card
                                onClick={() => navigate("/staff/order/list/")}
                                className="h-100 border-0 shadow-sm custom-dash-card"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                                    borderLeft: "5px solid #3b82f6",
                                    borderTop: "1px solid #e2e8f0",
                                    borderRight: "1px solid #e2e8f0",
                                    borderBottom: "1px solid #e2e8f0",
                                }}
                            >
                                <CardBody className="p-3 p-md-4 d-flex flex-column justify-content-between">
                                    <div>
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <p
                                                className="fw-semibold mb-0"
                                                style={{ color: "#475569", fontSize: "13px", letterSpacing: "0.3px" }}
                                            >
                                                Waiting For Approval
                                            </p>
                                            <div
                                                style={{
                                                    width: "34px",
                                                    height: "34px",
                                                    borderRadius: "10px",
                                                    backgroundColor: "#dbeafe",
                                                    color: "#1d4ed8",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "17px"
                                                }}
                                            >
                                                <i className="bx bx-time-five"></i>
                                            </div>
                                        </div>

                                        <h2
                                            className="fw-bold mb-3"
                                            style={{
                                                color: "#1e3a8a",
                                                fontSize: "26px",
                                                letterSpacing: "-0.5px"
                                            }}
                                        >
                                            ₹ {myOrderData?.invoice_created?.total_amount ? myOrderData.invoice_created.total_amount.toFixed(1) : "0.0"}
                                        </h2>
                                    </div>

                                    <div>
                                        <span
                                            style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                backgroundColor: "#dbeafe",
                                                color: "#1d4ed8",
                                                padding: "6px 12px",
                                                borderRadius: "8px",
                                                fontSize: "12px",
                                                fontWeight: "600"
                                            }}
                                        >
                                            Bills:&nbsp;
                                            <strong style={{ fontWeight: "700" }}>
                                                {myOrderData?.invoice_created?.count ?? 0}
                                            </strong>
                                        </span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        {/* TODAYS BILLS */}
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} className="mb-4">
                            <Card
                                onClick={() => navigate("/staff/order/list/")}
                                className="h-100 border-0 shadow-sm custom-dash-card"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "linear-gradient(135deg, #ffffff 0%, #f5fdff 100%)",
                                    borderLeft: "5px solid #06b6d4",
                                    borderTop: "1px solid #e2e8f0",
                                    borderRight: "1px solid #e2e8f0",
                                    borderBottom: "1px solid #e2e8f0",
                                }}
                            >
                                <CardBody className="p-3 p-md-4 d-flex flex-column justify-content-between">
                                    <div>
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <p
                                                className="fw-semibold mb-0"
                                                style={{ color: "#475569", fontSize: "13px", letterSpacing: "0.3px" }}
                                            >
                                                Todays Bills
                                            </p>
                                            <div
                                                style={{
                                                    width: "34px",
                                                    height: "34px",
                                                    borderRadius: "10px",
                                                    backgroundColor: "#cffafe",
                                                    color: "#0e7490",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "17px"
                                                }}
                                            >
                                                <i className="bx bx-receipt"></i>
                                            </div>
                                        </div>

                                        <h2
                                            className="fw-bold mb-3"
                                            style={{
                                                color: "#155e75",
                                                fontSize: "26px",
                                                letterSpacing: "-0.5px"
                                            }}
                                        >
                                            ₹ {myOrderData?.today_orders?.total_amount ? myOrderData.today_orders.total_amount.toFixed(1) : "0.0"}
                                        </h2>
                                    </div>

                                    <div>
                                        <span
                                            style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                backgroundColor: "#cffafe",
                                                color: "#0e7490",
                                                padding: "6px 12px",
                                                borderRadius: "8px",
                                                fontSize: "12px",
                                                fontWeight: "600"
                                            }}
                                        >
                                            Bills:&nbsp;
                                            <strong style={{ fontWeight: "700" }}>
                                                {myOrderData?.today_orders?.count ?? 0}
                                            </strong>
                                        </span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        {/* CURRENT MONTH BILLS */}
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} className="mb-4">
                            <Card
                                onClick={() => navigate("/staff/order/list/")}
                                className="h-100 border-0 shadow-sm custom-dash-card"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "linear-gradient(135deg, #ffffff 0%, #fffaf3 100%)",
                                    borderLeft: "5px solid #f59e0b",
                                    borderTop: "1px solid #e2e8f0",
                                    borderRight: "1px solid #e2e8f0",
                                    borderBottom: "1px solid #e2e8f0",
                                }}
                            >
                                <CardBody className="p-3 p-md-4 d-flex flex-column justify-content-between">
                                    <div>
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <p
                                                className="fw-semibold mb-0"
                                                style={{ color: "#475569", fontSize: "13px", letterSpacing: "0.3px" }}
                                            >
                                                Current Month Bills
                                            </p>
                                            <div
                                                style={{
                                                    width: "34px",
                                                    height: "34px",
                                                    borderRadius: "10px",
                                                    backgroundColor: "#fef3c7",
                                                    color: "#b45309",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "17px"
                                                }}
                                            >
                                                <i className="bx bx-calendar-event"></i>
                                            </div>
                                        </div>

                                        <h2
                                            className="fw-bold mb-3"
                                            style={{
                                                color: "#92400e",
                                                fontSize: "26px",
                                                letterSpacing: "-0.5px"
                                            }}
                                        >
                                            ₹ {myOrderData?.current_month_orders?.total_amount ? myOrderData.current_month_orders.total_amount.toFixed(1) : "0.0"}
                                        </h2>
                                    </div>

                                    <div>
                                        <span
                                            style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                backgroundColor: "#fef3c7",
                                                color: "#b45309",
                                                padding: "6px 12px",
                                                borderRadius: "8px",
                                                fontSize: "12px",
                                                fontWeight: "600"
                                            }}
                                        >
                                            Bills:&nbsp;
                                            <strong style={{ fontWeight: "700" }}>
                                                {myOrderData?.current_month_orders?.count ?? 0}
                                            </strong>
                                        </span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        {/* ORDERS */}
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} className="mb-4">
                            <Card
                                onClick={() => navigate("/staff/order/list/")}
                                className="h-100 border-0 shadow-sm custom-dash-card"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)",
                                    borderLeft: "5px solid #6366f1",
                                    borderTop: "1px solid #e2e8f0",
                                    borderRight: "1px solid #e2e8f0",
                                    borderBottom: "1px solid #e2e8f0",
                                }}
                            >
                                <CardBody className="p-3 p-md-4 d-flex flex-column justify-content-between">
                                    <div>
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <p
                                                className="fw-semibold mb-0"
                                                style={{ color: "#475569", fontSize: "13px", letterSpacing: "0.3px" }}
                                            >
                                                ORDERS
                                            </p>
                                            <div
                                                style={{
                                                    width: "34px",
                                                    height: "34px",
                                                    borderRadius: "10px",
                                                    backgroundColor: "#e0e7ff",
                                                    color: "#4338ca",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "17px"
                                                }}
                                            >
                                                <i className="bx bx-shopping-bag"></i>
                                            </div>
                                        </div>

                                        <h2
                                            className="fw-bold mb-3"
                                            style={{
                                                color: "#312e81",
                                                fontSize: "26px",
                                                letterSpacing: "-0.5px"
                                            }}
                                        >
                                            Orders
                                        </h2>
                                    </div>

                                    <div>
                                        <span
                                            style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                backgroundColor: "#e0e7ff",
                                                color: "#4338ca",
                                                padding: "6px 12px",
                                                borderRadius: "8px",
                                                fontSize: "12px",
                                                fontWeight: "600"
                                            }}
                                        >
                                            View Orders <i className="bx bx-right-arrow-alt font-size-14"></i>
                                        </span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        {/* CUSTOMERS */}
                        <Col xs={12} sm={6} md={6} lg={4} xl={3} className="mb-4">
                            <Card
                                onClick={() => navigate("/all/staff/customers/")}
                                className="h-100 border-0 shadow-sm custom-dash-card"
                                style={{
                                    cursor: "pointer",
                                    borderRadius: "16px",
                                    minHeight: "155px",
                                    background: "linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)",
                                    borderLeft: "5px solid #10b981",
                                    borderTop: "1px solid #e2e8f0",
                                    borderRight: "1px solid #e2e8f0",
                                    borderBottom: "1px solid #e2e8f0",
                                }}
                            >
                                <CardBody className="p-3 p-md-4 d-flex flex-column justify-content-between">
                                    <div>
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <p
                                                className="fw-semibold mb-0"
                                                style={{ color: "#475569", fontSize: "13px", letterSpacing: "0.3px" }}
                                            >
                                                CUSTOMERS
                                            </p>
                                            <div
                                                style={{
                                                    width: "34px",
                                                    height: "34px",
                                                    borderRadius: "10px",
                                                    backgroundColor: "#d1fae5",
                                                    color: "#047857",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "17px"
                                                }}
                                            >
                                                <i className="bx bx-group"></i>
                                            </div>
                                        </div>

                                        <h2
                                            className="fw-bold mb-3"
                                            style={{
                                                color: "#064e3b",
                                                fontSize: "26px",
                                                letterSpacing: "-0.5px"
                                            }}
                                        >
                                            Customers
                                        </h2>
                                    </div>

                                    <div>
                                        <span
                                            style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                backgroundColor: "#d1fae5",
                                                color: "#047857",
                                                padding: "6px 12px",
                                                borderRadius: "8px",
                                                fontSize: "12px",
                                                fontWeight: "600"
                                            }}
                                        >
                                            View Customers <i className="bx bx-right-arrow-alt font-size-14"></i>
                                        </span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </>
                )}
            </Row>
        </React.Fragment>
    );
}

export default ChartSection;