
import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import {
    Card,
    CardBody,
    CardTitle,
    Col,
    Container,
    Row,
    Button,
    Input,
    Label,
    Spinner,
    Modal,
    ModalHeader,
    ModalBody,
    ModalFooter,
    Table,
} from "reactstrap";

import {
    FaUser,
    FaCalendarAlt,
    FaChevronLeft,
    FaChevronRight,
    FaSyncAlt,
    FaWallet,
    FaCalculator,
    FaStickyNote,
    FaCalendarCheck,
    FaFileInvoice,
    FaExclamationCircle,
} from "react-icons/fa";

import Breadcrumbs from "../../components/Common/Breadcrumb";

const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

const getCurrentPeriod = () => {
    const now = new Date();

    return {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
    };
};

const formatText = (value, fallback = "—") => {
    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return fallback;
    }

    return String(value);
};

const formatNumber = (value, money = false) => {
    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return "—";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    if (money) {
        return number.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    return number.toLocaleString("en-IN", {
        maximumFractionDigits: 2,
    });
};

const formatCurrency = (value) => {
    return formatNumber(value, true);
};

const getPeriodName = (period) => {
    return `${MONTHS[period.month - 1]} ${period.year}`;
};

const isObject = (value) => {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
};

// ============================================================
// SALARY DETAIL ROW
// ============================================================

const SalaryDetailRow = ({
    label,
    value,
    color = "",
    strong = false,
    divider = false,
}) => {
    return (
        <tr
            style={{
                borderTop: divider
                    ? "1px solid #dee2e6"
                    : undefined,
            }}
        >
            <td
                className={
                    strong
                        ? "fw-bold text-dark"
                        : "text-muted"
                }
                style={{
                    padding: "12px 0",
                    width: "65%",
                    whiteSpace: "normal",
                }}
            >
                {label}
            </td>

            <td
                className={`text-end fw-semibold ${color}`}
                style={{
                    padding: "12px 0 12px 12px",
                    overflowWrap: "anywhere",
                }}
            >
                {value}
            </td>
        </tr>
    );
};

// ============================================================
// SALARY SECTION CARD
// ============================================================

const SalarySection = ({
    title,
    icon,
    children,
    footer,
}) => {
    return (
        <Card className="h-100 mb-0">
            <CardBody>
                <CardTitle className="mb-3 d-flex align-items-center gap-2">
                    <span className="text-primary">
                        {icon}
                    </span>

                    {title}
                </CardTitle>

                <Table
                    borderless
                    className="align-middle mb-0"
                >
                    <tbody>
                        {children}
                    </tbody>
                </Table>

                {footer && (
                    <div className="text-muted small mt-3 pt-3 border-top">
                        {footer}
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

// ============================================================
// SUMMARY METRIC
// ============================================================

const SummaryMetric = ({
    label,
    value,
    color = "",
}) => {
    return (
        <Card className="h-100 mb-0">
            <CardBody>
                <div className="text-muted mb-2">
                    {label}
                </div>

                <h4
                    className={`mb-0 ${color}`}
                    style={{
                        overflowWrap: "anywhere",
                    }}
                >
                    {value}
                </h4>
            </CardBody>
        </Card>
    );
};

// ============================================================
// EMPTY / ERROR STATE
// ============================================================

const StateCard = ({
    icon,
    title,
    message,
    error = false,
    onRetry,
}) => {
    return (
        <Card>
            <CardBody>
                <div
                    className="text-center"
                    style={{
                        padding: "45px 15px",
                    }}
                >
                    <div
                        className={
                            error
                                ? "text-danger mb-3"
                                : "text-primary mb-3"
                        }
                    >
                        {icon}
                    </div>

                    <h5 className="mb-2">
                        {title}
                    </h5>

                    <p
                        className="text-muted mx-auto mb-0"
                        style={{
                            maxWidth: "500px",
                        }}
                    >
                        {message}
                    </p>

                    {onRetry && (
                        <Button
                            color="primary"
                            className="mt-3"
                            onClick={onRetry}
                        >
                            <FaSyncAlt className="me-2" />

                            Try again
                        </Button>
                    )}
                </div>
            </CardBody>
        </Card>
    );
};

// ============================================================
// STAFF INFORMATION CARD
// ============================================================

const StaffInformation = ({ staff }) => {
    return (
        <Card className="mb-4">
            <CardBody>
                <CardTitle className="mb-4">
                    Staff Information
                </CardTitle>

                <div className="d-flex align-items-center mb-4">
                    <div
                        className="rounded-circle d-flex align-items-center justify-content-center text-primary me-3 flex-shrink-0"
                        style={{
                            width: "58px",
                            height: "58px",
                            backgroundColor: "#eff6ff",
                        }}
                    >
                        <FaUser size={25} />
                    </div>

                    <div>
                        <h5 className="mb-1">
                            {formatText(staff.name)}
                        </h5>

                        <div className="text-muted">
                            {formatText(staff.staff_id)}

                            {" • "}

                            {formatText(staff.designation)}
                        </div>
                    </div>
                </div>

                <Row>
                    <Col
                        xl={3}
                        md={6}
                        className="mb-3"
                    >
                        <div className="text-muted mb-1">
                            Staff ID
                        </div>

                        <div className="fw-semibold">
                            {formatText(staff.staff_id)}
                        </div>
                    </Col>

                    <Col
                        xl={3}
                        md={6}
                        className="mb-3"
                    >
                        <div className="text-muted mb-1">
                            Designation
                        </div>

                        <div className="fw-semibold">
                            {formatText(staff.designation)}
                        </div>
                    </Col>

                    <Col
                        xl={3}
                        md={6}
                        className="mb-3"
                    >
                        <div className="text-muted mb-1">
                            Department
                        </div>

                        <div className="fw-semibold">
                            {formatText(staff.department)}
                        </div>
                    </Col>

                    <Col
                        xl={3}
                        md={6}
                        className="mb-3"
                    >
                        <div className="text-muted mb-1">
                            Current Salary
                        </div>

                        <div className="fw-bold text-primary">
                            {formatCurrency(
                                staff.current_salary
                            )}
                        </div>
                    </Col>
                </Row>
            </CardBody>
        </Card>
    );
};

// ============================================================
// INDIVIDUAL SALARY RECORD
// ============================================================

const SalaryRecord = ({
    salary,
    period,
}) => {
    const n = (key) => {
        return formatNumber(salary[key]);
    };

    const m = (key) => {
        return formatCurrency(salary[key]);
    };

    return (
        <div className="mb-4">

            {/* ============================================ */}
            {/* SALARY SUMMARY */}
            {/* ============================================ */}

            <Row className="mb-2">
                <Col
                    xl={3}
                    md={6}
                    className="mb-3"
                >
                    <Card
                        className="h-100 mb-0 border-0"
                        style={{
                            background:
                                "linear-gradient(135deg, #1e3a8a, #2563eb)",
                            color: "#ffffff",
                        }}
                    >
                        <CardBody>
                            <div
                                className="mb-2"
                                style={{
                                    fontSize: "11px",
                                    letterSpacing: "1px",
                                    opacity: 0.8,
                                }}
                            >
                                {getPeriodName(
                                    period
                                ).toUpperCase()}
                            </div>

                            <div className="mb-2">
                                Final Salary
                            </div>

                            <h3
                                className="text-white mb-0"
                                style={{
                                    overflowWrap: "anywhere",
                                }}
                            >
                                {m("final_salary")}
                            </h3>
                        </CardBody>
                    </Card>
                </Col>

                <Col
                    xl={3}
                    md={6}
                    className="mb-3"
                >
                    <SummaryMetric
                        label="Gross Salary"
                        value={m("gross_salary")}
                    />
                </Col>

                <Col
                    xl={3}
                    md={6}
                    className="mb-3"
                >
                    <SummaryMetric
                        label="Total Additions"
                        value={m("total_additions")}
                        color="text-success"
                    />
                </Col>

                <Col
                    xl={3}
                    md={6}
                    className="mb-3"
                >
                    <SummaryMetric
                        label="Total Deductions"
                        value={m("total_deductions")}
                        color="text-danger"
                    />
                </Col>
            </Row>

            {/* ============================================ */}
            {/* SALARY BREAKDOWN AND ATTENDANCE */}
            {/* ============================================ */}

            <Row>
                <Col
                    xl={6}
                    lg={6}
                    className="mb-4"
                >
                    <SalarySection
                        title="Salary Breakdown"
                        icon={<FaWallet size={18} />}
                    >
                        <SalaryDetailRow
                            label="Monthly Salary"
                            value={m("monthly_salary")}
                        />

                        <SalaryDetailRow
                            label="Bonus"
                            value={m("bonus")}
                            color="text-success"
                        />

                        <SalaryDetailRow
                            label="Incentives"
                            value={m("incentives")}
                            color="text-success"
                        />

                        <SalaryDetailRow
                            label="Total Additions"
                            value={m("total_additions")}
                            color="text-success"
                            strong
                        />

                        <SalaryDetailRow
                            label="Gross Salary"
                            value={m("gross_salary")}
                            strong
                            divider
                        />

                        <SalaryDetailRow
                            label="Attendance Deductions"
                            value={m(
                                "attendance_deduction"
                            )}
                            color="text-danger"
                        />

                        <SalaryDetailRow
                            label="Late Arrival Deduction"
                            value={m(
                                "late_come_deduction"
                            )}
                            color="text-danger"
                        />

                        <SalaryDetailRow
                            label="Fines"
                            value={m("fines")}
                            color="text-danger"
                        />

                        <SalaryDetailRow
                            label="Total Deductions"
                            value={m("total_deductions")}
                            color="text-danger"
                            strong
                        />

                        <SalaryDetailRow
                            label="Final Salary"
                            value={m("final_salary")}
                            color="text-primary"
                            strong
                            divider
                        />
                    </SalarySection>
                </Col>

                <Col
                    xl={6}
                    lg={6}
                    className="mb-4"
                >
                    <SalarySection
                        title="Attendance & Leave"
                        icon={
                            <FaCalendarCheck size={18} />
                        }
                    >
                        <SalaryDetailRow
                            label="Present Days"
                            value={n("present")}
                        />

                        <SalaryDetailRow
                            label="Absent Days"
                            value={n("absent")}
                        />

                        <SalaryDetailRow
                            label="Half Days"
                            value={n("half_day")}
                        />

                        <SalaryDetailRow
                            label="Paid Leaves"
                            value={n("paid_leaves")}
                        />

                        <SalaryDetailRow
                            label="Paid Leave Used"
                            value={n("paid_leave_used")}
                        />

                        <SalaryDetailRow
                            label="Remaining Paid Leaves"
                            value={n(
                                "remaining_paid_leaves"
                            )}
                        />

                        <SalaryDetailRow
                            label="Deductible Absent Days"
                            value={n(
                                "deductible_absent_days"
                            )}
                        />

                        <SalaryDetailRow
                            label="Late Arrivals"
                            value={n("late_comes")}
                        />

                        <SalaryDetailRow
                            label="Leave Days for Late Arrivals"
                            value={n("late_leave_days")}
                        />
                    </SalarySection>
                </Col>
            </Row>

            {/* ============================================ */}
            {/* CALCULATION DETAILS */}
            {/* ============================================ */}

            <Row>
                <Col xl={12} className="mb-4">
                    <SalarySection
                        title="Calculation Details"
                        icon={
                            <FaCalculator size={18} />
                        }
                        footer="Amounts and attendance calculations are provided by payroll."
                    >
                        <SalaryDetailRow
                            label="Calendar Days"
                            value={n(
                                "actual_calendar_days"
                            )}
                        />

                        <SalaryDetailRow
                            label="Salary Calculation Days"
                            value={n(
                                "salary_calculation_days"
                            )}
                        />

                        <SalaryDetailRow
                            label="Per-Day Salary"
                            value={m("per_day_salary")}
                        />

                        <SalaryDetailRow
                            label="Absent Deduction"
                            value={m("absent_deduction")}
                        />

                        <SalaryDetailRow
                            label="Half-Day Deduction"
                            value={m(
                                "half_day_deduction"
                            )}
                        />

                        <SalaryDetailRow
                            label="Attendance Deduction"
                            value={m(
                                "attendance_deduction"
                            )}
                        />

                        <SalaryDetailRow
                            label="Salary After Attendance Deductions"
                            value={m(
                                "attendance_payable_salary"
                            )}
                        />
                    </SalarySection>
                </Col>
            </Row>

            {/* ============================================ */}
            {/* PAYROLL NOTE */}
            {/* ============================================ */}

            <Card className="mb-4">
                <CardBody>
                    <CardTitle className="d-flex align-items-center gap-2 mb-3">
                        <FaStickyNote
                            size={18}
                            className="text-primary"
                        />

                        Note
                    </CardTitle>

                    <div
                        className="text-muted"
                        style={{
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                            lineHeight: "1.7",
                        }}
                    >
                        {formatText(
                            salary.note,
                            "No note added for this month."
                        )}
                    </div>
                </CardBody>
            </Card>
        </div>
    );
};

// ============================================================
// MAIN PAGE
// ============================================================

const MyMonthlySalary = () => {
    const token = (
        localStorage.getItem("token") || ""
    ).trim();

    const [selectedPeriod, setSelectedPeriod] =
        useState(getCurrentPeriod);

    const [staff, setStaff] = useState({});

    const [salaryRecords, setSalaryRecords] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [periodModal, setPeriodModal] =
        useState(false);

    const [draftYear, setDraftYear] =
        useState(
            getCurrentPeriod().year
        );

    const [draftMonth, setDraftMonth] =
        useState(
            getCurrentPeriod().month
        );

    const currentPeriod = getCurrentPeriod();

    const currentYear = currentPeriod.year;

    const currentMonth = currentPeriod.month;

    const isCurrentMonth =
        selectedPeriod.year === currentYear &&
        selectedPeriod.month === currentMonth;

    const isFirstMonth =
        selectedPeriod.year === 1900 &&
        selectedPeriod.month === 1;

    const periodName =
        getPeriodName(selectedPeriod);

    // ========================================================
    // DOCUMENT TITLE
    // ========================================================

    useEffect(() => {
        document.title =
            "My Monthly Salary | BEPOSOFT";
    }, []);

    // ========================================================
    // YEAR OPTIONS
    // ========================================================

    const years = useMemo(() => {
        const result = [];

        for (
            let year = currentYear;
            year >= 1900;
            year--
        ) {
            result.push(year);
        }

        return result;
    }, [currentYear]);

    // ========================================================
    // MONTH OPTIONS
    // ========================================================

    const availableMonths = useMemo(() => {
        const limit =
            Number(draftYear) === currentYear
                ? currentMonth
                : 12;

        return MONTHS.slice(0, limit).map(
            (month, index) => ({
                value: index + 1,
                label: month,
            })
        );
    }, [
        draftYear,
        currentYear,
        currentMonth,
    ]);

    // ========================================================
    // FETCH AUTHENTICATED STAFF SALARY
    // ========================================================

    useEffect(() => {
        const controller =
            new AbortController();

        let active = true;

        const fetchMonthlySalary = async () => {
            setLoading(true);
            setError("");
            setStaff({});
            setSalaryRecords([]);

            try {
                if (!token) {
                    throw new Error(
                        "Please log in again to view your salary."
                    );
                }

                const configuredBase =
                    import.meta.env.VITE_APP_KEY;

                if (!configuredBase) {
                    throw new Error(
                        "API configuration is missing."
                    );
                }

                const baseUrl =
                    configuredBase.replace(
                        /\/+$/,
                        ""
                    );

                const apiRoot =
                    baseUrl.endsWith("/api")
                        ? baseUrl
                        : `${baseUrl}/api`;

                const response =
                    await axios.get(
                        `${apiRoot}/staff/my/monthly/salary/`,
                        {
                            headers: {
                                Authorization:
                                    `Bearer ${token}`,

                                Accept:
                                    "application/json",
                            },

                            params: {
                                month:
                                    selectedPeriod.month,

                                year:
                                    selectedPeriod.year,
                            },

                            timeout: 35000,

                            signal:
                                controller.signal,
                        }
                    );

                if (!active) {
                    return;
                }

                const body = response.data;

                if (!isObject(body)) {
                    throw new Error(
                        "The server returned an invalid response. Please try again."
                    );
                }

                if (
                    response.status !== 200 ||
                    body.status !== "success"
                ) {
                    throw new Error(
                        formatText(
                            body.message ??
                            body.detail,

                            "Unable to load salary details."
                        )
                    );
                }

                if (
                    !Array.isArray(body.data) ||
                    !isObject(body.staff)
                ) {
                    throw new Error(
                        "Salary details are incomplete. Please try again."
                    );
                }

                const records = [];

                for (const record of body.data) {
                    if (!isObject(record)) {
                        throw new Error(
                            "Invalid salary record received."
                        );
                    }

                    // Retain only records belonging
                    // to the requested month and year.

                    if (
                        Number(record.month) ===
                        selectedPeriod.month &&
                        Number(record.year) ===
                        selectedPeriod.year
                    ) {
                        records.push(record);
                    }
                }

                if (!active) {
                    return;
                }

                setStaff(body.staff);
                setSalaryRecords(records);

            } catch (err) {
                if (
                    !active ||
                    axios.isCancel(err) ||
                    err.code === "ERR_CANCELED"
                ) {
                    return;
                }

                let message =
                    "Unable to load salary details. Please try again.";

                if (
                    err.response?.status === 401
                ) {
                    message =
                        "Your session has expired. Please log in again.";

                } else if (
                    err.response?.status === 403
                ) {
                    message =
                        "You do not have permission to view these salary details.";

                } else if (
                    err.code === "ECONNABORTED" ||
                    err.code === "ETIMEDOUT"
                ) {
                    message =
                        "The request timed out. Check your connection and try again.";

                } else {
                    message = formatText(
                        err.response?.data?.message ??
                        err.response?.data?.detail ??
                        err.message,

                        message
                    );
                }

                setError(message);
                setStaff({});
                setSalaryRecords([]);

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchMonthlySalary();

        return () => {
            active = false;
            controller.abort();
        };

    }, [
        token,
        selectedPeriod.month,
        selectedPeriod.year,
        refreshKey,
    ]);

    // ========================================================
    // REFRESH SALARY
    // ========================================================

    const refreshSalary = () => {
        setRefreshKey(
            (previous) => previous + 1
        );
    };

    // ========================================================
    // CHANGE MONTH
    // ========================================================

    const moveMonth = (delta) => {
        const nextDate = new Date(
            selectedPeriod.year,
            selectedPeriod.month - 1 + delta,
            1
        );

        const nextYear =
            nextDate.getFullYear();

        const nextMonth =
            nextDate.getMonth() + 1;

        const now = getCurrentPeriod();

        if (nextYear < 1900) {
            return;
        }

        if (
            nextYear > now.year ||
            (
                nextYear === now.year &&
                nextMonth > now.month
            )
        ) {
            return;
        }

        setSelectedPeriod({
            year: nextYear,
            month: nextMonth,
        });
    };

    // ========================================================
    // OPEN PERIOD MODAL
    // ========================================================

    const openPeriodModal = () => {
        setDraftYear(
            selectedPeriod.year
        );

        setDraftMonth(
            selectedPeriod.month
        );

        setPeriodModal(true);
    };

    const closePeriodModal = () => {
        setPeriodModal(false);
    };

    // ========================================================
    // HANDLE YEAR CHANGE
    // ========================================================

    const handleYearChange = (event) => {
        const year = Number(
            event.target.value
        );

        setDraftYear(year);

        if (
            year === currentYear &&
            draftMonth > currentMonth
        ) {
            setDraftMonth(currentMonth);
        }
    };

    // ========================================================
    // APPLY SELECTED PERIOD
    // ========================================================

    const applyPeriod = () => {
        const year = Number(draftYear);

        const month = Number(draftMonth);

        const now = getCurrentPeriod();

        if (
            year < 1900 ||
            year > now.year ||
            month < 1 ||
            month > 12 ||
            (
                year === now.year &&
                month > now.month
            )
        ) {
            return;
        }

        setPeriodModal(false);

        if (
            year === selectedPeriod.year &&
            month === selectedPeriod.month
        ) {
            return;
        }

        setSelectedPeriod({
            year,
            month,
        });
    };

    // ========================================================
    // CURRENT MONTH
    // ========================================================

    const goToCurrentMonth = () => {
        setSelectedPeriod(
            getCurrentPeriod()
        );
    };

    // ========================================================
    // PAGE UI
    // ========================================================

    return (
        <React.Fragment>
            <div className="page-content">
                <Container fluid>

                    <Breadcrumbs
                        title="Staff"
                        breadcrumbItem="My Salary"
                    />

                    {/* ==================================== */}
                    {/* SALARY OVERVIEW */}
                    {/* ==================================== */}

                    <Card className="mb-4">
                        <CardBody>
                            <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">

                                <div>
                                    <CardTitle className="mb-2">
                                        Salary Overview
                                    </CardTitle>

                                    <div className="text-muted">
                                        Choose a month to view your salary details.
                                    </div>
                                </div>

                                <Button
                                    color="primary"
                                    outline
                                    onClick={refreshSalary}
                                    disabled={loading}
                                >
                                    <FaSyncAlt className="me-2" />

                                    Refresh
                                </Button>
                            </div>

                            <Row className="align-items-end">

                                <Col
                                    xl={5}
                                    lg={6}
                                    md={8}
                                    className="mb-3"
                                >
                                    <Label>
                                        Salary Period
                                    </Label>

                                    <div className="d-flex align-items-center gap-2">

                                        <Button
                                            color="light"
                                            className="flex-shrink-0"
                                            title="Previous month"
                                            aria-label="Previous month"
                                            disabled={
                                                isFirstMonth
                                            }
                                            onClick={() =>
                                                moveMonth(-1)
                                            }
                                        >
                                            <FaChevronLeft />
                                        </Button>

                                        <Button
                                            color="primary"
                                            outline
                                            className="flex-grow-1"
                                            onClick={
                                                openPeriodModal
                                            }
                                        >
                                            <FaCalendarAlt className="me-2" />

                                            {periodName}
                                        </Button>

                                        <Button
                                            color="light"
                                            className="flex-shrink-0"
                                            title="Next month"
                                            aria-label="Next month"
                                            disabled={
                                                isCurrentMonth
                                            }
                                            onClick={() =>
                                                moveMonth(1)
                                            }
                                        >
                                            <FaChevronRight />
                                        </Button>

                                    </div>
                                </Col>

                                {!isCurrentMonth && (
                                    <Col
                                        xl={3}
                                        lg={4}
                                        md={4}
                                        className="mb-3"
                                    >
                                        <Button
                                            color="secondary"
                                            outline
                                            onClick={
                                                goToCurrentMonth
                                            }
                                        >
                                            Current Month
                                        </Button>
                                    </Col>
                                )}

                            </Row>

                            <div className="text-muted mt-1">
                                Showing salary details for{" "}

                                <strong>
                                    {periodName}
                                </strong>
                            </div>
                        </CardBody>
                    </Card>

                    {/* ==================================== */}
                    {/* LOADING STATE */}
                    {/* ==================================== */}

                    {loading && (
                        <Card className="mb-4">
                            <CardBody>
                                <div
                                    className="d-flex flex-column align-items-center justify-content-center"
                                    style={{
                                        minHeight: "200px",
                                    }}
                                >
                                    <Spinner
                                        color="primary"
                                    />

                                    <div className="text-muted mt-3">
                                        Loading salary details...
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    )}

                    {/* ==================================== */}
                    {/* ERROR STATE */}
                    {/* ==================================== */}

                    {!loading && error && (
                        <StateCard
                            icon={
                                <FaExclamationCircle
                                    size={42}
                                />
                            }
                            title="Unable to load salary"
                            message={error}
                            error
                            onRetry={refreshSalary}
                        />
                    )}

                    {/* ==================================== */}
                    {/* SALARY CONTENT */}
                    {/* ==================================== */}

                    {!loading && !error && (
                        <React.Fragment>

                            {/* STAFF INFORMATION */}

                            {Object.keys(staff).length >
                                0 && (
                                    <StaffInformation
                                        staff={staff}
                                    />
                                )}

                            {/* EMPTY SALARY RECORDS */}

                            {salaryRecords.length ===
                                0 && (
                                    <StateCard
                                        icon={
                                            <FaFileInvoice
                                                size={42}
                                            />
                                        }
                                        title={`No salary record for ${periodName}`}
                                        message="Choose another month or check again after payroll is updated."
                                    />
                                )}

                            {/* MULTIPLE SALARY RECORDS */}

                            {salaryRecords.length >
                                1 && (
                                    <div className="text-muted mb-3">
                                        {salaryRecords.length}{" "}
                                        salary records for{" "}
                                        <strong>
                                            {periodName}
                                        </strong>
                                    </div>
                                )}

                            {/* SALARY RECORD DETAILS */}

                            {salaryRecords.map(
                                (salary, index) => (
                                    <SalaryRecord
                                        key={
                                            salary.id ??
                                            `${selectedPeriod.year}-${selectedPeriod.month}-${index}`
                                        }
                                        salary={salary}
                                        period={
                                            selectedPeriod
                                        }
                                    />
                                )
                            )}

                        </React.Fragment>
                    )}

                    {/* ==================================== */}
                    {/* SALARY PERIOD MODAL */}
                    {/* ==================================== */}

                    <Modal
                        isOpen={periodModal}
                        toggle={closePeriodModal}
                        centered
                    >
                        <ModalHeader
                            toggle={closePeriodModal}
                        >
                            Salary Period
                        </ModalHeader>

                        <ModalBody>
                            <Row>

                                <Col
                                    md={12}
                                    className="mb-3"
                                >
                                    <Label
                                        htmlFor="salary-year"
                                    >
                                        Year
                                    </Label>

                                    <Input
                                        id="salary-year"
                                        type="select"
                                        value={draftYear}
                                        onChange={
                                            handleYearChange
                                        }
                                    >
                                        {years.map(
                                            (year) => (
                                                <option
                                                    key={year}
                                                    value={year}
                                                >
                                                    {year}
                                                </option>
                                            )
                                        )}
                                    </Input>
                                </Col>

                                <Col
                                    md={12}
                                    className="mb-3"
                                >
                                    <Label
                                        htmlFor="salary-month"
                                    >
                                        Month
                                    </Label>

                                    <Input
                                        id="salary-month"
                                        type="select"
                                        value={draftMonth}
                                        onChange={(event) =>
                                            setDraftMonth(
                                                Number(
                                                    event.target.value
                                                )
                                            )
                                        }
                                    >
                                        {availableMonths.map(
                                            (month) => (
                                                <option
                                                    key={
                                                        month.value
                                                    }
                                                    value={
                                                        month.value
                                                    }
                                                >
                                                    {
                                                        month.label
                                                    }
                                                </option>
                                            )
                                        )}
                                    </Input>
                                </Col>

                            </Row>
                        </ModalBody>

                        <ModalFooter>
                            <Button
                                color="secondary"
                                outline
                                onClick={
                                    closePeriodModal
                                }
                            >
                                Cancel
                            </Button>

                            <Button
                                color="primary"
                                onClick={applyPeriod}
                            >
                                <FaCalendarAlt className="me-2" />

                                View Salary
                            </Button>
                        </ModalFooter>
                    </Modal>

                </Container>
            </div>
        </React.Fragment>
    );
};

export default MyMonthlySalary;
