import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { 
  FaCheckCircle, 
  FaTimesCircle, 
  FaEye, 
  FaSpinner,
  FaMoneyBillWave,
  FaUser,
  FaCalendarAlt,
  FaPhone,
  FaEnvelope,
  FaCreditCard,
  FaBuilding,
  FaSearch,
  FaHashtag
} from "react-icons/fa";
import {
  getPayments,
  approvePayment,
  rejectPayment,
  subscribeToPayments,
  formatDate,
  formatCurrency,
  getStatusInfo
} from "../services/adminPaymentService";
import paymentImage from '../assets/Payment.jpg';

const PaymentPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [processingAction, setProcessingAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Filter options
  const FILTER_OPTIONS = [
    { value: "all", label: "All Payments", icon: FaMoneyBillWave },
    { value: "pending", label: "Pending", icon: FaSpinner },
    { value: "approved", label: "Approved", icon: FaCheckCircle },
    { value: "rejected", label: "Rejected", icon: FaTimesCircle },
  ];

  // Subscribe to payments on mount
  useEffect(() => {
    setLoading(true);
    
    const unsubscribe = subscribeToPayments((data) => {
      setPayments(data);
      setLoading(false);
    }, statusFilter === 'all' ? null : statusFilter);

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [statusFilter]);

  // Handle approve payment
  const handleApprove = async (payment) => {
    if (!window.confirm("Are you sure you want to approve this payment? The booking will be confirmed.")) return;

    setProcessingAction(payment.id);
    try {
      const result = await approvePayment(payment.id);
      if (result.success) {
        toast.success(result.message || "Payment approved successfully!");
        setShowModal(false);
        setSelectedPayment(null);
      } else {
        toast.error(result.error || "Failed to approve payment");
      }
    } catch (error) {
      console.error("Error approving payment:", error);
      toast.error("An error occurred");
    } finally {
      setProcessingAction(null);
    }
  };

  // Handle reject payment
  const handleReject = async (payment) => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    setProcessingAction(payment.id);
    try {
      const result = await rejectPayment(payment.id, rejectionReason);
      if (result.success) {
        toast.success(result.message || "Payment rejected. User can submit again.");
        setShowModal(false);
        setSelectedPayment(null);
        setRejectionReason("");
      } else {
        toast.error(result.error || "Failed to reject payment");
      }
    } catch (error) {
      console.error("Error rejecting payment:", error);
      toast.error("An error occurred");
    } finally {
      setProcessingAction(null);
    }
  };

  // Open modal
  const openModal = (payment) => {
    setSelectedPayment(payment);
    setRejectionReason("");
    setShowModal(true);
  };

  // Filter payments by search term
  const filteredPayments = payments.filter((p) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      p.id?.toLowerCase().includes(searchLower) ||
      p.bookingId?.toLowerCase().includes(searchLower) ||
      p.transactionId?.toLowerCase().includes(searchLower) ||
      p.guestName?.toLowerCase().includes(searchLower) ||
      p.guestEmail?.toLowerCase().includes(searchLower) ||
      p.phone?.toLowerCase().includes(searchLower) ||
      p.propertyName?.toLowerCase().includes(searchLower)
    );
  });

  // Count by status
  const statusCounts = {
    all: payments.length,
    pending: payments.filter(p => p.paymentStatus === 'pending').length,
    approved: payments.filter(p => p.paymentStatus === 'approved').length,
    rejected: payments.filter(p => p.paymentStatus === 'rejected').length,
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <FaSpinner className="fa-spin fa-2x text-primary mb-3" />
        <p className="text-muted">Loading payments...</p>
      </div>
    );
  }

  return (
    <div className="payment-container">
      <ToastContainer position="top-right" autoClose={3000} />
      
      <style>{`
        .payment-container { width: 100%; padding: 1rem; }
        .payment-card {
          background: white;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          margin-bottom: 1rem;
          border-left: 4px solid #038A5E;
          transition: transform 0.2s;
        }
        .payment-card:hover { transform: translateY(-2px); }
        .payment-header { padding: 1.25rem; }
        .payment-content { padding: 1.25rem; border-top: 1px solid #f0f0f0; }
        .search-input {
          padding: 0.75rem 1rem;
          border: 1px solid #e0e0e0;
          border-radius: 8px;
          width: 100%;
          max-width: 400px;
          transition: all 0.2s;
        }
        .search-input:focus {
          outline: none;
          border-color: #038A5E;
          box-shadow: 0 0 0 3px rgba(3, 138, 94, 0.1);
        }
        .filter-tabs {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
        }
        .filter-tab {
          padding: 0.5rem 1rem;
          border-radius: 20px;
          border: 1px solid #e0e0e0;
          background: white;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.875rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .filter-tab:hover { background: #f5f5f5; }
        .filter-tab.active {
          background: #038A5E;
          color: white;
          border-color: #038A5E;
        }
        .filter-tab .count {
          background: rgba(0,0,0,0.1);
          padding: 0.125rem 0.5rem;
          border-radius: 10px;
          font-size: 0.75rem;
        }
        .filter-tab.active .count { background: rgba(255,255,255,0.2); }
        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          padding: 0.375rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 500;
        }
        .action-btn {
          padding: 0.5rem 1rem;
          border-radius: 6px;
          border: none;
          cursor: pointer;
          font-weight: 500;
          transition: all 0.2s;
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
        }
        .btn-approve { background: #28a745; color: white; }
        .btn-approve:hover { background: #218838; }
        .btn-reject { background: #dc3545; color: white; }
        .btn-reject:hover { background: #c82333; }
        .btn-view { background: #038A5E; color: white; }
        .btn-view:hover { background: #026d4a; }
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1050;
          padding: 1rem;
        }
        .modal-content {
          background: white;
          border-radius: 12px;
          max-width: 700px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }
        .modal-header {
          padding: 1.25rem;
          border-bottom: 1px solid #e0e0e0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .modal-body { padding: 1.25rem; }
        .modal-footer {
          padding: 1.25rem;
          border-top: 1px solid #e0e0e0;
          display: flex;
          gap: 0.75rem;
          justify-content: flex-end;
        }
        .transaction-highlight {
          background: linear-gradient(135deg, #038A5E 0%, #006d4a 100%);
          color: white;
          padding: 1rem;
          border-radius: 8px;
          margin-bottom: 1rem;
        }
        .info-section {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 1rem;
          margin-bottom: 1rem;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }
        .info-row:last-child { margin-bottom: 0; }
        @media (max-width: 768px) {
          .filter-tabs { overflow-x: auto; flex-wrap: nowrap; }
          .modal-content { margin: 0.5rem; }
        }
      `}</style>

      <div className="container-fluid py-4">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="mb-0 d-flex align-items-center gap-2">
            <FaCreditCard className="text-primary" />
            Payment Management
          </h2>
          <span className="badge bg-primary fs-6">
            {filteredPayments.length} Payments
          </span>
        </div>

        {/* Search */}
        <div className="row mb-4">
          <div className="col-md-6 mb-3 mb-md-0">
            <div className="position-relative">
              <FaSearch className="position-absolute" style={{ left: "1rem", top: "50%", transform: "translateY(-50%)", color: "#6c757d" }} />
              <input
                type="text"
                placeholder="Search by Transaction ID, Guest Name, Property..."
                className="search-input"
                style={{ paddingLeft: "2.5rem" }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="filter-tabs">
          {FILTER_OPTIONS.map((option) => {
            const Icon = option.icon;
            const count = statusCounts[option.value] || 0;
            
            return (
              <button
                key={option.value}
                className={`filter-tab ${statusFilter === option.value ? "active" : ""}`}
                onClick={() => setStatusFilter(option.value)}
              >
                <Icon />
                <span>{option.label}</span>
                <span className="count">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Payments List */}
        {filteredPayments.length === 0 ? (
          <div className="text-center py-5 bg-white rounded-3 shadow-sm p-5">
            <div className="mb-4 d-inline-block" style={{ width: '300px', maxWidth: '100%' }}>
              <img
                src={paymentImage}
                alt="No Payments"
                style={{ width: '100%', height: 'auto', borderRadius: '12px' }}
              />
            </div>
            <h4 className="fw-bold text-dark mb-3">No Payments Found</h4>
            <p className="text-muted">
              {searchTerm 
                ? "Try adjusting your search criteria" 
                : "No payments match the selected filter"}
            </p>
          </div>
        ) : (
          filteredPayments.map((payment) => {
            const statusInfo = getStatusInfo(payment.paymentStatus);

            return (
              <div key={payment.id} className="payment-card">
                <div className="payment-header">
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                    <div>
                      <h5 className="mb-2 d-flex align-items-center gap-2">
                        <FaUser className="text-muted" />
                        {payment.guestName}
                      </h5>
                      <div className="d-flex flex-wrap gap-3 text-muted small">
                        <span><FaPhone className="me-1" />{payment.phone}</span>
                        <span><FaEnvelope className="me-1" />{payment.guestEmail}</span>
                      </div>
                    </div>
                    <span 
                      className="status-badge" 
                      style={{ background: statusInfo.bg, color: statusInfo.color }}
                    >
                      {statusInfo.icon} {statusInfo.text}
                    </span>
                  </div>
                  
                  <div className="row mt-3">
                    <div className="col-md-8">
                      <p className="mb-1 small">
                        <FaHashtag className="me-1 text-muted" />
                        <strong>Transaction ID:</strong> 
                        <code className="bg-light px-2 py-1 rounded ms-1">{payment.transactionId}</code>
                      </p>
                      <p className="mb-1 small">
                        <FaBuilding className="me-1 text-muted" />
                        {payment.propertyName}
                      </p>
                      <p className="mb-0 small">
                        <FaCalendarAlt className="me-1 text-muted" />
                        {payment.checkIn} → {payment.checkOut}
                      </p>
                    </div>
                    <div className="col-md-4 text-md-end mt-2 mt-md-0">
                      <p className="mb-0">
                        <strong className="text-success fs-4">
                          {formatCurrency(payment.totalAmount)}
                        </strong>
                      </p>
                      <small className="text-muted">{formatDate(payment.createdAt)}</small>
                    </div>
                  </div>
                </div>

                <div className="payment-content">
                  <div className="d-flex gap-2 flex-wrap">
                    {payment.paymentStatus === 'pending' && (
                      <>
                        <button
                          className="action-btn btn-approve"
                          onClick={() => handleApprove(payment)}
                          disabled={processingAction === payment.id}
                        >
                          {processingAction === payment.id ? (
                            <FaSpinner className="fa-spin" />
                          ) : (
                            <FaCheckCircle />
                          )}
                          Approve
                        </button>
                        <button
                          className="action-btn btn-reject"
                          onClick={() => openModal(payment)}
                          disabled={processingAction === payment.id}
                        >
                          <FaTimesCircle />
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      className="action-btn btn-view"
                      onClick={() => openModal(payment)}
                    >
                      <FaEye />
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Payment Detail Modal */}
      {showModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h5 className="mb-0">Payment Details</h5>
              <button 
                className="btn btn-sm btn-light" 
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {/* Transaction ID - Prominent */}
              <div className="transaction-highlight">
                <div className="d-flex align-items-center">
                  <FaCreditCard className="me-2 fs-4" />
                  <div>
                    <strong className="d-block">Transaction ID</strong>
                    <h4 className="mb-0">{selectedPayment.transactionId}</h4>
                  </div>
                </div>
              </div>

              {/* Guest Information */}
              <div className="info-section">
                <h6 className="text-muted mb-2"><FaUser className="me-1" /> Guest Information</h6>
                <div className="info-row">
                  <span>Name:</span>
                  <strong>{selectedPayment.guestName}</strong>
                </div>
                <div className="info-row">
                  <span>Email:</span>
                  <span>{selectedPayment.guestEmail}</span>
                </div>
                <div className="info-row">
                  <span>Phone:</span>
                  <span>{selectedPayment.phone}</span>
                </div>
              </div>

              {/* Booking Information */}
              <div className="info-section">
                <h6 className="text-muted mb-2"><FaBuilding className="me-1" /> Booking Information</h6>
                <div className="info-row">
                  <span>Property:</span>
                  <strong>{selectedPayment.propertyName}</strong>
                </div>
                <div className="info-row">
                  <span>Check-In:</span>
                  <span>{selectedPayment.checkIn}</span>
                </div>
                <div className="info-row">
                  <span>Check-Out:</span>
                  <span>{selectedPayment.checkOut}</span>
                </div>
                <div className="info-row">
                  <span>Booking ID:</span>
                  <code className="bg-light px-2 py-1 rounded">{selectedPayment.bookingId}</code>
                </div>
              </div>

              {/* Payment Information */}
              <div className="info-section">
                <h6 className="text-muted mb-2"><FaMoneyBillWave className="me-1" /> Payment Information</h6>
                <div className="info-row">
                  <span>Total Amount:</span>
                  <strong className="text-success fs-5">{formatCurrency(selectedPayment.totalAmount)}</strong>
                </div>
                <div className="info-row">
                  <span>Payment Method:</span>
                  <span className="badge bg-info">{selectedPayment.paymentMethod || "UPI"}</span>
                </div>
                <div className="info-row">
                  <span>Payment Status:</span>
                  <span 
                    className="status-badge" 
                    style={{ background: getStatusInfo(selectedPayment.paymentStatus).bg, color: getStatusInfo(selectedPayment.paymentStatus).color }}
                  >
                    {getStatusInfo(selectedPayment.paymentStatus).icon} {getStatusInfo(selectedPayment.paymentStatus).text}
                  </span>
                </div>
                <div className="info-row">
                  <span>Booking Status:</span>
                  <strong>{selectedPayment.bookingStatus}</strong>
                </div>
                <div className="info-row">
                  <span>Created:</span>
                  <span>{formatDate(selectedPayment.createdAt)}</span>
                </div>
              </div>

              {/* Rejection Form for Pending Payments */}
              {selectedPayment.paymentStatus === 'pending' && (
                <div className="border-top pt-3">
                  <h6>Reject Payment</h6>
                  <div className="mb-3">
                    <label className="form-label">Rejection Reason</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      placeholder="Enter reason for rejection (will be shown to guest)"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                    ></textarea>
                  </div>
                </div>
              )}

              {/* Show rejection reason if rejected */}
              {selectedPayment.paymentStatus === 'rejected' && selectedPayment.rejectionReason && (
                <div className="alert alert-danger">
                  <strong>Rejection Reason:</strong> {selectedPayment.rejectionReason}
                </div>
              )}
            </div>
            
            <div className="modal-footer">
              <button 
                className="btn btn-light" 
                onClick={() => setShowModal(false)}
              >
                Close
              </button>
              {selectedPayment.paymentStatus === 'pending' && (
                <>
                  <button
                    className="action-btn btn-reject"
                    onClick={() => handleReject(selectedPayment)}
                    disabled={processingAction === selectedPayment.id || !rejectionReason.trim()}
                  >
                    {processingAction === selectedPayment.id ? (
                      <FaSpinner className="fa-spin me-1" />
                    ) : (
                      <FaTimesCircle className="me-1" />
                    )}
                    Reject
                  </button>
                  <button
                    className="action-btn btn-approve"
                    onClick={() => handleApprove(selectedPayment)}
                    disabled={processingAction === selectedPayment.id}
                  >
                    {processingAction === selectedPayment.id ? (
                      <FaSpinner className="fa-spin me-1" />
                    ) : (
                      <FaCheckCircle className="me-1" />
                    )}
                    Approve
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentPage;