import React, { useEffect, useMemo, useState } from "react";
import { User, Eye, Edit3, Calendar, Type, Hash, Mail, Phone, Check, AlertCircle, XCircle, CheckCircle } from "lucide-react";
import { useLocation } from "react-router";
import { useResource, useResourceMutation } from "../../../utils/utiil";
import { useUserAuth } from "../../../hooks/useUserContext";

const getFieldIcon = (fieldtype) => {
  const iconMap = {
    Date: Calendar,
    Text: Type,
    Data: Type,
    Int: Hash,
    Float: Hash,
    Email: Mail,
    Phone: Phone,
    Select: Type,
    Check: Check,
  };
  return iconMap[fieldtype] || Type;
};

const FieldRenderer = ({ field, value, onChange, isViewOnly, errors, disabled }) => {
  const IconComponent = getFieldIcon(field.fieldtype);
  const hasError = errors && errors[field.fieldname];

  const baseClasses = `w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
    hasError ? "border-red-500" : "border-gray-300"
  } ${isViewOnly || disabled ? "bg-gray-50 cursor-not-allowed" : "bg-white"}`;

  if (field.hidden) return null;

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
        <IconComponent size={16} />
        {field.label}
        {field.required && <span className="text-red-500">*</span>}
      </label>

      {field.fieldtype === "Date" && (
        <input
          type="date"
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, e.target.value)}
          className={baseClasses}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
        />
      )}

      {(field.fieldtype === "Text" || field.fieldtype === "Data") && (
        <textarea
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, e.target.value)}
          className={`${baseClasses} min-h-[80px] resize-vertical`}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
          rows={3}
        />
      )}

      {field.fieldtype === "Int" && (
        <input
          type="number"
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, parseInt(e.target.value) || "")}
          className={baseClasses}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
          step="1"
        />
      )}

      {field.fieldtype === "Float" && (
        <input
          type="number"
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, parseFloat(e.target.value) || "")}
          className={baseClasses}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
          step="0.01"
        />
      )}

      {field.fieldtype === "Email" && (
        <input
          type="email"
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, e.target.value)}
          className={baseClasses}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
        />
      )}

      {field.fieldtype === "Phone" && (
        <input
          type="tel"
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, e.target.value)}
          className={baseClasses}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
        />
      )}

      {field.fieldtype === "Check" && (
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={value || false}
            onChange={(e) => onChange(field.fieldname, e.target.checked)}
            className={`h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded ${isViewOnly || disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
            disabled={isViewOnly || disabled}
          />
          <label className="ml-2 text-sm text-gray-700">{field.placeholder || field.label}</label>
        </div>
      )}

      {!["Date", "Text", "Data", "Int", "Float", "Email", "Phone", "Check"].includes(field.fieldtype) && (
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(field.fieldname, e.target.value)}
          className={baseClasses}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isViewOnly || disabled}
        />
      )}

      {hasError && (
        <div className="flex items-center gap-1 text-sm text-red-600 mt-1">
          <AlertCircle size={14} />
          {errors[field.fieldname]}
        </div>
      )}
    </div>
  );
};

export default function QuestionRenderer() {
  const { user, applicant } = useUserAuth();
  const location = useLocation();
  const state = location?.state;
  const currentMode = state?.mode || "view";

  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const { trigger: createApplication, isMutating: createApplicationLoading, data: createApplicationRes, error: createApplicationError } = useResourceMutation("/Application");

  const initialQuestion = useMemo(() => state?.question ?? null, [state]);
  const [questionState, setQuestionState] = useState(() => initialQuestion);

  useEffect(() => {
    setQuestionState(initialQuestion);
  }, [initialQuestion]);

  const resourceUrl = questionState?.name ? `/Question/${encodeURIComponent(questionState.name)}` : null;

  const { data: fetchedQuestionData, error, isLoading, isValidating, mutate } = useResource(resourceUrl);

  useEffect(() => {
    if (createApplicationRes && createApplicationRes.data) {
      setSuccessMessage(`Application submitted (${createApplicationRes.data.name || createApplicationRes.data.title || "created"})`);
      setServerError(null);
      setFormData({});
    }
  }, [createApplicationRes]);

  useEffect(() => {
    if (createApplicationError) {
      const msg = createApplicationError?.message || createApplicationError?.data?.message || (typeof createApplicationError === "string" ? createApplicationError : JSON.stringify(createApplicationError?.data || createApplicationError));
      setServerError(msg);
      if (createApplicationError?.data?.args && Array.isArray(createApplicationError.data.args)) {
        const validation = {};
        createApplicationError.data.args.forEach((a) => {
          if (a[0] && a[1]) validation[a[0]] = a[1];
        });
        setErrors((prev) => ({ ...prev, ...validation }));
      }
      setSuccessMessage(null);
    }
  }, [createApplicationError]);

  const handleFieldChange = (fieldname, value) => {
    setFormData((prev) => ({ ...prev, [fieldname]: value }));
    if (errors[fieldname]) {
      setErrors((prev) => ({ ...prev, [fieldname]: null }));
    }
    if (serverError) setServerError(null);
    if (successMessage) setSuccessMessage(null);
  };

  const validateForm = (questions) => {
    const newErrors = {};
    questions.forEach((field) => {
      if (field.required && (formData[field.fieldname] === undefined || formData[field.fieldname] === "")) {
        newErrors[field.fieldname] = `${field.label} is required`;
      }
      if (field.fieldtype === "Email" && formData[field.fieldname]) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData[field.fieldname])) {
          newErrors[field.fieldname] = "Invalid email format";
        }
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateApplication = async ({ payload }) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const res = await createApplication({
        method: "POST",
        body: payload,
      });
      return res;
    } catch (err) {
      throw err;
    }
  };

  const handleSubmit = async () => {
    const question = fetchedQuestionData?.data ?? questionState;
    if (!validateForm(question.questions || [])) return;
    setIsSubmitting(true);
    setServerError(null);
    setSuccessMessage(null);

    try {
      const payload = {
        doctype: "Application",
        question: question.name,
        applicant: applicant?.name || applicant,
        answers: Object.keys(formData || {}).map((f) => ({
          doctype: "Application Answer",
          fieldname: f,
          label: (question?.questions?.find((q) => q?.fieldname == f))?.label,
          answer: formData[f],
          order: (question?.questions?.find((q) => q?.fieldname == f))?.order || 0,
        })),
      };

      await handleCreateApplication({ payload });
    } catch (error) {
      const msg = error?.message || error?.data?.message || JSON.stringify(error?.data || error);
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        Loading question...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <h3 className="text-lg font-semibold text-red-600">Failed to load question</h3>
        <pre className="mt-2 text-sm text-gray-700">{error.message ?? JSON.stringify(error)}</pre>
        <div className="mt-3">
          <button
            onClick={() => {
              if (mutate) mutate();
              else window.location.reload();
            }}
            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const question = fetchedQuestionData?.data ?? questionState;
  const sections = {};
  (question.questions || []).forEach((field) => {
    const sectionName = field.section || "General";
    if (!sections[sectionName]) sections[sectionName] = [];
    sections[sectionName].push(field);
  });
  Object.keys(sections).forEach((s) => sections[s].sort((a, b) => (a.order || 0) - (b.order || 0)));
  const isViewOnly = currentMode === "view";
  const disabled = isViewOnly || createApplicationLoading || isSubmitting;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <User className="text-blue-600" size={24} />
            <div>
              <h1 className="text-2xl font-bold">{question.title ?? question.name}</h1>
              <div className="text-sm text-gray-500">{question.name}</div>
            </div>
          </div>
        </div>

        {question.description && <p className="text-gray-700 mb-4">{question.description}</p>}

        <div className="flex gap-4 text-sm text-gray-600">
          <div>
            <strong>Approval Level:</strong> {question.approval_level ?? "—"}
          </div>
          <div>
            <strong>Scope:</strong> {question.scope ?? "—"}
          </div>
          <div>
            <strong>Status:</strong> {question.is_active ? "Active" : "Inactive"}
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 rounded p-4 flex items-start gap-3">
          <CheckCircle />
          <div className="text-sm">{successMessage}</div>
          <button onClick={() => setSuccessMessage(null)} className="ml-auto text-green-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded p-4 flex items-start gap-3">
          <XCircle />
          <div className="text-sm break-words">{serverError}</div>
          <button onClick={() => setServerError(null)} className="ml-auto text-red-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {Object.entries(sections).map(([sectionName, fields]) => (
        <div key={sectionName} className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800 border-b pb-2">{sectionName}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {fields.map((field) => (
              <FieldRenderer
                key={field.fieldname}
                field={field}
                value={formData[field.fieldname]}
                onChange={handleFieldChange}
                isViewOnly={isViewOnly}
                errors={errors}
                disabled={disabled}
              />
            ))}
          </div>
        </div>
      ))}

      {currentMode === "apply" && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {Object.keys(errors || {}).length > 0
                ? `${Object.keys(errors).length} validation error(s)`
                : "All fields look good"}
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setFormData({});
                  setErrors({});
                  setServerError(null);
                  setSuccessMessage(null);
                }}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                disabled={disabled}
              >
                Clear Form
              </button>
              <button
                onClick={handleSubmit}
                disabled={disabled}
                className={`px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center gap-2 ${
                  disabled ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {(createApplicationLoading || isSubmitting) && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />}
                {createApplicationLoading || isSubmitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
