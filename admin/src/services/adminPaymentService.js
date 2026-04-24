/**
 * Admin Payment Service
 * Production-level payment management for admin dashboard
 * 
 * SINGLE SOURCE OF TRUTH: "payments" collection
 * 
 * Payment Document Structure:
 * - paymentId (auto)
 * - bookingId
 * - guestId
 * - guestName
 * - guestEmail
 * - phone
 * - checkIn
 * - checkOut
 * - roomDetails
 * - totalAmount
 * - transactionId
 * - paymentMethod: "UPI"
 * - paymentStatus: "pending" | "approved" | "rejected"
 * - bookingStatus: "Pending Payment" | "Confirmed" | "Payment Rejected"
 * - createdAt
 * - updatedAt
 */

import { 
  collection, 
  query, 
  where, 
  getDocs, 
  getDoc, 
  doc, 
  updateDoc, 
  serverTimestamp,
  onSnapshot,
  orderBy 
} from 'firebase/firestore';
import { adminDB, adminAuth } from '../firebase.admin';

/**
 * Get all payments with optional status filter
 * @param {string} statusFilter - "pending" | "approved" | "rejected" | null (all)
 * @returns {Promise<Array>}
 */
export const getPayments = async (statusFilter = null) => {
  console.log('📋 getPayments called, filter:', statusFilter);
  
  try {
    const paymentsRef = collection(adminDB, 'payments');
    let q;
    
    if (statusFilter && statusFilter !== 'all') {
      q = query(
        paymentsRef,
        where('paymentStatus', '==', statusFilter),
        orderBy('createdAt', 'desc')
      );
    } else {
      q = query(paymentsRef, orderBy('createdAt', 'desc'));
    }
    
    const snapshot = await getDocs(q);
    const payments = [];
    
    snapshot.forEach((doc) => {
      payments.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    console.log('✅ Returning', payments.length, 'payments');
    return payments;
  } catch (error) {
    console.error('❌ Error fetching payments:', error);
    return [];
  }
};

/**
 * Get pending payments (for quick access)
 * @returns {Promise<Array>}
 */
export const getPendingPayments = async () => {
  return getPayments('pending');
};

/**
 * Get a single payment by ID
 * @param {string} paymentId
 * @returns {Promise<Object|null>}
 */
export const getPaymentById = async (paymentId) => {
  try {
    const paymentRef = doc(adminDB, 'payments', paymentId);
    const paymentDoc = await getDoc(paymentRef);
    
    if (paymentDoc.exists()) {
      return {
        id: paymentDoc.id,
        ...paymentDoc.data()
      };
    }
    return null;
  } catch (error) {
    console.error('❌ Error fetching payment:', error);
    return null;
  }
};

/**
 * Approve a payment (CRITICAL LOGIC)
 * Updates both paymentStatus and bookingStatus
 * Also updates the related booking document if exists
 * 
 * @param {string} paymentId
 * @returns {Promise<Object>}
 */
export const approvePayment = async (paymentId) => {
  console.log('✅ approvePayment called for:', paymentId);
  
  try {
    const adminId = adminAuth.currentUser?.uid || 'admin';
    const paymentRef = doc(adminDB, 'payments', paymentId);
    const paymentDoc = await getDoc(paymentRef);
    
    if (!paymentDoc.exists()) {
      return { success: false, error: 'Payment not found' };
    }
    
    const paymentData = paymentDoc.data();
    
    // Update payment document
    await updateDoc(paymentRef, {
      paymentStatus: 'approved',
      bookingStatus: 'Confirmed',
      approvedAt: serverTimestamp(),
      approvedBy: adminId,
      updatedAt: serverTimestamp()
    });
    
    // Also update the related booking document if it exists
    if (paymentData.bookingId && paymentData.userId) {
      try {
        // Try to update booking in Users collection
        const bookingRef = doc(adminDB, 'Users', paymentData.userId, 'Bookings', paymentData.bookingId);
        const bookingDoc = await getDoc(bookingRef);
        
        if (bookingDoc.exists()) {
          await updateDoc(bookingRef, {
            Status: 'Confirmed',
            bookingStatus: 'Confirmed',
            'payment.status': 'approved',
            'payment.approvedAt': serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          console.log('✅ Related booking updated to Confirmed');
        }
      } catch (bookingError) {
        console.warn('⚠️ Could not update related booking:', bookingError);
        // Don't fail the whole operation
      }
    }
    
    console.log('✅ Payment approved:', paymentId);
    return { success: true, message: 'Payment approved successfully. Booking is now confirmed.' };
  } catch (error) {
    console.error('❌ Error approving payment:', error);
    return { success: false, error: 'Failed to approve payment' };
  }
};

/**
 * Reject a payment (CRITICAL LOGIC)
 * Updates both paymentStatus and bookingStatus
 * 
 * @param {string} paymentId
 * @param {string} reason - Rejection reason
 * @returns {Promise<Object>}
 */
export const rejectPayment = async (paymentId, reason = '') => {
  console.log('❌ rejectPayment called for:', paymentId);
  
  try {
    const adminId = adminAuth.currentUser?.uid || 'admin';
    const paymentRef = doc(adminDB, 'payments', paymentId);
    const paymentDoc = await getDoc(paymentRef);
    
    if (!paymentDoc.exists()) {
      return { success: false, error: 'Payment not found' };
    }
    
    const paymentData = paymentDoc.data();
    
    // Update payment document
    await updateDoc(paymentRef, {
      paymentStatus: 'rejected',
      bookingStatus: 'Payment Rejected',
      rejectedAt: serverTimestamp(),
      rejectedBy: adminId,
      rejectionReason: reason,
      updatedAt: serverTimestamp()
    });
    
    // Also update the related booking document if it exists
    if (paymentData.bookingId && paymentData.userId) {
      try {
        const bookingRef = doc(adminDB, 'Users', paymentData.userId, 'Bookings', paymentData.bookingId);
        const bookingDoc = await getDoc(bookingRef);
        
        if (bookingDoc.exists()) {
          await updateDoc(bookingRef, {
            Status: 'Payment Rejected',
            bookingStatus: 'Payment Rejected',
            'payment.status': 'rejected',
            'payment.rejectedAt': serverTimestamp(),
            'payment.rejectionReason': reason,
            updatedAt: serverTimestamp()
          });
          console.log('✅ Related booking updated to Payment Rejected');
        }
      } catch (bookingError) {
        console.warn('⚠️ Could not update related booking:', bookingError);
      }
    }
    
    console.log('✅ Payment rejected:', paymentId);
    return { success: true, message: 'Payment rejected. User will be notified.' };
  } catch (error) {
    console.error('❌ Error rejecting payment:', error);
    return { success: false, error: 'Failed to reject payment' };
  }
};

/**
 * Subscribe to payments (real-time updates)
 * @param {Function} callback
 * @param {string} statusFilter - Optional status filter
 * @returns {Function} - Unsubscribe function
 */
export const subscribeToPayments = (callback, statusFilter = null) => {
  console.log('📡 Setting up real-time listener for payments');
  
  const paymentsRef = collection(adminDB, 'payments');
  let q;
  
  if (statusFilter && statusFilter !== 'all') {
    q = query(
      paymentsRef,
      where('paymentStatus', '==', statusFilter)
    );
  } else {
    q = query(paymentsRef, orderBy('createdAt', 'desc'));
  }
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const payments = [];
    snapshot.forEach((doc) => {
      payments.push({
        id: doc.id,
        ...doc.data()
      });
    });
    console.log('📡 Real-time update:', payments.length, 'payments');
    callback(payments);
  }, (error) => {
    console.error('❌ Error subscribing to payments:', error);
    callback([]);
  });

  return unsubscribe;
};

/**
 * Format date for display
 * @param {any} timestamp
 * @returns {string}
 */
export const formatDate = (timestamp) => {
  if (!timestamp) return 'N/A';
  
  try {
    const date = timestamp?.seconds 
      ? new Date(timestamp.seconds * 1000) 
      : new Date(timestamp);
    
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'N/A';
  }
};

/**
 * Format currency
 * @param {number} amount
 * @returns {string}
 */
export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '₹0';
  return `₹${Number(amount).toLocaleString('en-IN', { 
    minimumFractionDigits: 0,
    maximumFractionDigits: 2 
  })}`;
};

/**
 * Get status badge info
 * @param {string} status
 * @returns {Object}
 */
export const getStatusInfo = (status) => {
  switch (status?.toLowerCase()) {
    case 'pending':
      return { color: '#ffc107', bg: '#fff3cd', text: 'Pending', icon: '⏳' };
    case 'approved':
    case 'confirmed':
      return { color: '#28a745', bg: '#d4edda', text: 'Approved', icon: '✅' };
    case 'rejected':
      return { color: '#dc3545', bg: '#f8d7da', text: 'Rejected', icon: '❌' };
    default:
      return { color: '#6c757d', bg: '#e9ecef', text: status || 'Unknown', icon: '❓' };
  }
};

export default {
  getPayments,
  getPendingPayments,
  getPaymentById,
  approvePayment,
  rejectPayment,
  subscribeToPayments,
  formatDate,
  formatCurrency,
  getStatusInfo
};