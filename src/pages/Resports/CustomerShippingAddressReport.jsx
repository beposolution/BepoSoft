
import React, {
    useEffect,
    useState,
    useRef,
    useCallback
} from "react";
import axios from "axios";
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
    Badge,
    Spinner,
    Alert
} from "reactstrap";

import Breadcrumbs from "../../components/Common/Breadcrumb";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const BASE = import.meta.env.VITE_APP_KEY;

const INITIAL_FILTERS = {
    state: "",
    manager: "",
    customer_type: "",
    family: ""
};

const CustomerShippingAddressReport = () => {

    // ==========================================
    // STATE MANAGEMENT
    // ==========================================

    const [customers, setCustomers] = useState([]);

    const [states, setStates] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [customerTypes, setCustomerTypes] = useState([]);
    const [families, setFamilies] = useState([]);

    const [filters, setFilters] = useState({
        ...INITIAL_FILTERS
    });

    const [searchTerm, setSearchTerm] = useState("");

    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadingFilters, setLoadingFilters] = useState(true);
    const [exporting, setExporting] = useState(false);

    const [error, setError] = useState(null);
    const [filterError, setFilterError] = useState(null);
    const [loadMoreError, setLoadMoreError] = useState(null);

    const [totalCount, setTotalCount] = useState(0);
    const [nextPage, setNextPage] = useState(null);

    const [expandedCustomers, setExpandedCustomers] =
        useState(new Set());

    const [exportProgress, setExportProgress] = useState(0);

    const token = localStorage.getItem("token");

    const debounceRef = useRef(null);
    const controllerRef = useRef(null);
    const loadMoreRef = useRef(null);

    const requestIdRef = useRef(0);
    const fetchingRef = useRef(false);
    const exportingRef = useRef(false);

    const exportControllerRef = useRef(null);

    useEffect(() => {
        document.title =
            "Customer Shipping Address Report | Beposoft";
    }, []);

    // ==========================================
    // AUTHORIZATION HEADERS
    // ==========================================

    const getHeaders = useCallback(() => ({
        Authorization: `Bearer ${token}`
    }), [token]);

    // ==========================================
    // RESPONSE DATA HELPERS
    // ==========================================

    const extractList = (data) => {

        if (Array.isArray(data)) {
            return data;
        }

        if (Array.isArray(data?.data)) {
            return data.data;
        }

        if (Array.isArray(data?.results)) {
            return data.results;
        }

        if (Array.isArray(data?.results?.data)) {
            return data.results.data;
        }

        if (Array.isArray(data?.results?.results)) {
            return data.results.results;
        }

        return [];
    };

    const getNextUrl = (data) => {
        return data?.next ?? data?.results?.next ?? null;
    };

    const resolveUrl = (url, currentUrl) => {
        if (!url) return null;

        const resolved = new URL(
            url,
            currentUrl || window.location.href
        );

        const apiOrigin = new URL(
            BASE,
            window.location.href
        ).origin;

        if (resolved.origin !== apiOrigin) {
            throw new Error("Invalid pagination URL.");
        }

        return resolved.href;
    };

    const displayValue = (value) => {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return "-";
        }

        return value;
    };

    const excelValue = (value) => {
        return value === null || value === undefined
            ? ""
            : String(value);
    };

    const getShippingAddresses = (customer) => {
        return Array.isArray(customer?.shipping_addresses)
            ? customer.shipping_addresses
            : [];
    };

    // ==========================================
    // FETCH ALL STAFF FOR MANAGER FILTER
    // ==========================================

    const fetchStaffs = useCallback(async (signal) => {

        const allStaffs = [];
        const seenIds = new Set();
        const visitedUrls = new Set();

        let nextUrl = `${BASE}get/staffs/?page=1`;

        while (nextUrl) {

            const currentUrl = resolveUrl(nextUrl);

            if (visitedUrls.has(currentUrl)) {
                throw new Error("Repeated staff pagination URL.");
            }

            visitedUrls.add(currentUrl);

            const response = await axios.get(currentUrl, {
                headers: getHeaders(),
                signal
            });

            const staffData = extractList(response.data);

            staffData.forEach((staff) => {

                if (!seenIds.has(staff.id)) {
                    seenIds.add(staff.id);
                    allStaffs.push(staff);
                }
            });

            nextUrl = resolveUrl(
                getNextUrl(response.data),
                currentUrl
            );
        }

        return allStaffs.sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
        );

    }, [getHeaders]);

    // ==========================================
    // FETCH STATES
    // ==========================================

    const fetchStates = useCallback(async (signal) => {

        const response = await axios.get(
            `${BASE}states/`,
            {
                headers: getHeaders(),
                signal
            }
        );

        return extractList(response.data).sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
        );

    }, [getHeaders]);

    // ==========================================
    // FETCH FAMILIES
    // ==========================================

    const fetchFamilies = useCallback(async (signal) => {

        const response = await axios.get(
            `${BASE}familys/`,
            {
                headers: getHeaders(),
                signal
            }
        );

        return extractList(response.data).sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
        );

    }, [getHeaders]);

    // ==========================================
    // FETCH CUSTOMER TYPES
    // ==========================================

    const fetchCustomerTypes = useCallback(async (signal) => {

        const response = await axios.get(
            `${BASE}customer-types/`,
            {
                headers: getHeaders(),
                signal
            }
        );

        return extractList(response.data).sort((a, b) =>
            (a.type_name || "").localeCompare(
                b.type_name || ""
            )
        );

    }, [getHeaders]);

    // ==========================================
    // LOAD ALL FILTER OPTIONS
    // ==========================================

    useEffect(() => {

        if (!token) {
            setLoadingFilters(false);
            return;
        }

        const controller = new AbortController();

        const loadFilters = async () => {

            try {

                setLoadingFilters(true);
                setFilterError(null);

                const results = await Promise.allSettled([
                    fetchStates(controller.signal),
                    fetchStaffs(controller.signal),
                    fetchCustomerTypes(controller.signal),
                    fetchFamilies(controller.signal)
                ]);

                if (controller.signal.aborted) return;

                const setters = [
                    setStates,
                    setStaffList,
                    setCustomerTypes,
                    setFamilies
                ];

                const names = [
                    "States",
                    "Managers",
                    "Customer Types",
                    "Families"
                ];

                const failedFilters = [];

                results.forEach((result, index) => {

                    if (result.status === "fulfilled") {
                        setters[index](result.value);
                    } else {
                        failedFilters.push(names[index]);
                    }
                });

                if (failedFilters.length > 0) {

                    setFilterError(
                        `Failed to load: ${failedFilters.join(", ")}`
                    );
                }

            } catch (err) {

                if (controller.signal.aborted) return;

                console.error("Filter loading error:", err);

                setFilterError("Failed to load filter options.");

            } finally {

                if (!controller.signal.aborted) {
                    setLoadingFilters(false);
                }
            }
        };

        loadFilters();

        return () => controller.abort();

    }, [
        token,
        fetchStates,
        fetchStaffs,
        fetchCustomerTypes,
        fetchFamilies
    ]);

    // ==========================================
    // BUILD CUSTOMER API URL
    // ==========================================

    const buildCustomersUrl = useCallback(() => {

        const params = new URLSearchParams();

        if (searchTerm.trim()) {
            params.append("search", searchTerm.trim());
        }

        if (filters.state) {
            params.append("state", filters.state);
        }

        if (filters.manager) {
            params.append("manager", filters.manager);
        }

        if (filters.customer_type) {
            params.append(
                "customer_type",
                filters.customer_type
            );
        }

        if (filters.family) {
            params.append("family", filters.family);
        }

        params.append("page", "1");

        return `${BASE}customers/shipping/addresses/?${params.toString()}`;

    }, [searchTerm, filters]);

    // ==========================================
    // FETCH CUSTOMERS WITH PAGINATION
    // ==========================================

    const fetchCustomers = useCallback(async (
        url,
        append = false,
        requestId,
        signal
    ) => {

        if (append && fetchingRef.current) return;

        fetchingRef.current = true;

        try {

            if (append) {
                setLoadingMore(true);
                setLoadMoreError(null);
            } else {
                setLoading(true);
                setError(null);
            }

            const currentUrl = resolveUrl(url);

            const response = await axios.get(currentUrl, {
                headers: getHeaders(),
                signal
            });

            if (
                signal?.aborted ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            const results = extractList(response.data);

            const next = resolveUrl(
                getNextUrl(response.data),
                currentUrl
            );

            setNextPage(next);

            setTotalCount(
                response.data?.count ??
                response.data?.results?.count ??
                results.length
            );

            setCustomers((previousCustomers) => {

                const combined = append
                    ? [...previousCustomers, ...results]
                    : results;

                return Array.from(
                    new Map(
                        combined.map((customer) => [
                            customer.id,
                            customer
                        ])
                    ).values()
                );
            });

        } catch (err) {

            if (
                axios.isCancel(err) ||
                signal?.aborted ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            console.error("Customer fetching error:", err);

            const message =
                err.response?.data?.message ||
                err.message ||
                "Failed to fetch customer data.";

            if (append) {

                setLoadMoreError(message);

            } else {

                setError(message);
                setCustomers([]);
                setTotalCount(0);
                setNextPage(null);
            }

        } finally {

            if (requestId === requestIdRef.current) {

                fetchingRef.current = false;
                setLoading(false);
                setLoadingMore(false);
            }
        }

    }, [getHeaders]);

    // ==========================================
    // DEBOUNCED SEARCH AND FILTERS
    // ==========================================

    useEffect(() => {

        if (!token) {
            setError("Authentication token not found.");
            setLoading(false);
            return;
        }

        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        if (controllerRef.current) {
            controllerRef.current.abort();
        }

        const controller = new AbortController();

        controllerRef.current = controller;

        const requestId = ++requestIdRef.current;

        fetchingRef.current = false;

        setCustomers([]);
        setNextPage(null);
        setTotalCount(0);
        setLoading(true);
        setLoadingMore(false);
        setError(null);
        setLoadMoreError(null);
        setExpandedCustomers(new Set());

        debounceRef.current = setTimeout(() => {

            fetchCustomers(
                buildCustomersUrl(),
                false,
                requestId,
                controller.signal
            );

        }, 400);

        return () => {

            clearTimeout(debounceRef.current);
            controller.abort();

        };

    }, [
        token,
        buildCustomersUrl,
        fetchCustomers
    ]);

    // ==========================================
    // LOAD MORE CUSTOMERS
    // ==========================================

    const loadMoreCustomers = useCallback(() => {

        if (
            !nextPage ||
            loading ||
            loadingMore ||
            fetchingRef.current ||
            loadMoreError
        ) {
            return;
        }

        fetchCustomers(
            nextPage,
            true,
            requestIdRef.current,
            controllerRef.current?.signal
        );

    }, [
        nextPage,
        loading,
        loadingMore,
        loadMoreError,
        fetchCustomers
    ]);

    // ==========================================
    // INFINITE SCROLL OBSERVER
    // ==========================================

    useEffect(() => {

        const element = loadMoreRef.current;

        if (!element || !nextPage || loadMoreError) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {

                if (entries[0]?.isIntersecting) {
                    loadMoreCustomers();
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
        loadMoreError,
        loadMoreCustomers
    ]);

    // ==========================================
    // FILTER CHANGE
    // ==========================================

    const handleFilterChange = (event) => {

        const { name, value } = event.target;

        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // ==========================================
    // CLEAR FILTERS
    // ==========================================

    const clearFilters = () => {

        setSearchTerm("");

        setFilters({
            ...INITIAL_FILTERS
        });
    };

    // ==========================================
    // EXPAND SHIPPING ADDRESSES
    // ==========================================

    const toggleShippingAddresses = (customerId) => {

        setExpandedCustomers((previous) => {

            const updated = new Set(previous);

            if (updated.has(customerId)) {
                updated.delete(customerId);
            } else {
                updated.add(customerId);
            }

            return updated;
        });
    };

    const expandAll = () => {

        setExpandedCustomers(
            new Set(
                customers
                    .filter(
                        customer =>
                            getShippingAddresses(customer).length > 0
                    )
                    .map(customer => customer.id)
            )
        );
    };

    const collapseAll = () => {
        setExpandedCustomers(new Set());
    };

    // ==========================================
    // CANCEL EXPORT ON UNMOUNT
    // ==========================================

    useEffect(() => {

        return () => {
            exportControllerRef.current?.abort();
        };

    }, []);

    // ==========================================
    // EXCEL EXPORT
    // ==========================================

    const exportToExcel = async () => {

        if (exportingRef.current) return;

        exportingRef.current = true;

        const controller = new AbortController();

        exportControllerRef.current = controller;

        try {

            setExporting(true);
            setExportProgress(0);

            const allCustomers = [];
            const seenIds = new Set();
            const visitedUrls = new Set();

            const selectedFilters = { ...filters };
            const selectedSearch = searchTerm;

            let nextUrl = buildCustomersUrl();

            // ==================================
            // FETCH ALL FILTERED CUSTOMER PAGES
            // ==================================

            while (nextUrl) {

                const currentUrl = resolveUrl(nextUrl);

                if (visitedUrls.has(currentUrl)) {
                    throw new Error(
                        "Repeated pagination URL during export."
                    );
                }

                visitedUrls.add(currentUrl);

                const response = await axios.get(currentUrl, {
                    headers: getHeaders(),
                    signal: controller.signal
                });

                const results = extractList(response.data);

                results.forEach((customer) => {

                    if (!seenIds.has(customer.id)) {

                        seenIds.add(customer.id);
                        allCustomers.push(customer);
                    }
                });

                setExportProgress(allCustomers.length);

                nextUrl = resolveUrl(
                    getNextUrl(response.data),
                    currentUrl
                );
            }

            if (allCustomers.length === 0) {

                toast.warning("No customer data available to export.");

                return;
            }

            // ==================================
            // CALCULATE SUMMARY
            // ==================================

            const totalCustomers = allCustomers.length;

            const totalShippingAddresses =
                allCustomers.reduce(
                    (sum, customer) =>
                        sum + getShippingAddresses(customer).length,
                    0
                );

            const customersWithShipping =
                allCustomers.filter(
                    customer =>
                        getShippingAddresses(customer).length > 0
                ).length;

            const customersWithoutShipping =
                totalCustomers - customersWithShipping;

            const gstRegisteredCustomers =
                allCustomers.filter(
                    customer =>
                        String(customer.gst || "").trim() !== ""
                ).length;

            const stateCounts = {};
            const familyCounts = {};
            const customerTypeCounts = {};
            const managerCounts = {};

            const incrementCount = (object, name) => {

                const key = name || "Not Assigned";

                object[key] = (object[key] || 0) + 1;
            };

            allCustomers.forEach((customer) => {

                incrementCount(
                    stateCounts,
                    customer.state_name
                );

                incrementCount(
                    familyCounts,
                    customer.family_name
                );

                incrementCount(
                    customerTypeCounts,
                    customer.customer_type_name
                );

                incrementCount(
                    managerCounts,
                    customer.manager_name
                );
            });

            // ==================================
            // EXCEL STYLES
            // ==================================

            const headerStyle = {
                fill: {
                    patternType: "solid",
                    fgColor: { rgb: "17365D" }
                },
                font: {
                    bold: true,
                    color: { rgb: "FFFFFF" },
                    sz: 11
                },
                alignment: {
                    horizontal: "center",
                    vertical: "center",
                    wrapText: true
                },
                border: {
                    bottom: {
                        style: "thin",
                        color: { rgb: "B4C6E7" }
                    }
                }
            };

            const titleStyle = {
                fill: {
                    patternType: "solid",
                    fgColor: { rgb: "17365D" }
                },
                font: {
                    bold: true,
                    color: { rgb: "FFFFFF" },
                    sz: 16
                },
                alignment: {
                    horizontal: "center",
                    vertical: "center"
                }
            };

            const totalStyle = {
                fill: {
                    patternType: "solid",
                    fgColor: { rgb: "198754" }
                },
                font: {
                    bold: true,
                    color: { rgb: "FFFFFF" },
                    sz: 11
                },
                alignment: {
                    vertical: "center"
                }
            };

            const metadataStyle = {
                fill: {
                    patternType: "solid",
                    fgColor: { rgb: "DCEBFF" }
                },
                font: {
                    color: { rgb: "17365D" },
                    bold: true
                },
                alignment: {
                    vertical: "center",
                    wrapText: true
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

                    sheet[address].s =
                        JSON.parse(JSON.stringify(style));
                }
            };

            const applyTableStyle = (
                sheet,
                data,
                columnCount
            ) => {

                styleRow(
                    sheet,
                    0,
                    columnCount,
                    headerStyle
                );

                sheet["!rows"] = [
                    { hpt: 32 }
                ];

                for (
                    let rowIndex = 1;
                    rowIndex < data.length;
                    rowIndex++
                ) {

                    const background =
                        rowIndex % 2 === 0
                            ? "F2F6FC"
                            : "FFFFFF";

                    styleRow(
                        sheet,
                        rowIndex,
                        columnCount,
                        {
                            fill: {
                                patternType: "solid",
                                fgColor: {
                                    rgb: background
                                }
                            },
                            font: {
                                color: { rgb: "203040" },
                                sz: 10
                            },
                            alignment: {
                                vertical: "center",
                                wrapText: true
                            },
                            border: {
                                bottom: {
                                    style: "thin",
                                    color: { rgb: "E2E8F0" }
                                }
                            }
                        }
                    );

                    sheet["!rows"][rowIndex] = {
                        hpt: 38
                    };
                }

                sheet["!autofilter"] = {
                    ref: XLSX.utils.encode_range({
                        s: { r: 0, c: 0 },
                        e: {
                            r: data.length - 1,
                            c: columnCount - 1
                        }
                    })
                };
            };

            // ==================================
            // SHEET 1 - CUSTOMER SUMMARY
            // ==================================

            const getFilterName = (
                list,
                id,
                field = "name"
            ) => {

                if (!id) return "All";

                return list.find(
                    item => String(item.id) === String(id)
                )?.[field] || String(id);
            };

            const summaryData = [
                ["BEPOSOFT - CUSTOMER SHIPPING ADDRESS REPORT", ""],
                [
                    `Generated: ${new Date().toLocaleString("en-IN")}`,
                    ""
                ],
                [],
                [
                    "State",
                    getFilterName(states, selectedFilters.state)
                ],
                [
                    "Manager",
                    getFilterName(staffList, selectedFilters.manager)
                ],
                [
                    "Customer Type",
                    getFilterName(
                        customerTypes,
                        selectedFilters.customer_type,
                        "type_name"
                    )
                ],
                [
                    "Family",
                    getFilterName(families, selectedFilters.family)
                ],
                ["Search", selectedSearch || "All"],
                [],
                ["TOTAL CUSTOMERS", totalCustomers],
                ["TOTAL SHIPPING ADDRESSES", totalShippingAddresses],
                ["CUSTOMERS WITH SHIPPING ADDRESS", customersWithShipping],
                ["CUSTOMERS WITHOUT SHIPPING ADDRESS", customersWithoutShipping],
                ["CUSTOMERS WITH GST NUMBER", gstRegisteredCustomers],
                []
            ];

            const sectionRows = [];

            const addSummarySection = (title, counts) => {

                sectionRows.push(summaryData.length);

                summaryData.push([title, "COUNT"]);

                Object.entries(counts)
                    .sort((a, b) => b[1] - a[1])
                    .forEach(([name, count]) => {

                        summaryData.push([name, count]);
                    });

                summaryData.push([]);
            };

            addSummarySection("STATE WISE SUMMARY", stateCounts);

            addSummarySection("FAMILY WISE SUMMARY", familyCounts);

            addSummarySection(
                "CUSTOMER TYPE WISE SUMMARY",
                customerTypeCounts
            );

            addSummarySection(
                "MANAGER WISE SUMMARY",
                managerCounts
            );

            const summarySheet =
                XLSX.utils.aoa_to_sheet(summaryData);

            summarySheet["!merges"] = [
                {
                    s: { r: 0, c: 0 },
                    e: { r: 0, c: 1 }
                },
                {
                    s: { r: 1, c: 0 },
                    e: { r: 1, c: 1 }
                }
            ];

            summarySheet["!cols"] = [
                { wch: 52 },
                { wch: 42 }
            ];

            summarySheet["!rows"] = summaryData.map(
                (_, index) => ({
                    hpt: index === 0 ? 40 : 25
                })
            );

            styleRow(summarySheet, 0, 2, titleStyle);

            styleRow(summarySheet, 1, 2, metadataStyle);

            for (let row = 3; row <= 7; row++) {

                styleRow(
                    summarySheet,
                    row,
                    2,
                    metadataStyle
                );
            }

            for (let row = 9; row <= 13; row++) {

                styleRow(
                    summarySheet,
                    row,
                    2,
                    totalStyle
                );
            }

            sectionRows.forEach((row) => {

                styleRow(
                    summarySheet,
                    row,
                    2,
                    headerStyle
                );
            });

            // ==================================
            // SHEET 2 - CUSTOMER DETAILS
            // ==================================

            const customerHeaders = [
                "SL NO",
                "CUSTOMER ID",
                "CUSTOMER NAME",
                "GST NUMBER",
                "GST CONFIRMATION",
                "PHONE",
                "ALTERNATE PHONE",
                "EMAIL",
                "ADDRESS",
                "PIN CODE",
                "CITY",
                "STATE",
                "MANAGER",
                "FAMILY",
                "CUSTOMER TYPE",
                "CUSTOMER STATUS",
                "CREATED DATE",
                "SHIPPING ADDRESS COUNT",
                "COMMENT"
            ];

            const customerData = [
                customerHeaders,
                ...allCustomers.map((customer, index) => [
                    index + 1,
                    customer.id,
                    excelValue(customer.name),
                    excelValue(customer.gst),
                    excelValue(customer.gst_confirm),
                    excelValue(customer.phone),
                    excelValue(customer.alt_phone),
                    excelValue(customer.email),
                    excelValue(customer.address),
                    excelValue(customer.zip_code),
                    excelValue(customer.city),
                    excelValue(customer.state_name),
                    excelValue(customer.manager_name),
                    excelValue(customer.family_name),
                    excelValue(customer.customer_type_name),
                    excelValue(customer.customer_status),
                    excelValue(customer.created_at),
                    getShippingAddresses(customer).length,
                    excelValue(customer.comment)
                ])
            ];

            const customersSheet =
                XLSX.utils.aoa_to_sheet(customerData);

            customersSheet["!cols"] = [
                { wch: 10 },
                { wch: 15 },
                { wch: 35 },
                { wch: 23 },
                { wch: 22 },
                { wch: 18 },
                { wch: 20 },
                { wch: 35 },
                { wch: 65 },
                { wch: 15 },
                { wch: 22 },
                { wch: 25 },
                { wch: 30 },
                { wch: 25 },
                { wch: 25 },
                { wch: 20 },
                { wch: 18 },
                { wch: 24 },
                { wch: 50 }
            ];

            applyTableStyle(
                customersSheet,
                customerData,
                customerHeaders.length
            );

            // Highlight shipping address count

            allCustomers.forEach((customer, index) => {

                const cellAddress = XLSX.utils.encode_cell({
                    r: index + 1,
                    c: 17
                });

                const count =
                    getShippingAddresses(customer).length;

                customersSheet[cellAddress].s = {
                    fill: {
                        patternType: "solid",
                        fgColor: {
                            rgb: count > 0
                                ? "D9EAD3"
                                : "FFC7CE"
                        }
                    },
                    font: {
                        bold: true,
                        color: {
                            rgb: count > 0
                                ? "198754"
                                : "B91C1C"
                        }
                    },
                    alignment: {
                        horizontal: "center",
                        vertical: "center"
                    }
                };
            });

            // ==================================
            // SHEET 3 - SHIPPING ADDRESSES
            // ==================================

            const shippingHeaders = [
                "SL NO",
                "CUSTOMER ID",
                "CUSTOMER NAME",
                "CUSTOMER PHONE",
                "MANAGER",
                "FAMILY",
                "CUSTOMER TYPE",
                "SHIPPING ADDRESS ID",
                "SHIPPING NAME",
                "SHIPPING PHONE",
                "ALTERNATE PHONE",
                "EMAIL",
                "SHIPPING ADDRESS",
                "PIN CODE",
                "CITY",
                "STATE",
                "COUNTRY",
                "CREATED BY"
            ];

            const shippingData = [
                shippingHeaders
            ];

            let shippingIndex = 1;

            allCustomers.forEach((customer) => {

                getShippingAddresses(customer).forEach(
                    (shipping) => {

                        shippingData.push([
                            shippingIndex++,
                            customer.id,
                            excelValue(customer.name),
                            excelValue(customer.phone),
                            excelValue(customer.manager_name),
                            excelValue(customer.family_name),
                            excelValue(customer.customer_type_name),
                            shipping.id,
                            excelValue(shipping.name),
                            excelValue(shipping.phone),
                            excelValue(shipping.alt_phone),
                            excelValue(shipping.email),
                            excelValue(shipping.address),
                            excelValue(shipping.zipcode),
                            excelValue(shipping.city),
                            excelValue(shipping.state_name),
                            excelValue(shipping.country),
                            excelValue(shipping.created_user_name)
                        ]);
                    }
                );
            });

            const shippingSheet =
                XLSX.utils.aoa_to_sheet(shippingData);

            shippingSheet["!cols"] = [
                { wch: 10 },
                { wch: 15 },
                { wch: 35 },
                { wch: 18 },
                { wch: 28 },
                { wch: 25 },
                { wch: 25 },
                { wch: 23 },
                { wch: 35 },
                { wch: 18 },
                { wch: 20 },
                { wch: 35 },
                { wch: 65 },
                { wch: 15 },
                { wch: 22 },
                { wch: 25 },
                { wch: 20 },
                { wch: 30 }
            ];

            applyTableStyle(
                shippingSheet,
                shippingData,
                shippingHeaders.length
            );

            // ==================================
            // CREATE EXCEL WORKBOOK
            // ==================================

            const workbook = XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                workbook,
                summarySheet,
                "Customer Summary"
            );

            XLSX.utils.book_append_sheet(
                workbook,
                customersSheet,
                "Customers"
            );

            XLSX.utils.book_append_sheet(
                workbook,
                shippingSheet,
                "Shipping Addresses"
            );

            const today = new Date();

            const fileDate = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, "0"),
                String(today.getDate()).padStart(2, "0")
            ].join("-");

            XLSX.writeFile(
                workbook,
                `Beposoft_Customer_Shipping_Report_${fileDate}.xlsx`,
                {
                    bookType: "xlsx",
                    compression: true
                }
            );

            toast.success("Customer report exported successfully.");

        } catch (err) {

            if (axios.isCancel(err)) return;

            console.error("Excel export error:", err);

            toast.error(
                err.response?.data?.message ||
                err.message ||
                "Failed to export customer report."
            );

        } finally {

            exportingRef.current = false;

            if (!controller.signal.aborted) {

                setExporting(false);
                setExportProgress(0);
            }
        }
    };

    // ==========================================
    // LOADED CUSTOMER SUMMARY
    // ==========================================

    const loadedShippingCount = customers.reduce(
        (sum, customer) =>
            sum + getShippingAddresses(customer).length,
        0
    );

    const loadedWithShipping = customers.filter(
        customer =>
            getShippingAddresses(customer).length > 0
    ).length;

    const loadedWithoutShipping =
        customers.length - loadedWithShipping;

    // ==========================================
    // PAGE UI
    // ==========================================

    return (

        <React.Fragment>

            <div
                className="page-content"
                style={{ paddingBottom: "100px" }}
            >

                <div className="container-fluid">

                    <Breadcrumbs
                        title="Reports"
                        breadcrumbItem="CUSTOMER SHIPPING ADDRESS REPORT"
                    />

                    {/* ============================= */}
                    {/* SEARCH AND FILTERS */}
                    {/* ============================= */}

                    <Row className="align-items-end mb-3">

                        <Col xl={3} lg={4} md={6}>

                            <FormGroup>

                                <Label>
                                    Search Customer
                                </Label>

                                <Input
                                    type="text"
                                    placeholder="Name, phone or email"
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                />

                            </FormGroup>

                        </Col>

                        <Col xl={2} lg={4} md={6}>

                            <FormGroup>

                                <Label>
                                    Filter by State
                                </Label>

                                <Input
                                    type="select"
                                    name="state"
                                    value={filters.state}
                                    onChange={handleFilterChange}
                                    disabled={loadingFilters}
                                >

                                    <option value="">
                                        All States
                                    </option>

                                    {states.map((state) => (

                                        <option
                                            key={state.id}
                                            value={state.id}
                                        >
                                            {state.name}
                                        </option>

                                    ))}

                                </Input>

                            </FormGroup>

                        </Col>

                        <Col xl={2} lg={4} md={6}>

                            <FormGroup>

                                <Label>
                                    Filter by Manager
                                </Label>

                                <Input
                                    type="select"
                                    name="manager"
                                    value={filters.manager}
                                    onChange={handleFilterChange}
                                    disabled={loadingFilters}
                                >

                                    <option value="">
                                        All Managers
                                    </option>

                                    {staffList.map((staff) => (

                                        <option
                                            key={staff.id}
                                            value={staff.id}
                                        >
                                            {staff.name}
                                        </option>

                                    ))}

                                </Input>

                            </FormGroup>

                        </Col>

                        <Col xl={2} lg={4} md={6}>

                            <FormGroup>

                                <Label>
                                    Customer Type
                                </Label>

                                <Input
                                    type="select"
                                    name="customer_type"
                                    value={filters.customer_type}
                                    onChange={handleFilterChange}
                                    disabled={loadingFilters}
                                >

                                    <option value="">
                                        All Customer Types
                                    </option>

                                    {customerTypes.map((type) => (

                                        <option
                                            key={type.id}
                                            value={type.id}
                                        >
                                            {type.type_name}
                                        </option>

                                    ))}

                                </Input>

                            </FormGroup>

                        </Col>

                        <Col xl={2} lg={4} md={6}>

                            <FormGroup>

                                <Label>
                                    Filter by Family
                                </Label>

                                <Input
                                    type="select"
                                    name="family"
                                    value={filters.family}
                                    onChange={handleFilterChange}
                                    disabled={loadingFilters}
                                >

                                    <option value="">
                                        All Families
                                    </option>

                                    {families.map((family) => (

                                        <option
                                            key={family.id}
                                            value={family.id}
                                        >
                                            {family.name}
                                        </option>

                                    ))}

                                </Input>

                            </FormGroup>

                        </Col>

                        <Col xl={1} lg={4} md={6}>

                            <FormGroup>

                                <Button
                                    color="secondary"
                                    outline
                                    className="w-100"
                                    onClick={clearFilters}
                                >
                                    Clear
                                </Button>

                            </FormGroup>

                        </Col>

                    </Row>

                    {loadingFilters && (

                        <div className="text-muted mb-3">

                            <Spinner
                                size="sm"
                                className="me-2"
                            />

                            Loading filter options...

                        </div>

                    )}

                    {filterError && (

                        <Alert color="warning">

                            {filterError}

                        </Alert>

                    )}

                    {/* ============================= */}
                    {/* SUMMARY CARDS */}
                    {/* ============================= */}

                    <Row>

                        <Col xl={3} md={6}>

                            <Card>

                                <CardBody>

                                    <p className="text-muted mb-2">
                                        Total Customers
                                    </p>

                                    <h3 className="text-primary mb-1">

                                        {totalCount.toLocaleString("en-IN")}

                                    </h3>

                                    <small className="text-muted">
                                        All matching customers
                                    </small>

                                </CardBody>

                            </Card>

                        </Col>

                        <Col xl={3} md={6}>

                            <Card>

                                <CardBody>

                                    <p className="text-muted mb-2">
                                        Shipping Addresses
                                    </p>

                                    <h3 className="text-info mb-1">

                                        {loadedShippingCount.toLocaleString("en-IN")}

                                    </h3>

                                    <small className="text-muted">
                                        Loaded customers only
                                    </small>

                                </CardBody>

                            </Card>

                        </Col>

                        <Col xl={3} md={6}>

                            <Card>

                                <CardBody>

                                    <p className="text-muted mb-2">
                                        With Shipping Address
                                    </p>

                                    <h3 className="text-success mb-1">

                                        {loadedWithShipping.toLocaleString("en-IN")}

                                    </h3>

                                    <small className="text-muted">
                                        Loaded customers only
                                    </small>

                                </CardBody>

                            </Card>

                        </Col>

                        <Col xl={3} md={6}>

                            <Card>

                                <CardBody>

                                    <p className="text-muted mb-2">
                                        Without Shipping Address
                                    </p>

                                    <h3 className="text-danger mb-1">

                                        {loadedWithoutShipping.toLocaleString("en-IN")}

                                    </h3>

                                    <small className="text-muted">
                                        Loaded customers only
                                    </small>

                                </CardBody>

                            </Card>

                        </Col>

                    </Row>

                    {/* ============================= */}
                    {/* CUSTOMER TABLE */}
                    {/* ============================= */}

                    <Row>

                        <Col xl={12}>

                            <Card>

                                <CardBody>

                                    <div
                                        className="d-flex justify-content-between align-items-center flex-wrap mb-3"
                                        style={{ gap: "10px" }}
                                    >

                                        <div>

                                            <CardTitle className="h4 mb-1">

                                                BEPOSOFT CUSTOMER DETAILS

                                            </CardTitle>

                                            <small className="text-muted">

                                                Showing {customers.length} of {totalCount} customers

                                            </small>

                                        </div>

                                        <div
                                            className="d-flex"
                                            style={{ gap: "8px" }}
                                        >

                                            <Button
                                                color="primary"
                                                outline
                                                size="sm"
                                                onClick={expandAll}
                                                disabled={
                                                    loading ||
                                                    customers.length === 0
                                                }
                                            >
                                                Expand All
                                            </Button>

                                            <Button
                                                color="secondary"
                                                outline
                                                size="sm"
                                                onClick={collapseAll}
                                                disabled={
                                                    expandedCustomers.size === 0
                                                }
                                            >
                                                Collapse All
                                            </Button>

                                        </div>

                                    </div>

                                    {loading ? (

                                        <div className="text-center py-5">

                                            <Spinner color="primary" />

                                            <p className="text-muted mt-3 mb-0">

                                                Loading customers...

                                            </p>

                                        </div>

                                    ) : error ? (

                                        <Alert color="danger">

                                            {error}

                                            {token && (

                                                <Button
                                                    color="danger"
                                                    outline
                                                    size="sm"
                                                    className="ms-3"
                                                    onClick={() =>
                                                        setFilters(previous => ({
                                                            ...previous
                                                        }))
                                                    }
                                                >
                                                    Retry
                                                </Button>

                                            )}

                                        </Alert>

                                    ) : customers.length === 0 ? (

                                        <div className="text-center py-5">

                                            <h5>
                                                No Customers Found
                                            </h5>

                                            <p className="text-muted">

                                                Try changing the search or filters.

                                            </p>

                                            <Button
                                                color="primary"
                                                outline
                                                onClick={clearFilters}
                                            >
                                                Clear Filters
                                            </Button>

                                        </div>

                                    ) : (

                                        <>

                                            <div className="table-responsive">

                                                <Table
                                                    className="table align-middle mb-0"
                                                    style={{
                                                        minWidth: "1800px"
                                                    }}
                                                >

                                                    <thead
                                                        style={{
                                                            backgroundColor: "#17365D",
                                                            color: "#FFFFFF"
                                                        }}
                                                    >

                                                        <tr>

                                                            <th>#</th>

                                                            <th>CUSTOMER NAME</th>

                                                            <th>PHONE</th>

                                                            <th>ALTERNATE PHONE</th>

                                                            <th>EMAIL</th>

                                                            <th>GST NUMBER</th>

                                                            <th>MANAGER</th>

                                                            <th>FAMILY</th>

                                                            <th>CUSTOMER TYPE</th>

                                                            <th>ADDRESS</th>

                                                            <th>CITY</th>

                                                            <th>STATE</th>

                                                            <th>PIN CODE</th>

                                                            <th>CREATED AT</th>

                                                            <th>SHIPPING ADDRESSES</th>

                                                        </tr>

                                                    </thead>

                                                    <tbody>

                                                        {customers.map(
                                                            (customer, index) => {

                                                                const shippingAddresses =
                                                                    getShippingAddresses(customer);

                                                                const isExpanded =
                                                                    expandedCustomers.has(customer.id);

                                                                const rowStyle = {

                                                                    backgroundColor:
                                                                        index % 2 === 0
                                                                            ? "#FFFFFF"
                                                                            : "#F2F6FC"
                                                                };

                                                                return (

                                                                    <React.Fragment
                                                                        key={customer.id}
                                                                    >

                                                                        <tr>

                                                                            <td style={rowStyle}>

                                                                                {index + 1}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                <Link
                                                                                    to={`/customer/${customer.id}/ledger/`}
                                                                                    style={{
                                                                                        color: "#17365D",
                                                                                        fontWeight: "600"
                                                                                    }}
                                                                                >

                                                                                    {displayValue(customer.name)}

                                                                                </Link>

                                                                                <div className="text-muted mt-1">

                                                                                    <small>

                                                                                        ID: {customer.id}

                                                                                    </small>

                                                                                </div>

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.phone)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.alt_phone)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.email)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.gst)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.manager_name)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.family_name)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {customer.customer_type_name ? (

                                                                                    <Badge
                                                                                        color="info"
                                                                                        pill
                                                                                    >

                                                                                        {customer.customer_type_name}

                                                                                    </Badge>

                                                                                ) : "-"}

                                                                            </td>

                                                                            <td
                                                                                style={{
                                                                                    ...rowStyle,
                                                                                    minWidth: "240px",
                                                                                    maxWidth: "350px",
                                                                                    whiteSpace: "normal"
                                                                                }}
                                                                            >

                                                                                {displayValue(customer.address)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.city)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.state_name)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {displayValue(customer.zip_code)}

                                                                            </td>

                                                                            <td
                                                                                style={{
                                                                                    ...rowStyle,
                                                                                    whiteSpace: "nowrap"
                                                                                }}
                                                                            >

                                                                                {displayValue(customer.created_at)}

                                                                            </td>

                                                                            <td style={rowStyle}>

                                                                                {shippingAddresses.length > 0 ? (

                                                                                    <Button
                                                                                        color={
                                                                                            isExpanded
                                                                                                ? "secondary"
                                                                                                : "success"
                                                                                        }
                                                                                        size="sm"
                                                                                        outline
                                                                                        aria-expanded={isExpanded}
                                                                                        onClick={() =>
                                                                                            toggleShippingAddresses(customer.id)
                                                                                        }
                                                                                        style={{
                                                                                            whiteSpace: "nowrap"
                                                                                        }}
                                                                                    >

                                                                                        {isExpanded
                                                                                            ? "Hide"
                                                                                            : "View"
                                                                                        }

                                                                                        {" "}

                                                                                        ({shippingAddresses.length})

                                                                                    </Button>

                                                                                ) : (

                                                                                    <Badge
                                                                                        color="danger"
                                                                                        pill
                                                                                    >

                                                                                        No Address

                                                                                    </Badge>

                                                                                )}

                                                                            </td>

                                                                        </tr>

                                                                        {/* ========================= */}
                                                                        {/* EXPANDED SHIPPING TABLE */}
                                                                        {/* ========================= */}

                                                                        {isExpanded && (

                                                                            <tr>

                                                                                <td
                                                                                    colSpan={15}
                                                                                    style={{
                                                                                        backgroundColor: "#EDF4FF",
                                                                                        padding: "20px"
                                                                                    }}
                                                                                >

                                                                                    <div
                                                                                        style={{
                                                                                            border: "1px solid #B4C6E7",
                                                                                            borderRadius: "8px",
                                                                                            backgroundColor: "#FFFFFF",
                                                                                            padding: "15px"
                                                                                        }}
                                                                                    >

                                                                                        <div className="d-flex align-items-center mb-3">

                                                                                            <h5
                                                                                                className="mb-0"
                                                                                                style={{
                                                                                                    color: "#17365D"
                                                                                                }}
                                                                                            >

                                                                                                Shipping Addresses - {customer.name}

                                                                                            </h5>

                                                                                            <Badge
                                                                                                color="primary"
                                                                                                className="ms-2"
                                                                                                pill
                                                                                            >

                                                                                                {shippingAddresses.length}

                                                                                            </Badge>

                                                                                        </div>

                                                                                        <div className="table-responsive">

                                                                                            <Table
                                                                                                bordered
                                                                                                size="sm"
                                                                                                className="align-middle mb-0"
                                                                                                style={{
                                                                                                    minWidth: "1500px"
                                                                                                }}
                                                                                            >

                                                                                                <thead
                                                                                                    style={{
                                                                                                        backgroundColor: "#DCEBFF",
                                                                                                        color: "#17365D"
                                                                                                    }}
                                                                                                >

                                                                                                    <tr>

                                                                                                        <th>#</th>

                                                                                                        <th>ADDRESS ID</th>

                                                                                                        <th>SHIPPING NAME</th>

                                                                                                        <th>PHONE</th>

                                                                                                        <th>ALTERNATE PHONE</th>

                                                                                                        <th>EMAIL</th>

                                                                                                        <th>ADDRESS</th>

                                                                                                        <th>CITY</th>

                                                                                                        <th>STATE</th>

                                                                                                        <th>PIN CODE</th>

                                                                                                        <th>COUNTRY</th>

                                                                                                        <th>CREATED BY</th>

                                                                                                    </tr>

                                                                                                </thead>

                                                                                                <tbody>

                                                                                                    {shippingAddresses.map(
                                                                                                        (shipping, shippingIndex) => (

                                                                                                            <tr key={shipping.id}>

                                                                                                                <td>

                                                                                                                    {shippingIndex + 1}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {shipping.id}

                                                                                                                </td>

                                                                                                                <td
                                                                                                                    style={{
                                                                                                                        fontWeight: "600",
                                                                                                                        color: "#17365D"
                                                                                                                    }}
                                                                                                                >

                                                                                                                    {displayValue(shipping.name)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.phone)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.alt_phone)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.email)}

                                                                                                                </td>

                                                                                                                <td
                                                                                                                    style={{
                                                                                                                        minWidth: "250px",
                                                                                                                        whiteSpace: "normal"
                                                                                                                    }}
                                                                                                                >

                                                                                                                    {displayValue(shipping.address)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.city)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.state_name)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.zipcode)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.country)}

                                                                                                                </td>

                                                                                                                <td>

                                                                                                                    {displayValue(shipping.created_user_name)}

                                                                                                                </td>

                                                                                                            </tr>

                                                                                                        )
                                                                                                    )}

                                                                                                </tbody>

                                                                                            </Table>

                                                                                        </div>

                                                                                    </div>

                                                                                </td>

                                                                            </tr>

                                                                        )}

                                                                    </React.Fragment>

                                                                );

                                                            }
                                                        )}

                                                    </tbody>

                                                </Table>

                                            </div>

                                            {/* ============================= */}
                                            {/* SCROLL PAGINATION */}
                                            {/* ============================= */}

                                            <div
                                                ref={loadMoreRef}
                                                style={{
                                                    width: "100%",
                                                    minHeight: "70px",
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    alignItems: "center",
                                                    padding: "15px"
                                                }}
                                            >

                                                {loadingMore && (

                                                    <div className="text-primary">

                                                        <Spinner
                                                            size="sm"
                                                            className="me-2"
                                                        />

                                                        Loading more customers...

                                                    </div>

                                                )}

                                                {loadMoreError && (

                                                    <div className="text-center">

                                                        <p className="text-danger mb-2">

                                                            {loadMoreError}

                                                        </p>

                                                        <Button
                                                            color="primary"
                                                            outline
                                                            size="sm"
                                                            onClick={() => {

                                                                setLoadMoreError(null);

                                                                fetchCustomers(
                                                                    nextPage,
                                                                    true,
                                                                    requestIdRef.current,
                                                                    controllerRef.current?.signal
                                                                );
                                                            }}
                                                        >

                                                            Retry Loading

                                                        </Button>

                                                    </div>

                                                )}

                                                {!nextPage &&
                                                    !loadingMore &&
                                                    customers.length > 0 && (

                                                        <div className="text-muted">

                                                            All {customers.length} customers loaded

                                                        </div>

                                                    )}

                                            </div>

                                        </>

                                    )}

                                </CardBody>

                            </Card>

                        </Col>

                    </Row>

                </div>

            </div>

            {/* ============================= */}
            {/* FLOATING EXCEL EXPORT BUTTON */}
            {/* ============================= */}

            <Button
                color="success"
                onClick={exportToExcel}
                disabled={
                    exporting ||
                    loading ||
                    !token ||
                    totalCount === 0
                }
                style={{
                    position: "fixed",
                    right: "25px",
                    bottom: "25px",
                    zIndex: 9999,
                    borderRadius: "50px",
                    padding: "12px 22px",
                    fontWeight: "600",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
                }}
            >

                {exporting ? (

                    <>

                        <Spinner
                            size="sm"
                            className="me-2"
                        />

                        Exporting {exportProgress} Customers...

                    </>

                ) : (

                    "Excel"

                )}

            </Button>

        </React.Fragment>

    );
};

export default CustomerShippingAddressReport;
