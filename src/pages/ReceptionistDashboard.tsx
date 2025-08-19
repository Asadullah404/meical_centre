import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/Layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/hooks/use-toast";
import { Users, UserPlus, Search as SearchIcon, QrCode, Calendar, Clock } from "lucide-react";

// 🔥 Firebase
import { db } from "@/lib/firebase"; // <- you said firebase is here
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  limit,
} from "firebase/firestore";

// -----------------
// Navigation (unchanged UI)
// -----------------
const navigation = [
  { name: "Dashboard", href: "/receptionist", icon: Users, current: true },
  { name: "Register Patient", href: "/receptionist/register", icon: UserPlus },
  { name: "Appointments", href: "/receptionist/appointments", icon: Calendar },
  { name: "Search", href: "/receptionist/search", icon: SearchIcon },
];

// -----------------
// Helpers
// -----------------
const todayKey = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`; // e.g., 2025-08-18
};

const ReceptionistDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");

  // form
  const [patientForm, setPatientForm] = useState({
    name: "",
    age: "",
    gender: "",
    phone: "",
    address: "",
    emergency_contact: "",
    doctor_id: "",
    appointment_notes: "",
  });

  const { toast } = useToast();

  // data state
  const [patients, setPatients] = useState<any[]>([]);
  const [recentPatients, setRecentPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [appointmentsToday, setAppointmentsToday] = useState<any[]>([]);

  // stats
  const [stats, setStats] = useState({
    todaysRegistrations: 0,
    scheduledAppointments: 0,
    waitingPatients: 0,
    availableDoctors: 0,
  });

  // -----------------
  // Live Firestore subscriptions
  // -----------------
  useEffect(() => {
    // Patients (role = patient)
    const unsubPatients = onSnapshot(
      query(collection(db, "users"), where("role", "==", "patient")),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPatients(list);

        // recent (fallback: order by createdAt if present else just slice)
        const withCreated = list
          .filter((p) => Boolean((p as any).createdAt))
          .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setRecentPatients(withCreated.length ? withCreated.slice(0, 3) : list.slice(0, 3));

        // today's registrations (by createdAt)
        const tKey = todayKey();
        const todayCount = list.filter((p: any) => {
          const ts: Timestamp | undefined = (p as any).createdAt;
          if (!ts) return false;
          const d = ts.toDate();
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          return key === tKey;
        }).length;
        setStats((s) => ({ ...s, todaysRegistrations: todayCount }));
      }
    );

    // Doctors (role = doctor)
    const unsubDoctors = onSnapshot(
      query(collection(db, "users"), where("role", "==", "doctor")),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setDoctors(list);
      }
    );

    // Appointments for today
    const unsubAppts = onSnapshot(
      query(collection(db, "appointments"), where("date", "==", todayKey())),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAppointmentsToday(list);

        const scheduled = list.filter((a: any) => ["pending", "in-progress"].includes(a.status)).length;
        const waiting = list.filter((a: any) => a.status === "pending").length;
        setStats((s) => ({ ...s, scheduledAppointments: scheduled, waitingPatients: waiting }));
      }
    );

    return () => {
      unsubPatients();
      unsubDoctors();
      unsubAppts();
    };
  }, []);

  // derive doctor availability: mark Busy if they have any pending/in-progress appt today
  const doctorsWithAvailability = useMemo(() => {
    const busyByDoctor = new Set(
      appointmentsToday
        .filter((a: any) => ["pending", "in-progress"].includes(a.status))
        .map((a: any) => a.doctorId)
    );
    const list = doctors.map((d: any) => ({
      ...d,
      availability: busyByDoctor.has(d.id) ? "Busy" : "Available",
    }));
    const availableCount = list.filter((d) => d.availability === "Available").length;
    if (stats.availableDoctors !== availableCount) {
      setStats((s) => ({ ...s, availableDoctors: availableCount }));
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctors, appointmentsToday]);

  // -----------------
  // Actions
  // -----------------
  const handlePatientRegistration = async (e: React.FormEvent) => {
    e.preventDefault();

    // Generate MRN from timestamp tail to keep your existing style
    const mrn = `MRN-${String(Date.now()).slice(-6)}`;

    try {
      const newPatient = {
        role: "patient",
        mrn,
        name: patientForm.name.trim(),
        age: Number(patientForm.age),
        gender: patientForm.gender,
        phone: patientForm.phone.trim(),
        address: patientForm.address.trim(),
        emergency_contact: patientForm.emergency_contact.trim() || null,
        doctor_id: patientForm.doctor_id || null,
        notes: patientForm.appointment_notes.trim() || "",
        status: "active",
        createdAt: serverTimestamp(), // for stats and recents
      } as const;

      // Save under users (matches your schema where patients live in users)
      const userRef = doc(collection(db, "users"));
      await setDoc(userRef, newPatient);

      // Optionally create an appointment if a doctor was picked or notes added
      if (patientForm.doctor_id || patientForm.appointment_notes.trim()) {
        const doctor = doctors.find((d) => d.id === patientForm.doctor_id);
        const appt = {
          mrn: newPatient.mrn,
          patientName: newPatient.name,
          doctorId: doctor ? doctor.id : null,
          doctorName: doctor ? doctor.name : null,
          reason: newPatient.notes || "General checkup",
          date: todayKey(),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status: "pending",
          createdAt: serverTimestamp(),
        };
        await addDoc(collection(db, "appointments"), appt);
      }

      toast({
        title: "Patient Registered Successfully",
        description: `MRN: ${mrn} - Ticket will be printed`,
      });

      // Reset form
      setPatientForm({
        name: "",
        age: "",
        gender: "",
        phone: "",
        address: "",
        emergency_contact: "",
        doctor_id: "",
        appointment_notes: "",
      });
    } catch (err) {
      console.error(err);
      toast({ title: "Error", description: "Failed to register patient", variant: "destructive" });
    }
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[] | null>(null);

  const runSearch = async () => {
    const term = searchTerm.trim();
    if (!term) {
      setSearchResults(null);
      return;
    }

    // We will try three simple queries and merge unique results
    const results: Record<string, any> = {};

    // 1) by MRN (exact)
    const q1 = query(collection(db, "users"), where("role", "==", "patient"), where("mrn", "==", term));
    const s1 = await getDocs(q1);
    s1.docs.forEach((d) => (results[d.id] = { id: d.id, ...d.data() }));

    // 2) by phone (exact)
    const q2 = query(collection(db, "users"), where("role", "==", "patient"), where("phone", "==", term));
    const s2 = await getDocs(q2);
    s2.docs.forEach((d) => (results[d.id] = { id: d.id, ...d.data() }));

    // 3) by name prefix (requires an additional composite index if you change it).
    // For portability, we fetch all and filter client-side for small datasets.
    // For real scale, create a dedicated `nameLower` field and index it.
    const allPatientsSnap = await getDocs(query(collection(db, "users"), where("role", "==", "patient")));
    const nameMatches = allPatientsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p: any) => p.name?.toLowerCase().includes(term.toLowerCase()));
    nameMatches.forEach((p) => (results[p.id] = p));

    setSearchResults(Object.values(results));
  };

  const generateQRCode = (mrn: string) => {
    // Keep the UI behavior you already had
    toast({ title: "QR Code Generated", description: `QR code for ${mrn} is ready to print` });
  };

  // -----------------
  // UI (identical look & structure)
  // -----------------
  return (
    <DashboardLayout role="Receptionist" userName="Reception Staff" navigation={navigation}>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Reception Dashboard</h1>
          <p className="text-muted-foreground">Patient registration and appointment management</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Today's Registrations</p>
                  <p className="text-2xl font-bold text-medical-blue">{stats.todaysRegistrations}</p>
                </div>
                <UserPlus className="w-8 h-8 text-medical-blue" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Scheduled Appointments</p>
                  <p className="text-2xl font-bold text-medical-green">{stats.scheduledAppointments}</p>
                </div>
                <Calendar className="w-8 h-8 text-medical-green" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Waiting Patients</p>
                  <p className="text-2xl font-bold text-medical-orange">{stats.waitingPatients}</p>
                </div>
                <Clock className="w-8 h-8 text-medical-orange" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Available Doctors</p>
                  <p className="text-2xl font-bold text-medical-purple">{stats.availableDoctors}</p>
                </div>
                <Users className="w-8 h-8 text-medical-purple" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="register">Register Patient</TabsTrigger>
            <TabsTrigger value="search">Search Patients</TabsTrigger>
          </TabsList>

          {/* OVERVIEW */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle>Recent Patients</CardTitle>
                  <CardDescription>Latest patient registrations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentPatients.map((patient) => (
                      <div key={patient.id} className="flex items-center justify-between p-3 bg-accent/50 rounded-lg">
                        <div>
                          <p className="font-medium">{patient.name}</p>
                          <p className="text-sm text-muted-foreground">{patient.mrn}</p>
                        </div>
                        <StatusBadge status={(patient.status as any) || "active"}>
                          {(patient.status as any) || "active"}
                        </StatusBadge>
                      </div>
                    ))}
                    {!recentPatients.length && (
                      <p className="text-sm text-muted-foreground">No patients yet.</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle>Doctor Availability</CardTitle>
                  <CardDescription>Current doctor status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {doctorsWithAvailability.map((doctor: any) => (
                      <div key={doctor.id} className="flex items-center justify-between p-3 bg-accent/50 rounded-lg">
                        <div>
                          <p className="font-medium">{doctor.name}</p>
                          <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
                        </div>
                        <Badge variant={doctor.availability === "Available" ? "default" : "secondary"}>
                          {doctor.availability}
                        </Badge>
                      </div>
                    ))}
                    {!doctorsWithAvailability.length && (
                      <p className="text-sm text-muted-foreground">No doctors found.</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* REGISTER */}
          <TabsContent value="register" className="space-y-6">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Patient Registration</CardTitle>
                <CardDescription>Register a new patient and assign MRN</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePatientRegistration} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={patientForm.name}
                        onChange={(e) => setPatientForm((prev) => ({ ...prev, name: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="age">Age *</Label>
                      <Input
                        id="age"
                        type="number"
                        value={patientForm.age}
                        onChange={(e) => setPatientForm((prev) => ({ ...prev, age: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender *</Label>
                      <Select value={patientForm.gender} onValueChange={(value) => setPatientForm((prev) => ({ ...prev, gender: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={patientForm.phone}
                        onChange={(e) => setPatientForm((prev) => ({ ...prev, phone: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="emergency_contact">Emergency Contact</Label>
                      <Input
                        id="emergency_contact"
                        type="tel"
                        value={patientForm.emergency_contact}
                        onChange={(e) => setPatientForm((prev) => ({ ...prev, emergency_contact: e.target.value }))}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="doctor">Assign Doctor</Label>
                      <Select value={patientForm.doctor_id} onValueChange={(value) => setPatientForm((prev) => ({ ...prev, doctor_id: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select doctor" />
                        </SelectTrigger>
                        <SelectContent>
                          {doctors.map((doctor: any) => (
                            <SelectItem key={doctor.id} value={doctor.id.toString()}>
                              {doctor.name} - {doctor.specialization}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      value={patientForm.address}
                      onChange={(e) => setPatientForm((prev) => ({ ...prev, address: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="appointment_notes">Appointment Notes</Label>
                    <Textarea
                      id="appointment_notes"
                      value={patientForm.appointment_notes}
                      onChange={(e) => setPatientForm((prev) => ({ ...prev, appointment_notes: e.target.value }))}
                      rows={2}
                      placeholder="Reason for visit, symptoms, etc."
                    />
                  </div>

                  <Button type="submit" className="w-full bg-gradient-primary hover:bg-primary-hover">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Register Patient & Generate MRN
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SEARCH */}
          <TabsContent value="search" className="space-y-6">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Search Patients</CardTitle>
                <CardDescription>Find patients by MRN, name, or phone number</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <Input
                    placeholder="Search by MRN, name, or phone..."
                    className="flex-1"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") runSearch();
                    }}
                  />
                  <Button className="bg-gradient-primary hover:bg-primary-hover" onClick={runSearch}>
                    <SearchIcon className="w-4 h-4 mr-2" />
                    Search
                  </Button>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>MRN</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Last Visit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(searchResults ?? patients).map((patient: any) => (
                      <TableRow key={patient.id}>
                        <TableCell className="font-medium">{patient.mrn}</TableCell>
                        <TableCell>{patient.name}</TableCell>
                        <TableCell>{patient.phone}</TableCell>
                        <TableCell>{patient.lastVisit || "-"}</TableCell>
                        <TableCell>
                          <StatusBadge status={(patient.status as any) || "active"}>
                            {(patient.status as any) || "active"}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => generateQRCode(patient.mrn)}
                          >
                            <QrCode className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default ReceptionistDashboard;
