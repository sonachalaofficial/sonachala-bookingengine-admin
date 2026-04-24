import React, { useState, useEffect } from "react";
import { FaCheck, FaTimes, FaEye, FaSpinner, FaSearch, FaCreditCard, FaUser, FaCalendarAlt, FaPhone, FaEnvelope, FaBuilding, FaMoneyBill } from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  getPendingPayments,
  getAllPayments,
  approvePayment,
  rejectPayment,
  subscribeToPendingPayments,
  formatDate,
  formatCurrency,
} from "../services/adminPaymentService";

const PaymentVerification = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingAction, setProcessingAction] = useState(null);

  // Fetch payments based on active tab
  useEffect(() => {
    setLoading(true);

    if (activeTab === "pending") {
      // Subscribe to real-time updates for pending payments
      const unsubscribe = subscribeToPendingPayments((data) => {
        setPayments(data);
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      // Fetch all or filtered payments
      fetchPayments();
    }
  }, [activeTab]);

  const fetchPayments = async () => {
    try {
      const status = activeTab === "all" ? null : activeTab;
      const data = await getAllPayments(status);
      setPayments(data);
    } catch (error) {
      console.error("Error fetching payments:", error);
      toast.error("Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  // Handle approve payment
  const handleApprove = async (payment) => {
    if (!window.confirm("Are you sure you want to approve this payment?")) return;

    setProcessingAction(payment.id);
    try {
      const result = await approvePayment(payment.id);
      if (result.success) {
        toast.success("Payment approved successfully!");
        if (activeTab !== "pending") {
          fetchPayments();
        }
      } else {
        toast.error(result.error || "Failed to approve payment");
      }
    } catch (error) {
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
        toast.success("Payment rejected. User can submit again.");
        setShowModal(false);
        setRejectionReason("");
        if (activeTab !== "pending") {
          fetchPayments();
        }
      } else {
        toast.error(result.error || "Failed to reject payment");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setProcessingAction(null);
    }
  };

  // Open rejection modal
  const openRejectModal = (payment) => {
    setSelectedPayment(payment);
    setShowModal(true);
    setRejectionReason("");
  };

  // Filter payments by search term
  const filteredPayments = payments.filter((payment) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      payment.id?.toLowerCase().includes(searchLower) ||
      payment.propertyName?.toLowerCase().includes(searchLower) ||
      payment.guestName?.toLowerCase().includes(searchLower) ||
      payment.guestEmail?.toLowerCase().includes(searchLower) ||
      payment.transactionId?.toLowerCase().includes(searchLower)
    );
  });

  // Get status badge
  const getStatusBadge = (status) => {
    const statusStyles = {
      pending_verification: "bg-warning text-dark",
      confirmed: "bg-success",
      rejected: "bg-danger",
    };

    const statusLabels = {
      pending_verification: "Pending",
      confirmed: "Confirmed",
      rejected: "Rejected",
    };

    return (
      <span className={`badge ${statusStyles[status] || "bg-secondary"}`}>
        {statusLabels[status] || status}
      </span>
    );
  };

  return (
    <div className="container-fluid py-4">
      <ToastContainer position="top-right" autoClose={3000} />

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1">Payment Management</h4>
          <p className="text-muted mb-0">
            Review and verify payment transactions
          </p>
        </div>
        <div className="d-flex gap-2">
          <span className="badge bg-primary fs-6">
            {filteredPayments.length} Payments
          </span>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "pending" ? "active" : ""}`}
            onClick={() => setActiveTab("pending")}
          >
            <FaSpinner className="me-2" />
            Pending Verification
            <span className="badge bg-warning text-dark ms-2">
              {payments.filter((p) => p.status === "pending_verification").length}
            </span>
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "confirmed" ? "active" : ""}`}
            onClick={() => setActiveTab("confirmed")}
          >
            <FaCheck className="me-2" />
            Confirmed
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "rejected" ? "active" : ""}`}
            onClick={() => setActiveTab("rejected")}
          >
            <FaTimes className="me-2" />
            Rejected
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "all" ? "active" : ""}`}
            onClick={() => setActiveTab("all")}
          >
            All Payments
          </button>
        </li>
      </ul>

      {/* Search */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="input-group">
            <span className="input-group-text">
              <FaSearch />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Search by Transaction ID, guest name, property..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Payments Table */}
      {loading ? (
        <div className="text-center py-5">
          <FaSpinner className="fa-spin me-2" />
          Loading payments...
        </div>
      ) : filteredPayments.length === 0 ? (
        <div className="text-center py-5 bg-light rounded">
          <FaSpinner className="fa-2x text-muted mb-3" />
          <h5>No payments found</h5>
          <p className="text-muted">
            {activeTab === "pending"
              ? "No pending payments to verify"
              : "No payments match your search criteria"}
          </p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover bg-white rounded shadow-sm">
            <thead className="table-light">
              <tr>
                <th>Transaction ID</th>
                <th>Guest Details</th>
                <th>Property</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <code className="bg-light px-2 py-1 rounded">
                      {payment.transactionId?.substring(0, 15)}...
                    </code>
                  </td>
                  <td>
                    <div>
                      <strong>{payment.guestName}</strong>
                    </div>
                    <small className="text-muted">
                      {payment.guestEmail}
                    </small>
                    <br />
                    <small className="text-muted">
                      {payment.phone}
                    </small>
                  </td>
                  <td>
                    <div>
                      <strong>{payment.propertyName}</strong>
                    </div>
                    <small className="text-muted">
                      Booking: {payment.bookingId?.substring(0, 8)}...
                    </small>
                  </td>
                  <td>
                    <strong className="text-success">
                      {formatCurrency(payment.totalAmount)}
                    </strong>
                  </td>
                  <td>
                    <span className="badge bg-info">{payment.paymentMethod || "UPI"}</span>
                  </td>
                  <td>{getStatusBadge(payment.status)}</td>
                  <td>
                    <small>{formatDate(payment.createdAt)}</small>
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-primary me-1"
                      onClick={() => {
                        setSelectedPayment(payment);
                        setShowModal(true);
                      }}
                    >
                      <FaEye className="me-1" />
                      View
                    </button>
                    {payment.status === "pending_verification" && (
                      <>
                        <button
                          className="btn btn-sm btn-success me-1"
                          onClick={() => handleApprove(payment)}
                          disabled={processingAction === payment.id}
                          title="Approve"
                        >
                          {processingAction === payment.id ? (
                            <FaSpinner className="fa-spin" />
                          ) : (
                            <FaCheck />
                          )}
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => openRejectModal(payment)}
                          disabled={processingAction === payment.id}
                          title="Reject"
                        >
                          <FaTimes />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal for viewing details */}
      {showModal && selectedPayment && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Payment Details</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setShowModal(false);
                    setRejectionReason("");
                  }}
                ></button>
              </div>
              <div className="modal-body">
                {/* Transaction ID - Prominent Display */}
                <div className="alert alert-success mb-4">
                  <div className="d-flex align-items-center">
                    <FaCreditCard className="me-2 fs-4" />
                    <div>
                      <strong className="d-block">Transaction ID</strong>
                      <h4 className="mb-0">{selectedPayment.transactionId}</h4>
                    </div>
                  </div>
                </div>

                {/* Guest Info */}
                <div className="row mb-4">
                  <div className="col-md-6">
                    <h6 className="text-muted mb-2">
                      <FaUser className="me-1" /> Guest Information
                    </h6>
                    <p className="mb-1">
                      <strong>Name:</strong> {selectedPayment.guestName}
                    </p>
                    <p className="mb-1">
                      <strong>Email:</strong> {selectedPayment.guestEmail}
                    </p>
                    <p className="mb-1">
                      <strong>Phone:</strong> {selectedPayment.phone}
                    </p>
                  </div>
                  <div className="col-md-6">
                    <h6 className="text-muted mb-2">
                      <FaBuilding className="me-1" /> Booking Information
                    </h6>
                    <p className="mb-1">
                      <strong>Property:</strong> {selectedPayment.propertyName}
                    </p>
                    <p className="mb-1">
                      <strong>Check-in:</strong> {selectedPayment.checkIn}
                    </p>
                    <p className="mb-1">
                      <strong>Check-out:</strong> {selectedPayment.checkOut}
                    </p>
                  </div>
                </div>

                {/* Payment Info */}
                <div className="row mb-4">
                  <div className="col-md-6">
                    <h6 className="text-muted mb-2">
                      <FaMoneyBill className="me-1" /> Payment Information
                    </h6>
                    <p className="mb-1">
                      <strong>Amount:</strong>{" "}
                      <span className="text-success fs-5">
                        {formatCurrency(selectedPayment.totalAmount)}
                      </span>
                    </p>
                    <p className="mb-1">
                      <strong>Method:</strong> {selectedPayment.paymentMethod || "UPI"}
                    </p>
                    <p className="mb-1">
                      <strong>Payment ID:</strong> {selectedPayment.id}
                    </p>
                  </div>
                  <div className="col-md-6">
                    <h6 className="text-muted mb-2">Status</h6>
                    {getStatusBadge(selectedPayment.status)}
                    <p className="mt-2 mb-0">
                      <strong>Created:</strong> {formatDate(selectedPayment.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Rejection Form */}
                {selectedPayment.status === "pending_verification" && (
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
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setRejectionReason("");
                  }}
                >
                  Close
                </button>
                {selectedPayment.status === "pending_verification" && (
                  <>
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={() => {
                        handleApprove(selectedPayment);
                        setShowModal(false);
                      }}
                      disabled={processingAction === selectedPayment.id}
                    >
                      {processingAction === selectedPayment.id ? (
                        <FaSpinner className="fa-spin me-1" />
                      ) : (
                        <FaCheck className="me-1" />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleReject(selectedPayment)}
                      disabled={processingAction === selectedPayment.id || !rejectionReason.trim()}
                    >
                      {processingAction === selectedPayment.id ? (
                        <FaSpinner className="fa-spin me-1" />
                      ) : (
                        <FaTimes className="me-1" />
                      )}
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentVerification;