"use client";

import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/Layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/hooks/use-toast";
import { Stethoscope, Calendar, Users, Pill, FlaskConical, Search, QrCode, FileText } from "lucide-react";
import { collection, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";

const navigation = [
  { name: "Dashboard", href: "/DoctorDashboard", icon: Stethoscope, current: true },
  { name: "Appointments", href: "/DoctorDashboard/appointments", icon: Calendar },
  { name: "Patients", href: "/DoctorDashboard/patients", icon: Users },
  { name: "Prescriptions", href: "/DoctorDashboard/prescriptions", icon: Pill },
];

const DoctorDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [labTests, setLabTests] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [prescriptionForm, setPrescriptionForm] = useState({
    medicines: [] as { id: string; name: string; quantity: number; unit: string }[],
    labTests: [] as string[],
    notes: "",
    consultation: ""
  });
  const [medicineSearch, setMedicineSearch] = useState("");
  const { toast } = useToast();
  const [doctor, setDoctor] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedPatientHistory, setSelectedPatientHistory] = useState<any[]>([]);
  
  // Check if consultation should be locked
  const isConsultationLocked = selectedPatient?.status === "completed";

  // Load logged-in doctor
  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");
    if (!storedUser) {
      window.location.href = "/login";
      return;
    }
    const user = JSON.parse(storedUser);
    if (user.role !== "doctor") {
      window.location.href = "/login";
      return;
    }
    setDoctor(user);
  }, []);

  // Fetch appointments
  useEffect(() => {
    if (!doctor) return;
    const fetchAppointments = async () => {
      try {
        const snapshot = await getDocs(collection(db, "appointments"));
        const appts: any[] = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data.doctorId === doctor.id || data.doctorId === doctor.uid || data.doctorId === doctor.userId) {
            appts.push({ id: doc.id, ...data });
          }
        });
        appts.sort((a, b) => a.time.localeCompare(b.time));
        setAppointments(appts);
      } catch (error) {
        console.error("Error fetching appointments:", error);
      }
    };
    fetchAppointments();
  }, [doctor]);

  // Fetch medicines
  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const snapshot = await getDocs(collection(db, "medicines"));
        const meds: any[] = [];
        snapshot.forEach(doc => meds.push({ id: doc.id, ...doc.data() }));
        setMedicines(meds);
      } catch (error) {
        console.error("Error fetching medicines:", error);
      }
    };
    fetchMedicines();
  }, []);

  // Fetch lab tests - Updated to handle the new structure
  useEffect(() => {
    const fetchLabTests = async () => {
      try {
        const snapshot = await getDocs(collection(db, "labTests"));
        const tests: any[] = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data.fields && Array.isArray(data.fields)) {
            data.fields.forEach((field: any) => {
              if (field.name && field.type) {
                tests.push({
                  id: `${doc.id}-${field.name}`,
                  name: field.name,
                  type: field.type
                });
              }
            });
          }
        });
        setLabTests(tests);
      } catch (error) {
        console.error("Error fetching lab tests:", error);
      }
    };
    fetchLabTests();
  }, []);

  const handlePatientSelect = (appointment: any) => {
    setSelectedPatient(appointment);
    setActiveTab("consultation");
    
    // Reset form when selecting a new patient
    if (appointment.status !== "completed") {
      setPrescriptionForm({
        medicines: [],
        labTests: [],
        notes: "",
        consultation: ""
      });
    }
  };

  // Medicines toggle & update
  const handleMedicineToggle = (med: any) => {
    if (isConsultationLocked) return;
    
    const exists = prescriptionForm.medicines.find(m => m.id === med.id);
    if (exists) {
      setPrescriptionForm(prev => ({
        ...prev,
        medicines: prev.medicines.filter(m => m.id !== med.id)
      }));
    } else {
      setPrescriptionForm(prev => ({
        ...prev,
        medicines: [...prev.medicines, { id: med.id, name: med.name, quantity: 1, unit: "mg" }]
      }));
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    try {
      const snapshot = await getDocs(collection(db, "appointments")); 
      const results: any[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (
          data.mrn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          data.patientName?.toLowerCase().includes(searchTerm.toLowerCase())
        ) {
          results.push({ id: doc.id, ...data });
        }
      });
      setSearchResults(results);
      setSelectedPatientHistory([]);
    } catch (error) {
      console.error("Search error:", error);
      toast({ title: "Error", description: "Failed to search patients" });
    }
  };
  const fetchPatientHistory = async (mrn: string) => {
    try {
      const history: any[] = [];
  
      // --- Prescriptions ---
      const prescriptionsSnap = await getDocs(collection(db, "prescriptions"));
      prescriptionsSnap.forEach(doc => {
        const data = doc.data();
        if (data.mrn === mrn) {
          history.push({
            id: doc.id,
            type: "prescription",
            ...data
          });
        }
      });
  
      // --- Lab Results ---
      const labResultsSnap = await getDocs(collection(db, "LabResults"));
      labResultsSnap.forEach(doc => {
        const data = doc.data();
        if (data.mrn === mrn) {
          history.push({
            id: doc.id,
            type: "labResult",
            ...data
          });
        }
      });
  
      // Sort newest first
      history.sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      });
  
      setSelectedPatientHistory(history);
    } catch (error) {
      console.error("Error fetching history:", error);
      toast({ title: "Error", description: "Failed to fetch patient history" });
    }
  };
  
  
  const updateMedicineDetails = (id: string, field: "quantity" | "unit", value: any) => {
    if (isConsultationLocked) return;
    
    setPrescriptionForm(prev => ({
      ...prev,
      medicines: prev.medicines.map(m => m.id === id ? { ...m, [field]: value } : m)
    }));
  };

  // Lab test toggle - Updated to handle test names directly
  const handleLabTestToggle = (testName: string) => {
    if (isConsultationLocked) return;
    
    setPrescriptionForm(prev => ({
      ...prev,
      labTests: prev.labTests.includes(testName)
        ? prev.labTests.filter(name => name !== testName)
        : [...prev.labTests, testName]
    }));
  };

  // Submit prescription
  const handlePrescriptionSubmit = async () => {
    if (!selectedPatient || !doctor || isConsultationLocked) return;
    
    try {
      await addDoc(collection(db, "prescriptions"), {
        mrn: selectedPatient.mrn,
        patientName: selectedPatient.patientName,
        doctorId: doctor.id || doctor.uid || doctor.userId,
        doctorName: doctor.name,
        date: new Date().toISOString(),
        medicines: prescriptionForm.medicines,
        labTests: prescriptionForm.labTests,
        notes: prescriptionForm.notes,
        consultation: prescriptionForm.consultation,
        status: "pending",
        createdAt: serverTimestamp()
      });

      // Update appointment status to 'completed'
      const appointmentRef = doc(db, "appointments", selectedPatient.id);
      await updateDoc(appointmentRef, { status: "completed" });

      toast({ 
        title: "Prescription Saved", 
        description: `Consultation completed for ${selectedPatient.patientName}` 
      });

      setPrescriptionForm({ medicines: [], labTests: [], notes: "", consultation: "" });

      // Refresh appointments to reflect status update
      setAppointments(prev =>
        prev.map(a => (a.id === selectedPatient.id ? { ...a, status: "completed" } : a))
      );

      // Update selected patient status
      setSelectedPatient(prev => ({ ...prev, status: "completed" }));
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Failed to save prescription" });
    }
  };

  // Send medicines to pharmacy
  const handleSendToPharmacy = async () => {
    if (!selectedPatient || isConsultationLocked || prescriptionForm.medicines.length === 0) return;

    try {
      await addDoc(collection(db, "pharmacyOrders"), {
        mrn: selectedPatient.mrn,
        patientName: selectedPatient.patientName,
        medicines: prescriptionForm.medicines,
        date: new Date().toISOString(),
        doctorName: doctor.name,
        status: "pending",
        createdAt: serverTimestamp()
      });

      toast({ 
        title: "Sent to Pharmacy", 
        description: `Prescription sent for ${selectedPatient.patientName}` 
      });
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Failed to send to pharmacy" });
    }
  };

  // Send lab tests to laboratory
