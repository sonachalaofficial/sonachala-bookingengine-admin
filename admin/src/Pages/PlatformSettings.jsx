import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { toast } from "react-toastify";
import "bootstrap/dist/css/bootstrap.min.css";
import { Settings, Percent, Save, RefreshCw, AlertCircle } from "lucide-react";

const PlatformSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    gstPercentage: 12,
    taxPercentage: 5,
    commissionPercentage: 10
  });
  const [originalSettings, setOriginalSettings] = useState(null);

  // Fetch current settings from Firestore
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, "PlatformSettings", "adminCharges");
      const settingsSnap = await getDoc(settingsRef);
      
      if (settingsSnap.exists()) {
        const data = settingsSnap.data();
        const fetchedSettings = {
          gstPercentage: Number(data.gstPercentage) || 12,
          taxPercentage: Number(data.taxPercentage) || 5,
          commissionPercentage: Number(data.commissionPercentage) || 10
        };
        setSettings(fetchedSettings);
        setOriginalSettings(fetchedSettings);
      } else {
        // Create default settings if document doesn't exist
        const defaultSettings = {
          gstPercentage: 12,
          taxPercentage: 5,
          commissionPercentage: 10
        };
        await setDoc(doc(db, "PlatformSettings", "adminCharges"), defaultSettings);
        setSettings(defaultSettings);
        setOriginalSettings(defaultSettings);
        toast.info("Default settings created");
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const numValue = Math.max(0, Math.min(100, Number(value)));
    setSettings(prev => ({
      ...prev,
      [name]: numValue
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, "PlatformSettings", "adminCharges"), {
        gstPercentage: Number(settings.gstPercentage),
        taxPercentage: Number(settings.taxPercentage),
        commissionPercentage: Number(settings.commissionPercentage),
        updatedAt: new Date()
      });
      
      setOriginalSettings(settings);
      toast.success("Settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (originalSettings) {
      setSettings(originalSettings);
      toast.info("Changes discarded");
    }
  };

  const hasChanges = originalSettings && (
    settings.gstPercentage !== originalSettings.gstPercentage ||
    settings.taxPercentage !== originalSettings.taxPercentage ||
    settings.commissionPercentage !== originalSettings.commissionPercentage
  );

  const totalCharges = settings.gstPercentage + settings.taxPercentage + settings.commissionPercentage;

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-50">
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-secondary">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4">
      <style>{`
        .settings-card {
          background: white;
          border-radius: 16px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
          border: 1px solid #e9ecef;
        }
        .settings-header {
          background: linear-gradient(135deg, #038A5E 0%, #026B48 100%);
          color: white;
          border-radius: 16px 16px 0 0;
          padding: 24px;
        }
        .setting-item {
          background: #f8f9fa;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 16px;
          transition: all 0.3s ease;
        }
        .setting-item:hover {
          background: #f1f3f5;
        }
        .setting-input {
          border: 2px solid #e9ecef;
          border-radius: 8px;
          padding: 12px 16px;
          font-size: 18px;
          font-weight: 600;
          width: 120px;
          text-align: center;
          transition: all 0.3s ease;
        }
        .setting-input:focus {
          outline: none;
          border-color: #038A5E;
          box-shadow: 0 0 0 3px rgba(3, 138, 94, 0.1);
        }
        .percentage-badge {
          background: #038A5E;
          color: white;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 600;
        }
        .save-btn {
          background: linear-gradient(135deg, #038A5E 0%, #026B48 100%);
          border: none;
          padding: 12px 32px;
          border-radius: 8px;
          font-weight: 600;
          transition: all 0.3s ease;
        }
        .save-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(3, 138, 94, 0.3);
        }
        .save-btn:disabled {
          opacity: 0.6;
          transform: none;
        }
        .reset-btn {
          background: #6c757d;
          border: none;
          padding: 12px 32px;
          border-radius: 8px;
          font-weight: 600;
          transition: all 0.3s ease;
        }
        .reset-btn:hover {
          background: #5a6268;
        }
        .total-badge {
          background: linear-gradient(135deg, #ffc107 0%, #ff9800 100%);
          color: #333;
          padding: 12px 24px;
          border-radius: 12px;
          font-size: 18px;
          font-weight: 700;
        }
        .info-card {
          background: #e3f2fd;
          border-left: 4px solid #2196f3;
          border-radius: 8px;
          padding: 16px;
        }
      `}</style>

      <div className="row justify-content-center">
        <div className="col-12 col-lg-8">
          {/* Header */}
          <div className="settings-card mb-4">
            <div className="settings-header">
              <div className="d-flex align-items-center gap-3">
                <Settings size={32} />
                <div>
                  <h2 className="mb-1">Platform Charges Settings</h2>
                  <p className="mb-0 opacity-75">Configure GST, Tax, and Commission percentages</p>
                </div>
              </div>
            </div>

            <div className="p-4">
              {/* Info Card */}
              <div className="info-card mb-4">
                <div className="d-flex align-items-start gap-2">
                  <AlertCircle size={20} className="text-primary mt-1" />
                  <div>
                    <strong className="d-block mb-1">Important</strong>
                    <small className="text-muted">
                      These charges will be applied to all bookings on the platform. 
                      Changes will affect new bookings immediately.
                    </small>
                  </div>
                </div>
              </div>

              {/* GST Setting */}
              <div className="setting-item">
                <div className="row align-items-center">
                  <div className="col-md-6">
                    <div className="d-flex align-items-center gap-3">
                      <div className="percentage-badge">
                        <Percent size={20} />
                      </div>
                      <div>
                        <h5 className="mb-1">GST (Goods & Services Tax)</h5>
                        <small className="text-muted">
                          Applied on subtotal after discount
                        </small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6 text-md-end mt-3 mt-md-0">
                    <div className="d-flex align-items-center justify-content-md-end gap-2">
                      <input
                        type="number"
                        name="gstPercentage"
                        value={settings.gstPercentage}
                        onChange={handleInputChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className="setting-input"
                      />
                      <span className="fs-4 fw-bold text-secondary">%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tax Setting */}
              <div className="setting-item">
                <div className="row align-items-center">
                  <div className="col-md-6">
                    <div className="d-flex align-items-center gap-3">
                      <div className="percentage-badge">
                        <Percent size={20} />
                      </div>
                      <div>
                        <h5 className="mb-1">Additional Tax</h5>
                        <small className="text-muted">
                          Applied on subtotal after discount
                        </small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6 text-md-end mt-3 mt-md-0">
                    <div className="d-flex align-items-center justify-content-md-end gap-2">
                      <input
                        type="number"
                        name="taxPercentage"
                        value={settings.taxPercentage}
                        onChange={handleInputChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className="setting-input"
                      />
                      <span className="fs-4 fw-bold text-secondary">%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Commission Setting */}
              <div className="setting-item">
                <div className="row align-items-center">
                  <div className="col-md-6">
                    <div className="d-flex align-items-center gap-3">
                      <div className="percentage-badge">
                        <Percent size={20} />
                      </div>
                      <div>
                        <h5 className="mb-1">Platform Commission</h5>
                        <small className="text-muted">
                          Service fee collected by the platform
                        </small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6 text-md-end mt-3 mt-md-0">
                    <div className="d-flex align-items-center justify-content-md-end gap-2">
                      <input
                        type="number"
                        name="commissionPercentage"
                        value={settings.commissionPercentage}
                        onChange={handleInputChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className="setting-input"
                      />
                      <span className="fs-4 fw-bold text-secondary">%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Total Summary */}
              <div className="text-center my-4">
                <div className="total-badge d-inline-flex align-items-center gap-2">
                  <span>Total Charges:</span>
                  <span>{totalCharges.toFixed(1)}%</span>
                </div>
                <p className="text-muted small mt-2">
                  Example: For ₹1000 booking, additional charges = ₹{totalCharges.toFixed(0)}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="d-flex justify-content-end gap-3 mt-4 pt-4 border-top">
                <button
                  className="btn btn-outline-secondary d-flex align-items-center gap-2"
                  onClick={fetchSettings}
                >
                  <RefreshCw size={18} />
                  Refresh
                </button>
                
                {hasChanges && (
                  <button
                    className="reset-btn text-white d-flex align-items-center gap-2"
                    onClick={handleReset}
                  >
                    Discard Changes
                  </button>
                )}
                
                <button
                  className="save-btn text-white d-flex align-items-center gap-2"
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                >
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status"></span>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Price Calculation Example */}
          <div className="settings-card p-4">
            <h5 className="mb-3">Price Calculation Example</h5>
            <div className="table-responsive">
              <table className="table table-bordered">
                <tbody>
                  <tr>
                    <td className="text-muted">Room Total</td>
                    <td className="text-end">₹1,000.00</td>
                  </tr>
                  <tr>
                    <td className="text-muted">Discount (if any)</td>
                    <td className="text-end text-success">- ₹0.00</td>
                  </tr>
                  <tr>
                    <td className="fw-semibold">Subtotal</td>
                    <td className="text-end fw-semibold">₹1,000.00</td>
                  </tr>
                  <tr>
                    <td className="text-muted">GST ({settings.gstPercentage}%)</td>
                    <td className="text-end">₹{(1000 * settings.gstPercentage / 100).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="text-muted">Tax ({settings.taxPercentage}%)</td>
                    <td className="text-end">₹{(1000 * settings.taxPercentage / 100).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="text-muted">Platform Fee ({settings.commissionPercentage}%)</td>
                    <td className="text-end">₹{(1000 * settings.commissionPercentage / 100).toFixed(2)}</td>
                  </tr>
                  <tr className="table-success">
                    <td className="fw-bold">Grand Total</td>
                    <td className="text-end fw-bold">₹{(1000 * (1 + totalCharges / 100)).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlatformSettings;