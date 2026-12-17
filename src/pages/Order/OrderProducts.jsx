import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, Col, Container, Row, CardBody, Button, CardTitle, Label, ModalHeader, Modal, Form, Input, Table, FormFeedback, ModalBody, Spinner } from "reactstrap";
import { FaFileInvoice, FaCalendarAlt, FaUser, FaDollarSign, FaUniversity, FaIdBadge, FaUserCheck, FaUserPlus, FaStickyNote } from "react-icons/fa";
import * as Yup from 'yup';
import { useFormik } from "formik";
import axios from 'axios';
import AddProduct from "./AddCreatedOrderProducts";
import Information from "./information"
import Paymentrecipent from "./PaymentRecipt"
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../../components/Common/Breadcrumb";
import { isDisabled } from "@testing-library/user-event/dist/cjs/utils/index.js";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useLocation } from "react-router-dom";
import { Link } from 'react-router-dom';
import PaymentImages from "./PaymentImages";
import Select from "react-select";
import AsyncSelect from "react-select/async";
import { createAuditLog } from "../../services/auditService";

const FormLayouts = () => {

    // meta title
    document.title = "BEPOSOFT | ORDER PRODUCTS";
    const { id } = useParams();
    const [orderItems, setOrderItems] = React.useState([]);
    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const toggleModal = () => setModalOpen(!modalOpen);
    const [modalOpen, setModalOpen] = useState(false);
    const [totalAmount, setTotalAmount] = useState(0);
    const [totalDiscountAmount, setTotalDiscountAmount] = useState(0);
    const [totalNetPrice, settotalNetPrice] = useState(0);
    const [NetAmountBeforTax, setNetAmountBeforTax] = useState(0);
    const [TaxAmount, setTaxAmount] = useState(0);
    const [shippingCharge, setShippingCharge] = useState(0);
    const [paymentReceipts, setpaymentReceipts] = useState("");
    const [familyData, setFamilyData] = useState([]);
    const [companyData, setCompanyData] = useState([]);
    const token = localStorage.getItem('token');
    const [modal, setModal] = useState(false);
    const toggleReciptModal = () => setIsOpen(!isOpen);
    const [isOpen, setIsOpen] = useState(false);
    const currentDate = new Date().toISOString().split("T")[0];
    const [banks, setBanks] = useState([]);
    const [selectedBank, setSelectedBank] = useState('');
    const [isAddDisabled, setIsAddDisabled] = useState(false);
    const [isOrderFetched, setIsOrderFetched] = useState(false);
    const [customerId, setCustomerId] = useState([]);
    const [ledgerData, setLedgerData] = useState({});
    const [closingBalance, setClosingBalance] = useState(0);
    const [products, setProducts] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [expandedProductId, setExpandedProductId] = useState(null);
    const [quantity, setQuantity] = useState({});
    const navigate = useNavigate();
    const [userData, setUserData] = useState();
    const warehouseId = userData;
    const location = useLocation();
    const { orderIds = [] } = location.state || {};
    const [rackSelections, setRackSelections] = useState({});
    const role = localStorage.getItem("active");
    const [editingRackFor, setEditingRackFor] = useState(null);
    const [rackModalOpen, setRackModalOpen] = useState(false);
    const [rackItemCtx, setRackItemCtx] = useState(null);
    const [grvData, setGrvData] = useState([]);
    const [isEditingCustomer, setIsEditingCustomer] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState("");
    const [parcelService, setParcelService] = useState([]);
    const [orderParcelServiceId, setOrderParcelServiceId] = useState("");
    const [orderParcelServiceNote, setOrderParcelServiceNote] = useState("");
    const [originalAccountFields, setOriginalAccountFields] = useState({
        shipping_mode: "",
        cod_amount: "",
        adv_cod_amount: "",
        payment_status: "",
        family: "",
        cod_status: "",
        company: "",
        shipping_charge: "",
    });
    const [originalParcelService, setOriginalParcelService] = useState({
        parcel_service: "",
        parcel_service_note: "",
    });

    const customerOptions = customers.map(c => ({
        value: c.id,
        label: `${c.name} - ${c.phone}`,
    }));

    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const res = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}customers/`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setCustomers(res.data.results || []);
            } catch (err) {
                toast.error("Failed to load customers");
            }
        };

        fetchCustomers();
    }, []);

    const loadCustomerOptions = async (inputValue) => {
        try {

            const res = await axios.get(
                `${import.meta.env.VITE_APP_KEY}customers/?search=${inputValue}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const customers = res.data.results || [];

            return customers.map((c) => ({
                value: c.id,
                label: `${c.name} - ${c.phone}`,
            }));

        } catch (error) {
            console.error("Customer search failed", error);
            return [];
        }
    };

    const writeCustomerChangeLog = async (beforeCustomer, afterCustomer) => {
        try {
            const auditCreated = await createAuditLog({
                action: "order_customer_updated_website",

                beforeData: {
                    customer_id: beforeCustomer.id,
                    customer_name: beforeCustomer.name,
                    phone: beforeCustomer.phone,
                    gst: beforeCustomer.gst || "nil",
                    address: beforeCustomer.address || "",
                },

                afterData: {
                    customer_id: afterCustomer.id,
                    customer_name: afterCustomer.name,
                    phone: afterCustomer.phone,
                    gst: afterCustomer.gst || "nil",
                    address: afterCustomer.address || "",
                },

                orderId: Number(id),
            });

            if (!auditCreated) {
                console.error(
                    "Customer updated successfully, but DataLog creation failed."
                );
            }
        } catch (auditError) {
            console.error(
                "Customer updated successfully, but DataLog creation failed:",
                auditError
            );
        }
    };

    const handleCustomerUpdate = async () => {
        try {
            // BEFORE snapshot
            const beforeCustomer = {
                id: billingAddress.id,
                name: billingAddress.name,
                phone: billingAddress.phone,
                gst: billingAddress.gst,
                address: billingAddress.address,
            };

            // Update order customer
            await axios.put(
                `${import.meta.env.VITE_APP_KEY}shipping/${id}/order/`,
                { customer: Number(selectedCustomer) },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            // Fetch updated order to get NEW customer
            const refreshed = await axios.get(
                `${import.meta.env.VITE_APP_KEY}order/${id}/items/`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const newCustomer = refreshed.data?.order?.customer;

            const afterCustomer = {
                id: newCustomer?.id,
                name: newCustomer?.name,
                phone: newCustomer?.phone,
                gst: newCustomer?.gst,
                address: newCustomer?.address,
            };

            // Write DataLog
            await writeCustomerChangeLog(beforeCustomer, afterCustomer);

            toast.success("Customer updated successfully");

            setIsEditingCustomer(false);
            setSelectedCustomer("");

            fetchOrderData(); // refresh UI
        } catch (error) {
            toast.error("Failed to update customer");
        }
    };

    const openRackModal = (item, index) => {
        let racks = [];
        try {
            if (typeof item.products === "string") {
                racks = JSON.parse(item.products.replace(/'/g, '"'));
            } else if (Array.isArray(item.products)) {
                racks = item.products;
            }
        } catch { }

        const usableRacks = racks.filter(r => r.usability === "usable");
        const saved = Array.isArray(item.rack_details) ? item.rack_details : [];

        const prefilled = {};
        usableRacks.forEach((r, idx) => {
            const found = saved.find(
                s =>
                    Number(s.rack_id) === Number(r.rack_id) &&
                    s.column_name === r.column_name
            );
            prefilled[idx] = found ? Number(found.quantity) : 0;
        });

        setRackSelections(prev => ({
            ...prev,
            [item.id]: prev[item.id] ?? prefilled,
        }));

        setRackItemCtx({ item, index });
        setRackModalOpen(true);
    };

    const closeRackModal = () => { setRackModalOpen(false); setRackItemCtx(null); };

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}profile/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUserData(response?.data?.data?.warehouse_id);
            } catch (error) {
                toast.error('Error fetching user data:');
            }
        };
        fetchUserData();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem("token");

        try {
            const response = await fetch(`${import.meta.env.VITE_APP_KEY}all/products/`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
            });


            if (!response.ok) {
                throw new Error("Failed to fetch products");
            }

            const data = await response.json();

            // Ensure the data is an array and properly set it
            if (data && Array.isArray(data.data)) {
                setProducts(data.data);
            } else {
                setError('Data structure is not as expected');
            }

        } catch (error) {
            setError(error.message || "An error occurred while fetching products.");
        } finally {
            setLoading(false);
        }
    };

    const fetchwarehouseProduct = async () => {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem("token");

        try {
            const response = await axios.get(`${import.meta.env.VITE_APP_KEY}warehouse/products/${warehouseId}/`, {
                headers: {
                    "Authorization": `Bearer ${token}`,
                },
            });

            const data = response.data;

            // Ensure the response contains `data` and it is an array
            if (data && Array.isArray(data.data)) {
                setProducts(data.data);
            } else {
                throw new Error("Unexpected data structure received from API");
            }

        } catch (error) {
            setError(error.response?.data?.message || "An error occurred while fetching products.");
        } finally {
            setLoading(false);
        }
    };

    const addToItem = async (product, variant = null) => {
        const token = localStorage.getItem("token");
        const selected = variant || product;
        const qty = quantity[selected.id] || 1;

        const payload = {
            order: parseInt(id),
            product: selected.id,
            quantity: parseInt(qty),
            rate: selected?.selling_price || 0,
            tax: variant ? product?.tax || 0 : selected?.tax || 0,
        };

        try {
            const response = await fetch(`${import.meta.env.VITE_APP_KEY}order-item/create/`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to add product");
            }

            toast.success("Product added successfully!");
            fetchOrderData();
        } catch (error) {
            toast.error(error.message || "Error adding product");
        }
    };

    useEffect(() => {

        if (!warehouseId || warehouseId === "" || warehouseId === undefined) {
            if (isOpen) {
                fetchProducts();
            }
        } else {
            fetchwarehouseProduct();
        }
    }, [isOpen, warehouseId]);;

    const handleSearchChange = (event) => {
        setSearchQuery(event.target.value);
    };

    const toggleExpand = (productId) => {
        setExpandedProductId(expandedProductId === productId ? null : productId);
    };

    const handleQuantityChange = (productId, value) => {
        const parsedValue = parseInt(value, 10);
        const product = products.find(p => p.id === productId);
        const stock = product ? product.stock : 0;

        if (parsedValue > stock) {
            setQuantity((prev) => ({
                ...prev,
                [productId]: stock,
            }));
            alert(`Quantity cannot exceed available stock of ${stock}.`);
        } else {
            setQuantity((prev) => ({
                ...prev,
                [productId]: parsedValue,
            }));
        }
    };

    const filteredProducts = Array.isArray(products)
        ? products.filter((product) => {
            const parentMatches = product.approval_status === "Approved" &&
                product.name.toLowerCase().includes(searchQuery.toLowerCase());

            const parentHasStock = product.stock > 0;

            const variantsHaveStock = Array.isArray(product.variantIDs)
                ? product.variantIDs.some((variant) => variant.stock > 0)
                : false;

            return parentMatches && (parentHasStock || variantsHaveStock);
        })
        : [];

    const handleNameClick = (updateId) => {
        navigate(`/customer/${updateId}/edit/`);
    };

    const currentIndex = orderIds.indexOf(parseInt(id));
    const handleNextOrder = () => {
        if (currentIndex !== -1 && currentIndex < orderIds.length - 1) {
            const nextOrderId = orderIds[currentIndex + 1];
            navigate(`/order/${nextOrderId}/items/`, {
                state: { orderIds }
            });
        } else {
            toast.info("No more orders.");
        }
    };

    const handlePrevOrder = () => {
        if (currentIndex > 0) {
            const prevOrderId = orderIds[currentIndex - 1];
            navigate(`/order/${prevOrderId}/items/`, {
                state: { orderIds }
            });
        } else {
            toast.info("This is the first order.");
        }
    };

    useEffect(() => {
        if (familyData.length && !isOrderFetched) {
            fetchOrderData();
            setIsOrderFetched(true);
        }
    }, [familyData, isOrderFetched]);

    const [bankDetails, setBankDetails] = useState({
        name: "",
        accountNumber: "",
        ifscCode: "",
        Branch: "",
    });
    const [shippingAddress, setShippingAddress] = useState({
        name: "",
        address: "",
        city: "",
        state: "",
        zip_code: "",
        country: "",
        phone: "",
        alt_phone: "",
        email: "",

    });
    const [billingAddress, setBillingAddress] = useState({
        id: "",
        name: "",
        phone: "",
        alt_phone: "",
        gst: "",
        address: "",
        zipcode: "",
        email: "",
        gst_confirm: "",
    })

    const formik = useFormik({
        initialValues: {
            invoice: "",
            status: "",
            manage_staff: "",
            order_date: "",
            billing_date: "",
            company: "",
            cod_amount: "",
            shipping_mode: "",
            family: "",
            payment_status: "",
            check: "",
            adv_cod_amount: "",
            cod_status: "",
        },
        validationSchema: Yup.object({
        }),

        onSubmit: async (values) => {
            try {
                const payload = {
                    cod_amount: values.cod_amount,
                    shipping_mode: values.shipping_mode,
                    order_date: values.order_date,
                    billing_date: values.billing_date,
                    payment_status: values.payment_status,
                    family: values.family !== "" ? parseInt(values.family) : null,
                    company: parseInt(values.company),
                    invoice: values.invoice,
                    status: values.status,
                    manage_staff: values.manage_staff,
                    check: values.check,
                    bank: selectedBank,
                    adv_cod_amount: values.adv_cod_amount,
                    cod_status: values.cod_status,
                };

                const response = await fetch(`${import.meta.env.VITE_APP_KEY}orders/update/${id}/`, {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        cod_amount:
                            values.cod_amount === "" ||
                                values.cod_amount === null ||
                                values.cod_amount === undefined
                                ? 0
                                : Number(values.cod_amount),

                        shipping_mode: values.shipping_mode,
                        order_date: values.order_date,
                        ...(values.billing_date ? { billing_date: values.billing_date } : {}),
                        payment_status: values.payment_status,
                        family: values.family !== "" ? parseInt(values.family) : null,
                        company: values.company,
                        cod_status: values.cod_status,
                        adv_cod_amount:
                            values.adv_cod_amount === "" ||
                                values.adv_cod_amount === null ||
                                values.adv_cod_amount === undefined
                                ? 0
                                : Number(values.adv_cod_amount),
                    }),
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));

                    console.error("Order update failed:", errorData);

                    throw new Error(
                        errorData?.detail ||
                        errorData?.message ||
                        JSON.stringify(errorData) ||
                        `HTTP error! Status: ${response.status}`
                    );
                }

                const data = await response.json();

                // ============================================================
                // BUILD ORDER INFORMATION DATALOG
                // ============================================================

                try {
                    const beforeData = {};
                    const afterData = {};


                    // ========================================================
                    // PAYMENT METHOD
                    // ========================================================

                    if (
                        String(originalAccountFields.payment_status ?? "") !==
                        String(values.payment_status ?? "")
                    ) {
                        beforeData.payment_method =
                            originalAccountFields.payment_status || "";

                        afterData.payment_method =
                            values.payment_status || "";
                    }


                    // ========================================================
                    // DIVISION
                    // ========================================================

                    const oldFamily = familyData.find(
                        family =>
                            String(family.name ?? "").trim().toLowerCase() ===
                            String(originalAccountFields.family ?? "").trim().toLowerCase()
                    );

                    const newFamily = familyData.find(
                        family =>
                            String(family.id) === String(values.family)
                    );

                    const oldFamilyName =
                        oldFamily?.name ||
                        originalAccountFields.family ||
                        "";

                    const newFamilyName =
                        newFamily?.name || "";


                    if (
                        String(oldFamilyName ?? "") !==
                        String(newFamilyName ?? "")
                    ) {
                        beforeData.division = oldFamilyName;
                        afterData.division = newFamilyName;
                    }


                    // ========================================================
                    // COD STATUS
                    // ========================================================

                    if (
                        String(originalAccountFields.cod_status ?? "") !==
                        String(values.cod_status ?? "")
                    ) {
                        beforeData.cod_status =
                            originalAccountFields.cod_status || "";

                        afterData.cod_status =
                            values.cod_status || "";
                    }


                    // ========================================================
                    // COMPANY
                    // ========================================================

                    if (
                        String(originalAccountFields.company ?? "") !==
                        String(values.company ?? "")
                    ) {
                        const oldCompany = companyData.find(
                            company =>
                                String(company.id) ===
                                String(originalAccountFields.company)
                        );

                        const newCompany = companyData.find(
                            company =>
                                String(company.id) ===
                                String(values.company)
                        );

                        beforeData.company =
                            oldCompany?.name ||
                            originalAccountFields.company ||
                            "";

                        afterData.company =
                            newCompany?.name ||
                            values.company ||
                            "";
                    }


                    // ========================================================
                    // SHIPPING MODE
                    // ========================================================

                    if (
                        String(originalAccountFields.shipping_mode ?? "") !==
                        String(values.shipping_mode ?? "")
                    ) {
                        beforeData.shipping_mode =
                            originalAccountFields.shipping_mode || "";

                        afterData.shipping_mode =
                            values.shipping_mode || "";
                    }


                    // ========================================================
                    // COD AMOUNT
                    // ========================================================

                    if (
                        Number(originalAccountFields.cod_amount || 0) !==
                        Number(values.cod_amount || 0)
                    ) {
                        beforeData.cod_amount =
                            Number(originalAccountFields.cod_amount || 0);

                        afterData.cod_amount =
                            Number(values.cod_amount || 0);
                    }


                    // ========================================================
                    // ADVANCE COD AMOUNT
                    // ========================================================

                    if (
                        Number(originalAccountFields.adv_cod_amount || 0) !==
                        Number(values.adv_cod_amount || 0)
                    ) {
                        beforeData.adv_cod_amount =
                            Number(originalAccountFields.adv_cod_amount || 0);

                        afterData.adv_cod_amount =
                            Number(values.adv_cod_amount || 0);
                    }


                    // ========================================================
                    // CREATE LOG ONLY WHEN SOMETHING ACTUALLY CHANGED
                    // ========================================================

                    if (Object.keys(afterData).length > 0) {
                        const auditCreated = await createAuditLog({
                            action: "order_information_updated_website",
                            beforeData,
                            afterData,
                            orderId: Number(id),
                        });

                        if (!auditCreated) {
                            console.error(
                                "Order information updated, but DataLog creation failed."
                            );
                        }
                    }

                } catch (auditError) {
                    console.error(
                        "Order information updated, but DataLog creation failed:",
                        auditError
                    );
                }

                setSuccessMessage("Form submitted successfully!");
            } catch (error) {
                console.error("Order update error:", error);

                setErrorMessage(
                    error.message || "Failed to submit the form. Please try again."
                );

                setSuccessMessage("");
            }
        }

    });

    useEffect(() => {
        const role = localStorage.getItem("active");
        const status = formik.values.status;

        if (role === "BDM" || role === "SD") {
            // BDM can edit only when the order is Invoice Created
            setIsAddDisabled(status !== "Invoice Created");
        } else if (
            role === "BDO" ||
            role === "HR" ||
            role === "Warehouse" ||
            role === "Warehouse Admin"
        ) {
            // These roles cannot edit
            setIsAddDisabled(true);
        } else {
            // All other existing roles can edit
            setIsAddDisabled(false);
        }
    }, [formik.values.status]);

    useEffect(() => {
        fetchOrderData();
    }, [id]);

    useEffect(() => {
        const fetchBanks = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_APP_KEY}banks/`, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }

                const data = await response.json();
                setBanks(data.data);
            } catch (error) {
                toast.error("Error fetching banks:");
            }
        };

        fetchBanks();
    }, []);

    useEffect(() => {
        const fetchFamilyData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}familys/`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });
                setFamilyData(response?.data?.data)
            } catch (error) {
                toast.error("Error fetching family data.")
            }
        };
        fetchFamilyData();
    }, [])

    useEffect(() => {
        const fetchCompanyData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}company/data/`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });
                setCompanyData(response?.data?.data)
            } catch (error) {
                toast.error("Error fetching family data.")
            }
        };
        fetchCompanyData();
    }, [])

    useEffect(() => {
        const fetchParcelServiceData = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_APP_KEY}parcal/service/`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });
                setParcelService(response?.data?.data)
            } catch (error) {
                toast.error("Error fetching family data.")
            }
        };
        fetchParcelServiceData();
    }, [])


    useEffect(() => {
        if (!customerId) return;

        const fetchLedger = async () => {
            try {
                const response = await axios.get(
                    `${import.meta.env.VITE_APP_KEY}customer/${customerId}/ledger/`,
                    {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                        },
                    }
                );
                setLedgerData(response?.data);
            } catch (error) {
                toast.error("Error fetching ledger data:");
            }
        };

        fetchLedger();
    }, [customerId]);

    useEffect(() => {
        if (ledgerData) {
            let totalAdvanceAmount = 0;
            let totalReceivedAmount = 0;
            let totalLedgerAmount = 0;

            if (Array.isArray(ledgerData.data?.advance_receipts)) {
                const advanceReceipts = ledgerData.data.advance_receipts;

                for (let i = 0; i < advanceReceipts.length; i++) {
                    totalAdvanceAmount += parseFloat(advanceReceipts[i]?.amount || 0);
                }
            }

            if (Array.isArray(ledgerData.data?.ledger)) {
                const ledgerEntries = ledgerData.data.ledger;

                for (let i = 0; i < ledgerEntries.length; i++) {
                    const payments = Array.isArray(ledgerEntries[i]?.recived_payment)
                        ? ledgerEntries[i].recived_payment
                        : [];

                    for (let j = 0; j < payments.length; j++) {
                        totalReceivedAmount += parseFloat(payments[j]?.amount || 0);
                    }

                    totalLedgerAmount += parseFloat(ledgerEntries[i]?.total_amount || 0);
                }
            }
            const grandTotal = totalAdvanceAmount + totalReceivedAmount;
            const closingBalance = grandTotal - totalLedgerAmount;
            setClosingBalance(closingBalance);
        }
    }, [ledgerData]);


    // Fetch order data when component mounts or id changes
    const fetchOrderData = async () => {      // should not be undefined
        try {
            const url = `${import.meta.env.VITE_APP_KEY}order/${id}/items/`;
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    "Authorization": `Bearer ${localStorage.getItem('token')}`,
                    "Content-Type": "application/json"
                }
            });
            if (!response.ok) {
                throw new Error("Error fetching order data");
            }
            const data = await response.json();
            localStorage.setItem("order_payment_method", data.order.payment_status);
            localStorage.setItem("order_cod_status", data.order.cod_status);

            if (data.order) {
                const selectedFamily = familyData.find(f => f.name.trim().toLowerCase() === data.order.family.trim().toLowerCase());
                formik.setValues({
                    invoice: data.order.invoice || "",
                    status: data.order.status || "",
                    manage_staff: data.order.manage_staff || "",
                    order_date: data.order.order_date || "",
                    billing_date: data.order.billing_date || "",
                    company: data.order.company.id || "",
                    shipping_mode: data.order.shipping_mode || "",
                    cod_amount: data.order.cod_amount || "",
                    check: data.order.check || false,
                    family: selectedFamily ? String(selectedFamily.id) : "",
                    shipping_charge: data.order.shipping_charge || "",
                    payment_status: data.order.payment_status || "",
                    cod_status: data.order.cod_status || "",
                    adv_cod_amount: data.order.adv_cod_amount || "",
                });
                setOriginalAccountFields({
                    shipping_mode: data.order.shipping_mode || "",
                    cod_amount: data.order.cod_amount || "",
                    adv_cod_amount: data.order.adv_cod_amount || "",
                    payment_status: data.order.payment_status || "",
                    family: data.order.family || "",
                    cod_status: data.order.cod_status || "",
                    company: data.order.company?.id || "",
                    shipping_charge: data.order.shipping_charge ?? "",
                });
                setCustomerId(data?.order?.customer?.id || null);
                setOrderItems(data?.items || []);
                setGrvData(Array.isArray(data.grv) ? data.grv : []);
                setShippingAddress({
                    name: data.order.billing_address?.name || "",
                    address: data.order.billing_address?.address || "",
                    email: data.order.billing_address?.email || "",
                    zipcode: data.order.billing_address?.zipcode || "",
                    city: data.order.billing_address?.city || "",
                    country: data.order.billing_address?.country || "",
                    phone: data.order.billing_address?.phone || "",
                    alt_phone: data.order.billing_address?.alt_phone || "",
                    state: data.order.billing_address?.state || "",
                });

                setBillingAddress({
                    id: data.order.customer?.id || "",
                    name: data.order.customer?.name || "",
                    address: data.order.customer?.address || "",
                    email: data.order.customer?.email || "",
                    zipcode: data.order.customer?.zip_code || "",
                    city: data.order.customer?.city || "",
                    country: data.order.customer?.country || "",
                    phone: data.order.customer?.phone || "",
                    alt_phone: data.order.customer?.alt_phone || "",
                    state: data.order.customer?.state || "",
                    gst: data.order.customer?.gst || "",
                    gst_confirm: data.order.customer?.gst_confirm || "",

                });
                setBankDetails({
                    id: data.order.bank?.id || "",
                    name: data.order.bank?.name || "",
                    accountNumber: data.order.bank?.account_number || "",
                    ifscCode: data.order.bank?.ifsc_code || "",
                    Branch: data.order.bank?.branch || "",
                });
                setSelectedBank(data.order.bank?.id || "");

                setpaymentReceipts(data.order.payment_receipts)
                setShippingCharge(data.order.shipping_charge || 0);

                calculateTotalAmount(data.items || []);
                calculateTotalDiscountAmount(data.items || []);
                calculateTotalNetPrice(data.items || []);
                calculateNetAmountBeforTax(data.items || []);
                calculateTaxAmount(data.items || []);

                setOrderParcelServiceId(data.order.parcel_service || "");
                setOrderParcelServiceNote(data.order.parcel_service_note || "");

                setOriginalParcelService({
                    parcel_service: data.order.parcel_service || "",
                    parcel_service_note: data.order.parcel_service_note || "",
                });

            }
        } catch (error) {
            toast.error("Error fetching order data:");
        }
    };

    const calculateTotalAmount = (items) => {
        const subtotal = items.reduce((sum, item) => {
            const itemTotal = item.quantity * (item.rate - item.discount);
            return sum + itemTotal;
        }, 0);

        const total = subtotal;
        setTotalAmount(total);
    };

    const calculateTotalDiscountAmount = (items) => {
        const totalDiscount = items.reduce((sum, item) => {
            const itemDiscount = item.quantity * item.discount;
            return sum + itemDiscount;
        }, 0);
        setTotalDiscountAmount(totalDiscount);
    };

    const calculateTotalNetPrice = (items) => {
        const totalNetPrice = items.reduce((sum, item) => {
            const itemTotal = item.rate * item.quantity;
            return sum + itemTotal;
        }, 0);
        settotalNetPrice(totalNetPrice);
    };

    const calculateNetAmountBeforTax = (items) => {
        const totalNetPricebeforTax = items.reduce((sum, item) => {
            const itemTotaltax = item.exclude_price * item.quantity;
            return sum + itemTotaltax;
        }, 0);
        setNetAmountBeforTax(totalNetPricebeforTax);
    };

    const calculateTaxAmount = (items) => {
        const totalTaxAmount = items.reduce((sum, item) => {
            const rate = parseFloat(item.rate || 0);
            const discount = parseFloat(item.discount || 0);
            const exclude = parseFloat(item.exclude_price || 0);
            const qty = parseInt(item.quantity || 0);

            const effectiveRate = rate - discount;
            const taxPerItem = effectiveRate - exclude;
            const itemTotalTax = taxPerItem * qty;

            return sum + itemTotalTax;
        }, 0);

        setTaxAmount(totalTaxAmount);
    };

    useEffect(() => {
        fetchOrderData();
    }, [id]);

    const writeRemoveItemLog = async (item) => {
        try {
            const auditCreated = await createAuditLog({
                action: "order_item_removed_website",

                beforeData: {
                    item_id: item.id,
                    product_name: item.name,
                    quantity: item.quantity,
                    rate: item.rate,
                    discount: item.discount,
                },

                afterData: {},

                orderId: Number(id),
            });

            if (!auditCreated) {
                console.error(
                    "Order item removed successfully, but DataLog creation failed."
                );
            }
        } catch (auditError) {
            console.error(
                "Order item removed successfully, but DataLog creation failed:",
                auditError
            );
        }
    };

    const writeRackChangeLog = async (
        item,
        beforeRacks,
        afterRacks
    ) => {
        try {
            const auditCreated = await createAuditLog({
                action: "rack_allocation_updated_website",

                beforeData: {
                    item_id: item.id,
                    product_name: item.name,
                    rack_details: beforeRacks,
                },

                afterData: {
                    item_id: item.id,
                    product_name: item.name,
                    rack_details: afterRacks,
                },

                orderId: Number(id),
            });

            if (!auditCreated) {
                console.error(
                    "Rack allocation updated successfully, but DataLog creation failed."
                );
            }
        } catch (auditError) {
            console.error(
                "Rack allocation updated successfully, but DataLog creation failed:",
                auditError
            );
        }
    };

    const handleRemoveItem = async (itemId) => {
        try {

            const removedItem = orderItems.find(item => item.id === itemId);

            const response = await fetch(`${import.meta.env.VITE_APP_KEY}remove/order/${itemId}/item/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`,
                },
            });

            if (!response.ok) {
                throw new Error('Failed to remove item');
            }

            // Write DataLog AFTER successful delete
            if (removedItem) {
                await writeRemoveItemLog(removedItem);
            }

            setOrderItems((prevItems) => prevItems.filter((item) => item.id !== itemId));

            // Optionally show success message or notification
            alert('Item removed successfully');
        } catch (error) {
            alert('Failed to remove item');
        }
    };

    // const updateCartProduct = async (productId, updateData) => {
    const updateCartProduct = async (productId, updateData, beforeItem = null) => {
        const token = localStorage.getItem("token");
        if (!token) return;

        try {
            const response = await fetch(
                `${import.meta.env.VITE_APP_KEY}remove/order/${productId}/item/`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(updateData),
                }
            );

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err?.message || "Update failed");
            }

            if (beforeItem) {
                await writeOrderItemChangeLog(
                    beforeItem,
                    {
                        quantity: beforeItem.quantity,
                        rate: beforeItem.rate,
                        discount: beforeItem.discount,
                    },
                    {
                        quantity: updateData.quantity,
                        rate: updateData.rate,
                        discount: updateData.discount,
                    }
                );
            }

            // REFRESH ORDER ITEMS
            await fetchOrderData();

            // FORCE UPDATE ORDER TOTAL
            await handleSubmit();

        } catch (err) {
            toast.error(err.message || "Failed to update product");
        }
    };


    const writeOrderItemChangeLog = async (
        item,
        beforeData,
        afterData
    ) => {
        const changedBefore = {};
        const changedAfter = {};

        Object.keys(afterData).forEach((key) => {
            if (
                String(beforeData[key] ?? "") !==
                String(afterData[key] ?? "")
            ) {
                changedBefore[key] = beforeData[key];
                changedAfter[key] = afterData[key];
            }
        });

        if (Object.keys(changedAfter).length === 0) {
            return;
        }

        try {
            const auditCreated = await createAuditLog({
                action: "order_item_updated_website",

                beforeData: {
                    item_id: item.id,
                    product_name: item.name,
                    ...changedBefore,
                },

                afterData: {
                    item_id: item.id,
                    product_name: item.name,
                    ...changedAfter,
                },

                orderId: Number(id),
            });

            if (!auditCreated) {
                console.error(
                    "Order item updated successfully, but DataLog creation failed."
                );
            }
        } catch (auditError) {
            console.error(
                "Order item updated successfully, but DataLog creation failed:",
                auditError
            );
        }
    };


    const handleRackStockChange = (itemId, rackIndex, value) => {
        setRackSelections(prev => ({
            ...prev,
            [itemId]: {
                ...(prev[itemId] || {}),
                [rackIndex]: Number(value)
            }
        }));
    };

    // const handleItemChange = (index, field, value) => {
    //     const updatedItems = [...orderItems];
    //     const productId = updatedItems[index].id;

    //     if (field === "quantity") {
    //         updatedItems[index].quantity = Number(value);
    //     } else if (field === "discount") {
    //         updatedItems[index].discount = Number(value);
    //     } else if (field === "rate") {
    //         updatedItems[index].rate = Number(value);
    //     }

    //     setOrderItems(updatedItems);

    //     updateCartProduct(productId, {
    //         quantity: updatedItems[index].quantity,
    //         discount: updatedItems[index].discount,
    //         rate: updatedItems[index].rate,
    //     });
    // };

    const handleItemChange = (index, field, value) => {
        const updatedItems = [...orderItems];

        const beforeItem = {
            ...updatedItems[index],
        };

        if (field === "quantity") {
            updatedItems[index].quantity = Number(value);
        } else if (field === "discount") {
            updatedItems[index].discount = Number(value);
        } else if (field === "rate") {
            updatedItems[index].rate = Number(value);
        }

        const afterItem = updatedItems[index];

        setOrderItems(updatedItems);

        updateCartProduct(
            afterItem.id,
            {
                quantity: afterItem.quantity,
                discount: afterItem.discount,
                rate: afterItem.rate,
            },
            beforeItem
        );
    };

    const totalPayableAmount = orderItems.reduce(
        (acc, item) => acc + ((item.rate - item.discount) * item.quantity),
        0
    ) + shippingCharge;

    const handleSubmit = async () => {
        const payload = {
            shipping_charge: shippingCharge,
            total_amount: totalPayableAmount,
            bank: selectedBank ? parseInt(selectedBank) : null,
        };
        try {
            const response = await fetch(`${import.meta.env.VITE_APP_KEY}shipping/${id}/order/`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });
            if (response.ok) {
                const data = await response.json();

                setSuccessMessage("Form submitted successfully!");
                toast.success("Order updated successfully!");

                await fetchOrderData();
            } else {
                const errorData = await response.json();
                setErrorMessage("Failed to submit the form. Please check your input and try again.");
            }
        } catch (error) {
            setErrorMessage("An unexpected error occurred. Please try again later.");
            setSuccessMessage("");
        }
    };

    const loggedUser = localStorage.getItem('name');

    const handleDownloadInvoice = () => {

        const pdfUrl = `${import.meta.env.VITE_APP_IMAGE}/invoice/${id}/`;
        window.open(pdfUrl, "_blank");

    }

    const handleDownloadAddress = () => {
        const addressurl = `${import.meta.env.VITE_APP_IMAGE}/shippinglabel/${id}/`;
        window.open(addressurl, "_blank");
    }

    const handleDownloadDeliveryNote = () => {
        const deliveryNoteUrl = `${import.meta.env.VITE_APP_IMAGE}/deliverynote/${id}/`;
        window.open(deliveryNoteUrl, "_blank");
    }

    const totalPayableAmountDisplay = orderItems.reduce(
        (acc, item) => acc + ((item.rate - item.discount) * item.quantity),
        0
    ) + shippingCharge;

    const showRackDetails =
        (role === "ADMIN" || role === "IT" || role === "COO" || role === "CMO" || role === "Accounts / Accounting") &&
        ["Invoice Approved", "Pre Booked", "Waiting For Confirmation", "To Print", "Packed", "Packing under progress", "Ready to ship",].includes(formik.values.status);

    // ADD ONLY: cap per-rack input so total never exceeds the order line quantity
    // const setRackQtyCapped = (item, rackIdx, val, rackStock) => {
    //     const q = Math.max(0, Number(val || 0));
    //     const current = rackSelections[item.id] || {};

    //     // sum of all other racks for this item (excluding the one being edited)
    //     const otherSum = Object.entries(current).reduce(
    //         (s, [k, v]) => s + (Number(k) === rackIdx ? 0 : (Number(v) || 0)),
    //         0
    //     );

    //     // how much is still allowed for this order line
    //     const allowedLeft = Math.max(0, Number(item.quantity) - otherSum);

    //     // final capped value by remaining allowable and this rack's stock
    //     const finalVal = Math.min(q, allowedLeft, Number(rackStock) || 0);

    //     setRackSelections(prev => ({
    //         ...prev,
    //         [item.id]: { ...(prev[item.id] || {}), [rackIdx]: finalVal }
    //     }));
    // };
    const setRackQtyCapped = (item, rackIdx, val, rackStock) => {
        const enteredValue = val === "" ? 0 : Math.max(0, Number(val));

        setRackSelections(prev => {
            const current = prev[item.id] || {};

            const otherSum = Object.entries(current).reduce(
                (sum, [key, value]) => {
                    return sum + (Number(key) === rackIdx ? 0 : Number(value || 0));
                },
                0
            );

            const maxAllowedForThisRack = Math.max(
                0,
                Number(item.quantity || 0) - otherSum
            );

            const availableRackStock = Math.max(0, Number(rackStock || 0));

            const finalValue = Math.min(
                enteredValue,
                maxAllowedForThisRack,
                availableRackStock
            );

            return {
                ...prev,
                [item.id]: {
                    ...current,
                    [rackIdx]: finalValue,
                },
            };
        });
    };

    // true if any order item still has unallocated racks
    const hasUnallocated = orderItems.some(item => {
        let racks = [];
        try {
            if (item.products && typeof item.products === "string" && item.products.trim().startsWith("[")) {
                racks = JSON.parse(item.products.replace(/'/g, '"'));
            } else if (Array.isArray(item.products)) {
                racks = item.products;
            }
        } catch { racks = []; }

        const usableRacks = (racks || []).filter(r => r.usability === "usable");

        const saved = Array.isArray(item.rack_details) ? item.rack_details : [];

        const prefillFor = (rack) => {
            const hit = saved.find(
                s =>
                    Number(s.rack_id) === Number(rack.rack_id) &&
                    String(s.column_name) === String(rack.column_name)
            );
            return Number(hit?.quantity || 0);
        };

        const getCurrentQty = (rackIdx, rack) =>
            Number((rackSelections[item.id]?.[rackIdx] ?? prefillFor(rack)) || 0);

        const totalSelected = usableRacks.reduce(
            (sum, r, i) => sum + getCurrentQty(i, r),
            0
        );

        return totalSelected < Number(item.quantity);
    });

    const getAllocatedRackCountForTable = (item) => {
        let racks = [];
        try {
            if (typeof item.products === "string") {
                racks = JSON.parse(item.products.replace(/'/g, '"'));
            } else if (Array.isArray(item.products)) {
                racks = item.products;
            }
        } catch {
            racks = [];
        }

        const usableRacks = (racks || []).filter(r => r.usability === "usable");
        const saved = Array.isArray(item.rack_details) ? item.rack_details : [];

        const sameColumn = (a, b) =>
            String(a ?? "").trim().toLowerCase() ===
            String(b ?? "").trim().toLowerCase();

        const matchesRack = (s, r) =>
            Number(s?.rack_id) === Number(r?.rack_id) &&
            sameColumn(s?.column_name, r?.column_name);

        let allocated = 0;
        usableRacks.forEach(r => {
            const hit = saved.find(s => matchesRack(s, r));
            allocated += Number(hit?.quantity || 0);
        });

        return allocated;
    };

    const handleParcelServiceUpdate = async () => {
        try {
            const payload = {
                parcel_service: orderParcelServiceId
                    ? Number(orderParcelServiceId)
                    : null,

                parcel_service_note:
                    orderParcelServiceNote || "",
            };

            const beforeData = {};
            const afterData = {};

            const oldService = parcelService.find(
                service =>
                    Number(service.id) ===
                    Number(originalParcelService.parcel_service)
            );

            const newService = parcelService.find(
                service =>
                    Number(service.id) ===
                    Number(orderParcelServiceId)
            );


            // ============================================================
            // PARCEL SERVICE CHANGED
            // ============================================================

            if (
                String(originalParcelService.parcel_service ?? "") !==
                String(orderParcelServiceId ?? "")
            ) {
                beforeData.parcel_service_id =
                    originalParcelService.parcel_service || null;

                beforeData.parcel_service_name =
                    oldService
                        ? `${oldService.name} (${oldService.label})`
                        : "";

                afterData.parcel_service_id =
                    orderParcelServiceId
                        ? Number(orderParcelServiceId)
                        : null;

                afterData.parcel_service_name =
                    newService
                        ? `${newService.name} (${newService.label})`
                        : "";
            }


            // ============================================================
            // PARCEL SERVICE NOTE CHANGED
            // ============================================================

            if (
                String(originalParcelService.parcel_service_note ?? "") !==
                String(orderParcelServiceNote ?? "")
            ) {
                beforeData.parcel_service_note =
                    originalParcelService.parcel_service_note || "";

                afterData.parcel_service_note =
                    orderParcelServiceNote || "";
            }


            // ============================================================
            // NOTHING CHANGED
            // ============================================================

            if (Object.keys(afterData).length === 0) {
                toast.info("No parcel service changes to save.");
                return;
            }


            // ============================================================
            // UPDATE ORDER
            // ============================================================

            await axios.put(
                `${import.meta.env.VITE_APP_KEY}shipping/${id}/order/`,
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );


            // ============================================================
            // CREATE DATALOG
            // ============================================================

            try {
                await createAuditLog({
                    action: "parcel_service_updated_website",

                    beforeData,

                    afterData,

                    orderId: Number(id),
                });
            } catch (auditError) {
                console.error(
                    "Parcel service updated, but DataLog failed:",
                    auditError
                );
            }


            toast.success(
                "Parcel service details updated successfully"
            );

            await fetchOrderData();

        } catch (error) {
            console.error(
                "Parcel service update failed:",
                error?.response?.data || error
            );

            toast.error(
                "Failed to update parcel service details"
            );
        }
    };

    const getParcelServiceName = () => {
        const selectedService = parcelService.find(
            service => Number(service.id) === Number(orderParcelServiceId)
        );

        return selectedService
            ? `${selectedService.name} (${selectedService.label})`
            : "";
    };


    const allowedStaffDetailsRoles = [
        "ADMIN",
        "IT",
        "HR",
        "Accounts / Accounting",
        "CEO",
        "COO",
        "CMO",
        "BDM",
        "BDO",
        "Marketing",
    ];

    const allowedStaffDetailsStatusesForOthers = [
        "Invoice Created",
        "Invoice Approved",
        "Waiting For Confirmation",
    ];

    const showStaffAddedDetails =
        allowedStaffDetailsRoles.includes(role) &&
        (
            role === "BDO"
                ? formik.values.status === "Invoice Created"
                : role === "BDM"
                    ? ["Invoice Created", "Invoice Approved"].includes(formik.values.status)
                    : allowedStaffDetailsStatusesForOthers.includes(formik.values.status)
        );

    const isShipped = formik.values.status === "Shipped";

    const isOrderFieldsDisabled = [
        "Invoice Rejected",
        "Shipped"
    ].includes(formik.values.status);

    const canEditOrder = [
        "Accounts / Accounting",
        "CEO",
        "COO",
        "CMO",
        "ADMIN",
        "IT",
        "HR",
        "Marketing",
    ].includes(role);


    const canEditCreditFields =
        ["ADMIN", "CEO", "COO", "CMO", "HR", "IT", "Accounts / Accounting"].includes(role) &&
        String(originalAccountFields.payment_status || "")
            .trim()
            .toLowerCase() === "credit";


    const canModifyOrder = canEditOrder && !isShipped;

    const isIT = role === "IT";

    // const canModifyOrderTable =
    //     canModifyOrder && role !== "Accounts / Accounting";

    const canModifyOrderTable =
        isIT ||
        (canModifyOrder && role !== "Accounts / Accounting");


    const isOrderTableFieldsDisabled =
        !isIT && isOrderFieldsDisabled;

    const isAccounts = role === "Accounts / Accounting";

    const isEmptyValue = (value) =>
        value === null ||
        value === undefined ||
        String(value).trim() === "";

    const isEmptyOrZeroValue = (value) => {
        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {
            return true;
        }

        const numericValue = Number(value);

        // Editable when numeric value is 0 or less.
        // Locked only when value is greater than 0.
        return !isNaN(numericValue) && numericValue <= 0;
    };

    const accountsCanEditShippingMode =
        !isAccounts || isEmptyValue(originalAccountFields.shipping_mode);

    const accountsCanEditCodCharge =
        !isAccounts ||
        isEmptyOrZeroValue(originalAccountFields.cod_amount);

    const accountsCanEditCodAdvance =
        !isAccounts ||
        isEmptyOrZeroValue(originalAccountFields.adv_cod_amount);

    const accountsCanEditPaymentMethod =
        !isAccounts || isEmptyValue(originalAccountFields.payment_status);

    const accountsCanEditDivision =
        !isAccounts || isEmptyValue(originalAccountFields.family);

    const accountsCanEditCodStatus =
        !isAccounts || isEmptyValue(originalAccountFields.cod_status);

    const accountsCanEditCompany =
        !isAccounts || isEmptyValue(originalAccountFields.company);

    const accountsCanEditShippingCharge =
        !isAccounts ||
        isEmptyOrZeroValue(originalAccountFields.shipping_charge);

    const canEditShippingCharge =
        canEditOrder && accountsCanEditShippingCharge;

    const showMainSubmitButton =
        !isAccounts ||
        accountsCanEditShippingCharge;

    const accountsHasAnyEditableField =
        isEmptyValue(originalAccountFields.shipping_mode) ||
        isEmptyOrZeroValue(originalAccountFields.cod_amount) ||
        isEmptyOrZeroValue(originalAccountFields.adv_cod_amount) ||
        isEmptyValue(originalAccountFields.payment_status) ||
        isEmptyValue(originalAccountFields.family) ||
        isEmptyValue(originalAccountFields.cod_status) ||
        isEmptyValue(originalAccountFields.company);

    const getDisplayStatus = (status) => {
        switch (status) {
            case "Invoice Created":
                return "Waiting For Approval";

            case "To Print":
                return "Delivery Order (DO)";

            case "Packing under progress":
                return "Printed";

            case "Packed":
                return "Packed For Delivery (PFD)";

            case "Ready to ship":
                return "Out For Delivery (OFD)";

            default:
                return status;
        }
    };

    return (
        <React.Fragment>
            <div className="page-content">
                <Container fluid={true}>
                    <Breadcrumbs title="Forms" breadcrumbItem="ORDER PRODUCTS" />
                    <Row className="mb-3">
                        <Col className="d-flex justify-content-end gap-2">
                            <Button color="warning" tag={Link} to="/Orders">Order List</Button>
                            <Button color="secondary" onClick={handlePrevOrder}>Previous</Button>
                            <Button color="primary" onClick={handleNextOrder}>Next</Button>
                        </Col>
                    </Row>

                    <Row>
                        {showStaffAddedDetails && (
                            <Row>
                                <Col xl={12}>
                                    <Card>
                                        <CardBody>
                                            <CardTitle>
                                                Staff Added Details (Sales Persons)
                                            </CardTitle>

                                            <Row>
                                                <Col md={6}>
                                                    <Label>Parcel Service</Label>

                                                    <Input
                                                        type="select"
                                                        value={orderParcelServiceId}
                                                        onChange={(e) =>
                                                            setOrderParcelServiceId(e.target.value)
                                                        }
                                                        disabled={!canEditOrder}
                                                    >
                                                        <option value="">
                                                            Select Parcel Service
                                                        </option>

                                                        {parcelService.map((service) => (
                                                            <option
                                                                key={service.id}
                                                                value={service.id}
                                                            >
                                                                {service.name} ({service.label})
                                                            </option>
                                                        ))}
                                                    </Input>
                                                </Col>

                                                <Col md={6}>
                                                    <Label>Parcel Service Note</Label>

                                                    <Input
                                                        type="textarea"
                                                        value={orderParcelServiceNote}
                                                        onChange={(e) =>
                                                            setOrderParcelServiceNote(e.target.value)
                                                        }
                                                        rows="2"
                                                        placeholder="Enter parcel service note"
                                                        disabled={!canEditOrder}
                                                    />
                                                </Col>
                                            </Row>

                                            {canEditOrder && (
                                                <Row>
                                                    <Col
                                                        md={2}
                                                        className="d-flex align-items-end mt-3"
                                                    >
                                                        <Button
                                                            color="primary"
                                                            onClick={handleParcelServiceUpdate}
                                                        >
                                                            Save
                                                        </Button>
                                                    </Col>
                                                </Row>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}
                    </Row>

                    <Row>

                        <Col xl={12}>
                            <Card>
                                <CardBody>
                                    {successMessage && (
                                        <div className="alert alert-success mt-3">
                                            {successMessage}
                                        </div>
                                    )}

                                    {/* Error Message */}
                                    {errorMessage && (
                                        <div className="alert alert-danger mt-3">
                                            {errorMessage}
                                        </div>
                                    )}

                                    <Form onSubmit={formik.handleSubmit}>
                                        <Row>
                                            <Col md={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-invoice-Input">INVOICE NO</Label>
                                                    <Input
                                                        type="text"
                                                        name="invoice"
                                                        className="form-control"
                                                        id="formrow-invoice-Input"
                                                        placeholder="Enter Your INVOICE NO"
                                                        value={formik.values.invoice}
                                                        disabled
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        invalid={
                                                            formik.touched.invoice && formik.errors.invoice ? true : false
                                                        }
                                                    />
                                                    {
                                                        formik.errors.invoice && formik.touched.invoice ? (
                                                            <FormFeedback type="invalid">{formik.errors.invoice}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-email-Input">STATUS</Label>
                                                    <Input
                                                        type="text"
                                                        name="status"
                                                        className="form-control"
                                                        id="formrow-email-Input"
                                                        placeholder="Status"
                                                        disabled
                                                        // value={formik.values.status}
                                                        value={getDisplayStatus(formik.values.status)}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        invalid={
                                                            formik.touched.status && formik.errors.status ? true : false
                                                        }
                                                    />
                                                    {
                                                        formik.errors.status && formik.touched.status ? (
                                                            <FormFeedback type="invalid">{formik.errors.status}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-manage_staff-Input">CREATED BY</Label>
                                                    <Input
                                                        type="text"
                                                        name="manage_staff"
                                                        className="form-control"
                                                        id="formrow-manage_staff-Input"
                                                        placeholder="Enter Your manage_staff"
                                                        autoComplete="off"
                                                        value={formik.values.manage_staff}
                                                        onChange={formik.handleChange}
                                                        disabled
                                                        onBlur={formik.handleBlur}
                                                        invalid={
                                                            formik.touched.manage_staff && formik.errors.manage_staff ? true : false
                                                        }
                                                    />
                                                    {
                                                        formik.errors.manage_staff && formik.touched.manage_staff ? (
                                                            <FormFeedback type="invalid">{formik.errors.manage_staff}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>

                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-Inputorder_date">CREATED AT</Label>
                                                    <Input
                                                        type="date"
                                                        name="order_date"
                                                        className="form-control"
                                                        id="formrow-Inputorder_date"
                                                        placeholder="Enter Your Living order_date"
                                                        value={formik.values.order_date}
                                                        disabled
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        invalid={
                                                            formik.touched.order_date && formik.errors.order_date ? true : false
                                                        }
                                                    />
                                                    {
                                                        formik.errors.order_date && formik.touched.order_date ? (
                                                            <FormFeedback type="invalid">{formik.errors.order_date}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label>Payment Method</Label>
                                                    <select
                                                        type="select"
                                                        className="form-control"
                                                        name="payment_status"
                                                        value={formik.values.payment_status}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        // disabled={!accountsCanEditPaymentMethod}
                                                        disabled={!accountsCanEditPaymentMethod && !canEditCreditFields}
                                                    >
                                                        <option>Select Payment Method</option>
                                                        <option value="paid">Paid</option>
                                                        <option value="COD">COD</option>
                                                        <option value="credit">Credit</option>
                                                    </select>
                                                </div>
                                            </Col>
                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-InputZip">Division</Label>
                                                    <select
                                                        type="select"
                                                        name="family"
                                                        className="form-control"
                                                        id="formrow-Inputfamily"
                                                        placeholder="Enter Your family Code"
                                                        value={formik.values.family?.toString() || ""}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        disabled={!accountsCanEditDivision}
                                                    >
                                                        <option>Select Division</option>
                                                        {familyData.map((sta) => (
                                                            <option key={sta.id} value={String(sta.id)}>{sta.name}</option>
                                                        ))}
                                                    </select>
                                                    {
                                                        formik.errors.family && formik.touched.family ? (
                                                            <FormFeedback type="invalid">{formik.errors.family}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>

                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label>COD Status</Label>

                                                    <select
                                                        name="cod_status"
                                                        className="form-control"
                                                        value={formik.values.cod_status}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        disabled={!accountsCanEditCodStatus}
                                                    >
                                                        <option value="">Select COD Status</option>
                                                        <option value="FULL_COD">Full COD</option>
                                                        <option value="PARTIAL_COD">Partial COD</option>
                                                    </select>

                                                    {formik.touched.cod_status && formik.errors.cod_status && (
                                                        <FormFeedback type="invalid">
                                                            {formik.errors.cod_status}
                                                        </FormFeedback>
                                                    )}
                                                </div>
                                            </Col>

                                            <Col lg={3}>
                                                <Label>Billing Date</Label>
                                                <Input
                                                    type="date"
                                                    name="billing_date"
                                                    className="form-control"
                                                    id="formrow-Inputbilling_date"
                                                    placeholder="Enter Your Living billing_date"
                                                    disabled
                                                    // disabled={!canEditCreditFields}
                                                    value={formik.values.billing_date}
                                                    onChange={formik.handleChange}
                                                    onBlur={formik.handleBlur}
                                                    invalid={
                                                        formik.touched.billing_date && formik.errors.billing_date ? true : false
                                                    }
                                                />
                                                {
                                                    formik.errors.billing_date && formik.touched.billing_date ? (
                                                        <FormFeedback type="invalid">{formik.errors.billing_date}</FormFeedback>
                                                    ) : null
                                                }
                                            </Col>

                                        </Row>
                                        <Row>
                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-Inputcompany">COMPANY</Label>
                                                    <select
                                                        name="company"
                                                        id="formrow-Inputcompany"
                                                        className="form-control"
                                                        value={formik.values.company}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        disabled={!accountsCanEditCompany}
                                                        invalid={formik.touched.company && formik.errors.company ? true : false}
                                                    >
                                                        <option>Select Company</option>
                                                        {companyData.map((sta) => (
                                                            <option key={sta.id} value={sta.id}>
                                                                {sta.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    {formik.errors.company && formik.touched.company && (
                                                        <span className="text-danger">{formik.errors.company}</span>
                                                    )}
                                                </div>
                                            </Col>
                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-InputZip">SHIPING MODE</Label>
                                                    <Input
                                                        type="text"
                                                        name="shipping_mode"
                                                        className="form-control"
                                                        id="formrow-InputZip"
                                                        placeholder="Enter Your SHIPPING MODE"
                                                        value={formik.values.shipping_mode}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        disabled={!accountsCanEditShippingMode}
                                                        invalid={
                                                            formik.touched.shipping_mode && formik.errors.shipping_mode ? true : false
                                                        }
                                                    />
                                                    {
                                                        formik.errors.shipping_mode && formik.touched.shipping_mode ? (
                                                            <FormFeedback type="invalid">{formik.errors.shipping_mode}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>
                                            <Col lg={3}>
                                                <div className="mb-3">
                                                    <Label htmlFor="formrow-InputZip">COD CHARGE</Label>
                                                    <Input
                                                        type="text"
                                                        name="cod_amount"
                                                        className="form-control"
                                                        id="formrow-InputZip"
                                                        placeholder="Enter Your COD charge"
                                                        value={formik.values.cod_amount}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        disabled={!accountsCanEditCodCharge}
                                                        invalid={
                                                            formik.touched.cod_amount && formik.errors.cod_amount ? true : false
                                                        }
                                                    />
                                                    {
                                                        formik.errors.cod_amount && formik.touched.cod_amount ? (
                                                            <FormFeedback type="invalid">{formik.errors.cod_amount}</FormFeedback>
                                                        ) : null
                                                    }
                                                </div>
                                            </Col>
                                            <Col lg={3}>
                                                <Label>COD Advance Amount</Label>
                                                <Input
                                                    type="number"
                                                    name="adv_cod_amount"
                                                    className="form-control"
                                                    value={formik.values.adv_cod_amount}
                                                    onChange={formik.handleChange}
                                                    onBlur={formik.handleBlur}
                                                    disabled={!accountsCanEditCodAdvance}
                                                />

                                                {formik.touched.adv_cod_amount && formik.errors.adv_cod_amount && (
                                                    <FormFeedback type="invalid">
                                                        {formik.errors.adv_cod_amount}
                                                    </FormFeedback>
                                                )}
                                            </Col>
                                        </Row>
                                        {canEditOrder && (
                                            <div className="mb-3">
                                                <div className="form-check">
                                                    <Input
                                                        type="checkbox"
                                                        className="form-check-Input"
                                                        id="formrow-customCheck"
                                                        name="check"
                                                        checked={formik.values.check}
                                                        onChange={formik.handleChange}
                                                        onBlur={formik.handleBlur}
                                                        invalid={
                                                            formik.touched.check && formik.errors.check
                                                                ? true
                                                                : false
                                                        }
                                                    />

                                                    <Label
                                                        className="form-check-Label"
                                                        htmlFor="formrow-customCheck"
                                                    >
                                                        Check me out
                                                    </Label>
                                                </div>

                                                {formik.errors.check && formik.touched.check ? (
                                                    <FormFeedback type="invalid">
                                                        {formik.errors.check}
                                                    </FormFeedback>
                                                ) : null}
                                            </div>
                                        )}
                                        {/* {canEditOrder && ( */}
                                        {/* {canModifyOrder && ( */}
                                        {(canEditCreditFields ||
                                            (canModifyOrder &&
                                                (!isAccounts || accountsHasAnyEditableField))) && (
                                                <Button
                                                    type="submit"
                                                    color="primary"
                                                >
                                                    Save changes
                                                </Button>
                                            )}
                                    </Form>
                                </CardBody>
                                <div style={{ display: "flex", justifyContent: "space-between", padding: "20px", gap: "20px", backgroundColor: "#f5f5f5" }}>
                                    <div style={{
                                        flex: "1",
                                        padding: "20px",
                                        borderRadius: "12px",
                                        backgroundColor: "#fff",
                                        boxShadow: "0px 8px 16px rgba(0, 0, 0, 0.1)"
                                    }}>
                                        <h2 style={{ display: "flex", alignItems: "center", gap: "10px", color: "#333", borderBottom: "1px solid #e0e0e0", paddingBottom: "10px" }}>
                                            <span role="img" aria-label="Billing Icon">💳</span> Billing Address
                                        </h2>
                                        <div style={{ marginTop: '20px' }}>
                                            <p style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                                <strong>Name:</strong>

                                                {!isEditingCustomer ? (
                                                    <>
                                                        <span
                                                            style={{
                                                                color: "white",
                                                                background: "#0d6efd",
                                                                padding: "6px 10px",
                                                                borderRadius: "6px",
                                                            }}
                                                        >
                                                            {billingAddress.name}
                                                        </span>

                                                        {/* {!["BDM", "BDO"].includes(role) && ( */}
                                                        {/* {!isShipped && !["BDM", "BDO", "Accounts / Accounting"].includes(role) && ( */}
                                                        {!["BDM", "BDO", "Accounts / Accounting"].includes(role) && (
                                                            <Button
                                                                size="sm"
                                                                color="light"
                                                                onClick={() => setIsEditingCustomer(true)}
                                                            >
                                                                ✏️
                                                            </Button>
                                                        )}
                                                    </>
                                                ) : (
                                                    <>
                                                        <div style={{ width: "300px" }}>
                                                            <AsyncSelect
                                                                cacheOptions
                                                                defaultOptions
                                                                loadOptions={loadCustomerOptions}
                                                                placeholder="Search customer..."
                                                                isClearable
                                                                onChange={(option) => setSelectedCustomer(option?.value || "")}
                                                                styles={{
                                                                    control: (base) => ({
                                                                        ...base,
                                                                        minHeight: "36px",
                                                                        borderRadius: "6px",
                                                                    }),
                                                                    menu: (base) => ({
                                                                        ...base,
                                                                        zIndex: 9999,
                                                                    }),
                                                                }}
                                                            />
                                                        </div>

                                                        <Button
                                                            size="sm"
                                                            color="success"
                                                            disabled={!selectedCustomer}
                                                            onClick={handleCustomerUpdate}
                                                        >
                                                            Save
                                                        </Button>

                                                        <Button
                                                            size="sm"
                                                            color="secondary"
                                                            onClick={() => {
                                                                setIsEditingCustomer(false);
                                                                setSelectedCustomer("");
                                                            }}
                                                        >
                                                            Cancel
                                                        </Button>
                                                    </>
                                                )}
                                            </p>
                                            <p><strong>Street:</strong> {billingAddress.address}</p>
                                            <p><strong>Phone:</strong> {billingAddress.phone}</p>
                                            <p><strong>Alternate Phone:</strong> {billingAddress.alt_phone}</p>
                                            <p><strong>City:</strong> {billingAddress.city}</p>
                                            <p><strong>State:</strong> {billingAddress.state}</p>
                                            <p><strong>Zip Code:</strong> {billingAddress.zipcode}</p>
                                            <p><strong>Customer Have GST:</strong> {billingAddress.gst_confirm}</p>
                                            <p><strong>GST:</strong> {billingAddress.gst || "nil"}</p>
                                        </div>

                                    </div>
                                    {/* Shipping Address Card */}
                                    <div style={{
                                        flex: "1",
                                        padding: "20px",
                                        borderRadius: "12px",
                                        backgroundColor: "#fff",
                                        boxShadow: "0px 8px 16px rgba(0, 0, 0, 0.1)"
                                    }}>
                                        <h2 style={{ display: "flex", alignItems: "center", gap: "10px", color: "#333", borderBottom: "1px solid #e0e0e0", paddingBottom: "10px" }}>
                                            <span role="img" aria-label="Shipping Icon">🚚</span> Shipping Address
                                        </h2>
                                        <div style={{ marginTop: "20px" }}>
                                            <p><strong>Name:</strong> {shippingAddress.name}</p>
                                            <p><strong>Street:</strong> {shippingAddress.address}</p>
                                            <p><strong>Phone:</strong> {shippingAddress.phone}</p>
                                            <p><strong>Alternate Phone:</strong> {billingAddress.alt_phone}</p>
                                            <p><strong>Alternate Phone:</strong> {shippingAddress.alt_phone}</p>
                                            <p><strong>City:</strong> {shippingAddress.city}</p>
                                            <p><strong>State:</strong> {shippingAddress.state}</p>
                                            <p><strong>Zip Code:</strong> {shippingAddress.zipcode}</p>
                                            <p><strong>Country:</strong> {shippingAddress.country}</p>
                                        </div>
                                    </div>
                                </div>
                                <Col xl={12}>
                                    <Card className="bordered-card">
                                        <CardBody>
                                            {/* {canEditOrder && ( */}
                                            {/* {canModifyOrderTable && ( */}
                                            {canModifyOrderTable && !isOrderFieldsDisabled && (
                                                <div className="text-end mb-3">
                                                    <Button
                                                        color="primary"
                                                        onClick={toggleReciptModal}
                                                    >
                                                        Add Product
                                                    </Button>
                                                </div>
                                            )}
                                            <Modal isOpen={isOpen} toggle={toggleReciptModal} size="lg" style={{ maxWidth: "90%", width: "90%" }}>
                                                <ModalHeader toggle={toggleReciptModal}>Search Products</ModalHeader>
                                                <ModalBody>
                                                    {loading ? (
                                                        <div className="text-center">
                                                            <Spinner />
                                                            <p>Loading products...</p>
                                                        </div>
                                                    ) : error ? (
                                                        <div className="text-center text-danger">
                                                            <p>{error}</p>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <Input
                                                                type="text"
                                                                placeholder="Search for products..."
                                                                value={searchQuery}
                                                                onChange={handleSearchChange}
                                                                className="mb-3"
                                                            />
                                                            <Table className="mt-3" responsive bordered hover>
                                                                <thead className="table-light">
                                                                    <tr>
                                                                        <th>#</th>
                                                                        <th>Image</th>
                                                                        <th>Name</th>
                                                                        <th>Price</th>
                                                                        <th>Stock</th>
                                                                        <th>Locked Stock</th>
                                                                        <th>Quantity</th>
                                                                        <th>Action</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {filteredProducts.length >= 0 ? (
                                                                        filteredProducts.flatMap((product, index) => {
                                                                            const rows = [];

                                                                            // Parent product row (only if stock > 0)
                                                                            if (product.stock > 0) {
                                                                                rows.push(
                                                                                    <tr key={`parent-${product.id}`}>
                                                                                        <td>{index + 1}</td>
                                                                                        <td><img src={`${import.meta.env.VITE_APP_IMAGE}${product.image}`} style={{ width: "50px", height: "50px" }} alt={product.name} /></td>
                                                                                        <td>{product.name}</td>
                                                                                        <td>₹{product.selling_price?.toFixed(2)}</td>
                                                                                        <td>{product.stock}</td>
                                                                                        <td>{product.locked_stock}</td>
                                                                                        <td>
                                                                                            <Input
                                                                                                type="number"
                                                                                                min="1"
                                                                                                max={product.stock}
                                                                                                value={quantity[product.id] || 1}
                                                                                                onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                                                                                                className="form-control"
                                                                                            />
                                                                                        </td>
                                                                                        <td>
                                                                                            <Button color="success" size="sm" onClick={() => addToItem(product)} disabled={product.stock === 0}>
                                                                                                Add
                                                                                            </Button>
                                                                                        </td>
                                                                                    </tr>
                                                                                );
                                                                            }

                                                                            // Variant rows (only if stock > 0)
                                                                            if (Array.isArray(product.variantIDs)) {
                                                                                product.variantIDs.forEach((variant, variantIndex) => {
                                                                                    if (variant.stock > 0) {
                                                                                        rows.push(
                                                                                            <tr key={`variant-${variant.id}`}>
                                                                                                <td>{index + 1}.{variantIndex + 1}</td>
                                                                                                <td><img src={`${import.meta.env.VITE_APP_IMAGE}${variant.image}`} style={{ width: "50px", height: "50px" }} alt={variant.name} /></td>
                                                                                                <td>{variant.name}</td>
                                                                                                <td>₹{variant.selling_price?.toFixed(2)}</td>
                                                                                                <td>{variant.stock}</td>
                                                                                                <td>{variant.locked_stock}</td>
                                                                                                <td>
                                                                                                    <Input
                                                                                                        type="number"
                                                                                                        min="1"
                                                                                                        max={variant.stock}
                                                                                                        value={quantity[variant.id] || 1}
                                                                                                        onChange={(e) => handleQuantityChange(variant.id, e.target.value)}
                                                                                                        className="form-control"
                                                                                                    />
                                                                                                </td>
                                                                                                <td>
                                                                                                    <Button color="success" size="sm" onClick={() => addToItem(product, variant)} disabled={variant.stock === 0}>
                                                                                                        Add
                                                                                                    </Button>
                                                                                                </td>
                                                                                            </tr>
                                                                                        );
                                                                                    }
                                                                                });
                                                                            }

                                                                            return rows;
                                                                        })
                                                                    ) : (
                                                                        <tr>
                                                                            <td colSpan="7" className="text-center">
                                                                                No products found.
                                                                            </td>
                                                                        </tr>
                                                                    )}
                                                                </tbody>
                                                            </Table>
                                                        </>
                                                    )}
                                                </ModalBody>
                                            </Modal>
                                            <CardTitle className="h4">Order table</CardTitle>
                                            <div className="table-responsive">
                                                <Table className="table table-bordered table-striped mb-0">
                                                    <thead>
                                                        <tr className="table-header">
                                                            <th>ID</th>
                                                            <th>Image</th>
                                                            <th>Name</th>
                                                            <th>Description</th>
                                                            <th>Actual Price</th>
                                                            <th>Rate</th>
                                                            <th>Tax %</th>
                                                            <th>Tax Amount</th>
                                                            <th>Quantity</th>
                                                            <th>Price</th>
                                                            <th>Discount</th>
                                                            <th>Total Amount</th>
                                                            {showRackDetails && <th>Rack</th>}
                                                            {/* {canEditOrder && <th>Remove</th>} */}
                                                            {/* {canModifyOrder && <th>Remove</th>} */}
                                                            {/* {canModifyOrderTable && <th>Remove</th>} */}
                                                            {canModifyOrderTable && !isOrderFieldsDisabled && <th>Remove</th>}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {orderItems.map((item, index) => (
                                                            <tr key={item.id} className="table-row">
                                                                <td>{index + 1}</td>
                                                                <td className="image-cell">
                                                                    <img
                                                                        src={`${import.meta.env.VITE_APP_IMAGE}${item.image}`}
                                                                        alt={item.name}
                                                                        style={{
                                                                            width: '50px',
                                                                            height: '50px',
                                                                            objectFit: 'cover',
                                                                            borderRadius: '5px'
                                                                        }}
                                                                    />

                                                                </td>
                                                                <td>{item.name}</td>
                                                                <td>{item.description}</td>
                                                                <td>{item.rate}</td>
                                                                <td>{item.exclude_price}</td>
                                                                <td>{item.tax} %</td>
                                                                <td>
                                                                    {(
                                                                        (Number(item.rate || 0) -
                                                                            Number(item.discount || 0) -
                                                                            Number(item.exclude_price || 0)) *
                                                                        Number(item.quantity || 0)
                                                                    ).toFixed(2)}
                                                                </td>
                                                                <td>
                                                                    <Input
                                                                        type="number"
                                                                        value={item.quantity}
                                                                        // disabled={!canEditOrder}
                                                                        // disabled={isOrderFieldsDisabled || !canEditOrder}
                                                                        disabled={isOrderTableFieldsDisabled || !canEditOrder}
                                                                        onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                                                                        style={{ width: '80px' }}
                                                                    />
                                                                </td>
                                                                <td>
                                                                    <Input
                                                                        type="number"
                                                                        step="0.01"
                                                                        value={item.rate}
                                                                        // disabled={!canEditOrder}
                                                                        // disabled={isOrderFieldsDisabled || !canEditOrder}
                                                                        disabled={isOrderTableFieldsDisabled || !canEditOrder}
                                                                        onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                                                                        style={{ width: '80px' }}
                                                                    />
                                                                </td>
                                                                <td>
                                                                    <Input
                                                                        type="number"
                                                                        step="0.01"
                                                                        value={item.discount}
                                                                        // disabled={!canEditOrder}
                                                                        // disabled={isOrderFieldsDisabled || !canEditOrder}
                                                                        disabled={isOrderTableFieldsDisabled || !canEditOrder}
                                                                        onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
                                                                        style={{ width: '80px' }}
                                                                    />
                                                                </td>

                                                                <td>{((item.rate - item.discount) * item.quantity).toFixed(2)}</td>

                                                                {showRackDetails && (
                                                                    <td className="text-center" style={{ minWidth: 130 }}>
                                                                        <div className="d-flex flex-column align-items-center gap-1">
                                                                            <strong>
                                                                                {getAllocatedRackCountForTable(item)} / {Number(item.quantity)}
                                                                            </strong>

                                                                            <Button
                                                                                color="secondary"
                                                                                size="sm"
                                                                                disabled={isAddDisabled}
                                                                                onClick={() => openRackModal(item, index)}
                                                                            >
                                                                                Add / Edit Rack
                                                                            </Button>
                                                                        </div>
                                                                    </td>
                                                                )}

                                                                <td>
                                                                    {/* {canEditOrder && ( */}
                                                                    {/* {canModifyOrder && ( */}
                                                                    {/* {canModifyOrderTable && ( */}
                                                                    {canModifyOrderTable && !isOrderFieldsDisabled && (
                                                                        <Button
                                                                            color="danger"
                                                                            onClick={() => handleRemoveItem(item.id)}
                                                                        >
                                                                            Remove
                                                                        </Button>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                        {/* Total Row */}
                                                        <tr className="total-row">
                                                            <td colSpan="8" className="text-end font-weight-bold">Totals:</td>

                                                            {/* <td></td>
                                                            <td></td>
                                                            <td></td> */}
                                                            {/* <td></td> */}
                                                            <td className="font-weight-bold">
                                                                {orderItems.reduce((acc, item) => acc + parseInt(item.quantity), 0)}
                                                            </td>
                                                            <td></td>
                                                            <td className="font-weight-bold">
                                                                {orderItems.reduce((acc, item) => acc + parseInt(item.discount * item.quantity), 0)}
                                                            </td>
                                                            <td className="font-weight-bold">
                                                                {orderItems.reduce((acc, item) =>
                                                                    acc + ((item.rate - item.discount) * item.quantity), 0).toFixed(2)}
                                                            </td>
                                                            <td></td>
                                                            <td></td>
                                                        </tr>
                                                    </tbody>
                                                </Table>

                                                <Modal isOpen={rackModalOpen} toggle={closeRackModal} size="lg">
                                                    <ModalHeader toggle={closeRackModal}>
                                                        {rackItemCtx ? `Rack Details for ${rackItemCtx.item.name}` : "Rack Details"}
                                                    </ModalHeader>
                                                    <ModalBody>
                                                        {!rackItemCtx ? (
                                                            <div className="text-center">Loading...</div>
                                                        ) : (
                                                            (() => {
                                                                const item = rackItemCtx.item;

                                                                // Parse racks exactly like you already do
                                                                let racks = [];
                                                                try {
                                                                    if (item.products && typeof item.products === "string" && item.products.trim().startsWith("[")) {
                                                                        const fixedJson = item.products.replace(/'/g, '"');
                                                                        racks = JSON.parse(fixedJson);
                                                                    } else if (Array.isArray(item.products)) {
                                                                        racks = item.products;
                                                                    }
                                                                } catch { racks = []; }

                                                                const usableRacks = (racks || []).filter(r => r.usability === "usable");

                                                                // ---- PREFILL HELPERS (add here) ----
                                                                const saved = Array.isArray(item.rack_details) ? item.rack_details : [];

                                                                const prefillFor = (rack) => {
                                                                    const hit = saved.find(
                                                                        s =>
                                                                            Number(s.rack_id) === Number(rack.rack_id) &&
                                                                            String(s.column_name) === String(rack.column_name)
                                                                    );
                                                                    return Number(hit?.quantity || 0);
                                                                };

                                                                const getCurrentQty = (rackIdx, rack) =>
                                                                    Number(
                                                                        (rackSelections[item.id]?.[rackIdx] ?? prefillFor(rack)) || 0
                                                                    );

                                                                const totalSelected = usableRacks.reduce(
                                                                    (sum, r, i) => sum + getCurrentQty(i, r),
                                                                    0
                                                                );
                                                                const remaining = Math.max(0, Number(item.quantity) - totalSelected);
                                                                // -------------------------------------


                                                                if (!usableRacks.length) return <div>No rack details available.</div>;

                                                                // const totalSelected = Object.values(rackSelections[item.id] || {})
                                                                //     .reduce((a, b) => a + (Number(b) || 0), 0);
                                                                // const remaining = Math.max(0, Number(item.quantity) - totalSelected);

                                                                return (
                                                                    <>
                                                                        <div className="mb-2">
                                                                            <strong className="text-danger">Remaining to allocate: {remaining}</strong>
                                                                        </div>

                                                                        <Table bordered striped responsive className="mb-3">
                                                                            <thead>
                                                                                <tr>
                                                                                    <th>#</th>
                                                                                    <th>Column Name</th>
                                                                                    <th>Rack Name</th>
                                                                                    <th>Usability</th>
                                                                                    <th>Available Stock</th>
                                                                                    <th>Locked Stock</th>
                                                                                    <th>Select Qty</th>
                                                                                </tr>
                                                                            </thead>

                                                                            <tbody>
                                                                                {usableRacks.map((rack, rackIdx) => {
                                                                                    const rackStock = Number(rack.rack_stock) || 0;
                                                                                    const rackLock = Number(rack.rack_lock) || 0;

                                                                                    const isFullyLocked = rackStock === rackLock; // condition

                                                                                    // const currentForRack = rackSelections[item.id]?.[rackIdx] ?? 0;
                                                                                    const currentForRack = getCurrentQty(rackIdx, rack);


                                                                                    return (
                                                                                        <tr
                                                                                            key={rack.column_name || rackIdx}
                                                                                            style={isFullyLocked ? { backgroundColor: "#f8d7da", color: "#721c24" } : {}}
                                                                                        >
                                                                                            <td>{rackIdx + 1}</td>
                                                                                            <td>{rack.column_name}</td>
                                                                                            <td>{rack.rack_name}</td>
                                                                                            <td>{rack.usability}</td>
                                                                                            <td>{rackStock}</td>
                                                                                            <td>{rackLock}</td>
                                                                                            <td style={{ width: 120 }}>
                                                                                                {/* <Input
                                                                                                    type="number"
                                                                                                    min={0}
                                                                                                    value={currentForRack}
                                                                                                    disabled={isFullyLocked}              // disable input
                                                                                                    onChange={e =>
                                                                                                        setRackQtyCapped(item, rackIdx, e.target.value, rackStock - rackLock)
                                                                                                    }
                                                                                                /> */}
                                                                                                <Input
                                                                                                    type="number"
                                                                                                    min={0}
                                                                                                    value={currentForRack}
                                                                                                    disabled={isFullyLocked && currentForRack === 0}
                                                                                                    onChange={(e) =>
                                                                                                        setRackQtyCapped(
                                                                                                            item,
                                                                                                            rackIdx,
                                                                                                            e.target.value,
                                                                                                            rackStock - rackLock + currentForRack
                                                                                                        )
                                                                                                    }
                                                                                                />
                                                                                            </td>
                                                                                        </tr>
                                                                                    );
                                                                                })}
                                                                            </tbody>
                                                                        </Table>
                                                                    </>
                                                                );
                                                            })()
                                                        )}
                                                        <div className="d-flex justify-content-end gap-2">
                                                            <Button color="light" onClick={closeRackModal}>Cancel</Button>
                                                            {/* <Button
                                                                color="primary"
                                                                disabled={isAddDisabled}
                                                                onClick={async () => {
                                                                    const item = rackItemCtx.item;
                                                                    let racks = [];
                                                                    try {
                                                                        if (item.products && typeof item.products === "string" && item.products.trim().startsWith("[")) {
                                                                            const fixedJson = item.products.replace(/'/g, '"');
                                                                            racks = JSON.parse(fixedJson);
                                                                        } else if (Array.isArray(item.products)) {
                                                                            racks = item.products;
                                                                        }
                                                                    } catch { racks = []; }
                                                                    const usableRacks = (racks || []).filter(r => r.usability === "usable");

                                                                    const saved = Array.isArray(item.rack_details) ? item.rack_details : [];

                                                                    const getQty = (rackIdx, rack) =>
                                                                        rackSelections[item.id]?.[rackIdx] ??
                                                                        saved.find(
                                                                            s =>
                                                                                Number(s.rack_id) === Number(rack.rack_id) &&
                                                                                s.column_name === rack.column_name
                                                                        )?.quantity ??
                                                                        0;

                                                                    const rack_details = usableRacks
                                                                        .map((r, rackIdx) => ({
                                                                            rack_id: r.rack_id,
                                                                            rack_name: r.rack_name ?? "",
                                                                            column_name: r.column_name,
                                                                            quantity: Number(getQty(rackIdx, r)),
                                                                        }))
                                                                        .filter(r => r.quantity > 0);

                                                                    await updateCartProduct(item.id, {
                                                                        quantity: item.quantity,
                                                                        discount: item.discount,
                                                                        rate: item.rate,
                                                                        rack_details,
                                                                    });
                                                                    await fetchOrderData();
                                                                    toast.success("Rack details saved!");
                                                                    closeRackModal();
                                                                }}
                                                            >
                                                                Save Rack Details
                                                            </Button> */}
                                                            <Button
                                                                color="primary"
                                                                disabled={isAddDisabled}
                                                                onClick={async () => {
                                                                    const item = rackItemCtx.item;

                                                                    // ---------- BEFORE snapshot ----------
                                                                    const beforeRacks = Array.isArray(item.rack_details)
                                                                        ? item.rack_details.map(r => ({
                                                                            rack_id: r.rack_id,
                                                                            rack_name: r.rack_name,
                                                                            column_name: r.column_name,
                                                                            quantity: Number(r.quantity),
                                                                        }))
                                                                        : [];

                                                                    // ---------- BUILD AFTER rack_details ----------
                                                                    let racks = [];
                                                                    try {
                                                                        if (typeof item.products === "string") {
                                                                            racks = JSON.parse(item.products.replace(/'/g, '"'));
                                                                        } else if (Array.isArray(item.products)) {
                                                                            racks = item.products;
                                                                        }
                                                                    } catch { racks = []; }

                                                                    const usableRacks = racks.filter(r => r.usability === "usable");

                                                                    const afterRacks = usableRacks
                                                                        .map((r, rackIdx) => ({
                                                                            rack_id: r.rack_id,
                                                                            rack_name: r.rack_name ?? "",
                                                                            column_name: r.column_name,
                                                                            quantity: Number(rackSelections[item.id]?.[rackIdx] ?? 0),
                                                                        }))
                                                                        .filter(r => r.quantity > 0);

                                                                    // ---------- SAVE rack details ----------
                                                                    await updateCartProduct(item.id, {
                                                                        quantity: item.quantity,
                                                                        discount: item.discount,
                                                                        rate: item.rate,
                                                                        rack_details: afterRacks,
                                                                    });

                                                                    // ---------- WRITE DATALOG ----------
                                                                    await writeRackChangeLog(item, beforeRacks, afterRacks);

                                                                    await fetchOrderData();
                                                                    toast.success("Rack details saved!");
                                                                    closeRackModal();
                                                                }}
                                                            >
                                                                Save Rack Details
                                                            </Button>

                                                        </div>
                                                    </ModalBody>
                                                </Modal>

                                                <div className="container mt-5">
                                                    {/* Invoice Header */}
                                                    <div className="row">
                                                        <div className="col-12 text-center mb-4">
                                                            <h3 className="text-primary">Invoice</h3>
                                                        </div>
                                                    </div>
                                                    <div className="row">
                                                        {/* Bank Details Section */}
                                                        <div className="col-md-6 mb-4">
                                                            <h5 className="mb-3" style={{ fontWeight: "600", color: "#333" }}>Bank Details</h5>
                                                            <Table className="table table-bordered" style={{ border: "2px solid #000" }}>
                                                                <tbody>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ width: "40%", backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Bank A/C</th>
                                                                        <td style={{ fontWeight: "500" }}>{bankDetails.accountNumber}</td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>
                                                                            Bank Name
                                                                        </th>
                                                                        <td style={{ fontWeight: "500" }}>
                                                                            <select
                                                                                className="form-select"
                                                                                value={selectedBank}
                                                                                disabled={!canEditOrder}
                                                                                onChange={(e) => {
                                                                                    const selectedId = parseInt(e.target.value);
                                                                                    setSelectedBank(selectedId);
                                                                                    const selected = banks.find((b) => b.id === selectedId);
                                                                                    if (selected) {
                                                                                        setBankDetails({
                                                                                            id: selected.id,
                                                                                            name: selected.name,
                                                                                            accountNumber: selected.account_number,
                                                                                            ifscCode: selected.ifsc_code,
                                                                                            Branch: selected.branch,
                                                                                        });
                                                                                    }
                                                                                }}
                                                                            >
                                                                                <option value="">Select a bank</option>
                                                                                {banks.map((bank) => (
                                                                                    <option key={bank.id} value={bank.id}>
                                                                                        {bank.name}
                                                                                    </option>
                                                                                ))}
                                                                            </select>
                                                                        </td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Bank IFSC</th>
                                                                        <td style={{ fontWeight: "500" }}>{bankDetails.ifscCode}</td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Branch</th>
                                                                        <td style={{ fontWeight: "500" }}>{bankDetails.Branch}</td>
                                                                    </tr>
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                        {/* Summary Section */}
                                                        <div className="col-md-6 mb-4">
                                                            <h5 className="mb-3" style={{ fontWeight: "600", color: "#333" }}>Billing Summary</h5>
                                                            <Table className="table table-bordered" style={{ border: "2px solid #000" }}>
                                                                <tbody>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ width: "60%", backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Discounted Amount</th>
                                                                        <td style={{ fontWeight: "500" }}>${totalDiscountAmount.toFixed(2)}</td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Net Amount</th>
                                                                        <td style={{ fontWeight: "500" }}>${totalNetPrice.toFixed(2)}</td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Net Amount Before Tax</th>
                                                                        <td style={{ fontWeight: "500" }}>${NetAmountBeforTax.toFixed(2)}</td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Total Tax Amount</th>
                                                                        <td style={{ fontWeight: "500" }}>${TaxAmount.toFixed(2)}</td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Shipping Charge</th>
                                                                        <td>
                                                                            <input
                                                                                type="number"
                                                                                value={shippingCharge}
                                                                                disabled={!canEditShippingCharge}
                                                                                // disabled={!canModifyOrder || !accountsCanEditShippingCharge}
                                                                                onChange={(e) => setShippingCharge(Number(e.target.value))}
                                                                                style={{ width: '80px', fontWeight: "500", border: "1px solid #ccc", borderRadius: "4px", padding: "3px" }}
                                                                            />
                                                                        </td>
                                                                    </tr>
                                                                    <tr>
                                                                        <th scope="row" className="text-dark" style={{ backgroundColor: "#f1f3f5", fontWeight: "bold" }}>Total Payable Amount</th>
                                                                        <td><strong className="text-success" style={{ fontWeight: "700", fontSize: "1.2em" }}>₹{totalPayableAmountDisplay.toFixed(2)}</strong></td>
                                                                    </tr>
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            {grvData.length > 0 && (
                                                <Card className="mt-4 border-danger">
                                                    <CardBody>
                                                        <CardTitle className="text-danger">
                                                            Goods Return Voucher (GRV)
                                                        </CardTitle>

                                                        <Table bordered responsive>
                                                            <thead className="table-light">
                                                                <tr>
                                                                    <th>#</th>
                                                                    <th>Invoice</th>
                                                                    <th>Product</th>
                                                                    <th>Quantity</th>
                                                                    <th>Price</th>
                                                                    <th>COD Amount</th>
                                                                    <th>Status</th>
                                                                    <th>Date</th>
                                                                    <th>Remark</th>
                                                                    <th>Note</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {grvData.map((g, index) => (
                                                                    <tr key={g.id}>
                                                                        <td>{index + 1}</td>
                                                                        <td>{g.invoice}</td>
                                                                        <td>{g.product}</td>
                                                                        <td>{g.quantity}</td>
                                                                        <td>₹{Number(g.price).toFixed(2)}</td>
                                                                        <td>₹{Number(g.cod_amount).toFixed(2)}</td>
                                                                        <td>
                                                                            <span
                                                                                className={`badge ${g.status === "Approved"
                                                                                    ? "bg-success"
                                                                                    : g.status === "Waiting For Approval"
                                                                                        ? "bg-warning text-dark"
                                                                                        : "bg-secondary"
                                                                                    }`}
                                                                            >
                                                                                {g.status}
                                                                            </span>
                                                                        </td>
                                                                        <td>{g.date}</td>
                                                                        <td>{g.remark}</td>
                                                                        <td>{g.note}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </Table>
                                                    </CardBody>
                                                </Card>
                                            )}
                                            <style jsx>{`
                                                .bordered-card {
                                                    border-radius: 8px;
                                                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                                                }
                                                .totals-section h5, .bank-details h5 {
                                                    font-weight: bold;
                                                    margin-bottom: 1rem;
                                                }
                                                .table-bordered th, .table-bordered td {
                                                    padding: 8px;
                                                    vertical-align: middle;
                                                }
                                            `}</style>
                                            {/* {canEditOrder && ( */}
                                            {/* {canModifyOrder && ( */}
                                            {/* {canModifyOrder &&
                                                (!isAccounts || accountsCanEditShippingCharge) && ( */}
                                            {(canModifyOrder || canEditShippingCharge) && (
                                                <div
                                                    className="mb-3 mt-3"
                                                    style={{ textAlign: "right" }}
                                                >
                                                    <Button
                                                        color="primary"
                                                        type="button"
                                                        onClick={handleSubmit}
                                                    >
                                                        Submit
                                                    </Button>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                    <style jsx>{`
                                        .bordered-card {
                                            border-radius: 8px;
                                            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                                        }
                                        .table-header {
                                            background-color: #f8f9fa;
                                            font-weight: bold;
                                        }
                                        .table-row:hover {
                                            background-color: #f1f1f1;
                                        }
                                        .image-cell {
                                            text-align: center;
                                        }
                                        .total-row {
                                            background-color: #f1f1f1;
                                            font-weight: bold;
                                        }
                                    `}</style>
                                </Col>
                                <AddProduct
                                    isOpen={modalOpen}
                                    toggle={toggleModal}
                                />
                            </Card>
                        </Col>
                        <Col xl={12}>
                            <PaymentImages status={formik.values.status} />
                            <Paymentrecipent
                                billingPhone={billingAddress.phone}
                                customerId={customerId}
                                totalPayableAmountDisplay={totalPayableAmountDisplay}
                            />
                            <Information refreshData={fetchOrderData} hasUnallocated={hasUnallocated} />
                            <Row>
                                <Col xl={12}>
                                    <Card>
                                        <CardBody>
                                            <CardTitle className="mb-4">DOWNLOAD BILLS AND INVOICE</CardTitle>
                                            <Row>
                                                <Col md={4}>
                                                    <div className="d-flex align-items-center mb-3">
                                                        <button
                                                            type="button"
                                                            className="btn btn-primary w-100"
                                                            onClick={() => handleDownloadAddress()}
                                                        >
                                                            Download address
                                                        </button>
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="d-flex align-items-center mb-3">
                                                        <button
                                                            type="button"
                                                            className="btn btn-secondary w-100"
                                                            onClick={() => handleDownloadInvoice()}
                                                        >
                                                            Download Invoice
                                                        </button>
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="d-flex align-items-center mb-3">
                                                        <button
                                                            type="button"
                                                            className="btn btn-info w-100"
                                                            onClick={() => handleDownloadDeliveryNote()}
                                                        >
                                                            Download Delivery Note
                                                        </button>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        </Col>
                    </Row>
                    <ToastContainer />
                </Container>
            </div >
        </React.Fragment >
    );
};

export default FormLayouts;
