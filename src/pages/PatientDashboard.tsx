import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/Layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  User,
  Calendar,
  Pill,
  FlaskConical,
  Download,
  Clock,
  FileText,
  Heart
} from "lucide-react";

import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";

const navigation = [
  { name: "Dashboard", href: "/patient", icon: User, current: true },
  { name: "Appointments", href: "/patient/appointments", icon: Calendar },
  { name: "Prescriptions", href: "/patient/prescriptions", icon: Pill },
  { name: "Lab Results", href: "/patient/lab-results", icon: FlaskConical },
];

const PatientDashboard = () => {
  const patientId = "0mhIcenuYjGlNErBJ36w"; // replace with logged-in UID
  const [patient, setPatient] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [labResults, setLabResults] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Patient info
        const patientDoc = await getDoc(doc(db, "users", patientId));
        if (!patientDoc.exists()) return;
        const patientData = patientDoc.data();
        setPatient(patientData);

        // Appointments
        const appointmentsQuery = query(
          collection(db, "appointments"),
          where("mrn", "==", patientData.mrn)
        );
        const appointmentsSnap = await getDocs(appointmentsQuery);
        setAppointments(appointmentsSnap.docs.map(d => ({ id: d.id, ...d.data() })));

        // Prescriptions
        const prescQuery = query(
          collection(db, "prescriptions"),
          where("mrn", "==", patientData.mrn)
        );
        const prescSnap = await getDocs(prescQuery);
        setPrescriptions(prescSnap.docs.map(d => ({ id: d.id, ...d.data() })));

        // Lab Results
        const labQuery = query(
          collection(db, "LabResults"),
          where("mrn", "==", patientData.mrn)
        );
        const labSnap = await getDocs(labQuery);
        setLabResults(labSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      } catch (err) {
        console.error("Error fetching patient data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [patientId]);

  const handleDownloadResult = (id: string) => {
    console.log(`Downloading lab result ${id}`);
    // implement actual download
  };

  if (loading) return <div className="p-10">Loading...</div>;
  if (!patient) return <div className="p-10">No patient data found</div>;

  return (
    <DashboardLayout role="Patient" userName={patient.name} navigation={navigation}>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-primary">Patient Portal</h1>
          <p className="text-muted-foreground">Welcome back, {patient.name}</p>
        </div>

        {/* Patient Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-medical-red" /> Your Medical Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">MRN</p>
                <p className="font-semibold">{patient.mrn}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Age</p>
                <p className="font-medium">{patient.age} years</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gender</p>
                <p className="font-medium">{patient.gender}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium">{patient.phone}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card><CardContent className="p-6 flex justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Appointments</p>
              <p className="text-2xl font-bold">{appointments.length}</p>
            </div>
            <Calendar className="w-8 h-8 text-medical-blue" />
          </CardContent></Card>

          <Card><CardContent className="p-6 flex justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Prescriptions</p>
              <p className="text-2xl font-bold">{prescriptions.length}</p>
            </div>
            <Pill className="w-8 h-8 text-medical-green" />
          </CardContent></Card>

          <Card><CardContent className="p-6 flex justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Lab Results</p>
              <p className="text-2xl font-bold">{labResults.length}</p>
            </div>
            <FlaskConical className="w-8 h-8 text-medical-purple" />
          </CardContent></Card>

          <Card><CardContent className="p-6 flex justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Visits</p>
              <p className="text-2xl font-bold">{appointments.length}</p>
            </div>
            <FileText className="w-8 h-8 text-medical-orange" />
          </CardContent></Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="appointments" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
            <TabsTrigger value="lab-results">Lab Results</TabsTrigger>
          </TabsList>

          {/* Appointments */}
          <TabsContent value="appointments">
            <Card>
              <CardHeader><CardTitle>Appointment History</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map(appt => (
                      <TableRow key={appt.id}>
                        <TableCell>{appt.date}</TableCell>
                        <TableCell>{appt.time}</TableCell>
                        <TableCell>{appt.doctorName}</TableCell>
                        <TableCell><StatusBadge status={appt.status}>{appt.status}</StatusBadge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Prescriptions */}
          <TabsContent value="prescriptions">
            <Card>
              <CardHeader><CardTitle>Prescription History</CardTitle></CardHeader>
              <CardContent>
                {prescriptions.map(p => (
                  <div key={p.id} className="p-4 border rounded mb-4">
                    <div className="flex justify-between">
                      <div>
                        <p className="font-medium">{p.doctorName}</p>
                        <p className="text-sm text-muted-foreground">
                          {p.date ? new Date(p.date).toLocaleDateString() : "No date"}
                        </p>
                      </div>
                      <StatusBadge status={p.status}>{p.status}</StatusBadge>
                    </div>
                    <div className="mt-2">
                      <p className="font-medium">Medicines:</p>
                      <ul className="text-sm text-muted-foreground">
                        {p.medicines?.map((m: any, i: number) => (
                          <li key={i}>• {m.name} ({m.quantity}{m.unit})</li>
                        ))}
                      </ul>
                    </div>
                    {p.notes && (
                      <div className="mt-2">
                        <p className="font-medium">Notes:</p>
                        <p className="text-sm text-muted-foreground">{p.notes}</p>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Lab Results */}
          <TabsContent value="lab-results">
            <Card>
              <CardHeader><CardTitle>Lab Results</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tests</TableHead>
                      <TableHead>Ordered</TableHead>
                      <TableHead>Completed</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {labResults.map(r => (
                      <TableRow key={r.id}>
                        <TableCell>{r.tests?.join(", ")}</TableCell>
                        <TableCell>{r.createdAt?.toDate().toLocaleDateString()}</TableCell>
                        <TableCell>{r.completedAt ? r.completedAt.toDate().toLocaleDateString() : "Pending"}</TableCell>
                        <TableCell>{r.doctorName}</TableCell>
                        <TableCell>
                          <StatusBadge status={r.status || (r.completedAt ? "completed" : "pending")}>
                            {r.status || (r.completedAt ? "completed" : "pending")}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>
                          {r.completedAt ? (
                            <Button variant="ghost" size="sm" onClick={() => handleDownloadResult(r.id)}>
                              <Download className="w-4 h-4 mr-2" />Download
                            </Button>
                          ) : (
                            <Button variant="ghost" size="sm" disabled>
                              <Clock className="w-4 h-4 mr-2" />Pending
                            </Button>
                          )}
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

export default PatientDashboard;
