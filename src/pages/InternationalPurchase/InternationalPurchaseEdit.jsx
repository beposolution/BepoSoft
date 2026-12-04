import React, {
    useEffect,
    useState,
    useMemo
} from "react";
import axios from "axios";
import Select from "react-select";
import {
    useParams,
    useNavigate,
    useLocation
} from "react-router-dom";
import {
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
    Alert,
    Table,
    Form
} from "reactstrap";
import Breadcrumbs from "../../components/Common/Breadcrumb";
import { createAuditLog } from "../../services/auditService";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const initialForm = {
    buyer: "",
    date: "",
    supplierCompany: "",
    supplierName: "",
    supplierEmail: "",
    supplierPhone: "",
    supplierAddress: "",
    supplierCountry: "",
    description: ""
};

const createEmptyItem = () => ({
    rowKey: crypto.randomUUID(),
    id: null,
    product_name: "",
    color: "",
    size: "",
    total_pcs: "",
    unit_price: "",
    image: "",
    imageFile: null,
    note: ""
});

const ImagePreview = ({ file, image }) => {

    const [preview, setPreview] = useState("");

    useEffect(() => {

        if (!file) {
            setPreview("");
            return;
        }

        const url = URL.createObjectURL(file);

        setPreview(url);

        return () => URL.revokeObjectURL(url);

    }, [file]);

    const getImageUrl = (path) => {

        if (!path) return "";

        if (/^https?:\/\//i.test(path)) {
            return path;
        }

        const imageBase =
            import.meta.env.VITE_APP_IMAGE || "";

        return (
            `${imageBase.replace(/\/+$/, "")}/` +
            `${path.replace(/^\/+/, "")}`
        );
    };

    const source = preview || getImageUrl(image);

    if (!source) {
        return (
            <div
                className="border rounded bg-light d-flex align-items-center justify-content-center"
                style={{
                    width: "85px",
                    height: "85px"
                }}
            >
                <i className="bx bx-image text-muted font-size-24" />
            </div>
        );
    }

    return (
        <img
            src={source}
            alt="Purchase product"
            className="border rounded"
            style={{
                width: "85px",
                height: "85px",
                objectFit: "contain",
                backgroundColor: "#ffffff"
            }}
        />
    );
};

