import React, {
    useEffect,
    useState,
    useRef,
    useCallback,
    useMemo
} from "react";
import axios from "axios";
import Select from "react-select";
import * as XLSX from "xlsx-js-style";
import {
    Table,
    Row,
    Col,
    Card,
    CardBody,
    CardTitle,
    Button,
    Input,
    FormGroup,
    Label,
    Spinner,
    Badge,
    Alert
} from "reactstrap";
import Breadcrumbs from "../../components/Common/Breadcrumb";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";

const initialFilters = {
    buyer: "",
    supplierCountry: "",
    prepared_by: "",
    ordered_by: "",
    approved_by_1: "",
    approved_by_2: "",
    approved_by_3: "",
    start_date: "",
    end_date: ""
};

const PendingInternationalPurchase = () => {

    const [purchases, setPurchases] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [countryCodes, setCountryCodes] = useState([]);
    const [filters, setFilters] = useState(initialFilters);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [filterLoading, setFilterLoading] = useState(true);
    const [exportLoading, setExportLoading] = useState(false);
    const [error, setError] = useState(null);
    const [totalCount, setTotalCount] = useState(0);
    const [nextPage, setNextPage] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const controllerRef = useRef(null);
    const loadMoreRef = useRef(null);
    const requestIdRef = useRef(0);
    const loadingMoreRef = useRef(false);
    const token = localStorage.getItem("token");
    const baseUrl = import.meta.env.VITE_APP_KEY;
    const navigate = useNavigate();


    useEffect(() => {
        document.title = "Pending International Purchases | Beposoft";
    }, []);


    const fetchStaff = useCallback(async (signal) => {

        try {

            const response = await axios.get(
                `${baseUrl}staffs/`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    signal
                }
            );

            setStaffList(response.data.data || []);

        } catch (error) {

            if (axios.isCancel(error)) return;

            toast.error("Failed to fetch staff.");

        }

    }, [baseUrl, token]);


    const fetchCountryCodes = useCallback(async (signal) => {

        try {

            const response = await axios.get(
                `${baseUrl}country/codes/`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    signal
                }
            );

            if (response.data.status === "success") {

                setCountryCodes(response.data.data || []);

            } else {

                toast.error("Failed to fetch country codes.");

            }

        } catch (error) {

            if (axios.isCancel(error)) return;

            toast.error("Error fetching country codes.");

        }

    }, [baseUrl, token]);


    const fetchCompanies = useCallback(async (signal) => {

        try {

            const response = await axios.get(
                `${baseUrl}company/data/`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    signal
                }
            );

            setCompanies(response.data.data || []);

        } catch (error) {

            if (axios.isCancel(error)) return;

            toast.error("Error fetching companies data.");

        }

    }, [baseUrl, token]);

    useEffect(() => {

        if (!token) {

            setFilterLoading(false);

            return;
        }

        const controller = new AbortController();

        const fetchFilterData = async () => {

            setFilterLoading(true);

            try {

                await Promise.all([
                    fetchStaff(controller.signal),
                    fetchCountryCodes(controller.signal),
                    fetchCompanies(controller.signal)
                ]);

            } finally {

                if (!controller.signal.aborted) {

                    setFilterLoading(false);

                }
            }
        };

        fetchFilterData();

        return () => controller.abort();

    }, [
        token,
        fetchStaff,
        fetchCountryCodes,
        fetchCompanies
    ]);

    // SEARCHABLE DROPDOWN OPTIONS

    const companyOptions = useMemo(() => {

        return companies.map((company) => ({
            value: String(company.id),
            label: company.name
        }));

    }, [companies]);


    const countryOptions = useMemo(() => {

        return countryCodes.map((country) => ({

            value: String(country.id),

            label: country.country_code
                ? `${country.country_name || ""} (${country.country_code})`
                : country.country_name || "Unknown Country"

        }));

    }, [countryCodes]);


    const staffOptions = useMemo(() => {

        return staffList.map((staff) => ({

            value: String(staff.id),

            label: staff.name || staff.username || `Staff ${staff.id}`

        }));

    }, [staffList]);


    // DROPDOWN STYLES

    const selectStyles = {

        control: (provided, state) => ({

            ...provided,

            minHeight: "38px",

            borderColor: state.isFocused
                ? "#556ee6"
                : "#ced4da",

            boxShadow: state.isFocused
                ? "0 0 0 1px #556ee6"
                : "none",

            "&:hover": {
                borderColor: "#556ee6"
            }

        }),

        menuPortal: (provided) => ({
            ...provided,
            zIndex: 9999
        }),

        menu: (provided) => ({
            ...provided,
            zIndex: 9999
        }),

        option: (provided, state) => ({

            ...provided,

            backgroundColor: state.isSelected
                ? "#556ee6"
                : state.isFocused
                    ? "#eef1ff"
                    : "#ffffff",

            color: state.isSelected
                ? "#ffffff"
                : "#495057"

        })

    };


    const handleFilterChange = (field, value) => {

        setFilters((previous) => ({
            ...previous,
            [field]: value || ""

        }));

    };


    const clearFilters = () => {
        setFilters({ ...initialFilters });
    };

    const activeFilterCount = Object.values(filters)
        .filter((value) => value !== "").length;


    const invalidDateRange = Boolean(
        filters.start_date &&
        filters.end_date &&
        filters.start_date > filters.end_date
    );


    const buildPurchaseUrl = useCallback((page = 1) => {

        const params = new URLSearchParams();

        // Mandatory status filter
        params.append("status", "pending");

        if (filters.start_date) {
            params.append("start_date", filters.start_date);
        }

        if (filters.end_date) {
            params.append("end_date", filters.end_date);
        }

        if (filters.buyer) {
            params.append("buyer", filters.buyer);
        }

        if (filters.supplierCountry) {
            params.append(
                "supplierCountry",
                filters.supplierCountry
            );
        }

        if (filters.prepared_by) {
            params.append("prepared_by", filters.prepared_by);
        }

        if (filters.ordered_by) {
            params.append("ordered_by", filters.ordered_by);
        }

        if (filters.approved_by_1) {
            params.append("approved_by_1", filters.approved_by_1);
        }

        if (filters.approved_by_2) {
            params.append("approved_by_2", filters.approved_by_2);
        }

        if (filters.approved_by_3) {
            params.append("approved_by_3", filters.approved_by_3);
        }

        params.append("page", page);

        return (
            `${baseUrl}international/purchase/filter/` +
            `?${params.toString()}`
        );

    }, [baseUrl, filters]);

    // FETCH PURCHASES - FIRST PAGE

    useEffect(() => {

        if (controllerRef.current) {

            controllerRef.current.abort();

        }

        const controller = new AbortController();
        controllerRef.current = controller;
        const requestId = ++requestIdRef.current;
        loadingMoreRef.current = false;

        setPurchases([]);
        setNextPage(null);
        setTotalCount(0);
        setLoadingMore(false);
        setError(null);

        if (!token) {

            setError("Authentication required.");
            setLoading(false);

            return () => controller.abort();

        }

        if (invalidDateRange) {

            setError("From Date cannot be greater than To Date.");
            setLoading(false);

            return () => controller.abort();

        }

        setLoading(true);

        const fetchPurchases = async () => {

            try {

                const response = await axios.get(
                    buildPurchaseUrl(1),
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },

                        signal: controller.signal
                    }
                );

                if (
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                const data = response.data;

                const results = Array.isArray(data.results)
                    ? data.results
                    : [];

                setPurchases(results);
                setTotalCount(data.count ?? results.length);
                setNextPage(data.next ? 2 : null);

            } catch (error) {

                if (
                    axios.isCancel(error) ||
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                console.error("Error fetching pending purchases:", error);
                setError(
                    error.response?.data?.message ||
                    "Failed to fetch pending international purchases."
                );

            } finally {
                if (
                    !controller.signal.aborted &&
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                }
            }
        };

        // Debounce filter changes
        const debounceTimer = setTimeout(
            fetchPurchases,
            350
        );

        return () => {
            clearTimeout(debounceTimer);
            controller.abort();
        };

    }, [
        token,
        buildPurchaseUrl,
        invalidDateRange,
        refreshKey
    ]);

    // LOAD MORE PURCHASES

    const loadMorePurchases = useCallback(async () => {

        if (
            !nextPage ||
            loading ||
            loadingMoreRef.current ||
            error ||
            invalidDateRange ||
            !token
        ) {
            return;
        }

        const controller = controllerRef.current;
        if (!controller || controller.signal.aborted) {
            return;
        }

        const requestId = requestIdRef.current;
        loadingMoreRef.current = true;
        setLoadingMore(true);

        try {

            const response = await axios.get(
                buildPurchaseUrl(nextPage),
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },

                    signal: controller.signal
                }
            );

            if (
                controller.signal.aborted ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            const data = response.data;

            const results = Array.isArray(data.results)
                ? data.results
                : [];

            setPurchases((previous) => {

                const existingIds = new Set(
                    previous.map((purchase) => purchase.id)
                );

                const newPurchases = results.filter(
                    (purchase) => !existingIds.has(purchase.id)
                );

                return [
                    ...previous,
                    ...newPurchases
                ];

            });

            setTotalCount(
                data.count ?? totalCount
            );

            setNextPage(
                data.next ? nextPage + 1 : null
            );

        } catch (error) {

            if (
                axios.isCancel(error) ||
                controller.signal.aborted ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            console.error("Error loading more purchases:", error);
            setError(
                error.response?.data?.message ||
                "Failed to load more purchases."
            );

        } finally {

            if (
                !controller.signal.aborted &&
                requestId === requestIdRef.current
            ) {
                loadingMoreRef.current = false;
                setLoadingMore(false);
            }
        }

    }, [
        nextPage,
        loading,
        error,
        invalidDateRange,
        token,
        buildPurchaseUrl,
        totalCount
    ]);

    useEffect(() => {

        const element = loadMoreRef.current;

        if (
            !element ||
            !nextPage ||
            loading ||
            loadingMore ||
            error
        ) {
            return;
        }

        const observer = new IntersectionObserver(

            (entries) => {

                if (entries[0]?.isIntersecting) {
                    loadMorePurchases();
                }

            },

            {
                root: null,
                rootMargin: "300px",
                threshold: 0.1
            }

        );

        observer.observe(element);

        return () => observer.disconnect();

    }, [
        nextPage,
        loading,
        loadingMore,
        error,
        loadMorePurchases
    ]);


    const formatAmount = (amount) => {

        return (Number(amount) || 0).toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        );
    };

    const formatDate = (date) => {
        if (!date) return "-";
        const datePart = date.substring(0, 10);
        const [year, month, day] = datePart.split("-");
        return `${day}-${month}-${year}`;
    };


    const getFullImageUrl = (imagePath) => {
        if (!imagePath) return "";
        if (/^https?:\/\//i.test(imagePath)) {
            return imagePath;
        }

        const imageBase =
            import.meta.env.VITE_APP_IMAGE || "";

        return (
            `${imageBase.replace(/\/+$/, "")}/` +
            `${imagePath.replace(/^\/+/, "")}`
        );

    };


    // RENDER SEARCHABLE FILTER

    const renderSelectFilter = (
        label,
        field,
        options,
        placeholder
    ) => {

        return (

            <FormGroup>
                <Label className="fw-semibold" htmlFor={field}> {label} </Label>
                <Select
                    inputId={field}
                    options={options}
                    value={
                        options.find(
                            (option) =>
                                option.value === filters[field]
                        ) || null
                    }
                    onChange={(option) => {
                        handleFilterChange(
                            field,
                            option?.value || ""
                        );
                    }}
                    placeholder={placeholder}
                    isSearchable
                    isClearable
                    isLoading={filterLoading}
                    isDisabled={!token}
                    styles={selectStyles}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    noOptionsMessage={() => "No results found"}
                />
            </FormGroup>
        );
    };

    const exportToExcel = async () => {

        if (exportLoading || !token) return;

        if (invalidDateRange) {
            toast.error("Please select a valid date range.");
            return;
        }

        setExportLoading(true);

        try {

            const allPurchases = [];
            const seenIds = new Set();
            let currentPage = 1;
            let hasNextPage = true;

            // Fetch every page with current filters
            while (hasNextPage) {

                const response = await axios.get(
                    buildPurchaseUrl(currentPage),
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = response.data;
                const results = Array.isArray(data.results)
                    ? data.results
                    : [];

                results.forEach((purchase) => {

                    if (!seenIds.has(purchase.id)) {
                        seenIds.add(purchase.id);
                        allPurchases.push(purchase);
                    }
                });

                hasNextPage = Boolean(data.next) && results.length > 0;
                currentPage++;

            }

            if (allPurchases.length === 0) {
                toast.warning("No pending purchases to export.");
                return;
            }

            const totalQuantity = allPurchases.reduce(
                (sum, purchase) =>
                    sum + (Number(purchase.total_quantity) || 0),
                0
            );

            const grandTotal = allPurchases.reduce(
                (sum, purchase) =>
                    sum + (Number(purchase.grand_total) || 0),
                0
            );

            const headerStyle = {

                fill: {
                    patternType: "solid",
                    fgColor: {
                        rgb: "17365D"
                    }
                },

                font: {
                    bold: true,
                    color: {
                        rgb: "FFFFFF"
                    },
                    sz: 11
                },

                alignment: {
                    horizontal: "center",
                    vertical: "center",
                    wrapText: true
                }
            };


            const totalStyle = {
                fill: {
                    patternType: "solid",
                    fgColor: {
                        rgb: "198754"
                    }
                },
                font: {
                    bold: true,
                    color: {
                        rgb: "FFFFFF"
                    }
                },
                alignment: {
                    vertical: "center"
                }
            };


            const pendingStyle = {

                fill: {
                    patternType: "solid",
                    fgColor: {
                        rgb: "FFF2CC"
                    }
                },

                font: {
                    bold: true,
                    color: {
                        rgb: "856404"
                    }
                }
            };


            const styleRow = (
                sheet,
                rowIndex,
                columnCount,
                style
            ) => {

                for (
                    let column = 0;
                    column < columnCount;
                    column++
                ) {
                    const address = XLSX.utils.encode_cell({
                        r: rowIndex,
                        c: column
                    });

                    if (!sheet[address]) {
                        sheet[address] = {
                            t: "s",
                            v: ""
                        };
                    }
                    sheet[address].s = style;
                }
            };

            const summaryData = [
                ["BEPOSOFT - INTERNATIONAL PURCHASE REPORT", ""],
                ["Status", "Pending"],
                ["Generated At", new Date().toLocaleString("en-IN")],
                [],
                ["From Date", filters.start_date || "All Dates"],
                ["To Date", filters.end_date || "All Dates"],
                [],
                ["TOTAL PURCHASE ORDERS", allPurchases.length],
                ["TOTAL QUANTITY", totalQuantity],
                ["TOTAL AMOUNT (CURRENCY UNSPECIFIED)", grandTotal]
            ];

            const summarySheet =
                XLSX.utils.aoa_to_sheet(summaryData);

            summarySheet["!cols"] = [
                { wch: 50 },
                { wch: 35 }
            ];

            summarySheet["!merges"] = [
                {
                    s: { r: 0, c: 0 },
                    e: { r: 0, c: 1 }
                }
            ];

            summarySheet["!rows"] = [
                { hpt: 32 }
            ];

            styleRow(summarySheet, 0, 2, headerStyle);
            styleRow(summarySheet, 7, 2, totalStyle);
            styleRow(summarySheet, 8, 2, totalStyle);
            styleRow(summarySheet, 9, 2, totalStyle);
            summarySheet["B10"].z = "#,##0.00";

            const purchaseHeaders = [
                "SL NO",
                "INVOICE",
                "DATE",
                "BUYER",
                "SUPPLIER COMPANY",
                "SUPPLIER NAME",
                "SUPPLIER EMAIL",
                "SUPPLIER PHONE",
                "SUPPLIER ADDRESS",
                "SUPPLIER COUNTRY",
                "PREPARED BY",
                "ORDERED BY",
                "APPROVED BY 1",
                "APPROVED BY 2",
                "APPROVED BY 3",
                "STATUS",
                "TOTAL QUANTITY",
                "GRAND TOTAL",
                "DESCRIPTION"
            ];


            const purchaseData = [
                purchaseHeaders,
                ...allPurchases.map((purchase, index) => [
                    index + 1,
                    purchase.invoice || "-",
                    purchase.date || "-",
                    purchase.buyer_name || "-",
                    purchase.supplierCompany || "-",
                    purchase.supplierName || "-",
                    purchase.supplierEmail || "-",
                    purchase.supplierPhone || "-",
                    purchase.supplierAddress || "-",
                    purchase.supplier_country_name || "-",
                    purchase.prepared_by_name || "-",
                    purchase.ordered_by_name || "-",
                    purchase.approved_by_1_name || "-",
                    purchase.approved_by_2_name || "-",
                    purchase.approved_by_3_name || "-",
                    "Pending",
                    Number(purchase.total_quantity) || 0,
                    Number(purchase.grand_total) || 0,
                    purchase.description || "-"
                ])
            ];

            const purchasesSheet =
                XLSX.utils.aoa_to_sheet(purchaseData);

            purchasesSheet["!cols"] = [
                { wch: 10 },
                { wch: 24 },
                { wch: 15 },
                { wch: 35 },
                { wch: 35 },
                { wch: 24 },
                { wch: 32 },
                { wch: 22 },
                { wch: 45 },
                { wch: 22 },
                { wch: 25 },
                { wch: 25 },
                { wch: 25 },
                { wch: 25 },
                { wch: 25 },
                { wch: 15 },
                { wch: 20 },
                { wch: 22 },
                { wch: 45 }
            ];

            purchasesSheet["!autofilter"] = {
                ref: `A1:S${purchaseData.length}`
            };

            styleRow(
                purchasesSheet,
                0,
                purchaseHeaders.length,
                headerStyle
            );

            allPurchases.forEach((purchase, index) => {

                const row = index + 2;

                if (purchasesSheet[`P${row}`]) {
                    purchasesSheet[`P${row}`].s = pendingStyle;
                }

                if (purchasesSheet[`R${row}`]) {
                    purchasesSheet[`R${row}`].z = "#,##0.00";
                }
            });


            const productHeaders = [
                "INVOICE",
                "DATE",
                "BUYER",
                "SUPPLIER COMPANY",
                "PRODUCT NAME",
                "COLOR",
                "SIZE",
                "TOTAL PCS",
                "UNIT PRICE",
                "TOTAL PRICE",
                "NOTE",
                "IMAGE"
            ];

            const productRows = [];

            allPurchases.forEach((purchase) => {

                (purchase.items || []).forEach((item) => {

                    productRows.push([
                        purchase.invoice || "-",
                        purchase.date || "-",
                        purchase.buyer_name || "-",
                        purchase.supplierCompany || "-",
                        item.product_name || "-",
                        item.color || "-",
                        item.size || "-",
                        Number(item.total_pcs) || 0,
                        Number(item.unit_price) || 0,
                        Number(item.total_price) || 0,
                        item.note || "-",
                        item.image
                            ? getFullImageUrl(item.image)
                            : "-"
                    ]);
                });
            });

            const productsSheet = XLSX.utils.aoa_to_sheet([
                productHeaders,
                ...productRows
            ]);

            productsSheet["!cols"] = [
                { wch: 24 },
                { wch: 15 },
                { wch: 35 },
                { wch: 35 },
                { wch: 45 },
                { wch: 18 },
                { wch: 15 },
                { wch: 15 },
                { wch: 18 },
                { wch: 20 },
                { wch: 40 },
                { wch: 60 }
            ];

            styleRow(
                productsSheet,
                0,
                productHeaders.length,
                headerStyle
            );

            productsSheet["!autofilter"] = {
                ref: `A1:L${productRows.length + 1}`
            };

            productRows.forEach((item, index) => {
                const row = index + 2;
                ["I", "J"].forEach((column) => {
                    const cell = productsSheet[`${column}${row}`];
                    if (cell) {
                        cell.z = "#,##0.00";
                    }
                });
            });


            const workbook = XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                workbook,
                summarySheet,
                "Summary"
            );

            XLSX.utils.book_append_sheet(
                workbook,
                purchasesSheet,
                "Pending Purchases"
            );

            XLSX.utils.book_append_sheet(
                workbook,
                productsSheet,
                "Product Details"
            );

            XLSX.writeFile(
                workbook,
                `Pending_International_Purchases_${new Date()
                    .toISOString()
                    .slice(0, 10)}.xlsx`
            );

            toast.success("Excel exported successfully.");

        } catch (error) {

            console.error("Excel export failed:", error);
            toast.error("Failed to export purchases.");

        } finally {

            setExportLoading(false);

        }
    };

    return (

        <React.Fragment>
            <div className="page-content">
                <div className="container-fluid">
                    <Breadcrumbs
                        title="International Purchase"
                        breadcrumbItem="PENDING PURCHASES"
                    />

                    {/* SUMMARY CARDS */}

                    <Row>

                        <Col xl={4} md={4}>
                            <Card>
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-2">
                                                Pending Purchase Orders
                                            </p>
                                            <h4 className="mb-0 text-warning">
                                                {totalCount}
                                            </h4>
                                        </div>
                                        <div className="avatar-sm">
                                            <span className="avatar-title bg-warning bg-soft text-warning rounded-circle font-size-24">
                                                <i className="bx bx-time-five" />
                                            </span>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>


                        <Col xl={4} md={4}>
                            <Card>
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-2">
                                                Loaded Purchase Orders
                                            </p>
                                            <h4 className="mb-0 text-primary">
                                                {purchases.length}
                                            </h4>
                                        </div>
                                        <div className="avatar-sm">
                                            <span className="avatar-title bg-primary bg-soft text-primary rounded-circle font-size-24">
                                                <i className="bx bx-list-ul" />
                                            </span>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>


                        <Col xl={4} md={4}>
                            <Card>
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-2">
                                                Active Filters
                                            </p>
                                            <h4 className="mb-0 text-success">
                                                {activeFilterCount}
                                            </h4>
                                        </div>
                                        <div className="avatar-sm">
                                            <span className="avatar-title bg-success bg-soft text-success rounded-circle font-size-24">
                                                <i className="bx bx-filter-alt" />
                                            </span>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                    </Row>

                    {/* FILTER SECTION */}

                    <Row>

                        <Col xl={12}>
                            <Card>
                                <CardBody>
                                    <div className="d-flex justify-content-between align-items-center flex-wrap mb-3">
                                        <CardTitle className="h4 mb-0">
                                            <i className="bx bx-filter-alt me-2" />
                                            Purchase Filters
                                        </CardTitle>
                                        <Button
                                            color="danger"
                                            outline
                                            size="sm"
                                            onClick={clearFilters}
                                            disabled={activeFilterCount === 0}
                                        >
                                            <i className="bx bx-reset me-1" />
                                            Clear All Filters
                                        </Button>
                                    </div>
                                    <Row>


                                        {/* BUYER */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Buyer",
                                                "buyer",
                                                companyOptions,
                                                "Search buyer..."
                                            )}
                                        </Col>

                                        {/* SUPPLIER COUNTRY */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Supplier Country",
                                                "supplierCountry",
                                                countryOptions,
                                                "Search country..."
                                            )}
                                        </Col>

                                        {/* PREPARED BY */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Prepared By",
                                                "prepared_by",
                                                staffOptions,
                                                "Search staff..."
                                            )}
                                        </Col>

                                        {/* ORDERED BY */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Ordered By",
                                                "ordered_by",
                                                staffOptions,
                                                "Search staff..."
                                            )}
                                        </Col>

                                        {/* APPROVED BY 1 */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Approved By 1",
                                                "approved_by_1",
                                                staffOptions,
                                                "Search approver..."
                                            )}
                                        </Col>

                                        {/* APPROVED BY 2 */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Approved By 2",
                                                "approved_by_2",
                                                staffOptions,
                                                "Search approver..."
                                            )}
                                        </Col>

                                        {/* APPROVED BY 3 */}

                                        <Col xl={3} lg={4} md={6}>
                                            {renderSelectFilter(
                                                "Approved By 3",
                                                "approved_by_3",
                                                staffOptions,
                                                "Search approver..."
                                            )}
                                        </Col>


                                        {/* FIXED STATUS */}

                                        <Col xl={3} lg={4} md={6}>
                                            <FormGroup>
                                                <Label className="fw-semibold">
                                                    Purchase Status
                                                </Label>
                                                <Input
                                                    type="text"
                                                    value="Pending"
                                                    readOnly
                                                    style={{
                                                        backgroundColor: "#fff3cd",
                                                        color: "#856404",
                                                        fontWeight: "600"
                                                    }}
                                                />
                                            </FormGroup>
                                        </Col>

                                        {/* FROM DATE */}

                                        <Col xl={3} lg={4} md={6}>
                                            <FormGroup>
                                                <Label className="fw-semibold">
                                                    From Date
                                                </Label>
                                                <Input
                                                    type="date"
                                                    value={filters.start_date}
                                                    max={
                                                        filters.end_date ||
                                                        undefined
                                                    }
                                                    onChange={(e) =>
                                                        handleFilterChange(
                                                            "start_date",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </FormGroup>
                                        </Col>

                                        {/* TO DATE */}

                                        <Col xl={3} lg={4} md={6}>
                                            <FormGroup>
                                                <Label className="fw-semibold">
                                                    To Date
                                                </Label>
                                                <Input
                                                    type="date"
                                                    value={filters.end_date}
                                                    min={
                                                        filters.start_date ||
                                                        undefined
                                                    }
                                                    onChange={(e) =>
                                                        handleFilterChange(
                                                            "end_date",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </FormGroup>
                                        </Col>

                                        {/* REFRESH BUTTON */}
                                        <Col
                                            xl={3}
                                            lg={4}
                                            md={6}
                                            className="d-flex align-items-end"
                                        >
                                            <FormGroup className="w-100">
                                                <Button
                                                    color="primary"
                                                    className="w-100"
                                                    disabled={
                                                        loading ||
                                                        invalidDateRange ||
                                                        !token
                                                    }
                                                    onClick={() =>
                                                        setRefreshKey(
                                                            (previous) => previous + 1
                                                        )
                                                    }
                                                >
                                                    <i className="bx bx-refresh me-1" />
                                                    Refresh
                                                </Button>
                                            </FormGroup>
                                        </Col>
                                    </Row>
                                    {invalidDateRange && (
                                        <Alert color="danger" className="mb-0">
                                            From Date cannot be greater than To Date.
                                        </Alert>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>


                    {/* ============================= */}
                    {/* PURCHASE TABLE */}
                    {/* ============================= */}

                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody>
                                    <div className="d-flex justify-content-between align-items-center flex-wrap mb-3">
                                        <div>
                                            <CardTitle className="h4 mb-1">
                                                PENDING INTERNATIONAL PURCHASES
                                            </CardTitle>
                                            <small className="text-muted">
                                                Showing {purchases.length} of {totalCount} records
                                            </small>
                                        </div>
                                        <Badge
                                            color="warning"
                                            pill
                                            className="font-size-12 px-3 py-2"
                                        >
                                            Pending
                                        </Badge>
                                    </div>

                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner color="primary" />
                                            <p className="text-muted mt-3 mb-0">
                                                Loading international purchases...
                                            </p>
                                        </div>
                                    ) : (

                                        <React.Fragment>
                                            {error && (
                                                <Alert color="danger">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <span>{error}</span>

                                                        {!invalidDateRange && token && (
                                                            <Button
                                                                color="danger"
                                                                size="sm"
                                                                outline
                                                                onClick={() =>
                                                                    setRefreshKey(
                                                                        (previous) => previous + 1
                                                                    )
                                                                }
                                                            >
                                                                Retry
                                                            </Button>
                                                        )}
                                                    </div>
                                                </Alert>
                                            )}

                                            <div className="table-responsive">
                                                <Table
                                                    hover
                                                    bordered
                                                    className="table align-middle mb-0"
                                                    style={{
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >

                                                    <thead className="table-light">
                                                        <tr>
                                                            <th>#</th>
                                                            <th>INVOICE NO</th>
                                                            <th>DATE</th>
                                                            <th>BUYER</th>
                                                            <th>SUPPLIER COMPANY</th>
                                                            <th>SUPPLIER COUNTRY</th>
                                                            <th>PREPARED BY</th>
                                                            <th>ORDERED BY</th>
                                                            <th>APPROVED BY 1</th>
                                                            <th>APPROVED BY 2</th>
                                                            <th>APPROVED BY 3</th>
                                                            <th>STATUS</th>
                                                            <th className="text-end">
                                                                TOTAL PCS
                                                            </th>
                                                            <th className="text-end">
                                                                GRAND TOTAL
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {purchases.length === 0 ? (
                                                            <tr>
                                                                <td
                                                                    colSpan={14}
                                                                    className="text-center py-5 text-muted"
                                                                >
                                                                    <i
                                                                        className="bx bx-package d-block mb-2"
                                                                        style={{
                                                                            fontSize: "40px"
                                                                        }}
                                                                    />
                                                                    {error
                                                                        ? "Unable to display purchase records."
                                                                        : "No pending international purchases found."
                                                                    }
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            purchases.map((purchase, index) => (
                                                                <tr key={purchase.id}>
                                                                    <td>
                                                                        {index + 1}
                                                                    </td>
                                                                    <td className="fw-semibold">
                                                                        <Button
                                                                            color="link"
                                                                            className="p-0 fw-semibold text-primary"
                                                                            onClick={() =>
                                                                                navigate(
                                                                                    `/international-purchase/edit/${purchase.id}`,
                                                                                    {
                                                                                        state: {
                                                                                            from: "pending",
                                                                                            returnTo: window.location.pathname
                                                                                        }
                                                                                    }
                                                                                )
                                                                            }
                                                                        >
                                                                            {purchase.invoice || "-"}
                                                                            <i className="bx bx-edit ms-2" />
                                                                        </Button>
                                                                    </td>
                                                                    <td>
                                                                        {formatDate(purchase.date)}
                                                                    </td>
                                                                    <td>
                                                                        {purchase.buyer_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        <div className="fw-semibold">
                                                                            {purchase.supplierCompany || "-"}
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            {purchase.supplierName || ""}
                                                                        </small>
                                                                    </td>
                                                                    <td>
                                                                        {purchase.supplier_country_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        {purchase.prepared_by_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        {purchase.ordered_by_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        {purchase.approved_by_1_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        {purchase.approved_by_2_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        {purchase.approved_by_3_name || "-"}
                                                                    </td>
                                                                    <td>
                                                                        <Badge color="warning" pill>
                                                                            Pending
                                                                        </Badge>
                                                                    </td>
                                                                    <td className="text-end fw-semibold">
                                                                        {purchase.total_quantity || 0}
                                                                    </td>
                                                                    <td className="text-end text-success fw-bold">
                                                                        {formatAmount(purchase.grand_total)}
                                                                    </td>

                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </Table>
                                            </div>

                                            {/* ===================== */}
                                            {/* LOAD MORE SECTION */}
                                            {/* ===================== */}

                                            <div
                                                ref={loadMoreRef}
                                                className="text-center py-4"
                                            >
                                                {loadingMore && (
                                                    <div className="d-flex justify-content-center align-items-center">
                                                        <Spinner
                                                            color="primary"
                                                            size="sm"
                                                            className="me-2"
                                                        />
                                                        <span className="text-muted">
                                                            Loading more purchases...
                                                        </span>
                                                    </div>
                                                )}

                                                {!loadingMore && nextPage && !error && (
                                                    <Button
                                                        color="primary"
                                                        outline
                                                        size="sm"
                                                        onClick={loadMorePurchases}
                                                    >
                                                        Load More
                                                    </Button>
                                                )}

                                                {!nextPage && !error && purchases.length > 0 && (
                                                    <div className="text-muted">
                                                        <i className="bx bx-check-circle text-success me-1" />
                                                        All pending purchases loaded.
                                                    </div>
                                                )}
                                            </div>
                                        </React.Fragment>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </div>
            </div>



            {/* FLOATING EXCEL EXPORT BUTTON */}

            <Button
                color="success"
                onClick={exportToExcel}
                disabled={
                    exportLoading ||
                    loading ||
                    invalidDateRange ||
                    !token
                }

                style={{
                    position: "fixed",
                    right: "25px",
                    bottom: "25px",
                    zIndex: 1000,
                    borderRadius: "50px",
                    padding: "12px 22px",
                    fontWeight: "600",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
                }}
            >

                {exportLoading ? (
                    <React.Fragment>
                        <Spinner size="sm" className="me-2" />
                        Exporting...
                    </React.Fragment>
                ) : (
                    <React.Fragment>
                        <i className="bx bx-download me-2" />
                        Excel
                    </React.Fragment>
                )}
            </Button>
        </React.Fragment>

    );

};

export default PendingInternationalPurchase;
