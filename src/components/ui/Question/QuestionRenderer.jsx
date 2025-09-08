import React, { useEffect, useMemo, useState } from "react";
import { User, Calendar, Type, Hash, Mail, Phone, Check, AlertCircle, XCircle, CheckCircle, Edit3, Lock } from "lucide-react";
import { useLocation } from "react-router";
import { useResource, useResourceMutation, axiosInstance } from "../../../utils/utiil";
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
  const [editMode, setEditMode] = useState(false);

  const { trigger: createApplication, isMutating: createApplicationLoading } = useResourceMutation("/Application");

  const initialQuestion = useMemo(() => state?.question ?? null, [state]);
  const [questionState, setQuestionState] = useState(() => initialQuestion);

  useEffect(() => {
    setQuestionState(initialQuestion);
  }, [initialQuestion]);

  // Workflow state configuration
  const WORKFLOW_MAP = {
    Draft: { 
      canEdit: true, 
      color: "bg-gray-100 text-gray-800 border-gray-200",
      description: "Application is being drafted"
    },
    Submitted: { 
      canEdit: false, 
      color: "bg-blue-100 text-blue-800 border-blue-200",
      description: "Application submitted for review"
    },
    "Under Review": { 
      canEdit: false, 
      color: "bg-yellow-100 text-yellow-800 border-yellow-200",
      description: "Application is under review"
    },
    Approved: { 
      canEdit: false, 
      color: "bg-green-100 text-green-800 border-green-200",
      description: "Application has been approved"
    },
    Rejected: { 
      canEdit: false, 
      color: "bg-red-100 text-red-800 border-red-200",
      description: "Application has been rejected"
    },
    Returned: { 
      canEdit: true, 
      color: "bg-orange-100 text-orange-800 border-orange-200",
      description: "Application returned for modifications"
    },
    Completed: { 
      canEdit: false, 
      color: "bg-green-100 text-green-800 border-green-200",
      description: "Application process completed"
    }
  };

  const getWorkflowState = (doc) => {
    return doc?.workflow_state || doc?.status || "Draft";
  };

  const canEditApplication = (doc) => {
    const stateName = getWorkflowState(doc);
    const workflowConfig = WORKFLOW_MAP[stateName];
    return workflowConfig?.canEdit ?? false;
  };

  const getWorkflowConfig = (doc) => {
    const stateName = getWorkflowState(doc);
    return WORKFLOW_MAP[stateName] || WORKFLOW_MAP.Draft;
  };

  const resourceUrl = questionState?.name ? `/Question/${encodeURIComponent(questionState.name)}` : null;
  const { data: fetchedQuestionData, error, isLoading, mutate } = useResource(resourceUrl);

  const question = fetchedQuestionData?.data ?? questionState;

  // Fetch existing application
  const filters = question?.name && applicant
    ? encodeURIComponent(JSON.stringify([
        ["question", "=", question.name], 
        ["applicant", "=", applicant?.name || applicant]
      ]))
    : null;

  const existingUrl = filters ? `/Application?filters=${filters}&limit=1` : null;
  const { data: existingData, error: existingError, isLoading: existingLoading, mutate: mutateExisting } = useResource(existingUrl);
  
  const existingApplication = existingData?.data && existingData.data.length > 0 ? existingData.data[0] : null;
      console.warn({existingApplication})
      // Fixed: Use applicationData consistently and add proper error handling
      const applicationUrl = existingApplication?.name ? `/Application/${encodeURIComponent(existingApplication.name)}` : null;
      let { data: applicationData, error: applicationDataError, isLoading: applicationDataLoading, mutate: mutateApplicationData } = useResource(applicationUrl);
      console.warn({applicationData})

      applicationData = applicationData ? applicationData?.data : null
      
  // // Error handling for no application
  // useEffect(() => {
  //   if (applicationDataError) {
  //     console.error("Application data error:", applicationDataError);
  //     setServerError("Failed to load application data: " + (applicationDataError.message || "Unknown error"));
  //   }
  // }, [applicationDataError]);

  // Load existing form data using applicationData
  useEffect(() => {
    if (applicationData?.data && applicationData.data.answers) {
      const initialFormData = {};
      applicationData.data.answers.forEach((answer) => {
        if (answer.fieldname) {
          initialFormData[answer.fieldname] = answer.answer;
        }
      });
      setFormData(initialFormData);
    } else if (applicationData?.data && !applicationData.data.answers) {
      // Application exists but has no answers
      setFormData({});
    } else if (!applicationData && !applicationDataLoading && existingApplication) {
      // Application was expected but not found
      console.warn("Application expected but not found:", existingApplication.name);
      setFormData({});
    }
  }, [applicationData, applicationDataLoading, existingApplication]);

  const handleFieldChange = (fieldname, value) => {
    setFormData((prev) => ({ ...prev, [fieldname]: value }));
    if (errors[fieldname]) setErrors((prev) => ({ ...prev, [fieldname]: null }));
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

  const handleCreateApplication = async (payload) => {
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

  // Fixed: Use your predefined axiosInstance for PUT requests
  const handleUpdateApplication = async (docName, payload) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const res = await axiosInstance.request({
        method: "PUT",
        url: `/api/resource/Application/${encodeURIComponent(docName)}`,
        data: payload,
      });
      
      // Refresh data after successful update
      if (mutateExisting) mutateExisting();
      if (mutateApplicationData) mutateApplicationData();
      
      return res.data;
    } catch (err) {
      console.error("Update application error:", err);
      throw err;
    }
  };

  const handleSubmit = async () => {
    if (!validateForm(question.questions || [])) return;
    
    setIsSubmitting(true);
    setServerError(null);
    setSuccessMessage(null);

    try {
      const answers = Object.keys(formData || {}).map((fieldname) => ({
        doctype: "Application Answer",
        fieldname,
        label: (question?.questions?.find((q) => q?.fieldname === fieldname))?.label || fieldname,
        answer: formData[fieldname],
        order: (question?.questions?.find((q) => q?.fieldname === fieldname))?.order || 0,
      }));

      if (!applicationData) {
        // Create new application
        const payload = {
          doctype: "Application",
          question: question.name,
          applicant: applicant?.name || applicant,
          answers,
        };
        const result = await handleCreateApplication(payload);
        setSuccessMessage(`Application submitted successfully (${result.data?.name || "created"})`);
        if (mutateExisting) mutateExisting();
        if (mutateApplicationData) mutateApplicationData();
      } else {
        // Update existing application
        if (!canEditApplication(applicationData)) {
          setServerError(`Editing is not allowed. Application is in "${getWorkflowState(applicationData)}" state.`);
          return;
        }
        
        const payload = { answers };
        await handleUpdateApplication(applicationData.name, payload);
        setSuccessMessage("Application updated successfully");
        setEditMode(false);
      }
    } catch (error) {
      console.error("Submit error:", error);
      const msg = error?.response?.data?.message || error?.message || "An error occurred while saving the application";
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Enhanced loading state - check for application data loading too
  if (isLoading || existingLoading || (applicationData && applicationDataLoading)) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p>Loading {isLoading ? "question" : existingLoading ? "application list" : "application data"}...</p>
      </div>
    );
  }

  // Enhanced error handling
  if (error || existingError) {
    return (
      <div className="p-6 text-center">
        <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-red-600 mb-2">Failed to load</h3>
        <p className="text-sm text-gray-700 mb-4">
          {error ? `Question error: ${error.message}` : `Application error: ${existingError.message}`}
        </p>
        <div className="mt-3">
          <button
            onClick={() => {
              if (mutate) mutate();
              if (mutateExisting) mutateExisting();
              if (mutateApplicationData) mutateApplicationData();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Check if question exists
  if (!question || !question.questions) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-yellow-600">No Question Found</h3>
        <p className="mt-2 text-sm text-gray-700">The requested question could not be found or has no fields configured.</p>
      </div>
    );
  }

  const sections = {};
  (question.questions || []).forEach((field) => {
    const sectionName = field.section || "General";
    if (!sections[sectionName]) sections[sectionName] = [];
    sections[sectionName].push(field);
  });
  Object.keys(sections).forEach((s) => sections[s].sort((a, b) => (a.order || 0) - (b.order || 0)));

  const isViewOnly = currentMode === "view";
  const workflowConfig = applicationData ? getWorkflowConfig(applicationData) : null;
  const canEdit = applicationData ? canEditApplication(applicationData) : true;
  const showEditableForm = !applicationData || editMode;
  const disabled = isViewOnly || createApplicationLoading || isSubmitting || (!canEdit && applicationData);

  // Use applicationData for displaying existing answers
  const applicationAnswers = applicationData?.answers || applicationData?.answers || [];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Question Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <User className="text-blue-600" size={24} />
            <div>
              <h1 className="text-2xl font-bold">{question.title ?? question.name}</h1>
              <div className="text-sm text-gray-500">{question.name}</div>
            </div>
          </div>
          
          {/* Application Status */}
          <div className="text-right">
            {applicationData ? (
              <div className="flex items-center gap-3">
                <div className="text-sm">
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${workflowConfig.color}`}>
                    {canEdit ? <Edit3 size={14} /> : <Lock size={14} />}
                    {getWorkflowState(applicationData)}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{workflowConfig.description}</div>
                </div>
                {canEdit && !editMode && currentMode === "apply" && (
                  <button
                    onClick={() => setEditMode(true)}
                    className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 flex items-center gap-2 text-sm"
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                )}
              </div>
            ) : (
              <div className="text-sm text-gray-600">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border bg-green-50 text-green-800 border-green-200">
                  <CheckCircle size={14} />
                  New Application
                </div>
              </div>
            )}
          </div>
        </div>

        {question.description && <p className="text-gray-700 mb-4">{question.description}</p>}

        <div className="flex gap-4 text-sm text-gray-600">
          <div><strong>Approval Level:</strong> {question.approval_level ?? "—"}</div>
          <div><strong>Scope:</strong> {question.scope ?? "—"}</div>
          <div><strong>Status:</strong> {question.is_active ? "Active" : "Inactive"}</div>
        </div>
      </div>

      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 rounded p-4 flex items-start gap-3">
          <CheckCircle size={20} />
          <div className="flex-1 text-sm">{successMessage}</div>
          <button onClick={() => setSuccessMessage(null)} className="text-green-700 hover:underline text-sm">
            Dismiss
          </button>
        </div>
      )}

      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded p-4 flex items-start gap-3">
          <XCircle size={20} />
          <div className="flex-1 text-sm break-words">{serverError}</div>
          <button onClick={() => setServerError(null)} className="text-red-700 hover:underline text-sm">
            Dismiss
          </button>
        </div>
      )}

      {/* Read-only existing answers */}
      {applicationData && !showEditableForm && applicationAnswers.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <CheckCircle className="text-green-600" size={20} />
            Your Submitted Answers
          </h2>
          <div className="grid gap-4">
            {applicationAnswers
                .sort((a, b) => (a.order || 0) - (b.order || 0))
                .map((answer) => {
              const field = question.questions?.find(q => q.fieldname === answer.fieldname);
              const IconComponent = getFieldIcon(field?.fieldtype || 'Text');
              
              return (
                <div key={answer.fieldname || answer.name} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <IconComponent size={16} />
                    {answer.label || answer.fieldname}
                  </div>
                  <div className="text-gray-900 pl-6">
                    {field?.fieldtype === "Check" 
                      ? (answer.answer ? "Yes" : "No")
                      : (String(answer.answer ?? "") || "—")
                    }
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Show message when application exists but has no answers */}
      {applicationData && !showEditableForm && applicationAnswers.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded p-4 text-center">
          <AlertCircle size={20} className="mx-auto mb-2" />
          <p>This application exists but has no submitted answers yet.</p>
        </div>
      )}

      {/* Form sections */}
      {showEditableForm && Object.entries(sections).map(([sectionName, fields]) => (
        <div key={sectionName} className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800 border-b pb-2">{sectionName}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {fields.map((field) => (
              <FieldRenderer
                key={field.fieldname}
                field={field}
                value={formData[field.fieldname]}
                onChange={handleFieldChange}
                isViewOnly={isViewOnly || (!canEdit && applicationData)}
                errors={errors}
                disabled={disabled}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Form Actions */}
      {currentMode === "apply" && showEditableForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {Object.keys(errors || {}).length > 0 ? `${Object.keys(errors).length} validation error(s)` : ""}
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  if (applicationData) {
                    setEditMode(false);
                    // Reset form data to existing values from applicationData
                    const initialFormData = {};
                    applicationAnswers.forEach((answer) => {
                      if (answer.fieldname) {
                        initialFormData[answer.fieldname] = answer.answer;
                      }
                    });
                    setFormData(initialFormData);
                  } else {
                    setFormData({});
                  }
                  setErrors({});
                  setServerError(null);
                  setSuccessMessage(null);
                }}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                disabled={disabled}
              >
                {applicationData ? "Cancel" : "Clear Form"}
              </button>

              <button
                onClick={handleSubmit}
                disabled={disabled || (!canEdit && applicationData)}
                className={`px-6 py-2 text-white rounded-md transition-colors flex items-center gap-2 ${
                  disabled || (!canEdit && applicationData)
                    ? "bg-gray-400 cursor-not-allowed" 
                    : applicationData 
                      ? "bg-blue-600 hover:bg-blue-700" 
                      : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {(createApplicationLoading || isSubmitting) && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />}
                {createApplicationLoading || isSubmitting 
                  ? (applicationData ? "Saving..." : "Submitting...") 
                  : (applicationData ? "Save Changes" : "Submit Application")
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}