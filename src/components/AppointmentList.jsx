import React, { useState, useEffect } from "react";
import { updateAppointment, getSignedFileUrl } from "../api.js";
import dayjs from "dayjs";

// Helper to return ordinal suffix and string e.g. 1st, 2nd, 3rd, 11th
function getOrdinal(n) {
  const s = ['th','st','nd','rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// Format appointment date as: Weekday Dth Month hh:mm AM/PM
function formatAppointmentDate(date) {
  if (!date) return '';
  const d = dayjs(date);
  if (!d.isValid()) return '';
  const dayNum = d.date();
  return `${d.format('dddd')} ${getOrdinal(dayNum)} ${d.format('MMMM hh:mm A')}`;
}

// Format payment timestamp as: 19th Sept, 10:46:23 AM
function formatPaymentTimestamp(date) {
  if (!date) return '';
  const d = dayjs(date);
  if (!d.isValid()) return '';
  const dayNum = d.date();
  // Use a short-month mapping where September is "Sept" to match local convention
  const monthsShort = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'];
  const month = monthsShort[d.month()];
  return `${getOrdinal(dayNum)} ${month}, ${d.format('hh:mm:ss A')}`;
}

export default function AppointmentList({ appointments = [], onEdit }) {
  const [expandedId, setExpandedId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [signedModalUrl, setSignedModalUrl] = useState(null);
  const [signedLoadingMap, setSignedLoadingMap] = useState({});
  const [markingMap, setMarkingMap] = useState({});
  const [completedMap, setCompletedMap] = useState(() => {
    const m = {};
    (appointments || []).forEach(a => { if (a && a._id) m[a._id] = !!a.completed; });
    return m;
  });

  useEffect(() => {
    // sync completed state when appointments prop changes
    const m = {};
    (appointments || []).forEach(a => { if (a && a._id) m[a._id] = !!a.completed; });
    setCompletedMap(m);
  }, [appointments]);

  const toggleCompletion = async (id) => {
    if (!id) return;
    setMarkingMap(prev => ({ ...prev, [id]: true }));
    const current = !!completedMap[id];
    try {
      await updateAppointment(id, { completed: !current });
      setCompletedMap(prev => ({ ...prev, [id]: !current }));
    } catch (err) {
      console.error('Failed to update appointment completion', err);
    } finally {
      setMarkingMap(prev => ({ ...prev, [id]: false }));
    }
  };
  if (!appointments.length) {
    return <div className="text-gray-600">No appointments found.</div>;
  }

  return (
    <div className="space-y-3">
      {appointments.map(a => {
        // compute age in years and months from dob
        const dob = a.patient?.dob ? dayjs(a.patient.dob) : null;
        let ageLabel = '-';
        if (dob && dob.isValid()) {
          const years = dayjs().diff(dob, 'year');
          const months = dayjs().diff(dob.add(years, 'year'), 'month');
          ageLabel = `${years}y${months ? ' ' + months + 'm' : ''}`;
        }

        // compute gender initial (M/F) and age in years for compact label like "Arpan Mandal (M22)"
        const genderInitial = a.patient?.gender ? String(a.patient.gender)[0].toUpperCase() : (a.patient?.sex ? String(a.patient.sex)[0].toUpperCase() : '');
        const ageYears = (dob && dob.isValid()) ? dayjs().diff(dob, 'year') : null;
        const nameWithAge = `${a.patient?.name || 'Unknown patient'}${(ageYears !== null && ageYears !== undefined) ? ` (${genderInitial || ''}${ageYears})` : ''}`;
  // build a compact address string from available patient fields
  const addressParts = [a.patient?.address, a.patient?.addressLine, a.patient?.address1, a.patient?.city, a.patient?.state, a.patient?.pin].filter(Boolean);
  const patientAddress = addressParts.length ? addressParts.join(', ') : '';
  const phoneAndAddress = a.patient?.phone ? `${a.patient.phone}${patientAddress ? ' • ' + patientAddress : ''}` : (patientAddress || '-');

        // appointment datetime display
        const apptDt = formatAppointmentDate(a.appointmentDate);

        // billing amounts
  const finalAmt = (a.billing && Number(a.billing.finalAmt) > 0) ? a.billing.finalAmt : (a.radiologyFinalAmt || 0) + (a.pathologyFinalAmt || 0);
        const paid = (a.billing && Array.isArray(a.billing.payments)) ? a.billing.payments.reduce((s,p) => s + Number(p.amount || 0), 0) : 0;
        const due = Math.max(0, finalAmt - paid);

        const cardBg = due > 0 ? 'bg-red-50' : 'bg-white';
        const isOpen = expandedId === a._id;
        const prescription = (a.files || []).find(f => f.type === 'prescription');
        const photo = (a.files || []).find(f => f.type === 'photo');

        return (
          <div key={a._id} className={`${cardBg} p-4 rounded shadow-sm`}> 
            <div className="flex items-start">
              {/* Left: small patient photo */}
              <div className="flex-shrink-0 mr-4" style={{height: '64px'}}>
                {photo ? (
                  <img 
                    src={photo.url} 
                    alt={photo.originalName || 'photo'} 
                    className="h-full w-16 object-cover rounded cursor-pointer border" 
                    onClick={async (e) => { 
                      e.stopPropagation(); 
                      // If photo has publicId, request signed URL; otherwise use stored URL
                      if (photo.publicId) {
                        try {
                          setSignedLoadingMap(prev => ({ ...prev, [`photo_${a._id}`]: true }));
                          const data = await getSignedFileUrl(photo.publicId, 'jpg');
                          if (data && data.url) {
                            setPreviewImage(data.url);
                          } else {
                            setPreviewImage(photo.url);
                          }
                        } catch (err) {
                          console.error('Failed to get signed url for photo', err);
                          setPreviewImage(photo.url);
                        } finally {
                          setSignedLoadingMap(prev => ({ ...prev, [`photo_${a._id}`]: false }));
                        }
                      } else {
                        setPreviewImage(photo.url);
                      }
                    }} 
                  />
                ) : (
                  <div className="h-full w-16 bg-gray-100 flex items-center justify-center rounded text-gray-400">👤</div>
                )}
              </div>

              {/* Middle: primary info (click to expand) */}
              <div className="flex-1 cursor-pointer pr-8" onClick={() => setExpandedId(isOpen ? null : a._id)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-3">
                    <div className="text-lg font-semibold">{nameWithAge}</div>
                    <div className="text-sm text-gray-700">{phoneAndAddress}</div>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <div className="text-lg font-semibold text-black">
                      {a.appointmentDate ? dayjs(a.appointmentDate).format('DD MMM, hh:mm A') : (a.appointmentTime || '')}
                    </div>
                    <div className="text-lg font-semibold text-black">
                      Final Amount: Rs {finalAmt}
                    </div>
                    <div className={`text-lg font-semibold ${due > 0 ? 'text-red-600' : 'text-black'}`}>
                      Due Amount: Rs {due}
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-sm text-gray-700 flex items-center gap-4">
                  <div>
                    <span className="font-medium">Referrer:</span>&nbsp;{a.referrer === null ? 'No Referrer' : ((a.referrer?.name || '—') + (a.referrer?.phone ? ' • ' + a.referrer.phone : ''))}
                  </div>
                  <div>
                    {prescription ? (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          // If we have a persisted publicId, request a signed URL from the backend.
                          if (prescription.publicId) {
                            try {
                              setSignedLoadingMap(prev => ({ ...prev, [a._id]: true }));
                              const data = await getSignedFileUrl(prescription.publicId, 'pdf');
                              if (data && data.url) {
                                setSignedModalUrl(data.url);
                              } else {
                                // fallback to stored url
                                window.open(prescription.url, '_blank', 'noopener,noreferrer');
                              }
                            } catch (err) {
                              console.error('Failed to get signed url', err);
                              window.open(prescription.url, '_blank', 'noopener,noreferrer');
                            } finally {
                              setSignedLoadingMap(prev => ({ ...prev, [a._id]: false }));
                            }
                          } else {
                            // no publicId persisted — open existing URL
                            window.open(prescription.url, '_blank', 'noopener,noreferrer');
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-2 py-1 rounded text-sm ${signedLoadingMap[a._id] ? 'bg-gray-200 text-gray-700' : 'bg-blue-100 text-blue-800 hover:bg-blue-200'}`}
                        aria-label="Open prescription"
                      >
                        <span className="text-sm">{signedLoadingMap[a._id] ? 'Loading…' : 'Prescription'}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                          <path fillRule="evenodd" d="M12.293 2.293a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L14 5.414V15a1 1 0 11-2 0V5.414L9.707 7.121a1 1 0 01-1.414-1.414l4-4z" clipRule="evenodd" />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                  <div className="truncate" style={{maxWidth: '40ch'}}><span className="font-medium">Note:</span>&nbsp;{a.remark || '-'}</div>
                </div>
              </div>

              {/* Right: edit button */}
              <div className="flex-shrink-0 ml-4 self-center flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); onEdit(a); }} className="btn bg-blue-600 text-white">Edit</button>
                {/* Mark as completed toggle button */}
                <button
                  onClick={(e) => { e.stopPropagation(); toggleCompletion(a._id); }}
                  disabled={!!markingMap[a._id]}
                  className={`btn ${markingMap[a._id] ? 'bg-gray-400 text-white' : (completedMap[a._id] ? 'bg-green-600 text-white' : 'bg-yellow-600 text-white')}`}
                >
                  {markingMap[a._id] ? 'Marking...' : (completedMap[a._id] ? 'Completed' : 'Mark as Completed')}
                </button>
              </div>
            </div>

            {/* Expanded area */}
            {isOpen && (
              <div className="mt-4 border-t pt-4 text-sm text-gray-800">
                {/* First row: Radiology | Pathology — use flex + justify-around so columns space evenly */}
                <div className="flex justify-around mb-4 gap-6">
                  {/* Radiology Tests */}
                       <div className="min-w-0 px-3">
                    <div className="font-medium mb-1 text-center">Radiology Tests</div>
                    {(a.radiologyTests || []).length ? (
                      <div className="space-y-1 max-h-48 overflow-auto">
                              {(a.radiologyTests || []).map((t, i) => (
                                <div key={i} className="flex items-center justify-around border-t py-1 px-3 text-sm">
                            <div className="w-60 pr-2 truncate">{t.name || t}</div>
                            <div className="w-20 text-center">{t.price ? `Rs ${t.price}` : ''}</div>
                            <div className="w-40 text-center">{t.lab || ''}</div>
                            <div className="w-40 text-center">{t.labPhone || ''}</div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="text-gray-600">—</div>}
                  </div>

                  {/* Pathology Tests (barcode shown above list) */}
                       <div className="min-w-0 px-3">
                    {/* Pathology header and barcode on the same line, same formatting */}
                    <div className="font-medium mb-1 text-center">
                      Pathology Tests{a.pathologyBarcode ? <span className="ml-2">Barcode: {a.pathologyBarcode}</span> : null}
                    </div>
                    {(a.pathologyTests || []).length ? (
                      <div className="space-y-1 max-h-48 overflow-auto">
                              {(a.pathologyTests || []).map((p, i) => (
                                <div key={i} className="flex items-center justify-around border-t py-1 px-3 text-sm">
                            <div className="w-60 pr-2 truncate">{p.name || p}</div>
                            <div className="w-20 text-center">{p.price ? `Rs ${p.price}` : ''}</div>
                            <div className="w-40 text-center">{p.vial || p.vialRequirement || ''}</div>
                            <div className="w-40 text-center">{p.lab || ''}</div>
                            <div className="w-40 text-center">{p.labPhone || ''}</div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="text-gray-600">—</div>}
                  </div>
                </div>

                {/* Second row: OPD | Billing | Payments — flex justify-around, no fixed ratios */}
                <div className="flex justify-around mb-4 gap-6">
                  {/* OPD Doctors */}
                  <div className="min-w-0 px-3">
                    <div className="font-medium mb-1 text-center">OPD Doctors</div>
                    {(a.opdDoctors || []).length ? (
                      <div className="space-y-1">
                        {(a.opdDoctors || []).map((d, idx) => {
                          const name = d.doctorName || d.name || d;
                          const amt = d.visitAmt || d.visitamt || '';
                          return (
                            <div key={idx} className="flex items-center border-t py-1 px-3 text-sm justify-between">
                              <div className="truncate mr-4">{name}</div>
                              <div className="text-center">{amt ? `Rs ${amt}` : ''}</div>
                            </div>
                          );
                        })}
                      </div>
                    ) : <div className="text-gray-600">—</div>}
                  </div>

                  {/* Billing summary */}
                  <div className="min-w-0 px-3">
                    <div className="font-medium mb-1 text-center">Billing</div>
                    <div className="space-y-1 text-sm">
                      {[
                        ['Final', `Rs ${finalAmt}`],
                        ['Visiting', `Rs ${ (a.billing && typeof a.billing.visitingFinalAmt !== 'undefined') ? a.billing.visitingFinalAmt : (a.visitingFinalAmt || 0) }`],
                        ['Radiology', `Rs ${ (a.billing && typeof a.billing.radiologyFinalAmt !== 'undefined') ? a.billing.radiologyFinalAmt : (a.radiologyFinalAmt || 0) }`],
                        ['Pathology', `Rs ${ (a.billing && typeof a.billing.pathologyFinalAmt !== 'undefined') ? a.billing.pathologyFinalAmt : (a.pathologyFinalAmt || 0) }`]
                      ].map(([label, amount], i) => (
                        <div key={i} className="flex items-center border-t py-1 px-3 justify-between">
                          <div className="pr-4 truncate">{label}</div>
                          <div className="text-center">{amount}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payments */}
                  <div className="min-w-0 px-3">
                    <div className="font-medium mb-1 text-center">Payments</div>
                    {(a.billing && Array.isArray(a.billing.payments) && a.billing.payments.length) ? (
                      <div className="space-y-1 text-sm">
                        {(a.billing.payments || []).map((p, i) => (
                          <div key={i} className="flex items-center border-t py-1 px-3 gap-4">
                            <div className="text-center">Rs {p.amount}</div>
                            <div className="text-center">{String(p.method || p.mode || '').toUpperCase()}</div>
                            <div className="text-center">{p.date ? formatPaymentTimestamp(p.date) : ''}</div>
                            <div className="truncate ml-2">{p.txnId || ''}</div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="text-gray-600">—</div>}
                  </div>
                </div>
              </div>
            )}

            {/* Image preview modal */}
            {previewImage && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-6" onClick={() => setPreviewImage(null)}>
                <div className="absolute inset-0 bg-black opacity-50"></div>
                <div className="relative z-10">
                  <img src={previewImage} alt="preview" className="max-h-[80vh] max-w-[90vw] rounded" />
                </div>
              </div>
            )}

            {/* Signed-prescription modal (iframe) */}
            {signedModalUrl && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-6" onClick={() => setSignedModalUrl(null)}>
                <div className="absolute inset-0 bg-black opacity-50"></div>
                <div className="relative z-10 bg-white rounded shadow-lg w-[90vw] max-h-[90vh] overflow-auto">
                  <div style={{ height: '80vh' }}>
                    <iframe title="prescription" src={signedModalUrl} className="w-full h-full" />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}