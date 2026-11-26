"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { clearClientAuthSession } from "@/lib/clientAuth";
import {
  validateName,
  validatePhone,
  validateEmail,
  sanitizePhoneInput,
  sanitizeNameInput,
} from "@/lib/validations/formValidation";
import {
  VENDOR_CATEGORIES,
  getCategoryConfig,
  getCategorySpecificDefaults,
  validateCategorySpecificFields,
  formatCategoryDetailsForDisplay,
} from "@/lib/dynamicVendorCategories";
import {
  Store,
  Sparkles,
  Building2,
  Mail,
  Phone,
  MessageSquare,
  Globe,
  MapPin,
  IndianRupee,
  Clock,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  ShieldCheck,
  Award,
  Check,
  Tag,
  Layers,
  ChevronDown,
} from "lucide-react";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi (NCT)",
  "Chandigarh",
  "Jammu & Kashmir",
  "Ladakh",
  "Puducherry",
];

export default function VendorRegisterPage() {
  // Common Form Fields
  const [formData, setFormData] = useState({
    business_name: "",
    category: "",
    owner_name: "",
    email: "",
    phone: "",
    whatsapp: "",
    website: "",
    description: "",

    country: "India",
    state: "",
    city: "",
    address: "",
    pincode: "",

    instagram_url: "",
    facebook_url: "",
    youtube_url: "",

    working_hours: "9:00 AM - 8:00 PM",
    availability: "All Days (Mon - Sun)",
    preferred_contact: "Phone",

    terms_accepted: false,
  });

  // Dynamic Category-Specific Data
  const [categoryData, setCategoryData] = useState({});

  // File states
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);

  const [portfolioFiles, setPortfolioFiles] = useState([]);
  const [portfolioPreviews, setPortfolioPreviews] = useState([]);

  // UI status
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);
  const [serverError, setServerError] = useState("");

  const logoInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const portfolioInputRef = useRef(null);

  // Clear residual client auth on mount and purge temporary form state on unmount
  useEffect(() => {
    clearClientAuthSession();

    return () => {
      handleReset();
    };
  }, []);

  // Category Configuration for currently selected category
  const activeCategoryConfig = getCategoryConfig(formData.category);

  // Handle Category Switching: Clears previous category-specific fields to prevent data contamination
  const handleCategoryChange = (e) => {
    const newCategory = e.target.value;

    // 1. Clear previous category-specific form data
    const newCategoryDefaults = getCategorySpecificDefaults(newCategory);
    setCategoryData(newCategoryDefaults);

    // 2. Clear previous category-specific validation errors
    setErrors((prev) => {
      const cleaned = { ...prev };
      delete cleaned.category;
      if (activeCategoryConfig) {
        activeCategoryConfig.fields.forEach((f) => {
          delete cleaned[f.name];
        });
      }
      return cleaned;
    });

    // 3. Update Category selection
    setFormData((prev) => ({
      ...prev,
      category: newCategory,
    }));
  };

  // Handle Dynamic Category Field Value Updates
  const handleCategoryFieldChange = (fieldName, value) => {
    setCategoryData((prev) => ({
      ...prev,
      [fieldName]: value,
    }));

    if (errors[fieldName]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  // Handle Multi-Select Toggles for Category Fields (e.g. Services, Cuisines, Specialities)
  const handleMultiSelectToggle = (fieldName, option) => {
    setCategoryData((prev) => {
      const existing = Array.isArray(prev[fieldName]) ? prev[fieldName] : [];
      const updated = existing.includes(option)
        ? existing.filter((item) => item !== option)
        : [...existing, option];
      return { ...prev, [fieldName]: updated };
    });

    if (errors[fieldName]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  // Handle Common Input Changes
  const handleChange = (e) => {
    let { name, value, type, checked } = e.target;
    if (name === "phone" || name === "whatsapp") {
      value = sanitizePhoneInput(value);
    } else if (name === "owner_name") {
      value = sanitizeNameInput(value);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Live Blur Validation on common inputs
  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (name === "owner_name" && value.trim()) {
      const v = validateName(value);
      if (!v.isValid) setErrors((prev) => ({ ...prev, owner_name: v.error }));
    }
    if (name === "phone" && value.trim()) {
      const v = validatePhone(value);
      if (!v.isValid) setErrors((prev) => ({ ...prev, phone: v.error }));
    }
    if (name === "email" && value.trim()) {
      const v = validateEmail(value);
      if (!v.isValid) setErrors((prev) => ({ ...prev, email: v.error }));
    }
  };

  // Sync Phone to WhatsApp
  const handleSameAsPhone = () => {
    setFormData((prev) => ({ ...prev, whatsapp: prev.phone }));
  };

  // Logo Upload Handler
  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Logo file size must be under 5MB");
        return;
      }
      setLogoFile(file);
      const preview = URL.createObjectURL(file);
      setLogoPreview(preview);
    }
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  // Cover Image Handler
  const handleCoverChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        alert("Cover image file size must be under 8MB");
        return;
      }
      setCoverFile(file);
      const preview = URL.createObjectURL(file);
      setCoverPreview(preview);
    }
  };

  const removeCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  // Portfolio Multi-File Handler
  const handlePortfolioChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const validFiles = [];
    const newPreviews = [];

    files.forEach((file) => {
      if (file.size <= 8 * 1024 * 1024) {
        validFiles.push(file);
        newPreviews.push(URL.createObjectURL(file));
      }
    });

    setPortfolioFiles((prev) => [...prev, ...validFiles]);
    setPortfolioPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removePortfolioImage = (index) => {
    setPortfolioFiles((prev) => prev.filter((_, i) => i !== index));
    setPortfolioPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Comprehensive Form Validation: Common fields + Visible Category-Specific fields only
  const validate = () => {
    const errs = {};

    if (!formData.business_name.trim()) errs.business_name = "Business / Studio name is required.";
    if (!formData.category) errs.category = "Please select a wedding business category.";

    const nameValidation = validateName(formData.owner_name);
    if (!nameValidation.isValid) {
      errs.owner_name = nameValidation.error;
    }

    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.isValid) {
      errs.email = emailValidation.error;
    }

    const phoneValidation = validatePhone(formData.phone);
    if (!phoneValidation.isValid) {
      errs.phone = phoneValidation.error;
    }

    if (formData.whatsapp) {
      const waValidation = validatePhone(formData.whatsapp);
      if (!waValidation.isValid) {
        errs.whatsapp = waValidation.error;
      }
    }

    if (!formData.description.trim()) {
      errs.description = "Please provide an overview of your business & expertise.";
    } else if (formData.description.trim().length < 20) {
      errs.description = "Description should be at least 20 characters long.";
    }

    if (!formData.country.trim()) errs.country = "Country is required.";
    if (!formData.state) errs.state = "Please select a state.";
    if (!formData.city.trim()) errs.city = "City is required.";
    if (!formData.address.trim()) errs.address = "Full business address is required.";

    const cleanPin = formData.pincode.replace(/\s/g, "");
    if (!formData.pincode.trim()) {
      errs.pincode = "PIN code is required.";
    } else if (!/^\d{6}$/.test(cleanPin)) {
      errs.pincode = "Enter a valid 6-digit Indian PIN code (e.g. 302001).";
    }

    // Dynamic Category-Specific Validation
    if (formData.category) {
      const catErrors = validateCategorySpecificFields(formData.category, categoryData);
      Object.assign(errs, catErrors);
    }

    if (!formData.terms_accepted) {
      errs.terms_accepted = "You must agree to the Terms & Conditions and Privacy Policy.";
    }

    return errs;
  };

  // Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorKey = Object.keys(validationErrors)[0];
      const element = document.getElementById(firstErrorKey);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        element.focus();
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const dataPayload = new FormData();

      // Common text fields
      Object.entries(formData).forEach(([key, value]) => {
        dataPayload.append(key, value);
      });

      // Category-Specific Data Payload
      dataPayload.append("category_data", JSON.stringify(categoryData));

      // Append individual category fields for direct access
      Object.entries(categoryData).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          dataPayload.append(key, JSON.stringify(value));
        } else {
          dataPayload.append(key, String(value));
        }
      });

      // Files
      if (logoFile) dataPayload.append("logo", logoFile);
      if (coverFile) dataPayload.append("cover_image", coverFile);
      portfolioFiles.forEach((file) => {
        dataPayload.append("portfolio_images", file);
      });

      const response = await fetch("/api/vendors/register", {
        method: "POST",
        body: dataPayload,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to submit registration. Please try again.");
      }

      setSubmittedData({
        ...formData,
        category_data: categoryData,
        logo_url: result.vendor?.logo_url || logoPreview,
        id: result.registrationId,
      });

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Submission Error:", err);
      setServerError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedData(null);
    setFormData({
      business_name: "",
      category: "",
      owner_name: "",
      email: "",
      phone: "",
      whatsapp: "",
      website: "",
      description: "",
      country: "India",
      state: "",
      city: "",
      address: "",
      pincode: "",
      instagram_url: "",
      facebook_url: "",
      youtube_url: "",
      working_hours: "9:00 AM - 8:00 PM",
      availability: "All Days (Mon - Sun)",
      preferred_contact: "Phone",
      terms_accepted: false,
    });
    setCategoryData({});
    setLogoFile(null);
    setLogoPreview(null);
    setCoverFile(null);
    setCoverPreview(null);
    setPortfolioFiles([]);
    setPortfolioPreviews([]);
    setErrors({});
  };

  return (
    <div className="min-h-screen bg-[#1F0E1D] text-[#F8F1E5]">
      {/* Royal Hero Header */}
      <section className="relative overflow-hidden border-b border-[#665038] bg-gradient-to-b from-[#241321] via-[#2F172C] to-[#1F0E1D] px-4 py-16 text-center text-[#F8F1E5] sm:px-6 lg:px-8">
        <div className="absolute inset-0 bg-[radial-gradient(#D6B875_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

        <div className="relative mx-auto max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B08D45]/40 bg-[#321B30] px-4 py-1.5 text-xs font-semibold text-[#D6B875] backdrop-blur-md shadow-md">
            <Sparkles size={14} className="text-[#D6B875]" />
            ShubhVivah Verified Partner Portal
          </div>

          <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-[#F8F1E5] sm:text-4xl lg:text-5xl">
            List Your Wedding Business
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#C9BBAF] sm:text-base">
            Dynamic, category-tailored registration for India&apos;s finest wedding creators, venues, and culinary artisans.
          </p>

          {/* Value Props Bar */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-[#C9BBAF]">
            <span className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[#D6B875]" /> Verified Luxury Inquiries
            </span>
            <span className="flex items-center gap-2">
              <Award size={16} className="text-[#D6B875]" /> Category-Specific Profile
            </span>
            <span className="flex items-center gap-2">
              <Store size={16} className="text-[#D6B875]" /> Direct Couple Connect
            </span>
          </div>
        </div>
      </section>

      {/* Main Registration Container */}
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        {submittedData ? (
          /* Success Screen */
          <div className="overflow-hidden rounded-3xl border border-[#B08D45]/40 bg-[#321B30]/90 p-8 text-center shadow-2xl backdrop-blur-md sm:p-12">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#B08D45]/20 text-[#D6B875] shadow-inner">
              <CheckCircle2 size={42} />
            </div>

            <span className="mt-6 inline-block rounded-full bg-[#B08D45]/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#D6B875]">
              {submittedData.category} Registration Submitted
            </span>

            <h2 className="mt-3 font-serif text-2xl font-bold text-[#F8F1E5] sm:text-3xl">
              Registration Successful!
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#C9BBAF]">
              Thank you, <strong className="text-[#F8F1E5]">{submittedData.owner_name}</strong>. Your listing for{" "}
              <strong className="text-[#F8F1E5]">{submittedData.business_name}</strong> has been submitted.
            </p>

            {/* Submitted Summary Card */}
            <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-[#665038] bg-[#241321]/90 p-6 text-left text-xs shadow-inner">
              <h4 className="border-b border-[#665038]/60 pb-2.5 font-serif text-sm font-bold text-[#D6B875] flex items-center justify-between">
                <span>Submitted Registration Details</span>
                <span className="text-[11px] font-normal text-[#C9BBAF]">Status: Pending Review</span>
              </h4>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-[#C9BBAF]">Business Name:</span>
                  <p className="font-semibold text-[#F8F1E5]">{submittedData.business_name}</p>
                </div>
                <div>
                  <span className="text-[#C9BBAF]">Category:</span>
                  <p className="font-semibold text-[#D6B875]">{submittedData.category}</p>
                </div>
                <div>
                  <span className="text-[#C9BBAF]">Owner / Contact:</span>
                  <p className="font-semibold text-[#F8F1E5]">{submittedData.owner_name}</p>
                </div>
                <div>
                  <span className="text-[#C9BBAF]">Email & Phone:</span>
                  <p className="font-semibold text-[#F8F1E5]">{submittedData.email} • +91 {submittedData.phone}</p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[#C9BBAF]">Location:</span>
                  <p className="font-semibold text-[#F8F1E5]">{submittedData.address}, {submittedData.city}, {submittedData.state} - {submittedData.pincode}</p>
                </div>
              </div>

              {/* Dynamic Category Specific Highlights */}
              {submittedData.category && submittedData.category_data && (
                <div className="mt-5 border-t border-[#665038]/60 pt-4">
                  <h5 className="font-semibold text-[#D6B875] uppercase text-[11px] tracking-wider mb-2.5 flex items-center gap-1.5">
                    <Sparkles size={12} />
                    <span>{submittedData.category} Specific Specifications</span>
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#1A0B18] p-3.5 rounded-xl border border-[#665038]/40">
                    {formatCategoryDetailsForDisplay(submittedData.category, submittedData.category_data).map((item) => (
                      <div key={item.name} className="space-y-0.5">
                        <span className="text-[10px] text-[#C9BBAF] uppercase font-medium">{item.label}:</span>
                        <p className="font-semibold text-[#F8F1E5] text-xs">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                suppressHydrationWarning
                onClick={handleReset}
                className="w-full sm:w-auto rounded-full bg-[#B08D45] px-8 py-3 text-sm font-bold text-[#241321] transition hover:bg-[#D6B875] cursor-pointer"
              >
                Register Another Business
              </button>
              <Link
                href="/"
                className="w-full sm:w-auto rounded-full border border-[#665038] px-8 py-3 text-sm font-semibold text-[#F8F1E5] transition hover:border-[#D6B875] hover:text-[#D6B875]"
              >
                Return to Home
              </Link>
            </div>
          </div>
        ) : (
          /* The Dynamic Registration Form Card */
          <div className="overflow-hidden rounded-3xl border border-[#665038] bg-[#321B30]/80 p-6 shadow-2xl backdrop-blur-md sm:p-10 lg:p-12">
            {serverError && (
              <div className="mb-8 flex items-center gap-3 rounded-2xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">
                <AlertCircle className="shrink-0 text-red-400" size={20} />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-12">
              {/* ========================================================= */}
              {/* PRIMARY CATEGORY SELECTOR BANNER */}
              {/* ========================================================= */}
              <div className="rounded-2xl border border-[#B08D45]/40 bg-gradient-to-r from-[#241321] via-[#321B30] to-[#241321] p-5 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#D6B875] flex items-center gap-1.5">
                      <Sparkles size={14} /> Step 1: Select Your Business Category *
                    </span>
                    <p className="mt-1 text-xs text-[#C9BBAF]">
                      The form fields below will automatically update to show only fields relevant to your selection.
                    </p>
                  </div>
                  <div className="sm:w-72">
                    <div className="relative">
                      <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleCategoryChange}
                        className={`w-full rounded-xl border bg-[#1F0E1D] px-4 py-2.5 pr-10 text-sm font-semibold text-[#F8F1E5] shadow-inner outline-none transition-all ${
                          errors.category
                            ? "border-red-500 ring-1 ring-red-500"
                            : "border-[#B08D45] focus:border-[#D6B875] focus:ring-1 focus:ring-[#D6B875]"
                        }`}
                      >
                        <option value="" className="bg-[#1F0E1D] text-[#C9BBAF]">
                          -- Choose Category --
                        </option>
                        {VENDOR_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="bg-[#1F0E1D] text-[#F8F1E5]">
                            {cat}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-3 text-[#D6B875]" />
                    </div>
                    {errors.category && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.category}
                      </p>
                    )}
                  </div>
                </div>

                {/* Active Category Confirmation Pill */}
                {activeCategoryConfig && (
                  <div className="mt-4 flex items-center gap-2 border-t border-[#665038]/50 pt-3 text-xs text-[#D6B875]">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>
                      Dynamic Form Active: <strong className="text-[#F8F1E5]">{activeCategoryConfig.title}</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* ========================================================= */}
              {/* SECTION 1: BUSINESS & OWNER INFORMATION */}
              {/* ========================================================= */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 border-b border-[#665038] pb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B08D45] text-xs font-bold text-[#241321] shadow-md">
                    1
                  </span>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#F8F1E5]">
                      Business & Owner Details
                    </h2>
                    <p className="text-xs text-[#C9BBAF]">
                      Common identification details for your wedding brand
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Business / Artist / Venue Name */}
                  <div>
                    <label htmlFor="business_name" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Business / Artist / Venue Name <span className="text-[#D6B875]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="business_name"
                        name="business_name"
                        value={formData.business_name}
                        onChange={handleChange}
                        placeholder={
                          formData.category?.includes("Makeup")
                            ? "e.g. Glamour by Ananya"
                            : formData.category?.includes("Photographer")
                            ? "e.g. Royal Shutter Studios"
                            : formData.category?.includes("Venue") || formData.category?.includes("Hall")
                            ? "e.g. The Heritage Palace & Resorts"
                            : "e.g. Royal Vivah Creations"
                        }
                        className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                          errors.business_name ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-[#665038] focus:border-[#D6B875]"
                        }`}
                      />
                      <Building2 size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                    {errors.business_name && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.business_name}
                      </p>
                    )}
                  </div>

                  {/* Owner / Lead Name */}
                  <div>
                    <label htmlFor="owner_name" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Owner / Lead Professional Name <span className="text-[#D6B875]">*</span>
                    </label>
                    <input
                      type="text"
                      id="owner_name"
                      name="owner_name"
                      value={formData.owner_name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="e.g. Vikramaditya Rathore"
                      className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                        errors.owner_name ? "border-rose-500" : "border-[#665038] focus:border-[#D6B875]"
                      }`}
                    />
                    {errors.owner_name && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.owner_name}
                      </p>
                    )}
                  </div>

                  {/* Email Address */}
                  <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Business Email Address <span className="text-[#D6B875]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="business@example.com"
                        className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                          errors.email ? "border-rose-500" : "border-[#665038] focus:border-[#D6B875]"
                        }`}
                      />
                      <Mail size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                    {errors.email && (
                      <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.email}
                      </p>
                    )}
                  </div>

                  {/* Mobile Contact Number */}
                  <div>
                    <label htmlFor="phone" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Business Mobile Number <span className="text-[#D6B875]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="10-digit mobile number"
                        maxLength={10}
                        className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                          errors.phone ? "border-rose-500" : "border-[#665038] focus:border-[#D6B875]"
                        }`}
                      />
                      <Phone size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                    {errors.phone && (
                      <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* WhatsApp Number */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="whatsapp" className="text-xs font-semibold text-[#D6B875] uppercase tracking-wider">
                        WhatsApp Number (Optional)
                      </label>
                      {formData.phone && (
                        <button
                          suppressHydrationWarning
                          type="button"
                          onClick={handleSameAsPhone}
                          className="text-[11px] font-semibold text-[#D6B875] hover:underline cursor-pointer"
                        >
                          Same as Phone
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="tel"
                        id="whatsapp"
                        name="whatsapp"
                        value={formData.whatsapp}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="WhatsApp number for couple leads"
                        maxLength={10}
                        className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                          errors.whatsapp ? "border-rose-500" : "border-[#665038] focus:border-[#D6B875]"
                        }`}
                      />
                      <MessageSquare size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                    {errors.whatsapp && (
                      <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.whatsapp}
                      </p>
                    )}
                  </div>

                  {/* Business Website */}
                  <div>
                    <label htmlFor="website" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Business Website (Optional)
                    </label>
                    <div className="relative">
                      <input
                        type="url"
                        id="website"
                        name="website"
                        value={formData.website}
                        onChange={handleChange}
                        placeholder="https://www.yourweddingbusiness.com"
                        className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none focus:border-[#D6B875] transition-colors"
                      />
                      <Globe size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                  </div>

                  {/* Business Description / About */}
                  <div className="sm:col-span-2">
                    <label htmlFor="description" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      About Your Business / Bio <span className="text-[#D6B875]">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={3}
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="Describe your wedding services, working style, signature experiences, and why couples should book you..."
                      className={`w-full rounded-xl border bg-[#241321] p-4 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                        errors.description ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                      }`}
                    />
                    {errors.description && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* SECTION 2: BUSINESS LOCATION */}
              {/* ========================================================= */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 border-b border-[#665038] pb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B08D45] text-xs font-bold text-[#241321] shadow-md">
                    2
                  </span>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#F8F1E5]">
                      Business Location
                    </h2>
                    <p className="text-xs text-[#C9BBAF]">
                      Studio, salon, kitchen, or venue address where couples can locate you
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                  {/* Country */}
                  <div>
                    <label htmlFor="country" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Country <span className="text-[#D6B875]">*</span>
                    </label>
                    <input
                      type="text"
                      id="country"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] shadow-sm outline-none focus:border-[#D6B875]"
                    />
                  </div>

                  {/* State */}
                  <div>
                    <label htmlFor="state" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      State <span className="text-[#D6B875]">*</span>
                    </label>
                    <select
                      id="state"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] shadow-sm outline-none transition-colors ${
                        errors.state ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                      }`}
                    >
                      <option value="" className="bg-[#241321] text-[#F8F1E5]">Select State</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st} className="bg-[#241321] text-[#F8F1E5]">
                          {st}
                        </option>
                      ))}
                    </select>
                    {errors.state && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.state}
                      </p>
                    )}
                  </div>

                  {/* City */}
                  <div>
                    <label htmlFor="city" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      City <span className="text-[#D6B875]">*</span>
                    </label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Jaipur / Mumbai"
                      className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                        errors.city ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                      }`}
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.city}
                      </p>
                    )}
                  </div>

                  {/* Full Business Address */}
                  <div className="sm:col-span-2">
                    <label htmlFor="address" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Full Business / Studio Address <span className="text-[#D6B875]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Shop / Studio / Office No, Street, Landmark"
                        className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                          errors.address ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                        }`}
                      />
                      <MapPin size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                    {errors.address && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.address}
                      </p>
                    )}
                  </div>

                  {/* PIN Code */}
                  <div>
                    <label htmlFor="pincode" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      PIN Code <span className="text-[#D6B875]">*</span>
                    </label>
                    <input
                      type="text"
                      id="pincode"
                      name="pincode"
                      maxLength={6}
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="6-digit PIN code"
                      className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                        errors.pincode ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                      }`}
                    />
                    {errors.pincode && (
                      <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.pincode}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* SECTION 3: DYNAMIC CATEGORY-SPECIFIC DETAILS */}
              {/* ========================================================= */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 border-b border-[#665038] pb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B08D45] text-xs font-bold text-[#241321] shadow-md">
                    3
                  </span>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#F8F1E5] flex items-center gap-2">
                      <span>{activeCategoryConfig?.title || "Category Specific Information"}</span>
                    </h2>
                    <p className="text-xs text-[#C9BBAF]">
                      {activeCategoryConfig?.subtitle || "Dedicated specifications for your chosen wedding category"}
                    </p>
                  </div>
                </div>

                {!formData.category ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#665038] p-8 text-center bg-[#241321]/50">
                    <Tag size={32} className="mx-auto text-[#D6B875] opacity-70" />
                    <p className="mt-2 text-sm font-semibold text-[#F8F1E5]">
                      Please choose your Business Category at Step 1
                    </p>
                    <p className="text-xs text-[#C9BBAF] mt-1">
                      Once selected, category-specific fields (e.g. makeup specializations, photography gear, venue capacity, catering cuisines) will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 animate-in fade-in duration-300">
                    {activeCategoryConfig.fields.map((field) => {
                      const colSpanClass =
                        field.colSpan === 3
                          ? "sm:col-span-3"
                          : field.colSpan === 2
                          ? "sm:col-span-2"
                          : "sm:col-span-1";

                      const fieldError = errors[field.name];

                      return (
                        <div key={field.name} className={colSpanClass}>
                          <label
                            htmlFor={field.name}
                            className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5"
                          >
                            {field.label} {field.required && <span className="text-[#D6B875]">*</span>}
                          </label>

                          {/* 1. Multi-Select Badges */}
                          {field.type === "multiselect" && (
                            <div>
                              <div className="flex flex-wrap gap-2 pt-1">
                                {field.options.map((opt) => {
                                  const isSelected = Array.isArray(categoryData[field.name]) &&
                                    categoryData[field.name].includes(opt);

                                  return (
                                    <button
                                      type="button"
                                      key={opt}
                                      onClick={() => handleMultiSelectToggle(field.name, opt)}
                                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                                        isSelected
                                          ? "bg-[#B08D45] text-[#241321] font-bold shadow-md shadow-[#B08D45]/30 scale-[1.02]"
                                          : "border border-[#665038] bg-[#241321] text-[#F8F1E5] hover:border-[#D6B875] hover:text-[#D6B875]"
                                      }`}
                                    >
                                      {isSelected && <Check size={13} className="stroke-[3]" />}
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              {field.helpText && (
                                <p className="mt-1.5 text-[11px] text-[#C9BBAF]">{field.helpText}</p>
                              )}
                            </div>
                          )}

                          {/* 2. Dropdown Select */}
                          {field.type === "select" && (
                            <select
                              id={field.name}
                              name={field.name}
                              value={categoryData[field.name] || ""}
                              onChange={(e) => handleCategoryFieldChange(field.name, e.target.value)}
                              className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] shadow-sm outline-none transition-colors ${
                                fieldError ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                              }`}
                            >
                              <option value="" className="bg-[#241321] text-[#F8F1E5]">
                                Select Option
                              </option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt} className="bg-[#241321] text-[#F8F1E5]">
                                  {opt}
                                </option>
                              ))}
                            </select>
                          )}

                          {/* 3. Text Input */}
                          {field.type === "text" && (
                            <div className="relative">
                              <input
                                type="text"
                                id={field.name}
                                name={field.name}
                                value={categoryData[field.name] || ""}
                                onChange={(e) => handleCategoryFieldChange(field.name, e.target.value)}
                                placeholder={field.placeholder}
                                className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                                  fieldError ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                                }`}
                              />
                              {field.name.includes("price") && (
                                <IndianRupee size={15} className="absolute right-3.5 top-3 text-[#B08D45]" />
                              )}
                            </div>
                          )}

                          {/* 4. Number Input */}
                          {field.type === "number" && (
                            <input
                              type="number"
                              id={field.name}
                              name={field.name}
                              min={field.min ?? 0}
                              max={field.max ?? 100}
                              value={categoryData[field.name] !== undefined ? categoryData[field.name] : ""}
                              onChange={(e) => handleCategoryFieldChange(field.name, e.target.value)}
                              placeholder={field.placeholder}
                              className={`w-full rounded-xl border bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none transition-colors ${
                                fieldError ? "border-red-500" : "border-[#665038] focus:border-[#D6B875]"
                              }`}
                            />
                          )}

                          {/* Error Message */}
                          {fieldError && (
                            <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                              <AlertCircle size={12} /> {fieldError}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ========================================================= */}
              {/* SECTION 4: PORTFOLIO & MEDIA UPLOADS */}
              {/* ========================================================= */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 border-b border-[#665038] pb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B08D45] text-xs font-bold text-[#241321] shadow-md">
                    4
                  </span>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#F8F1E5]">
                      Business Portfolio & Social Profiles
                    </h2>
                    <p className="text-xs text-[#C9BBAF]">
                      Upload high-resolution sample photos and connect your professional wedding links
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {/* Upload Logo */}
                  <div>
                    <span className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Upload Business Logo
                    </span>
                    <div className="rounded-2xl border-2 border-dashed border-[#665038] hover:border-[#D6B875] bg-[#241321]/70 p-4 text-center transition backdrop-blur-sm">
                      {logoPreview ? (
                        <div className="relative mx-auto h-28 w-28 overflow-hidden rounded-xl border border-[#D6B875] shadow-md">
                          <Image
                            src={logoPreview}
                            alt="Logo preview"
                            fill
                            className="object-cover"
                          />
                          <button
                            suppressHydrationWarning
                            type="button"
                            onClick={removeLogo}
                            className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700 cursor-pointer"
                            aria-label="Remove logo"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => logoInputRef.current?.click()}
                          className="flex cursor-pointer flex-col items-center justify-center py-6"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#321B30] text-[#D6B875] border border-[#665038]">
                            <Upload size={20} />
                          </div>
                          <p className="mt-2 text-xs font-bold text-[#F8F1E5]">
                            Click to upload Logo
                          </p>
                          <p className="text-[11px] text-[#C9BBAF]">
                            PNG, JPG or WEBP (Max 5MB)
                          </p>
                        </div>
                      )}
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Upload Cover Image */}
                  <div>
                    <span className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Upload Business Cover Banner
                    </span>
                    <div className="rounded-2xl border-2 border-dashed border-[#665038] hover:border-[#D6B875] bg-[#241321]/70 p-4 text-center transition backdrop-blur-sm">
                      {coverPreview ? (
                        <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[#D6B875] shadow-md">
                          <Image
                            src={coverPreview}
                            alt="Cover preview"
                            fill
                            className="object-cover"
                          />
                          <button
                            suppressHydrationWarning
                            type="button"
                            onClick={removeCover}
                            className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700 cursor-pointer"
                            aria-label="Remove cover image"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => coverInputRef.current?.click()}
                          className="flex cursor-pointer flex-col items-center justify-center py-6"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#321B30] text-[#D6B875] border border-[#665038]">
                            <ImageIcon size={20} />
                          </div>
                          <p className="mt-2 text-xs font-bold text-[#F8F1E5]">
                            Click to upload Cover Banner
                          </p>
                          <p className="text-[11px] text-[#C9BBAF]">
                            Landscape format recommended (Max 8MB)
                          </p>
                        </div>
                      )}
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleCoverChange}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Upload Portfolio Images (Multiple) */}
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-[#D6B875] uppercase tracking-wider">
                        Upload Portfolio Images (Multiple Samples)
                      </span>
                      {portfolioPreviews.length > 0 && (
                        <span className="text-xs font-semibold text-[#D6B875]">
                          {portfolioPreviews.length} image{portfolioPreviews.length > 1 ? "s" : ""} selected
                        </span>
                      )}
                    </div>

                    <div className="rounded-2xl border-2 border-dashed border-[#665038] hover:border-[#D6B875] bg-[#241321]/70 p-5 text-center transition backdrop-blur-sm">
                      <div
                        onClick={() => portfolioInputRef.current?.click()}
                        className="cursor-pointer flex flex-col items-center justify-center py-4"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#321B30] text-[#D6B875] border border-[#665038]">
                          <Upload size={20} />
                        </div>
                        <p className="mt-2 text-sm font-bold text-[#F8F1E5]">
                          Click to select portfolio photos
                        </p>
                        <p className="text-xs text-[#C9BBAF]">
                          High-resolution work samples relevant to your selected category
                        </p>
                      </div>

                      <input
                        ref={portfolioInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handlePortfolioChange}
                        className="hidden"
                      />

                      {/* Preview Thumbnails Grid */}
                      {portfolioPreviews.length > 0 && (
                        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 border-t border-[#665038] pt-4">
                          {portfolioPreviews.map((src, idx) => (
                            <div
                              key={idx}
                              className="group relative h-20 w-full overflow-hidden rounded-lg border border-[#D6B875] shadow-sm"
                            >
                              <Image
                                src={src}
                                alt={`Portfolio image ${idx + 1}`}
                                fill
                                className="object-cover"
                              />
                              <button
                                suppressHydrationWarning
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removePortfolioImage(idx);
                                }}
                                className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700 cursor-pointer"
                                aria-label="Delete image"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Social Profile Links */}
                  <div>
                    <label htmlFor="instagram_url" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Instagram Profile Link
                    </label>
                    <div className="relative">
                      <input
                        type="url"
                        id="instagram_url"
                        name="instagram_url"
                        value={formData.instagram_url}
                        onChange={handleChange}
                        placeholder="https://instagram.com/yourhandle"
                        className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none focus:border-[#D6B875] transition-colors"
                      />
                      <svg className="absolute left-3.5 top-3 h-4 w-4 fill-current text-[#B08D45]" viewBox="0 0 24 24">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                      </svg>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="facebook_url" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Facebook Profile Link
                    </label>
                    <div className="relative">
                      <input
                        type="url"
                        id="facebook_url"
                        name="facebook_url"
                        value={formData.facebook_url}
                        onChange={handleChange}
                        placeholder="https://facebook.com/yourpage"
                        className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none focus:border-[#D6B875] transition-colors"
                      />
                      <svg className="absolute left-3.5 top-3 h-4 w-4 fill-current text-[#B08D45]" viewBox="0 0 24 24">
                        <path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.374 14.5 5 15.5 5H18V0h-3.808C10.595 0 9 1.582 9 4.615V8z" />
                      </svg>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="youtube_url" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      YouTube Link / Work Video URL
                    </label>
                    <div className="relative">
                      <input
                        type="url"
                        id="youtube_url"
                        name="youtube_url"
                        value={formData.youtube_url}
                        onChange={handleChange}
                        placeholder="https://youtube.com/@yourchannel or video teaser reel link"
                        className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none focus:border-[#D6B875] transition-colors"
                      />
                      <svg className="absolute left-3.5 top-3 h-4 w-4 fill-current text-[#B08D45]" viewBox="0 0 24 24">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* SECTION 5: OPERATING HOURS & PREFERENCES */}
              {/* ========================================================= */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 border-b border-[#665038] pb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B08D45] text-xs font-bold text-[#241321] shadow-md">
                    5
                  </span>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#F8F1E5]">
                      Hours & Client Lead Preferences
                    </h2>
                    <p className="text-xs text-[#C9BBAF]">
                      Working timings and preferred contact mode for wedding couples
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                  {/* Working Hours */}
                  <div>
                    <label htmlFor="working_hours" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Business Working Hours
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="working_hours"
                        name="working_hours"
                        value={formData.working_hours}
                        onChange={handleChange}
                        placeholder="e.g. 9:00 AM - 8:00 PM"
                        className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 pl-10 text-sm text-[#F8F1E5] placeholder-[#C9BBAF]/50 shadow-sm outline-none focus:border-[#D6B875]"
                      />
                      <Clock size={16} className="absolute left-3.5 top-3 text-[#B08D45]" />
                    </div>
                  </div>

                  {/* Availability */}
                  <div>
                    <label htmlFor="availability" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Business Availability
                    </label>
                    <select
                      id="availability"
                      name="availability"
                      value={formData.availability}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] shadow-sm outline-none focus:border-[#D6B875]"
                    >
                      <option value="All Days (Mon - Sun)" className="bg-[#241321] text-[#F8F1E5]">All Days (Mon - Sun)</option>
                      <option value="Monday - Saturday" className="bg-[#241321] text-[#F8F1E5]">Monday - Saturday</option>
                      <option value="Weekends Only" className="bg-[#241321] text-[#F8F1E5]">Weekends Only</option>
                      <option value="By Appointment Only" className="bg-[#241321] text-[#F8F1E5]">By Appointment Only</option>
                    </select>
                  </div>

                  {/* Preferred Contact Method */}
                  <div>
                    <label htmlFor="preferred_contact" className="block text-xs font-semibold text-[#D6B875] uppercase tracking-wider mb-1.5">
                      Preferred Contact Method
                    </label>
                    <select
                      id="preferred_contact"
                      name="preferred_contact"
                      value={formData.preferred_contact}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-[#665038] bg-[#241321] px-4 py-2.5 text-sm text-[#F8F1E5] shadow-sm outline-none focus:border-[#D6B875]"
                    >
                      <option value="Phone" className="bg-[#241321] text-[#F8F1E5]">Phone Call</option>
                      <option value="WhatsApp" className="bg-[#241321] text-[#F8F1E5]">WhatsApp</option>
                      <option value="Email" className="bg-[#241321] text-[#F8F1E5]">Email</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* SECTION 6: TERMS & CONDITIONS CHECKBOX */}
              {/* ========================================================= */}
              <div className="rounded-2xl border border-[#665038] bg-[#241321] p-5 shadow-sm">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    id="terms_accepted"
                    name="terms_accepted"
                    checked={formData.terms_accepted}
                    onChange={handleChange}
                    className="mt-1 h-4 w-4 rounded border-[#665038] bg-[#321B30] text-[#B08D45] focus:ring-[#D6B875] accent-[#B08D45]"
                  />
                  <div className="text-xs leading-relaxed text-[#F8F1E5]">
                    <span className="font-semibold text-[#D6B875]">
                      I agree to the Terms & Conditions and Partner Code of Conduct of ShubhVivah. *
                    </span>
                    <p className="mt-0.5 text-[#C9BBAF]">
                      I certify that all category-specific details and representations provided are accurate. ShubhVivah reserves the right to review verified documentation before publishing on the public marketplace.
                    </p>
                  </div>
                </label>
                {errors.terms_accepted && (
                  <p className="mt-2 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle size={12} /> {errors.terms_accepted}
                  </p>
                )}
              </div>

              {/* ========================================================= */}
              {/* SUBMIT BUTTON */}
              {/* ========================================================= */}
              <div className="text-center pt-2">
                <button
                  suppressHydrationWarning
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#B08D45] px-10 py-4 text-base font-bold text-[#241321] shadow-xl shadow-[#B08D45]/20 transition-all duration-200 hover:bg-[#D6B875] hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 cursor-pointer sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#241321] border-t-transparent" />
                      <span>Validating & Registering...</span>
                    </>
                  ) : (
                    <>
                      <Store size={18} />
                      <span>Register {formData.category ? `${formData.category} Business` : "Your Wedding Business"}</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
                <p className="mt-3 text-xs text-[#C9BBAF]">
                  🔒 Your information is safely encrypted & stored. No upfront listing fees required.
                </p>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
