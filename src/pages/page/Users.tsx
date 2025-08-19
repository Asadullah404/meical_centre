import React, { useState } from "react";
import { db, auth } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";

const UserPage: React.FC = () => {
  const [role, setRole] = useState("admin");
  const [formData, setFormData] = useState<any>({
    name: "",
    email: "",
    password: "",
    phone: "",
    gender: "",
    status: "active",
    specialization: "",
  });

  const [patientData, setPatientData] = useState<any>({
    mrn: "",
    age: "",
    address: "",
    notes: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePatientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPatientData({ ...patientData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      let userDoc: any = { role, ...formData };
      let userId = "";

      if (role === "patient") {
        // Generate MRN
        const mrn = Math.floor(10000000 + Math.random() * 90000000).toString();
        userDoc = { ...userDoc, ...patientData, mrn, age: parseInt(patientData.age, 10) };
        setPatientData((prev: any) => ({ ...prev, mrn }));

        // Save only to Firestore
        userId = `patient_${Date.now()}`;
        await setDoc(doc(db, "users", userId), userDoc);
      } else {
        // Create Firebase Auth user
        const userCred = await createUserWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );

        userId = userCred.user.uid;

        // Remove password before saving
        const { password, ...safeData } = formData;

        userDoc = { role, ...safeData };

        if (role === "doctor") {
          userDoc.specialization = formData.specialization || "General";
        }

        // Save to Firestore
        await setDoc(doc(db, "users", userId), userDoc);
      }

      alert("✅ User created successfully!");

      // Reset forms
      setFormData({
        name: "",
        email: "",
        password: "",
        phone: "",
        gender: "",
        status: "active",
        specialization: "",
      });
      setPatientData({ mrn: "", age: "", address: "", notes: "" });

    } catch (error: any) {
      console.error("Error creating user: ", error.message);
      alert("❌ " + error.message);
    }
  };

  return (
    <div className="p-6 max-w-lg mx-auto shadow-lg rounded-2xl bg-white border border-gray-200">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Create User</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Role */}
        <div>
          <label className="block font-medium mb-1">Role</label>
          <select
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="admin">Admin</option>
            <option value="receptionist">Receptionist</option>
            <option value="doctor">Doctor</option>
            <option value="laboratory">Laboratory</option>
            <option value="pharmacist">Pharmacist</option>
            <option value="patient">Patient</option>
          </select>
        </div>

        {/* Common Fields */}
        <input
          type="text"
          name="name"
          placeholder="Full Name"
          value={formData.name}
          onChange={handleChange}
          className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
        />

        {role !== "patient" && (
          <>
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </>
        )}

        <input
          type="text"
          name="phone"
          placeholder="Phone Number"
          value={formData.phone}
          onChange={handleChange}
          className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
        />

        <select
          name="gender"
          value={formData.gender}
          onChange={handleChange}
          className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select Gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>

        {/* Doctor extra */}
        {role === "doctor" && (
          <input
            type="text"
            name="specialization"
            placeholder="Specialization"
            value={formData.specialization}
            onChange={handleChange}
            className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        )}

        {/* Patient extra */}
        {role === "patient" && (
          <>
            <input
              type="text"
              name="mrn"
              placeholder="MRN (auto-generated)"
              value={patientData.mrn}
              readOnly
              className="w-full border border-gray-300 p-2 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
            />
            <input
              type="number"
              name="age"
              placeholder="Age"
              value={patientData.age}
              onChange={handlePatientChange}
              className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              name="address"
              placeholder="Address"
              value={patientData.address}
              onChange={handlePatientChange}
              className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              name="notes"
              placeholder="Notes"
              value={patientData.notes}
              onChange={handlePatientChange}
              className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </>
        )}

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-all"
        >
          Create User
        </button>
      </form>
    </div>
  );
};

export default UserPage;
