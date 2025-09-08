import { useState } from "react";
import { CheckCircle, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { useResource } from "../../../utils/utiil.js";
import { useUserAuth } from "../../../hooks/useUserContext.jsx";
import { Link } from "react-router-dom";

const badge = {
  1: {
    color: "bg-gray-100 text-gray-800 border-gray-200",
    icon: CheckCircle,
    text: "1 pending",
  },
  2: {
    color: "bg-orange-100 text-orange-800 border-orange-200",
    icon: CheckCircle,
    text: "2 some",
  },
  3: {
    color: "bg-green-100 text-green-800 border-green-200",
    icon: CheckCircle,
    text: "3 some other",
  },
  4: {
    color: "bg-green-100 text-green-800 border-green-200",
    icon: CheckCircle,
    text: "4 some other",
  },
};

export default function Questions() {
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 2;
  
  const { 
    user, 
    applicant, 
    loading: userLoading,
    applicantLoading, 
    refreshUser, 
    logout 
  } = useUserAuth();

  // Fetch all Questions with pagination
  const fields = JSON.stringify([
    "name",
    "title",
    "description",
    "approval_level",
    "scope"
  ]);
  const filters = JSON.stringify([
    ["visible_to_applicants", "=", 1],
    ["is_active", "=", 1],
  ]);
  const orderBy = "modified desc";
  const start = (currentPage - 1) * itemsPerPage;

  const url = `/Question?fields=${encodeURIComponent(
    fields
  )}&filters=${encodeURIComponent(filters)}&order_by=${encodeURIComponent(
    orderBy
  )}&limit=${itemsPerPage}&start=${start}`;

  // Also fetch total count for pagination
  const countUrl = `/Question?fields=["name"]&filters=${encodeURIComponent(filters)}&limit=0`;

  const {
    data: QuestionList,
    isLoading: QuestionListLoading,
    error: QuestionListError,
  } = useResource(url);

  const {
    data: QuestionCount,
    isLoading: CountLoading,
  } = useResource(countUrl);

  // Calculate pagination info
  const totalItems = QuestionCount?.data?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const hasNextPage = currentPage < totalPages;
  const hasPrevPage = currentPage > 1;

  // Pagination handlers
  const handleNextPage = () => {
    if (hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (hasPrevPage) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handlePageClick = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };

  // Loading UI
  if (QuestionListLoading || CountLoading || loading || applicantLoading || userLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="ml-3 text-gray-600">Loading Questions...</p>
      </div>
    );
  }

  // Error UI
  if (QuestionListError) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-3">
          <AlertCircle size={48} className="mx-auto" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-1">
          Failed to Load Questions
        </h3>
        <p className="text-gray-500 mb-3">
          {QuestionListError.message ||
            "Something went wrong while fetching questions."}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-primary/90 text-white rounded-lg hover:bg-primary transition"
        >
          Retry
        </button>
      </div>
    );
  }

  console.log(QuestionList);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Applicant Questions 
        </h2>
        <p className="text-gray-600">
          Total {totalItems} questions
          {totalItems > 0 && (
            <span className="ml-2 text-sm">
              (Page {currentPage} of {totalPages})
            </span>
          )}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
        {QuestionList?.data?.map((question) => {
          const badgeConfig = badge[question.approval_level] || {};
          const IconComponent = badgeConfig.icon || CheckCircle;

          return (
            <div
              key={question.name}
              
              className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200 overflow-hidden"
            >
              <div className="p-6">
                {/* Header with title and badge */}
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-lg text-gray-900 leading-tight">
                    {question.title || question.name}
                  </h3>
                  <span className="font-semibold text-sm text-gray-500 leading-tight">{question?.name}</span>
                </div>

                {/* Description */}
                {question.description && (
                  <p className="text-gray-600 text-sm leading-relaxed mb-4">
                    {question.description}
                  </p>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div>
                    <div
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border ${badgeConfig.color}`}
                    >
                      <IconComponent size={14} />
                      {badgeConfig.text}
                    </div>
                  </div>
                  {/* buttons */}
                  <div className="flex items-center justify-end gap-4">
                     <Link to={`/question`} state={{question:question, mode:'view'}}>
                        <button className="text-primary/90 hover:text-primary  text-sm font-medium transition-colors duration-150">
                        View
                      </button>
                      
                      </Link>
                    {
                      applicant && applicant?.type && (question?.scope == "Both" || question?.scope == applicant?.type) &&
                      <Link to={`/question`} state={{question:question, mode:'apply'}}>
                        <button className="text-primary/90 hover:text-primary  text-sm font-medium transition-colors duration-150">
                        Apply
                      </button>
                      
                      </Link>
                    }
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {Math.min(start + 1, totalItems)} to {Math.min(start + itemsPerPage, totalItems)} of {totalItems} results
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Previous Button */}
            <button
              onClick={handlePrevPage}
              disabled={!hasPrevPage}
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                hasPrevPage 
                  ? 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50' 
                  : 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
              }`}
            >
              <ChevronLeft size={16} className="mr-1" />
              Previous
            </button>

            {/* Page Numbers */}
            {getPageNumbers().map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => handlePageClick(pageNum)}
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  currentPage === pageNum
                    ? 'bg-primary text-white border border-primary'
                    : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {pageNum}
              </button>
            ))}

            {/* Next Button */}
            <button
              onClick={handleNextPage}
              disabled={!hasNextPage}
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                hasNextPage 
                  ? 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50' 
                  : 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
              }`}
            >
              Next
              <ChevronRight size={16} className="ml-1" />
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {(!QuestionList?.data || QuestionList.data.length === 0) &&
        !QuestionListLoading && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-3">
              <AlertCircle size={48} className="mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">
              No Questions Found
            </h3>
            <p className="text-gray-500">
              There are no active questions visible to applicants.
            </p>
          </div>
        )}
    </div>
  );
}