// Send lab tests to laboratory (saved in labOrders collection)
const handleSendToLaboratory = async () => {
    if (!selectedPatient || isConsultationLocked || prescriptionForm.labTests.length === 0) return;
  
    try {
      await addDoc(collection(db, "labOrders"), {
        mrn: selectedPatient.mrn,
        patientId: selectedPatient.patientId || selectedPatient.userId || "", 
        patientName: selectedPatient.patientName,
        doctorId: doctor.id || doctor.uid || doctor.userId,
        doctorName: doctor.name,
        tests: prescriptionForm.labTests,
        status: "pending", // "pending" | "in-progress" | "completed"
        requestDate: new Date().toISOString().split("T")[0], // YYYY-MM-DD
        results: "",
        remarks: "",
        completedAt: null,
        createdAt: serverTimestamp()
      });
  
      toast({
        title: "Sent to Laboratory",
        description: `Lab tests sent for ${selectedPatient.patientName}`
      });
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Failed to send to laboratory" });
    }
  };
  
  if (!doctor) return null;

  const filteredMedicines = medicines.filter(med =>
    med.name.toLowerCase().includes(medicineSearch.toLowerCase())
  );

  return (
    <DashboardLayout role="Doctor" userName={doctor.name} navigation={navigation}>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold text-primary">Doctor Dashboard</h1>
        <p className="text-muted-foreground">Patient consultation and medical records</p>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Today's Appointments</p>
                  <p className="text-2xl font-bold text-medical-blue">{appointments.length}</p>
                </div>
                <Calendar className="w-8 h-8 text-medical-blue" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Patients Seen</p>
                  <p className="text-2xl font-bold text-medical-green">{appointments.filter(a => a.status === "completed").length}</p>
                </div>
                <Users className="w-8 h-8 text-medical-green" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Prescriptions</p>
                  <p className="text-2xl font-bold text-medical-orange">-</p>
                </div>
                <Pill className="w-8 h-8 text-medical-orange" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Lab Orders</p>
                  <p className="text-2xl font-bold text-medical-purple">-</p>
                </div>
                <FlaskConical className="w-8 h-8 text-medical-purple" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Appointments</TabsTrigger>
            <TabsTrigger value="consultation">Consultation</TabsTrigger>
            <TabsTrigger value="search">Search Patient</TabsTrigger>
          </TabsList>

          {/* Appointments */}
          <TabsContent value="overview" className="space-y-6">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Today's Appointments</CardTitle>
                <CardDescription>Scheduled patient consultations</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>MRN</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map(appointment => (
                      <TableRow key={appointment.id}>
                        <TableCell>{appointment.time}</TableCell>
                        <TableCell>{appointment.mrn}</TableCell>
                        <TableCell>{appointment.patientName}</TableCell>
                        <TableCell>{appointment.reason}</TableCell>
                        <TableCell>
                          <StatusBadge status={appointment.status}>{appointment.status}</StatusBadge>
                        </TableCell>
                        <TableCell>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handlePatientSelect(appointment)}
                            disabled={appointment.status === "completed"}
                          >
                            {appointment.status === "completed" ? "Completed" : "Consult"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Consultation */}
          <TabsContent value="consultation" className="space-y-6">
            {selectedPatient ? (
              <>
                <Card className="shadow-soft">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <div>
                        <CardTitle>Patient Info</CardTitle>
                        <CardDescription>MRN: {selectedPatient.mrn}</CardDescription>
                      </div>
                      <StatusBadge status={selectedPatient.status}>
                        {selectedPatient.status}
                      </StatusBadge>
                    </div>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Name</p>
                      <p className="font-medium">{selectedPatient.patientName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Reason</p>
                      <p className="font-medium">{selectedPatient.reason}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Time</p>
                      <p className="font-medium">{selectedPatient.time}</p>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Medicines */}
                  <Card className="shadow-soft">
                    <CardHeader>
                      <CardTitle>Prescription</CardTitle>
                      <CardDescription>Search and select medicines</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Input 
                        placeholder="Search medicine..." 
                        value={medicineSearch} 
                        onChange={e => setMedicineSearch(e.target.value)} 
                        className="mb-4"
                        disabled={isConsultationLocked}
                      />
                      <div className="max-h-96 overflow-y-auto space-y-2">
                        {filteredMedicines.map(med => {
                          const selected = prescriptionForm.medicines.find(m => m.id === med.id);
                          return (
                            <div key={med.id} className="flex justify-between items-center p-2 border rounded">
                              <div className="flex items-center space-x-2">
                                <Checkbox 
                                  checked={!!selected} 
                                  onCheckedChange={() => handleMedicineToggle(med)}
                                  disabled={isConsultationLocked}
                                />
                                <Label>{med.name}</Label>
                              </div>
                              {selected && (
                                <div className="flex items-center space-x-2">
                                  <Input 
                                    type="number" 
                                    min={1} 
                                    value={selected.quantity} 
                                    onChange={e => updateMedicineDetails(med.id, "quantity", parseInt(e.target.value))} 
                                    className="w-16" 
                                    disabled={isConsultationLocked}
                                  />
                                  <Input 
                                    value={selected.unit} 
                                    onChange={e => updateMedicineDetails(med.id, "unit", e.target.value)} 
                                    className="w-20" 
                                    disabled={isConsultationLocked}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Lab Tests */}
                  <Card className="shadow-soft">
                    <CardHeader>
                      <CardTitle>Lab Tests</CardTitle>
                      <CardDescription>Select lab tests</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {labTests.map(test => (
                          <div key={test.id} className="flex items-center space-x-2">
                            <Checkbox 
                              checked={prescriptionForm.labTests.includes(test.name)} 
                              onCheckedChange={() => handleLabTestToggle(test.name)}
                              disabled={isConsultationLocked}
                            />
                            <Label>{test.name}</Label>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Notes & Submit */}
                <Card className="shadow-soft">
                  <CardHeader>
                    <CardTitle>Medical Notes</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Consultation Summary</Label>
                      <Textarea 
                        placeholder="Enter consultation details..." 
                        value={prescriptionForm.consultation} 
                        onChange={e => setPrescriptionForm(prev => ({ ...prev, consultation: e.target.value }))} 
                        disabled={isConsultationLocked}
                      />
                    </div>
                    <div>
                      <Label>Private Notes</Label>
                      <Textarea 
                        placeholder="Enter private notes..." 
                        value={prescriptionForm.notes} 
                        onChange={e => setPrescriptionForm(prev => ({ ...prev, notes: e.target.value }))} 
                        disabled={isConsultationLocked}
                      />
                    </div>
                    
                    <div className="flex gap-2">
                      <Button 
                        onClick={handlePrescriptionSubmit} 
                        disabled={isConsultationLocked}
                        className="flex-1 bg-gradient-primary hover:bg-primary-hover"
                      >
                        <FileText className="w-4 h-4 mr-2" /> Save & Complete Consultation
                      </Button>
                      <Button 
                        onClick={handleSendToPharmacy} 
                        disabled={isConsultationLocked || prescriptionForm.medicines.length === 0}
                        className="flex-1 bg-gradient-green hover:bg-green-600"
                        variant="secondary"
                      >
                        <Pill className="w-4 h-4 mr-2" /> Send to Pharmacy
                      </Button>
                      <Button 
                        onClick={handleSendToLaboratory} 
                        disabled={isConsultationLocked || prescriptionForm.labTests.length === 0}
                        className="flex-1 bg-gradient-purple hover:bg-purple-600"
                        variant="secondary"
                      >
                        <FlaskConical className="w-4 h-4 mr-2" /> Send to Lab
                      </Button>
                    </div>
                    
                    {isConsultationLocked && (
                      <div className="text-center text-muted-foreground py-2">
                        This consultation has been completed. Start a new appointment to consult again.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="shadow-soft text-center p-12">
                <Stethoscope className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Select a patient from appointments to start consultation</p>
              </Card>
            )}
          </TabsContent>

          {/* Search */}
          <TabsContent value="search" className="space-y-6">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Search Patient</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <Input
                    placeholder="Enter MRN or patient name..."
                    className="flex-1"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Button className="bg-gradient-primary hover:bg-primary-hover" onClick={handleSearch}>
                    <Search className="w-4 h-4 mr-2" /> Search
                  </Button>
                  <Button variant="outline">
                    <QrCode className="w-4 h-4 mr-2" /> Scan QR
                  </Button>
                </div>

                {searchResults.length > 0 && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>MRN</TableHead>
                        <TableHead>Patient</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchResults.map((patient) => (
                        <TableRow key={patient.id}>
                          <TableCell>{patient.time}</TableCell>
                          <TableCell>{patient.mrn}</TableCell>
                          <TableCell>{patient.patientName}</TableCell>
                          <TableCell>{patient.reason}</TableCell>
                          <TableCell>
                            <StatusBadge status={patient.status as any}>{patient.status}</StatusBadge>
                          </TableCell>
                          <TableCell className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handlePatientSelect(patient)}
                              disabled={patient.status === "completed"}
                            >
                              {patient.status === "completed" ? "Completed" : "Consult"}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => fetchPatientHistory(patient.mrn)}
                            >
                              History
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

{selectedPatientHistory.length > 0 && (
  <Card className="mt-6 shadow-soft">
    <CardHeader>
      <CardTitle>Patient History</CardTitle>
      <CardDescription>Past prescriptions and lab results</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="space-y-4">
        {selectedPatientHistory.map((record) => (
          <Card key={record.id} className="border shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">
                  {record.type === "prescription" ? "Prescription" : "Lab Result"}
                </CardTitle>
                <span className="text-sm text-muted-foreground">
                  {record.createdAt
                    ? new Date(record.createdAt.seconds * 1000).toLocaleString()
                    : "N/A"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {record.type === "prescription" && (
                <>
                  {record.medicines?.length > 0 && (
                    <p>
                      <strong>Medicines:</strong>{" "}
                      {record.medicines
                        .map((m: any) => `${m.name} (${m.quantity}${m.unit})`)
                        .join(", ")}
                    </p>
                  )}
                  {record.labTests?.length > 0 && (
                    <p>
                      <strong>Lab Tests Ordered:</strong>{" "}
                      {record.labTests.join(", ")}
                    </p>
                  )}
                  {record.consultation && (
                    <p>
                      <strong>Consultation:</strong> {record.consultation}
                    </p>
                  )}
                  {record.notes && (
                    <p>
                      <strong>Notes:</strong> {record.notes}
                    </p>
                  )}
                </>
              )}

              {record.type === "labResult" && (
                <>
                  {record.tests?.length > 0 && (
                    <p>
                      <strong>Tests:</strong> {record.tests.join(", ")}
                    </p>
                  )}
                  {record.results &&
                    Object.entries(record.results).map(([key, val]) => (
                      <p key={key}>
                        <strong>{key}:</strong> {String(val)}
                      </p>
                    ))}
                  {record.remarks && (
             <p>
             <strong>Medicines:</strong>{" "}
             {record.medicines
               .map((m: any) => `${m.name} (${m.quantity}${m.unit})`)
               .join(", ")}
           </p>
           
                  )}
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </CardContent>
  </Card>
)}

              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;