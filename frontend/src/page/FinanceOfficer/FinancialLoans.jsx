import React, { useState, useEffect } from "react";
import axios from "axios";
import ClearanceNavigation from "./ClearanceNavigation.jsx";

export default function FinancialLoans() {
  const [loans, setLoans] = useState([]);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/finance/loans", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) setLoans(res.data.loans);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6 bg-slate-100 min-h-screen">
      <h1 className="text-2xl font-bold text-slate-800 mb-6"> Financial Clearance – Loans</h1>
      <ClearanceNavigation />

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="p-3">No</th>
              <th className="p-3">Employee Name</th>
              <th className="p-3">Loan Type</th>
              <th className="p-3">Loan Amount</th>
              <th className="p-3">Paid Amount</th>
              <th className="p-3">Balance</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((l, index) => (
              <tr key={l._id || index} className="border-b hover:bg-slate-50">
                <td className="p-3">{index + 1}</td>
                <td className="p-3 font-semibold text-slate-700">{l.employee?.name || "Staff Member"}</td>
                <td className="p-3 text-slate-600">{l.loanType}</td>
                <td className="p-3">{l.loanAmount?.toLocaleString()} ETB</td>
                <td className="p-3 text-emerald-600">{l.paidAmount?.toLocaleString()} ETB</td>
                <td className="p-3 font-bold text-rose-600">{l.balance?.toLocaleString()} ETB</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">{l.loanStatus}</span>
                </td>
                <td className="p-3 text-center">
                  <button className="px-3 py-1 bg-teal-600 text-white rounded text-xs hover:bg-teal-700">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}