const InternationalPurchaseEdit = () => {

    const { id } = useParams();

    const navigate = useNavigate();
    const location = useLocation();

    const sourcePath = location.state?.returnTo;
    const returnPath = typeof sourcePath === "string" &&
        sourcePath.startsWith("/") &&
        !sourcePath.startsWith("//") &&
        !sourcePath.includes("\\") &&
        !sourcePath.startsWith("/international-purchase/edit/")
        ? sourcePath
        : "/approved-international-purchase";

    const token = localStorage.getItem("token");

    const baseUrl = import.meta.env.VITE_APP_KEY;

    const [purchase, setPurchase] = useState(null);

    const isPurchaseReadOnly = ["approved", "rejected"].includes(
        String(purchase?.status ?? "").trim().toLowerCase()
    );

    const [formData, setFormData] = useState({
        ...initialForm
    });

    const [items, setItems] = useState([]);

    const [companies, setCompanies] = useState([]);

    const [countryCodes, setCountryCodes] = useState([]);

    const [loading, setLoading] = useState(true);

    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");

    const [validationErrors, setValidationErrors] =
        useState(null);

    const [refreshKey, setRefreshKey] = useState(0);

    const [dirty, setDirty] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState("");
    const [statusUpdating, setStatusUpdating] = useState(false);

    // ==========================================
    // PAGE TITLE
    // ==========================================

    useEffect(() => {

        document.title =
            "Edit International Purchase | Beposoft";

    }, []);

    // ==========================================
    // LOAD PURCHASE INTO FORM
    // ==========================================

    const loadPurchaseData = (data) => {

        console.log("Purchase Status:", data.status);
        console.log("Can Approve:", data.can_approve);
        console.log("Can Reject:", data.can_reject);
        console.log("Ordered By:", data.ordered_by);
        console.log("Approval Count:", data.approval_count);
        console.log("Already Approved:", data.is_approved_by_me);

        setPurchase(data);

        setFormData({
            buyer: data.buyer ?? "",
            date: data.date || "",
            supplierCompany: data.supplierCompany || "",
            supplierName: data.supplierName || "",
            supplierEmail: data.supplierEmail || "",
            supplierPhone: data.supplierPhone || "",
            supplierAddress: data.supplierAddress || "",
            supplierCountry: data.supplierCountry ?? "",
            description: data.description || ""
        });

        setItems(
            (data.items || []).map((item) => ({
                rowKey: `existing-${item.id}`,
                id: item.id,
                product_name: item.product_name || "",
                color: item.color || "",
                size: item.size || "",
                total_pcs: item.total_pcs ?? "",
                unit_price: item.unit_price ?? "",
                image: item.image || "",
                imageFile: null,
                note: item.note || ""
            }))
        );

        setDirty(false);
    };

    // ==========================================
    // GET PURCHASE DETAILS
    // ==========================================

    useEffect(() => {

        const controller = new AbortController();

        const fetchData = async () => {

            setLoading(true);
            setError("");
            setValidationErrors(null);

            if (!token) {

                setError("Authentication required.");
                setLoading(false);

                return;
            }

            if (!id || !/^\d+$/.test(id)) {

                setError("Invalid purchase ID.");
                setLoading(false);

                return;
            }

            const config = {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                signal: controller.signal
            };

            try {

                const [
                    purchaseResponse,
                    companyResponse,
                    countryResponse
                ] = await Promise.all([

                    axios.get(
                        `${baseUrl}international/purchase/${id}/item/`,
                        config
                    ),

                    axios.get(
                        `${baseUrl}company/data/`,
                        config
                    ),

                    axios.get(
                        `${baseUrl}country/codes/`,
                        config
                    )

                ]);

                if (controller.signal.aborted) return;

                if (
                    purchaseResponse.data.status !== "success" ||
                    !purchaseResponse.data.data
                ) {

                    throw new Error(
                        purchaseResponse.data.message ||
                        "Failed to fetch purchase."
                    );
                }

                setCompanies(
                    companyResponse.data.data || []
                );

                setCountryCodes(
                    countryResponse.data.data || []
                );

                loadPurchaseData(
                    purchaseResponse.data.data
                );

            } catch (error) {

                if (
                    axios.isCancel(error) ||
                    controller.signal.aborted
                ) {
                    return;
                }

                console.error(
                    "Error fetching international purchase:",
                    error.response?.data || error
                );

                setError(
                    error.response?.data?.message ||
                    error.message ||
                    "Failed to fetch international purchase."
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchData();

        return () => controller.abort();

    }, [
        id,
        token,
        baseUrl,
        refreshKey
    ]);

    // ==========================================
    // BUYER OPTIONS
    // ==========================================

    const companyOptions = useMemo(() => {

        return companies.map((company) => ({
            value: String(company.id),
            label: company.name
        }));

    }, [companies]);

    // ==========================================
    // COUNTRY OPTIONS
    // ==========================================

    const countryOptions = useMemo(() => {

        return countryCodes.map((country) => ({
            value: String(country.id),

            label: country.country_code
                ? `${country.country_name || ""} (${country.country_code})`
                : country.country_name || "Unknown Country"
        }));

    }, [countryCodes]);

    const selectStyles = {

        control: (provided, state) => ({
            ...provided,
            minHeight: "38px",

            borderColor: state.isFocused
                ? "#556ee6"
                : "#ced4da",

            boxShadow: state.isFocused
                ? "0 0 0 1px #556ee6"
                : "none"
        }),

        menuPortal: (provided) => ({
            ...provided,
            zIndex: 9999
        })
    };

    // ==========================================
    // FORM FIELD UPDATE
    // ==========================================

    const handleChange = (field, value) => {

        if (isPurchaseReadOnly) return;

        setFormData((previous) => ({
            ...previous,
            [field]: value
        }));

        setDirty(true);
    };

    // ==========================================
    // UPDATE PRODUCT ITEM
    // ==========================================

    const handleItemChange = (
        rowKey,
        field,
        value
    ) => {

        if (isPurchaseReadOnly) return;

        setItems((previous) =>

            previous.map((item) =>

                item.rowKey === rowKey

                    ? {
                        ...item,
                        [field]: value
                    }

                    : item
            )
        );

        setDirty(true);
    };

    // ==========================================
    // ADD NEW PRODUCT
    // ==========================================

    const addItem = () => {

        if (isPurchaseReadOnly) return;

        setItems((previous) => [
            ...previous,
            createEmptyItem()
        ]);

        setDirty(true);
    };

    // ==========================================
    // REMOVE PRODUCT
    // ==========================================

    const removeItem = (rowKey) => {

        if (isPurchaseReadOnly) return;

        if (items.length <= 1) {

            toast.warning(
                "At least one purchase item is required."
            );

            return;
        }

        const item = items.find(
            (item) => item.rowKey === rowKey
        );

        if (item?.id) {

            const confirmed = window.confirm(
                "Remove this existing product? It will be permanently deleted when you save the purchase."
            );

            if (!confirmed) return;
        }

        setItems((previous) =>
            previous.filter(
                (item) => item.rowKey !== rowKey
            )
        );

        setDirty(true);
    };

    // ==========================================
    // PRODUCT IMAGE UPLOAD
    // ==========================================

    const handleImageChange = (rowKey, event) => {

        if (isPurchaseReadOnly) return;

        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {

            toast.error(
                "Please select a valid image file."
            );

            event.target.value = "";

            return;
        }

        handleItemChange(
            rowKey,
            "imageFile",
            file
        );
    };

    // ==========================================
    // CALCULATE PRODUCT TOTAL
    // ==========================================

    const getItemTotal = (item) => {

        const quantity = Number(item.total_pcs) || 0;

        const unitPrice = Number(item.unit_price) || 0;

        return quantity * unitPrice;
    };

    // ==========================================
    // CALCULATE GRAND TOTAL
    // ==========================================

    const totalQuantity = useMemo(() => {

        return items.reduce(
            (sum, item) =>
                sum + (Number(item.total_pcs) || 0),
            0
        );

    }, [items]);

    const grandTotal = useMemo(() => {

        return items.reduce(
            (sum, item) =>
                sum + getItemTotal(item),
            0
        );

    }, [items]);

    const formatAmount = (amount) => {

        return (Number(amount) || 0).toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        );
    };

    // ==========================================
    // VALIDATE FORM
    // ==========================================

    const validateForm = () => {

        if (!formData.date) {

            toast.error("Please select purchase date.");

            return false;
        }

        if (!formData.buyer) {

            toast.error("Please select a buyer.");

            return false;
        }

        if (!formData.supplierCompany.trim()) {

            toast.error("Please enter supplier company.");

            return false;
        }

        if (!formData.supplierCountry) {

            toast.error("Please select supplier country.");

            return false;
        }

        if (items.length === 0) {

            toast.error(
                "At least one purchase item is required."
            );

            return false;
        }

        for (let index = 0; index < items.length; index++) {

            const item = items[index];

            const quantity = Number(item.total_pcs);

            const unitPrice = Number(item.unit_price);

            if (!item.product_name.trim()) {

                toast.error(
                    `Item ${index + 1}: Enter product name.`
                );

                return false;
            }

            if (
                !Number.isSafeInteger(quantity) ||
                quantity <= 0 ||
                quantity > 2147483647
            ) {

                toast.error(
                    `Item ${index + 1}: Enter a valid quantity.`
                );

                return false;
            }

            if (
                String(item.unit_price).trim() === "" ||
                !Number.isFinite(unitPrice) ||
                unitPrice < 0 ||
                !/^\d+(\.\d{1,2})?$/.test(
                    String(item.unit_price)
                )
            ) {

                toast.error(
                    `Item ${index + 1}: Enter a valid unit price with up to two decimal places.`
                );

                return false;
            }

            if (
                getItemTotal(item) > 9999999999.99
            ) {

                toast.error(
                    `Item ${index + 1}: Total price exceeds the allowed limit.`
                );

                return false;
            }
        }

        return true;
    };

    // ==========================================
    // PUT UPDATE INTERNATIONAL PURCHASE
    // ==========================================

    // Build comparable snapshots from the original and saved API records.
    const buildPurchaseAuditSnapshot = (data) => {
        const buyer = companies.find(
            (company) => String(company.id) === String(data.buyer)
        );
        const country = countryCodes.find(
            (entry) => String(entry.id) === String(data.supplierCountry)
        );
        const auditItems = (data.items || []).map((item) => ({
            id: item.id ?? null,
            product_name: item.product_name ?? "",
            color: item.color ?? "",
            size: item.size ?? "",
            total_pcs: Number(item.total_pcs) || 0,
            unit_price: (Number(item.unit_price) || 0).toFixed(2),
            total_price: getItemTotal(item).toFixed(2),
            image: item.image ?? "",
            note: item.note ?? ""
        }));

        return {
            purchase_id: data.id ?? Number(id),
            invoice: data.invoice ?? "",
            buyer_id: data.buyer ?? null,
            buyer: buyer?.name ?? data.buyer ?? "",
            date: data.date ?? "",
            supplierCompany: data.supplierCompany ?? "",
            supplierName: data.supplierName ?? "",
            supplierEmail: data.supplierEmail ?? "",
            supplierPhone: data.supplierPhone ?? "",
            supplierAddress: data.supplierAddress ?? "",
            supplierCountry_id: data.supplierCountry ?? null,
            supplierCountry: country?.country_name ?? country?.country_code ?? data.supplierCountry ?? "",
            description: data.description ?? "",
            status: data.status ?? "",
            total_products: auditItems.length,
            total_pieces: auditItems.reduce((sum, item) => sum + item.total_pcs, 0),
            grand_total: auditItems.reduce((sum, item) => sum + Number(item.total_price), 0).toFixed(2),
            items: auditItems
        };
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (isPurchaseReadOnly) return;

        if (saving || statusUpdating || loading || !purchase) return;

        if (!validateForm()) return;

        const confirmed = window.confirm(
            "Are you sure you want to update this international purchase?"
        );

        if (!confirmed) return;

        setSaving(true);
        setValidationErrors(null);

        try {

            const payload = new FormData();

            // Purchase details

            Object.entries(formData).forEach(
                ([field, value]) => {

                    payload.append(
                        field,
                        value ?? ""
                    );
                }
            );

            // Purchase products

            const productItems = items.map(
                (item, index) => {

                    const product = {
                        product_name: item.product_name.trim(),
                        color: item.color,
                        size: item.size,
                        total_pcs: Number(item.total_pcs),
                        unit_price: Number(
                            item.unit_price
                        ).toFixed(2),
                        note: item.note
                    };

                    // Existing product ID

                    if (item.id) {
                        product.id = item.id;
                    }

                    // New image upload

                    if (item.imageFile) {

                        payload.append(
                            `item_image_${index}`,
                            item.imageFile
                        );
                    }

                    return product;
                }
            );

            payload.append(
                "items",
                JSON.stringify(productItems)
            );

            const response = await axios.put(

                `${baseUrl}international/purchase/${id}/item/`,

                payload,

                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.data.status === "success") {

                const updatedPurchase = response.data.data;

                // Log only successful updates, before replacing the original state.
                try {
                    const beforeData = buildPurchaseAuditSnapshot(purchase);
                    const afterData = buildPurchaseAuditSnapshot(updatedPurchase);
                    afterData.updated_user = localStorage.getItem("name") || "";
                    afterData.added_items = afterData.items.filter(
                        (item) => item.id != null && !beforeData.items.some(
                            (previous) => String(previous.id) === String(item.id)
                        )
                    );
                    afterData.deleted_items = beforeData.items.filter(
                        (item) => item.id != null && !afterData.items.some(
                            (current) => String(current.id) === String(item.id)
                        )
                    );
                    afterData.image_uploads = items.filter((item) => item.imageFile).map((item) => ({
                        item_id: item.id ?? null,
                        product_name: item.product_name.trim(),
                        previous_image: item.image || "",
                        uploaded_filename: item.imageFile.name
                    }));

                    const auditCreated = await createAuditLog({
                        action: "international_purchase_updated_website",
                        beforeData,
                        afterData
                    });

                    if (!auditCreated) {
                        toast.warning("Purchase updated, but audit log could not be saved.");
                    }
                } catch (auditError) {
                    console.error("International purchase audit error:", auditError);
                    toast.warning("Purchase updated, but audit log could not be saved.");
                }

                loadPurchaseData(updatedPurchase);

                toast.success(
                    response.data.message ||
                    "International purchase updated successfully."
                );

            } else {

                setValidationErrors(
                    response.data.errors || null
                );

                toast.error(
                    response.data.message ||
                    "Failed to update purchase."
                );
            }

        } catch (error) {

            console.error(
                "International purchase update error:",
                error.response?.data || error
            );

            setValidationErrors(
                error.response?.data?.errors || null
            );

            toast.error(
                error.response?.data?.message ||
                "Failed to update international purchase."
            );

        } finally {

            setSaving(false);
        }
    };

    // ==========================================
    // UPDATE PURCHASE STATUS
    // ==========================================

    const handleStatusUpdate = async () => {
        if (!purchase || purchase.status !== "pending" || saving || loading || statusUpdating) return;
        if (dirty) {
            toast.warning("Save your purchase changes before updating the status.");
            return;
        }
        if (!["confirmed", "rejected"].includes(selectedStatus)) {
            toast.warning("Please select a valid status.");
            return;
        }
        if ((selectedStatus === "confirmed" && purchase.can_confirm === false) ||
            (selectedStatus === "rejected" && purchase.can_reject === false)) {
            toast.error("You do not have permission to perform this action.");
            return;
        }
        if (!window.confirm(`Are you sure you want to mark this purchase as ${selectedStatus}?`)) return;

        setStatusUpdating(true);
        try {
            const response = await axios.put(
                `${baseUrl}international/purchase/${id}/confirm/`,
                { status: selectedStatus },
                { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
            );
            if (response.data.status === "success" && response.data.data) {
                loadPurchaseData(response.data.data);
                setSelectedStatus("");
                toast.success(response.data.message || "Purchase status updated successfully.");
            } else {
                toast.error(response.data.message || "Failed to update purchase status.");
            }
        } catch (error) {
            console.error("Purchase status update error:", error.response?.data || error);
            toast.error(error.response?.data?.message || error.response?.data?.detail || "Failed to update purchase status.");
        } finally {
            setStatusUpdating(false);
        }
    };

    // ==========================================
    // INTERNATIONAL PURCHASE APPROVAL
    // ==========================================

    const handleApprovalUpdate = async (action) => {

        if (
            !purchase ||
            purchase.status !== "confirmed" ||
            saving ||
            loading ||
            statusUpdating
        ) {
            return;
        }

        // Prevent approval when unsaved changes exist
        if (dirty) {
            toast.warning(
                "Save your purchase changes before proceeding with approval."
            );
            return;
        }

        // Validate action
        if (!["approved", "rejected"].includes(action)) {
            toast.warning("Invalid approval action.");
            return;
        }

        // Check purchase confirmation
        if (!purchase.ordered_by) {
            toast.error(
                "Purchase confirmation is required."
            );
            return;
        }

        // Check approval permissions
        if (action === "approved") {

            if (purchase.is_approved_by_me) {
                toast.warning(
                    "You have already approved this purchase."
                );
                return;
            }

            if (Number(purchase.approval_count || 0) >= 3) {
                toast.warning(
                    "All three approvals are already completed."
                );
                return;
            }

            if (purchase.can_approve !== true) {
                toast.error(
                    "You do not have permission to approve this purchase."
                );
                return;
            }
        }

        // Check rejection permission
        if (
            action === "rejected" &&
            purchase.can_reject !== true
        ) {
            toast.error(
                "You do not have permission to reject this purchase."
            );
            return;
        }

        const confirmationMessage =
            action === "approved"
                ? `Are you sure you want to approve this purchase? Approval ${Number(purchase.approval_count || 0) + 1} of 3.`
                : "Are you sure you want to reject this international purchase?";

        if (!window.confirm(confirmationMessage)) {
            return;
        }

        setStatusUpdating(true);

        try {

            const response = await axios.put(

                `${baseUrl}international/purchase/${id}/approve/`,

                {
                    status: action
                },

                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }

            );

            if (
                response.data.status === "success" &&
                response.data.data
            ) {

                // Reload purchase details and approval information
                loadPurchaseData(response.data.data);

                setSelectedStatus("");

                toast.success(
                    response.data.message ||
                    "Purchase approval updated successfully."
                );

            } else {

                toast.error(
                    response.data.message ||
                    "Failed to update purchase approval."
                );

            }

        } catch (error) {

            console.error(
                "International purchase approval error:",
                error.response?.data || error
            );

            toast.error(
                error.response?.data?.message ||
                error.response?.data?.detail ||
                "Failed to update international purchase approval."
            );

        } finally {

            setStatusUpdating(false);

        }

    };

    // ==========================================
    // BACK NAVIGATION
    // ==========================================

    const handleBack = () => {

        if (saving || statusUpdating) return;

        if (dirty) {

            const confirmed = window.confirm(
                "You have unsaved changes. Do you want to leave this page?"
            );

            if (!confirmed) return;
        }

        navigate(returnPath);
    };

    // ==========================================
    // STATUS COLOR
    // ==========================================

    const getStatusColor = (status) => {

        switch (String(status ?? "").trim().toLowerCase()) {

            case "approved":
                return "success";

            case "confirmed":
                return "primary";

            case "rejected":
                return "danger";

            default:
                return "warning";
        }
    };

    // ==========================================
    // RENDER INPUT FIELD
    // ==========================================

    const renderInput = (
        label,
        field,
        type = "text",
        required = false
    ) => (

        <FormGroup>

            <Label
                htmlFor={field}
                className="fw-semibold"
            >
                {label}

                {required && (
                    <span className="text-danger ms-1">
                        *
                    </span>
                )}

            </Label>

            <Input
                id={field}
                type={type}
                value={formData[field] ?? ""}
                onChange={(event) =>
                    handleChange(
                        field,
                        event.target.value
                    )
                }
                disabled={saving || statusUpdating || isPurchaseReadOnly}
                required={required}
                placeholder={`Enter ${label.toLowerCase()}`}
            />

        </FormGroup>
    );

    // ==========================================
    // LOADING STATE
    // ==========================================

    if (loading) {

        return (

            <div className="page-content">

                <div className="container-fluid">

                    <Breadcrumbs
                        title="International Purchase"
                        breadcrumbItem="EDIT PURCHASE"
                    />

                    <Card>

                        <CardBody className="text-center py-5">

                            <Spinner color="primary" />

                            <p className="text-muted mt-3 mb-0">
                                Loading international purchase...
                            </p>

                        </CardBody>

                    </Card>

                </div>

            </div>
        );
    }

    // ==========================================
    // ERROR STATE
    // ==========================================

    if (error || !purchase) {

        return (

            <div className="page-content">

                <div className="container-fluid">

                    <Breadcrumbs
                        title="International Purchase"
                        breadcrumbItem="EDIT PURCHASE"
                    />

                    <Alert color="danger">

                        {error || "Purchase not found."}

                    </Alert>

                    <Button
                        color="secondary"
                        className="me-2"
                        onClick={handleBack}
                    >
                        <i className="bx bx-arrow-back me-1" />
                        Back
                    </Button>

                    <Button
                        color="primary"
                        onClick={() =>
                            setRefreshKey(
                                (previous) => previous + 1
                            )
                        }
                    >
                        <i className="bx bx-refresh me-1" />
                        Retry
                    </Button>

                </div>

            </div>
        );
    }

    // ==========================================
    // APPROVAL CONDITIONS
    // ==========================================

    const approvalCount = Number(
        purchase.approval_count || 0
    );

    const requiredApprovals = 3;

    const approvalPercentage =
        (approvalCount / requiredApprovals) * 100;

    const canApprovePurchase =
        purchase.status === "confirmed" &&
        Boolean(purchase.ordered_by) &&
        purchase.can_approve === true &&
        !purchase.is_approved_by_me &&
        approvalCount < requiredApprovals;

    const canRejectPurchase =
        purchase.status === "confirmed" &&
        Boolean(purchase.ordered_by) &&
        purchase.can_reject === true;

    // ==========================================
    // MAIN PAGE
    // ==========================================

    return (

        <React.Fragment>

            <div className="page-content">

                <div className="container-fluid">

                    <Breadcrumbs
                        title="International Purchase"
                        breadcrumbItem="EDIT PURCHASE"
                    />

                    {/* PAGE HEADER */}

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

                        <div>

                            <h4 className="mb-1">
                                Edit International Purchase
                            </h4>

                            <span className="text-muted">
                                Invoice: {purchase.invoice}
                            </span>

                            <Badge
                                color={getStatusColor(
                                    purchase.status
                                )}
                                pill
                                className="ms-2 text-uppercase"
                            >
                                {purchase.status}
                            </Badge>

                            {dirty && (

                                <Badge
                                    color="warning"
                                    className="ms-2"
                                >
                                    Unsaved Changes
                                </Badge>

                            )}

                        </div>

                        <Button
                            color="secondary"
                            outline
                            disabled={saving || statusUpdating}
                            onClick={handleBack}
                        >
                            <i className="bx bx-arrow-back me-1" />
                            Back to Purchases
                        </Button>

                    </div>



                    {/* SUMMARY CARDS */}

                    <Row>

                        <Col xl={4} md={4}>

                            <Card>

                                <CardBody>

                                    <div className="d-flex align-items-center">

                                        <div className="flex-grow-1">

                                            <p className="text-muted mb-2">
                                                Product Items
                                            </p>

                                            <h4 className="mb-0 text-primary">
                                                {items.length}
                                            </h4>

                                        </div>

                                        <div className="avatar-sm">

                                            <span className="avatar-title bg-primary bg-soft text-primary rounded-circle font-size-24">

                                                <i className="bx bx-package" />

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
                                                Total Quantity
                                            </p>

                                            <h4 className="mb-0 text-warning">
                                                {totalQuantity}
                                            </h4>

                                        </div>

                                        <div className="avatar-sm">

                                            <span className="avatar-title bg-warning bg-soft text-warning rounded-circle font-size-24">

                                                <i className="bx bx-cube" />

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
                                                Grand Total
                                            </p>

                                            <h4 className="mb-0 text-success">
                                                {formatAmount(grandTotal)}
                                            </h4>

                                        </div>

                                        <div className="avatar-sm">

                                            <span className="avatar-title bg-success bg-soft text-success rounded-circle font-size-24">

                                                <i className="bx bx-calculator" />

                                            </span>

                                        </div>

                                    </div>

                                </CardBody>

                            </Card>

                        </Col>

                    </Row>

                    {/* VALIDATION ERRORS */}

                    {validationErrors && (

                        <Alert color="danger">

                            <h6>Validation failed</h6>

                            <pre
                                className="mb-0"
                                style={{
                                    whiteSpace: "pre-wrap"
                                }}
                            >
                                {JSON.stringify(
                                    validationErrors,
                                    null,
                                    2
                                )}
                            </pre>

                        </Alert>

                    )}

                    <Form onSubmit={handleSubmit}>

                        {/* PURCHASE DETAILS */}

                        <Card>

                            <CardBody>

                                <CardTitle className="h4 mb-4">

                                    <i className="bx bx-file me-2" />

                                    Purchase Details

                                </CardTitle>

                                <Row>

                                    <Col xl={4} md={6}>

                                        <FormGroup>

                                            <Label className="fw-semibold">
                                                Invoice Number
                                            </Label>

                                            <Input
                                                value={purchase.invoice || ""}
                                                readOnly
                                                className="bg-light"
                                            />

                                        </FormGroup>

                                    </Col>

                                    <Col xl={4} md={6}>

                                        {renderInput(
                                            "Purchase Date",
                                            "date",
                                            "date",
                                            true
                                        )}

                                    </Col>

                                    <Col xl={4} md={6}>

                                        <FormGroup>

                                            <Label className="fw-semibold">
                                                Buyer
                                                <span className="text-danger ms-1">*</span>
                                            </Label>

                                            <Select
                                                options={companyOptions}

                                                value={
                                                    companyOptions.find(
                                                        (option) =>
                                                            option.value ===
                                                            String(formData.buyer)
                                                    ) || null
                                                }

                                                onChange={(option) =>
                                                    handleChange(
                                                        "buyer",
                                                        option?.value || ""
                                                    )
                                                }

                                                placeholder="Select buyer..."
                                                isSearchable
                                                isClearable
                                                isDisabled={saving || statusUpdating || isPurchaseReadOnly}
                                                styles={selectStyles}
                                                menuPortalTarget={document.body}
                                                menuPosition="fixed"
                                            />

                                        </FormGroup>

                                    </Col>

                                </Row>

                            </CardBody>

                        </Card>

                        {/* SUPPLIER DETAILS */}

                        <Card>

                            <CardBody>

                                <CardTitle className="h4 mb-4">

                                    <i className="bx bx-buildings me-2" />

                                    Supplier Details

                                </CardTitle>

                                <Row>

                                    <Col xl={4} md={6}>

                                        {renderInput(
                                            "Supplier Company",
                                            "supplierCompany",
                                            "text",
                                            true
                                        )}

                                    </Col>

                                    <Col xl={4} md={6}>

                                        {renderInput(
                                            "Supplier Name",
                                            "supplierName"
                                        )}

                                    </Col>

                                    <Col xl={4} md={6}>

                                        {renderInput(
                                            "Supplier Email",
                                            "supplierEmail",
                                            "email"
                                        )}

                                    </Col>

                                    <Col xl={4} md={6}>

                                        {renderInput(
                                            "Supplier Phone",
                                            "supplierPhone",
                                            "tel"
                                        )}

                                    </Col>

                                    <Col xl={4} md={6}>

                                        <FormGroup>

                                            <Label className="fw-semibold">
                                                Supplier Country
                                                <span className="text-danger ms-1">*</span>
                                            </Label>

                                            <Select
                                                options={countryOptions}

                                                value={
                                                    countryOptions.find(
                                                        (option) =>
                                                            option.value ===
                                                            String(
                                                                formData.supplierCountry
                                                            )
                                                    ) || null
                                                }

                                                onChange={(option) =>
                                                    handleChange(
                                                        "supplierCountry",
                                                        option?.value || ""
                                                    )
                                                }

                                                placeholder="Select country..."
                                                isSearchable
                                                isClearable
                                                isDisabled={saving || statusUpdating || isPurchaseReadOnly}
                                                styles={selectStyles}
                                                menuPortalTarget={document.body}
                                                menuPosition="fixed"
                                            />

                                        </FormGroup>

                                    </Col>

                                    <Col xl={12}>

                                        <FormGroup>

                                            <Label className="fw-semibold">
                                                Supplier Address
                                            </Label>

                                            <Input
                                                type="textarea"
                                                rows={3}
                                                value={formData.supplierAddress}
                                                disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                onChange={(event) =>
                                                    handleChange(
                                                        "supplierAddress",
                                                        event.target.value
                                                    )
                                                }
                                            />

                                        </FormGroup>

                                    </Col>

                                    <Col xl={12}>

                                        <FormGroup>

                                            <Label className="fw-semibold">
                                                Description
                                            </Label>

                                            <Input
                                                type="textarea"
                                                rows={3}
                                                value={formData.description}
                                                disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                onChange={(event) =>
                                                    handleChange(
                                                        "description",
                                                        event.target.value
                                                    )
                                                }
                                            />

                                        </FormGroup>

                                    </Col>

                                </Row>

                            </CardBody>

                        </Card>

                        {/* PURCHASE ITEMS */}

                        <Card>

                            <CardBody>

                                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">

                                    <CardTitle className="h4 mb-0">

                                        <i className="bx bx-package me-2" />

                                        Purchase Order Items

                                    </CardTitle>

                                    <Button
                                        type="button"
                                        color="primary"
                                        disabled={saving || statusUpdating || isPurchaseReadOnly}
                                        onClick={addItem}
                                    >
                                        <i className="bx bx-plus me-1" />
                                        Add Product
                                    </Button>

                                </div>

                                <div className="table-responsive">

                                    <Table
                                        bordered
                                        className="align-middle mb-0"
                                        style={{
                                            minWidth: "1450px"
                                        }}
                                    >

                                        <thead className="table-light">

                                            <tr>

                                                <th>#</th>

                                                <th style={{ width: "200px" }}>
                                                    Image
                                                </th>

                                                <th style={{ minWidth: "250px" }}>
                                                    Product Name
                                                </th>

                                                <th style={{ minWidth: "110px" }}>
                                                    Color
                                                </th>

                                                <th style={{ minWidth: "100px" }}>
                                                    Size
                                                </th>

                                                <th style={{ minWidth: "110px" }}>
                                                    Total PCS
                                                </th>

                                                <th style={{ minWidth: "130px" }}>
                                                    Unit Price
                                                </th>

                                                <th style={{ minWidth: "130px" }}>
                                                    Total Price
                                                </th>

                                                <th style={{ minWidth: "200px" }}>
                                                    Note
                                                </th>

                                                <th>Action</th>

                                            </tr>

                                        </thead>

                                        <tbody>

                                            {items.length === 0 && (

                                                <tr>

                                                    <td
                                                        colSpan={10}
                                                        className="text-center text-muted py-4"
                                                    >
                                                        No purchase items.
                                                        Click Add Product.
                                                    </td>

                                                </tr>

                                            )}

                                            {items.map((item, index) => (

                                                <tr key={item.rowKey}>

                                                    <td>

                                                        {index + 1}

                                                        {!item.id && (

                                                            <Badge
                                                                color="info"
                                                                className="d-block mt-1"
                                                            >
                                                                New
                                                            </Badge>

                                                        )}

                                                    </td>

                                                    {/* PRODUCT IMAGE */}

                                                    <td>

                                                        <ImagePreview
                                                            file={item.imageFile}
                                                            image={item.image}
                                                        />

                                                        <Input
                                                            type="file"
                                                            accept="image/*"
                                                            bsSize="sm"
                                                            className="mt-2"
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            onChange={(event) =>
                                                                handleImageChange(
                                                                    item.rowKey,
                                                                    event
                                                                )
                                                            }
                                                        />

                                                        {item.imageFile && (

                                                            <Button
                                                                type="button"
                                                                color="link"
                                                                size="sm"
                                                                className="text-danger p-0 mt-1"
                                                                disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                                onClick={() =>
                                                                    handleItemChange(
                                                                        item.rowKey,
                                                                        "imageFile",
                                                                        null
                                                                    )
                                                                }
                                                            >
                                                                Cancel new image
                                                            </Button>

                                                        )}

                                                    </td>

                                                    {/* PRODUCT NAME */}

                                                    <td>

                                                        <Input
                                                            type="textarea"
                                                            rows={3}
                                                            value={item.product_name}
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            placeholder="Product name"
                                                            onChange={(event) =>
                                                                handleItemChange(
                                                                    item.rowKey,
                                                                    "product_name",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />

                                                    </td>

                                                    {/* COLOR */}

                                                    <td>

                                                        <Input
                                                            value={item.color}
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            placeholder="Color"
                                                            onChange={(event) =>
                                                                handleItemChange(
                                                                    item.rowKey,
                                                                    "color",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />

                                                    </td>

                                                    {/* SIZE */}

                                                    <td>

                                                        <Input
                                                            value={item.size}
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            placeholder="Size"
                                                            onChange={(event) =>
                                                                handleItemChange(
                                                                    item.rowKey,
                                                                    "size",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />

                                                    </td>

                                                    {/* QUANTITY */}

                                                    <td>

                                                        <Input
                                                            type="number"
                                                            min="1"
                                                            step="1"
                                                            value={item.total_pcs}
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            onChange={(event) =>
                                                                handleItemChange(
                                                                    item.rowKey,
                                                                    "total_pcs",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />

                                                    </td>

                                                    {/* UNIT PRICE */}

                                                    <td>

                                                        <Input
                                                            type="number"
                                                            min="0"
                                                            step="0.01"
                                                            value={item.unit_price}
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            onChange={(event) =>
                                                                handleItemChange(
                                                                    item.rowKey,
                                                                    "unit_price",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />

                                                    </td>

                                                    {/* TOTAL PRICE */}

                                                    <td>

                                                        <Input
                                                            value={formatAmount(
                                                                getItemTotal(item)
                                                            )}
                                                            readOnly
                                                            className="bg-light text-success fw-bold"
                                                        />

                                                    </td>

                                                    {/* NOTE */}

                                                    <td>

                                                        <Input
                                                            type="textarea"
                                                            rows={3}
                                                            value={item.note}
                                                            disabled={saving || statusUpdating || isPurchaseReadOnly}
                                                            placeholder="Product note"
                                                            onChange={(event) =>
                                                                handleItemChange(
                                                                    item.rowKey,
                                                                    "note",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />

                                                    </td>

                                                    {/* DELETE PRODUCT */}

                                                    <td className="text-center">

                                                        <Button
                                                            type="button"
                                                            color="danger"
                                                            outline
                                                            size="sm"
                                                            disabled={
                                                                saving ||
                                                                statusUpdating ||
                                                                isPurchaseReadOnly ||
                                                                items.length <= 1
                                                            }
                                                            onClick={() =>
                                                                removeItem(
                                                                    item.rowKey
                                                                )
                                                            }
                                                        >
                                                            <i className="bx bx-trash font-size-16" />
                                                        </Button>

                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                        <tfoot className="table-light">

                                            <tr>

                                                <td
                                                    colSpan={5}
                                                    className="text-end fw-bold"
                                                >
                                                    TOTAL
                                                </td>

                                                <td className="fw-bold">

                                                    {totalQuantity}

                                                </td>

                                                <td />

                                                <td className="text-success fw-bold">

                                                    {formatAmount(grandTotal)}

                                                </td>

                                                <td colSpan={2} />

                                            </tr>

                                        </tfoot>

                                    </Table>

                                </div>

                                <Button
                                    type="button"
                                    color="primary"
                                    outline
                                    className="mt-3"
                                    disabled={saving || statusUpdating || isPurchaseReadOnly}
                                    onClick={addItem}
                                >
                                    <i className="bx bx-plus me-1" />
                                    Add Another Product
                                </Button>

                            </CardBody>

                        </Card>

                        {/* APPROVAL DETAILS */}

                        <Card>

                            <CardBody>

                                <CardTitle className="h4 mb-4">

                                    <i className="bx bx-check-shield me-2" />

                                    Approval Details

                                </CardTitle>

                                <Alert color="info">

                                    Approval information is read-only.
                                    Updating this purchase does not change
                                    its existing status or approval records.

                                </Alert>

                                <Row>

                                    {[

                                        {
                                            label: "Prepared By",
                                            name: purchase.prepared_by_name,
                                            date: purchase.prepared_at,
                                            signature: purchase.prepared_signature
                                        },

                                        {
                                            label: "Ordered By",
                                            name: purchase.ordered_by_name,
                                            date: purchase.ordered_at,
                                            signature: purchase.ordered_signature
                                        },

                                        {
                                            label: "Approved By 1",
                                            name: purchase.approved_by_1_name,
                                            date: purchase.approved_at_1,
                                            signature: purchase.approved_signature_1
                                        },

                                        {
                                            label: "Approved By 2",
                                            name: purchase.approved_by_2_name,
                                            date: purchase.approved_at_2,
                                            signature: purchase.approved_signature_2
                                        },

                                        {
                                            label: "Approved By 3",
                                            name: purchase.approved_by_3_name,
                                            date: purchase.approved_at_3,
                                            signature: purchase.approved_signature_3
                                        }
                                    ].map((approval) => (
                                        <Col
                                            key={approval.label}
                                            xl={4}
                                            md={6}
                                            className="mb-3"
                                        >
                                            <div className="border rounded p-3 h-100">
                                                <Label className="text-muted">
                                                    {approval.label}
                                                </Label>

                                                <h6>
                                                    {approval.name || "Not Assigned"}
                                                </h6>

                                                <small className="text-muted">
                                                    {approval.date
                                                        ? new Date(
                                                            approval.date
                                                        ).toLocaleString("en-IN")
                                                        : "-"
                                                    }
                                                </small>
                                                {approval.signature && (
                                                    <div className="mt-3">
                                                        <ImagePreview
                                                            image={approval.signature}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </Col>
                                    ))}
                                </Row>
                            </CardBody>
                        </Card>

                        {/* PURCHASE APPROVAL — CONFIRMED ONLY */}

                        {purchase.status === "confirmed" && (

                            <Card className="border border-primary mb-3">

                                <CardBody>

                                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

                                        <CardTitle tag="h5" className="mb-0">

                                            <i className="bx bx-check-shield me-2" />

                                            International Purchase Approval

                                        </CardTitle>

                                        <Badge color="primary" pill>

                                            {approvalCount}/{requiredApprovals} Approved

                                        </Badge>

                                    </div>

                                    {/* APPROVAL PROGRESS */}

                                    <div className="mb-4">

                                        <div className="d-flex justify-content-between mb-2">

                                            <span className="fw-semibold">
                                                Approval Progress
                                            </span>

                                            <span className="text-muted">
                                                {approvalCount} of {requiredApprovals}
                                            </span>

                                        </div>

                                        <div
                                            className="progress"
                                            style={{ height: "10px" }}
                                        >

                                            <div
                                                className="progress-bar bg-success"
                                                role="progressbar"
                                                style={{
                                                    width: `${approvalPercentage}%`
                                                }}
                                                aria-valuenow={approvalCount}
                                                aria-valuemin={0}
                                                aria-valuemax={requiredApprovals}
                                            />

                                        </div>

                                    </div>

                                    {/* THREE APPROVAL LEVELS */}

                                    <Row>

                                        {[1, 2, 3].map((level) => {

                                            const approved = Boolean(
                                                purchase[`approved_by_${level}`]
                                            );

                                            const approvedName =
                                                purchase[`approved_by_${level}_name`];

                                            const approvedDate =
                                                purchase[`approved_at_${level}`];

                                            const approvedSignature =
                                                purchase[`approved_signature_${level}`];

                                            return (

                                                <Col
                                                    md={4}
                                                    key={level}
                                                    className="mb-3"
                                                >

                                                    <div className="border rounded p-3 h-100">

                                                        <div className="d-flex justify-content-between align-items-center mb-3">

                                                            <h6 className="mb-0">
                                                                Approval {level}
                                                            </h6>

                                                            <Badge
                                                                color={
                                                                    approved
                                                                        ? "success"
                                                                        : "warning"
                                                                }
                                                            >

                                                                {approved
                                                                    ? "Approved"
                                                                    : "Pending"}

                                                            </Badge>

                                                        </div>

                                                        <h6>

                                                            {approvedName ||
                                                                "Awaiting Approval"}

                                                        </h6>

                                                        <small className="text-muted">

                                                            {approvedDate
                                                                ? new Date(
                                                                    approvedDate
                                                                ).toLocaleString("en-IN")
                                                                : "Not approved yet"}

                                                        </small>

                                                        {approvedSignature && (

                                                            <div className="mt-3">

                                                                <ImagePreview
                                                                    image={approvedSignature}
                                                                />

                                                            </div>

                                                        )}

                                                    </div>

                                                </Col>

                                            );

                                        })}

                                    </Row>

                                    {/* UNSAVED CHANGES WARNING */}

                                    {dirty && (

                                        <Alert color="warning">

                                            Save your purchase changes before
                                            proceeding with approval or rejection.

                                        </Alert>

                                    )}

                                    {/* ALREADY APPROVED MESSAGE */}

                                    {purchase.is_approved_by_me && (

                                        <Alert color="success">

                                            <i className="bx bx-check-circle me-2" />

                                            You have already approved this purchase.

                                        </Alert>

                                    )}

                                    {/* CONFIRMATION REQUIRED */}

                                    {!purchase.ordered_by && (

                                        <Alert color="warning">

                                            Purchase confirmation is required
                                            before approval.

                                        </Alert>

                                    )}

                                    {/* SIGNATURE INFORMATION */}

                                    {canApprovePurchase && (

                                        <Alert color="info">

                                            <i className="bx bx-info-circle me-2" />

                                            Approval requires your staff signature.
                                            Three different staff members must
                                            approve this purchase.

                                        </Alert>

                                    )}

                                    {/* APPROVAL ACTION BUTTONS */}

                                    <div className="d-flex justify-content-end flex-wrap gap-2">

                                        {canRejectPurchase && (

                                            <Button

                                                type="button"

                                                color="danger"

                                                outline

                                                disabled={
                                                    saving ||
                                                    statusUpdating ||
                                                    dirty
                                                }

                                                onClick={() =>
                                                    handleApprovalUpdate("rejected")
                                                }

                                            >

                                                {statusUpdating ? (

                                                    <Spinner
                                                        size="sm"
                                                        className="me-2"
                                                    />

                                                ) : (

                                                    <i className="bx bx-x-circle me-2" />

                                                )}

                                                Reject Purchase

                                            </Button>

                                        )}

                                        {canApprovePurchase && (

                                            <Button

                                                type="button"

                                                color="success"

                                                disabled={
                                                    saving ||
                                                    statusUpdating ||
                                                    dirty
                                                }

                                                onClick={() =>
                                                    handleApprovalUpdate("approved")
                                                }

                                            >

                                                {statusUpdating ? (

                                                    <>

                                                        <Spinner
                                                            size="sm"
                                                            className="me-2"
                                                        />

                                                        Processing...

                                                    </>

                                                ) : (

                                                    <>

                                                        <i className="bx bx-check-circle me-2" />

                                                        Approve Purchase
                                                        ({approvalCount + 1}/3)

                                                    </>

                                                )}

                                            </Button>

                                        )}

                                    </div>

                                </CardBody>

                            </Card>

                        )}

                        {/* SAVE BUTTONS */}

                        <Card>
                            <CardBody>
                                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                                    <div>
                                        <span className="text-muted">
                                            Grand Total
                                        </span>

                                        <h3 className="text-success mb-0">
                                            {formatAmount(grandTotal)}
                                        </h3>
                                    </div>

                                    <div className="d-flex gap-2">
                                        <Button
                                            type="button"
                                            color="secondary"
                                            outline
                                            disabled={saving || statusUpdating}
                                            onClick={handleBack}
                                        >
                                            Cancel
                                        </Button>

                                        <Button
                                            type="submit"
                                            color="success"
                                            disabled={
                                                saving ||
                                                statusUpdating ||
                                                isPurchaseReadOnly ||
                                                !dirty ||
                                                items.length === 0
                                            }
                                            className="px-4"
                                        >
                                            {saving ? (
                                                <React.Fragment>
                                                    <Spinner
                                                        size="sm"
                                                        className="me-2"
                                                    />
                                                    Updating...
                                                </React.Fragment>
                                            ) : (
                                                <React.Fragment>
                                                    <i className="bx bx-save me-2" />
                                                    Update Purchase
                                                </React.Fragment>
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Form>

                    {/* PURCHASE STATUS UPDATE — PENDING ONLY */}
                    {purchase.status === "pending" && (
                        <Card className="border border-warning mb-3">
                            <CardBody>
                                <div className="d-flex align-items-center justify-content-between mb-3">
                                    <CardTitle tag="h5" className="mb-0">Update Purchase Status</CardTitle>
                                    <Badge color="warning" pill>Pending</Badge>
                                </div>
                                {dirty && <Alert color="warning">Save your purchase changes before updating the status.</Alert>}
                                <Row className="align-items-end">
                                    <Col md={8}>
                                        <FormGroup className="mb-2">
                                            <Label for="purchaseStatus">Select Status</Label>
                                            <Input id="purchaseStatus" type="select" value={selectedStatus}
                                                onChange={(event) => setSelectedStatus(event.target.value)}
                                                disabled={saving || statusUpdating || dirty}>
                                                <option value="">Select status</option>
                                                {purchase.can_confirm !== false && <option value="confirmed">Confirmed</option>}
                                                {purchase.can_reject !== false && <option value="rejected">Rejected</option>}
                                            </Input>
                                        </FormGroup>
                                    </Col>
                                    <Col md={4}>
                                        <Button type="button" className="w-100 mb-2"
                                            color={selectedStatus === "rejected" ? "danger" : "success"}
                                            disabled={saving || statusUpdating || dirty || !selectedStatus}
                                            onClick={handleStatusUpdate}>
                                            {statusUpdating ? <><Spinner size="sm" className="me-2" />Updating...</> : "Update Status"}
                                        </Button>
                                    </Col>
                                </Row>
                                {selectedStatus === "confirmed" && <Alert color="info" className="mt-2 mb-0">Confirmation requires your staff signature.</Alert>}
                                {selectedStatus === "rejected" && <Alert color="warning" className="mt-2 mb-0">This purchase will be marked as rejected.</Alert>}
                            </CardBody>
                        </Card>
                    )}



                    {/* FULLY APPROVED PURCHASE */}

                    {String(purchase.status ?? "").trim().toLowerCase() === "approved" && (

                        <Card className="border border-success mb-3">

                            <CardBody>

                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">

                                    <div>

                                        <h5 className="text-success mb-1">

                                            <i className="bx bx-check-double me-2" />

                                            International Purchase Fully Approved

                                        </h5>

                                        <p className="text-muted mb-0">

                                            All three staff approvals have been
                                            successfully completed.

                                        </p>

                                    </div>

                                    <Badge color="success" pill>

                                        {approvalCount}/{requiredApprovals} Approved

                                    </Badge>

                                </div>

                            </CardBody>

                        </Card>

                    )}

                </div>
            </div>
        </React.Fragment>
    );
};

export default InternationalPurchaseEdit;
