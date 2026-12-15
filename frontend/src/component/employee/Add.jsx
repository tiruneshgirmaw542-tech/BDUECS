import React, { useEffect, useState } from "react";
import { fetchDepartments } from "../../utils/EmployeeHelper";
import API from "../../utils/api.jsx";
import { useNavigate } from "react-router-dom";
import { validateEmployeeFields } from "../../utils/employeeValidation";
const today = new Date();
const minimumAgeDate = `${today.getFullYear() - 18}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const maximumHireDate = "2026-12-31";
const maximumImageSize = 10 * 1024 * 1024;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
const citiesByRegion = {
  Afar: [
    "Semera", "Asaita", "Dubti", "Awash", "Logiya", "Mile", "Chifra", "Gewane",
    "Abala", "Berahile", "Dalifage", "Teru", "Ewa", "Yalo", "Afdera",
  ],
  Amhara: [
    "Bahir Dar", "Gondar", "Dessie", "Kombolcha", "Debre Markos", "Debre Birhan",
    "Debre Tabor", "Woldia", "Kemise", "Sekota", "Injibara", "Finote Selam",
    "Mota", "Dangila", "Bure", "Kobo", "Debark", "Lalibela", "Merawi", "Werota",
    "BatI", "Mersa",
  ],
  "Benishangul-Gumuz": [
    "Asosa", "Gilgel Beles", "Pawe", "Bambasi", "Kurmuk", "Menge", "Tongo", "Sherkole",
  ],
  "Central Ethiopia": [
    "Hosaena", "Worabe", "Butajira", "Wolkite", "Durame", "Halaba", "Tora", "Kibet",
    "Agena", "Gunchire",
  ],
  Gambella: ["Gambella", "Itang", "Abobo", "Pinyudo", "Lare", "Jor", "Meti"],
  Harari: ["Harar"],
  Oromia: [
    "Adama", "Jimma", "Bishoftu", "Shashamane", "Nekemte", "Ambo", "Asella",
    "Burayu", "Sebeta", "Woliso", "Ziway", "Mojo", "Bale Robe", "Goba", "Metu",
    "Dilla", "Chiro", "Negele Borana", "Dodola", "Arsi Negele", "Agaro", "Gimbi",
    "Bule Hora",
  ],
  Sidama: ["Hawassa", "Yirgalem", "Aleta Wendo", "Wenago", "Dale", "Hagere Selam"],
  Somali: [
    "Jigjiga", "Gode", "Kebri Dehar", "Degehabur", "Warder", "Fik", "Dollo Ado",
    "Shilabo", "Kelafo", "Mustahil", "Aware",
  ],
  "South Ethiopia": [
    "Wolaita Sodo", "Arba Minch", "Jinka", "Dilla", "Sawla", "Bule Hora", "Konso",
    "Chencha", "Boditi", "Basketo", "Gidole", "Karat",
  ],
  "South West Ethiopia": [
    "Bonga", "Mizan Aman", "Tepi", "Masha", "Gore", "Kaffa", "Sheka",
  ],
  Tigray: [
    "Mekelle", "Adigrat", "Axum", "Shire", "Adwa", "Wukro", "Humera", "Alamata",
    "Maychew", "Korem", "Abi Adi", "Sheraro",
  ],
};
const bahirDarSubCities = [
  "Atse Tewodros",
  "Gish Abaye",
  "Belay Zelke",
  "Dagmawi Menelik",
  "Tana",
  "Fasilo",
];
const normalizeDateValue = (value) => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split('/');
    return `${year}-${month}-${day}`;
  }
  return value;
};

const Add = () => {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]); // ለ Supervisor መምረጫ
  const [deptLoading, setDeptLoading] = useState(false);
  const [deptError, setDeptError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [manualSubCity, setManualSubCity] = useState(false);
  
  const [activeTab, setActiveTab] = useState(0);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    country: "Ethiopia",
    region: "",
    city: "",
    subCity: "",
    woreda: "",
    kebele: "",
    houseNumber: "",
    streetAddress: "",
    employeeId: "",
    dob: "",
    gender: "",
    maritalStatus: "",
    designation: "",
    department: "",
    campus: "",         // አዲስ የተጨመረ
    position: "",         // አዲስ የተጨመረ
    employmentType: "",    // አዲስ የተጨመረ
    employmentStatus: "Active", // አዲስ የተጨመረ (Default Active)
    hireDate: "",         // አዲስ የተጨመረ
    password: "",
    supervisor: "",
    image: null,
  });

  const navigate = useNavigate();

  useEffect(() => {
    const getInitialData = async () => {
      setDeptLoading(true);
      setDeptError("");
      try {
        const token = localStorage.getItem("token");
        
        // የዲፓርትመንት መረጃ ማምጣት
        const departmentsData = await fetchDepartments();
        setDepartments(departmentsData || []);

        // የሰራተኞች መረጃ ለ Supervisor ማምጣት
        const empResponse = await API.get('/employee', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (empResponse.data.success) {
          setEmployees(empResponse.data.employees || []);
        }

        if (!departmentsData || departmentsData.length === 0) {
          setDeptError("No departments available. Please add departments first.");
        }
      } catch (err) {
        console.error("Error loading initial data:", err);
        setDeptError("Failed to load initial data. Please ensure you are logged in.");
      } finally {
        setDeptLoading(false);
      }
    };
    getInitialData();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "image") {
      const selectedImage = files?.[0];
      if (!selectedImage) return;
      if (!allowedImageTypes.includes(selectedImage.type)) {
        setError("Photo must be JPG, PNG, or WEBP format.");
        e.target.value = "";
        return;
      }
      if (selectedImage.size > maximumImageSize) {
        setError("Photo size must not exceed 10 MB.");
        e.target.value = "";
        return;
      }
      setError("");
      setFormData((prevData) => ({ ...prevData, [name]: selectedImage }));
    } else {
      const normalizedValue = ["dob", "hireDate"].includes(name) ? normalizeDateValue(value) : value;
      setFormData((prevData) => ({ ...prevData, [name]: normalizedValue }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const validationError = validateEmployeeFields(formData);
    if (validationError) {
      setError(validationError);
      return;
    }
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Authentication token is missing. Please log in again.");
      }

      const payload = new FormData();
      Object.keys(formData).forEach((key) => {
        if (formData[key] !== null && formData[key] !== "") {
          payload.append(key, formData[key]);
        }
      });

      const response = await API.post('/employee/add', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.data.success) {
        navigate("/hr-dashboard/employees");
      } else {
        setError(response.data.error || "Failed to add employee.");
      }
    } catch (err) {
      console.error("Add employee error:", err?.response || err);
      const backendMessage =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Failed to add employee.";
      setError(backendMessage);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    "👤 Full Information",
    "📍 Residential Address",
    "🏢 Employment Information",
    "🔒 Account & Security",
    "✔️ Review & Submit"
  ];

  const selectedDepartmentName = departments.find(
    (dep) => dep._id === formData.department
  )?.dep_name;

  const selectedSupervisorName = employees.find(
    (emp) => emp._id === formData.supervisor
  )?.userId?.name || "Not assigned";

  return (
    <div className="p-6 bg-slate-100 min-h-screen">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Add Employee</h1>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3 flex gap-4 text-sm font-medium text-slate-600 overflow-x-auto shadow-sm">
          {tabs.map((tabName, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setActiveTab(index)}
              className={`whitespace-nowrap pb-1 transition-colors cursor-pointer ${
                activeTab === index
                  ? "text-teal-600 border-b-2 border-teal-600 font-semibold"
                  : "hover:text-teal-600 text-slate-500"
              }`}
            >
              {tabName}
            </button>
          ))}
        </div>

        {deptError && (
          <div className="rounded-lg bg-red-100 px-4 py-3 text-red-700 text-sm">
            {deptError}
          </div>
        )}
        {error && (
          <div className="rounded-lg bg-red-100 px-4 py-3 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 space-y-6">
          
          {activeTab === 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-800 border-b pb-2">Full Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    pattern="[A-Za-z]+([ '-][A-Za-z]+)*"
                    placeholder="Insert Full Name"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    max={maximumHireDate}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    pattern="[^\s@]+@[^\s@]+\.[^\s@]{2,}"
                    placeholder="name@gmail.com or name@bdu.edu.et"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Employee ID *</label>
                  <input
                    type="text"
                    name="employeeId"
                    value={formData.employeeId}
                    onChange={handleChange}
                    pattern="[A-Za-z0-9]+"
                    placeholder="Employee ID"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    pattern="(?:09[0-9]{8}|\+2519[0-9]{8})"
                    placeholder="+251 58 123 4567"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    max={minimumAgeDate}
                    placeholder="DD/MM/YYYY"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Gender *</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Marital Status *</label>
                  <select
                    name="maritalStatus"
                    value={formData.maritalStatus}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="">Select Status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                  </select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Upload Photo</label>
                  <div className="flex items-center gap-4">
                    {formData.image && (
                      <img
                        src={URL.createObjectURL(formData.image)}
                        alt="Preview"
                        className="w-14 h-14 rounded-full object-cover border border-slate-300 shadow-sm"
                      />
                    )}
                    <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold rounded-lg border border-teal-200 transition shadow-sm">
                      Choose Photo
                      <input
                        type="file"
                        name="image"
                        onChange={handleChange}
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-slate-500">
                      {formData.image ? formData.image.name : "No photo chosen"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Accepted: JPG, PNG, WEBP. Maximum size: 10 MB.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Residential Address (Optional)</h2>
                <p className="mt-1 border-b border-slate-200 pb-3 text-sm text-slate-500">Residential address information is optional. Leave these fields blank if unavailable.</p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Country</label>
                  <select name="country" value={formData.country} onChange={(event) => {
                    setFormData((current) => ({
                      ...current,
                      country: event.target.value,
                      region: "",
                      city: "",
                      subCity: "",
                      woreda: "",
                      kebele: "",
                    }));
                  }} autoComplete="country-name" className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="">Select Country</option>
                    <option value="Ethiopia">Ethiopia</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Region / State</label>
                  <select name="region" value={formData.region} onChange={(event) => {
                    setFormData((current) => ({
                      ...current,
                      region: event.target.value,
                      city: "",
                      subCity: "",
                      woreda: "",
                      kebele: "",
                    }));
                    setManualSubCity(false);
                  }} autoComplete="address-level1" disabled={!formData.country} className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:cursor-not-allowed disabled:bg-slate-100">
                    <option value="">Select Region</option>
                    {formData.country === "Ethiopia" && Object.keys(citiesByRegion).map((region) => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">City / Town</label>
                  <select name="city" value={formData.city} onChange={(event) => {
                    setFormData((current) => ({
                      ...current,
                      city: event.target.value,
                      subCity: "",
                      woreda: "",
                      kebele: "",
                    }));
                    setManualSubCity(event.target.value !== "Bahir Dar");
                  }} autoComplete="address-level2" disabled={!formData.region} className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:cursor-not-allowed disabled:bg-slate-100">
                    <option value="">Select City</option>
                    {(citiesByRegion[formData.region] || []).map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Sub-city</label>
                  {formData.city === "Bahir Dar" && !manualSubCity ? (
                    <select name="subCity" value={formData.subCity} onChange={(event) => {
                      const isManual = event.target.value === "manual";
                      setManualSubCity(isManual);
                      setFormData((current) => ({
                        ...current,
                        subCity: isManual ? "" : event.target.value,
                        woreda: "",
                        kebele: "",
                      }));
                    }} className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                      <option value="">Select Sub-city</option>
                      {bahirDarSubCities.map((subCity) => <option key={subCity} value={subCity}>{subCity === "Gish Abaye" ? "Gish Abaye (Gish Abay)" : subCity === "Belay Zelke" ? "Belay Zelke (Belay Zeleke)" : subCity}</option>)}
                      <option value="manual">Other (enter manually)</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      name="subCity"
                      value={formData.subCity}
                      onChange={(event) => {
                        handleChange(event);
                      }}
                      disabled={!formData.city}
                      placeholder={formData.city ? "Enter sub-city" : "Select a city first"}
                      className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                    />
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Woreda</label>
                  <input type="text" name="woreda" value={formData.woreda} onChange={handleChange} disabled={!formData.city} placeholder={formData.city ? "Enter Woreda" : "Select a city first"} className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:cursor-not-allowed disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Kebele</label>
                  <input type="text" name="kebele" value={formData.kebele} onChange={handleChange} disabled={!formData.city} placeholder={formData.city ? "Enter Kebele" : "Select a city first"} className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:cursor-not-allowed disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">House Number</label>
                  <input type="text" name="houseNumber" value={formData.houseNumber} onChange={handleChange} autoComplete="address-line2" placeholder="House number" className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Street Address / Nearby Landmark</label>
                  <textarea name="streetAddress" value={formData.streetAddress} onChange={handleChange} autoComplete="address-line1" rows={2} placeholder="Street, building, or nearby landmark" className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              </div>
            </div>
          )}

          {/* Employment Information Tab with 9 Campuses */}
          {activeTab === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-800 border-b pb-2">Employment Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Department */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Department *</label>
                  <select
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="">Select Department</option>
                    {deptLoading && <option value="" disabled>Loading departments...</option>}
                    {departments.map((dep) => (
                      <option key={dep._id} value={dep._id}>
                        {dep.dep_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Campus - 9 BDU Campuses */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Campus *</label>
                  <select
                    name="campus"
                    value={formData.campus}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="">Select Campus</option>
                    <option value="Main Campus (Peda)">Main Campus (Peda)</option>
                    <option value="Polytechnic Campus (BiT)">Polytechnic Campus (BiT)</option>
                    <option value="Business and Economics Campus">Business and Economics Campus</option>
                    <option value="Agriculture and Environmental Sciences Campus">Agriculture and Environmental Sciences Campus</option>
                    <option value="Medicine and Health Sciences Campus">Medicine and Health Sciences Campus</option>
                    <option value="Zenzelma Campus">Zenzelma Campus</option>
                    <option value="Textile Campus (EiTEX)">Textile Campus (EiTEX)</option>
                    <option value="Maritime Academy Campus">Maritime Academy Campus</option>
                    <option value="Wisdom Tower Campus">Wisdom Tower Campus</option>
                  </select>
                </div>

                {/* Position */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Position *</label>
                  <select
                    name="position"
                    value={formData.position}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="">Select Position</option>
                    <option value="Lecturer">Lecturer</option>
                    <option value="Assistant Lecturer">Assistant Lecturer</option>
                    <option value="Professor">Professor</option>
                    <option value="Accountant">Accountant</option>
                    <option value="IT Officer">IT Officer</option>
                    <option value="HR Officer">HR Officer</option>
                    <option value="Secretary">Secretary</option>
                    <option value="Manager">Manager</option>
                  </select>
                </div>

                {/* Employment Status */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Employment Status *</label>
                  <select
                    name="employmentStatus"
                    value={formData.employmentStatus}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>

                {/* Employment Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Employment Type *</label>
                  <select
                    name="employmentType"
                    value={formData.employmentType}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  >
                    <option value="">Select Employment Type</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                {/* Hire Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Hire Date *</label>
                  <input
                    type="date"
                    name="hireDate"
                    value={formData.hireDate}
                    onChange={handleChange}
                    max={maximumHireDate}
                    placeholder="DD/MM/YYYY"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  />
                </div>

                {/* Supervisor */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Supervisor</label>
                  <select
                    name="supervisor"
                    value={formData.supervisor}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="">Select Supervisor (Optional)</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.userId?.name || emp.employeeId}
                      </option>
                    ))}
                  </select>
                </div>

              </div>
            </div>
          )}

          {activeTab === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-800 border-b pb-2">Account & Security</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Password *</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 8 chars"
                    pattern="(?=.*[A-Za-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}"
                    title="Password must be at least 8 characters and include a letter, a number, and a special character."
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-800 border-b pb-2">Review & Submit</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-6 rounded-lg border border-slate-200 text-sm text-slate-700">
                <p><strong>Name:</strong> <span className="text-slate-900">{formData.name || "N/A"}</span></p>
                <p><strong>Email:</strong> <span className="text-slate-900">{formData.email || "N/A"}</span></p>
                <p><strong>Employee ID:</strong> <span className="text-slate-900">{formData.employeeId || "N/A"}</span></p>
                <p><strong>Phone:</strong> <span className="text-slate-900">{formData.phone || "N/A"}</span></p>
                <p className="md:col-span-2"><strong>Residential Address:</strong> <span className="text-slate-900">{[
                  formData.streetAddress,
                  formData.houseNumber && `House ${formData.houseNumber}`,
                  formData.kebele && `Kebele ${formData.kebele}`,
                  formData.woreda && `Woreda ${formData.woreda}`,
                  formData.subCity,
                  formData.city,
                  formData.region,
                  formData.country,
                ].filter(Boolean).join(", ") || "N/A"}</span></p>
                <p><strong>Date of Birth:</strong> <span className="text-slate-900">{formData.dob || "N/A"}</span></p>
                <p><strong>Gender:</strong> <span className="text-slate-900">{formData.gender || "N/A"}</span></p>
                <p><strong>Marital Status:</strong> <span className="text-slate-900">{formData.maritalStatus || "N/A"}</span></p>
                <p><strong>Department:</strong> <span className="text-slate-900">{selectedDepartmentName || "N/A"}</span></p>
                <p><strong>Campus:</strong> <span className="text-slate-900">{formData.campus || "N/A"}</span></p>
                <p><strong>Position:</strong> <span className="text-slate-900">{formData.position || "N/A"}</span></p>
                <p><strong>Employment Type:</strong> <span className="text-slate-900">{formData.employmentType || "N/A"}</span></p>
                <p><strong>Employment Status:</strong> <span className="text-slate-900">{formData.employmentStatus || "N/A"}</span></p>
                <p><strong>Hire Date:</strong> <span className="text-slate-900">{formData.hireDate || "N/A"}</span></p>
                <p><strong>Supervisor:</strong> <span className="text-slate-900">{selectedSupervisorName}</span></p>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-6 border-t border-slate-200">
            {activeTab > 0 ? (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab - 1)}
                className="px-5 py-2 border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Previous
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2 border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            )}

            {activeTab < tabs.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 3) {
                    const validationError = validateEmployeeFields(formData);
                    if (validationError) {
                      setError(validationError);
                      return;
                    }
                    setError('');
                  }
                  setActiveTab(activeTab + 1);
                }}
                className="px-6 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition cursor-pointer"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="px-6 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Saving..." : "Save Employee"}
              </button>
            )}
          </div>

        </form>
      </div>
    </div>
  );
};

export default Add;