import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { toast } from 'react-toastify';
import paymentImage from '../assets/Payment.jpg';
import { Link } from 'react-router-dom';

const PaymentPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [statusChanges, setStatusChanges] = useState({});

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      const q = query(collection(db, 'Homestays', user.uid, 'Guest Details'));
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const paymentsData = querySnapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          .filter(payment => payment.Status !== 'Cancelled')
          .sort((a, b) => {
            const dateA = a['Check-In Date']?.toDate?.() || new Date(0);
            const dateB = b['Check-In Date']?.toDate?.() || new Date(0);
            return dateB - dateA;
          });

        setPayments(paymentsData);
        setLoading(false);
      }, (error) => {
        console.error('Error fetching payments:', error);
        toast.error('Failed to fetch payment details');
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      setLoading(false);
    }
  }, []);

  const handleStatusChange = async (paymentId, newStatus) => {
    const user = auth.currentUser;
    if (!user) {
      toast.error('You must be logged in to update payment status');
      return;
    }

    try {
      const paymentDocRef = doc(db, 'Homestays', user.uid, 'Guest Details', paymentId);
      await updateDoc(paymentDocRef, {
        'Payment Status': newStatus
      });
      
      // Clear the status change tracking
      setStatusChanges((prev) => {
        const updated = { ...prev };
        delete updated[paymentId];
        return updated;
      });
      
      toast.success(`Payment status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating payment status:', error);
      toast.error('Failed to update payment status');
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) {
      return 'No Date';
    }
    // Handle Firestore Timestamp
    if (timestamp instanceof Timestamp) {
      const date = timestamp.toDate();
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).replace(/\//g, '-');
    }
    // Handle seconds format
    if (timestamp.seconds) {
      const date = new Date(timestamp.seconds * 1000);
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).replace(/\//g, '-');
    }
    return 'No Date';
  };

  // Filter payments based on search and status
  const filteredPayments = payments
    .filter((p) =>
      `${p['Full Name'] || ''} ${p['Email Address'] || ''} ${p['Phone Number'] || ''} ${p.confirmationId || ''}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
    .filter((p) =>
      statusFilter === 'All' ? true : p['Payment Status'] === statusFilter
    );

  if (loading) {
    return <div className="text-center py-4">Loading payment data...</div>;
  }

  return (
    <div className="payment-container">
      <style>{`
        .payment-container {
          width: 100%;
        }
        .payment-card {
          background: white;
          border-radius: 10px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 1rem;
        }
        .payment-header {
          padding: 1rem;
        }
        .payment-content {
          padding: 1.5rem;
        }
        .payment-field {
          margin-bottom: 1rem;
        }
        .payment-label {
          font-weight: 500;
          margin-bottom: 0.25rem;
          display: block;
        }
        .save-button {
          background: #038A5E;
          color: white;
          border: none;
          padding: 0.75rem 2rem;
          border-radius: 5px;
          cursor: pointer;
        }
        .status-select {
          width: 100%;
          padding: 0.5rem;
          border: 1px solid #ddd;
          border-radius: 5px;
        }
        .proof-image {
          max-width: 200px;
          max-height: 200px;
          margin-right: 10px;
          margin-top: 10px;
          border-radius: 8px;
          border: 1px solid #ccc;
        }
        .search-input {
          padding: 0.75rem;
          border: 1px solid #ccc;
          border-radius: 8px;
          width: 100%;
          max-width: 400px;
          margin-bottom: 1rem;
        }
        .filter-section {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          align-items: center;
          margin-bottom: 1rem;
        }
        .filter-select {
          padding: 0.5rem;
          border-radius: 8px;
          border: 1px solid #ccc;
        }
        .price-breakdown {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 1rem;
          margin-top: 1rem;
        }
        .price-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
          font-size: 0.9rem;
        }
        .price-row.total {
          font-weight: bold;
          font-size: 1.1rem;
          border-top: 1px solid #dee2e6;
          padding-top: 0.5rem;
          margin-top: 0.5rem;
        }
        @media (max-width: 768px) {
          .payment-page-container {
            margin-left: 0;
            margin-top: 0;
            max-width: 100%;
            padding: 1rem;
          }
        }
      `}</style>

      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="mb-0">Payment Details - Homestay</h2>
          <Link to="/AllGuestPayments" title="All Guest Payments">
            <i className="bi bi-people-fill fs-2 text-primary"></i>
          </Link>
        </div>

        <div className="filter-section d-flex justify-content-between align-items-center mb-4">
          <input
            type="text"
            placeholder="🔍 Search by name, email, phone or confirmation ID"
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Payments</option>
            <option value="Pending">Pending</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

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
              {searchTerm || statusFilter !== 'All' 
                ? 'No payments match your search criteria.' 
                : 'All payments have been processed successfully.'}
            </p>
          </div>
        ) : (
          filteredPayments.map((payment) => {
            const currentStatus = payment['Payment Status'];
            const changedStatus = statusChanges[payment.id] ?? currentStatus;
            const proofArray = Array.isArray(payment['Payment Proof'])
              ? payment['Payment Proof']
              : [];
            const urls = proofArray.map((item) => item.url).filter(Boolean);
            
            if (payment.latestProofUrl && !urls.includes(payment.latestProofUrl)) {
              urls.push(payment.latestProofUrl);
            }

            return (
              <div key={payment.id} className="payment-card card">
                <div className="payment-header card-body">
                  <h5>
                    👤 {payment['Full Name'] || 'Guest'}{' '}
                    {currentStatus?.toLowerCase().trim() === 'paid' && (
                      <i className="bi bi-patch-check-fill" style={{ color: 'green' }}></i>
                    )}
                  </h5>
                  <p>📱 +91-{payment['Phone Number'] || 'N/A'}</p>
                  <p>📧 {payment['Email Address'] || 'N/A'}</p>
                  <p>🆔 Confirmation ID: {payment.confirmationId || payment.bookingId || 'N/A'}</p>
                  <p>📅 Check-In: {formatDate(payment['Check-In Date'])}</p>
                  <p>📅 Check-Out: {formatDate(payment['Check-Out Date'])}</p>
                  <p>🌙 Nights: {payment['Total Nights'] || 1}</p>
                  <p>👥 Guests: {payment['Total Adults'] || 0} Adults, {payment['Total Children'] || 0} Children</p>
                </div>

                <div className="payment-content">
                  {/* Price Breakdown Section */}
                  <div className="price-breakdown">
                    <h6 className="mb-3">💰 Price Breakdown</h6>
                    
                    {payment['Base Price'] !== undefined ? (
                      <>
                        <div className="price-row">
                          <span>Room Charge:</span>
                          <span>₹{Number(payment['Base Price'] || 0).toLocaleString('en-IN')}</span>
                        </div>
                        {Number(payment['Extra Guest Charges'] || 0) > 0 && (
                          <div className="price-row">
                            <span>Extra Guest Charges:</span>
                            <span>₹{Number(payment['Extra Guest Charges']).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        {Number(payment['Discount Amount'] || 0) > 0 && (
                          <div className="price-row" style={{ color: '#28a745' }}>
                            <span>Discount:</span>
                            <span>-₹{Number(payment['Discount Amount']).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        <div className="price-row">
                          <span>GST ({payment['GST Percentage'] || 12}%):</span>
                          <span>₹{Number(payment['GST Amount'] || 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="price-row">
                          <span>Tax ({payment['Tax Percentage'] || 4}%):</span>
                          <span>₹{Number(payment['Tax Amount'] || 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="price-row">
                          <span>Platform Fee ({payment['Commission Percentage'] || 10}%):</span>
                          <span>₹{Number(payment['Platform Fee'] || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </>
                    ) : (
                      <div className="price-row">
                        <span>Room Charge:</span>
                        <span>₹{Number(payment['Total Price'] || 0).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    
                    <div className="price-row total">
                      <span>Total Amount:</span>
                      <span className="text-success">₹{Number(payment['Total Price'] || 0).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  {/* Payment Status */}
                  <div className="payment-field mt-3">
                    <label className="payment-label">Payment Status:</label>
                    <select
                      className="status-select"
                      value={changedStatus}
                      onChange={(e) =>
                        setStatusChanges((prev) => ({
                          ...prev,
                          [payment.id]: e.target.value,
                        }))
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>

                  {changedStatus !== currentStatus && (
                    <button
                      className="save-button"
                      onClick={() => handleStatusChange(payment.id, changedStatus)}
                    >
                      Save Status
                    </button>
                  )}

                  {/* Payment Proof Images */}
                  <div className="d-flex flex-wrap mt-3">
                    {urls.length > 0 ? (
                      urls.map((url, i) => (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img
                            src={url}
                            alt={`Proof ${i + 1}`}
                            className="proof-image"
                          />
                        </a>
                      ))
                    ) : (
                      <p className="text-muted">No proof images uploaded.</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PaymentPage;

