import React, { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { BadgeCheck, QrCode } from "lucide-react";
import bduLogo from "../../assets/bdu-logo.png";
import { useAuth } from "../../context/authContext.jsx";

const API_URL = "";

const ApprovalTable = ({ approvals = [] }) => (
  <div className="mx-auto mb-6 max-w-xl overflow-hidden rounded border border-gray-200 text-left text-sm">
    <div className="grid grid-cols-4 bg-teal-700 px-3 py-2 font-semibold text-white">
      <span>Department</span><span>Status</span><span>Approved By</span><span>Date</span>
    </div>
    {approvals.map((approval) => (
      <div key={approval.department} className="grid grid-cols-4 border-t border-gray-200 px-3 py-2 text-gray-700">
        <span>{approval.department}</span><span className={approval.status === "Approved" ? "font-semibold text-emerald-600" : "text-amber-600"}>{approval.status}</span><span>{approval.approvedBy}</span><span>{approval.date ? new Date(approval.date).toLocaleDateString() : "-"}</span>
      </div>
    ))}
  </div>
);

const CertificateMarks = () => (
  <div className="mt-6 flex items-center justify-center gap-12 border-t border-gray-200 pt-5 font-sans">
    <div className="flex flex-col items-center text-center">
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-teal-700 p-2 text-teal-700">
        <img src={bduLogo} alt="Official university stamp" className="h-16 w-16 rounded-full object-contain" />
        <BadgeCheck size={25} className="absolute -right-3 -top-3 rounded-full bg-white" />
      </div>
      <span className="mt-2 text-xs font-bold uppercase tracking-wide text-teal-700">Official University Stamp / Seal</span>
    </div>
    <div className="flex flex-col items-center text-center text-gray-700">
      <div className="flex h-24 w-24 items-center justify-center rounded border-2 border-gray-600 bg-gray-50"><QrCode size={70} strokeWidth={1.5} /></div>
      <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide"><QrCode size={15} /> Scan Certificate</span>
    </div>
  </div>
);

const ViewCertificate = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [cert, setCert] = useState(null);
  const printRef = useRef();

  useEffect(() => {
    fetchCertificate();
  }, [id]);

  const fetchCertificate = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/api/certificate/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setCert(res.data.certificate);
      }
    } catch (error) {
      console.error("Error fetching certificate:", error);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!cert) return <div className="p-6 text-center text-gray-500">Loading Certificate...</div>;

  const signerName = user?.name || cert.generatedBy?.name || 'HR Officer';

  return (
    <div className="p-6 flex flex-col items-center">
      <button
        onClick={handlePrint}
        className="mb-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded shadow transition print:hidden"
      >
        Print Certificate
      </button>

      {/* Printable Certificate Template */}
      <div
        ref={printRef}
        className="w-[800px] p-12 bg-white border-8 border-teal-800 rounded-lg text-center shadow-2xl font-serif relative"
      >
        <div className="border-2 border-teal-600 p-8">
          <img src={bduLogo} alt="Bahir Dar University logo" className="mx-auto mb-3 h-20 w-20 object-contain" />
          <h1 className="text-4xl font-bold text-teal-900 tracking-wider mb-2">BAHIR DAR UNIVERSITY</h1>
          <h2 className="text-2xl font-bold text-teal-800 tracking-wide mb-2">EMPLOYEE CLEARANCE CERTIFICATE</h2>
          <p className="text-sm text-gray-500 uppercase tracking-widest mb-8">Official System Verification</p>

          <p className="text-lg text-gray-700 my-4">This is to certify that</p>
          <h2 className="text-3xl font-bold text-gray-900 underline my-2">
            {cert.employeeId?.userId?.name || "Employee Name"}
          </h2>
          <p className="text-gray-600 italic mb-6">
            Department: {cert.employeeId?.department?.dep_name || "N/A"}
          </p>

          <div className="mx-auto mb-6 grid max-w-xl grid-cols-2 gap-3 border-y border-gray-200 py-4 text-left text-sm text-gray-700">
            <p><strong>Employee ID:</strong> {cert.employeeId?.employeeId || "N/A"}</p>
            <p><strong>Position:</strong> {cert.employeeId?.designation || "N/A"}</p>
            <p><strong>Email:</strong> {cert.employeeId?.userId?.email || "N/A"}</p>
            <p><strong>Status:</strong> Issued</p>
          </div>

          <ApprovalTable approvals={cert.approvalSummary} />

          <p className="text-md text-gray-700 max-w-xl mx-auto leading-relaxed mb-8">
            {cert.reason || "has successfully completed all required clearance process requirements and has no outstanding liabilities or duties."}
          </p>

          <div className="flex justify-between items-end mt-12 text-sm text-gray-700">
            <div className="text-left">
              <p className="font-serif italic text-teal-700">{signerName}</p>
              <p className="font-semibold">Signature:</p>
              <p className="font-semibold">Certificate No:</p>
              <p className="font-mono text-teal-800">{cert.certificateNo}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold">Issued Date:</p>
              <p>{new Date(cert.issueDate).toLocaleDateString()}</p>
              <CertificateMarks />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewCertificate;