import { DashboardLayout } from "@/components/Layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/hooks/use-toast";
import { FlaskConical, Clock, CheckCircle, FileText, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, getDocs, doc, serverTimestamp } from "firebase/firestore";

const navigation = [
  { name: "Dashboard", href: "/laboratory", icon: FlaskConical, current: true },
  { name: "Test Requests", href: "/laboratory/requests", icon: Clock },
  { name: "Results", href: "/laboratory/results", icon: CheckCircle },
  { name: "Reports", href: "/laboratory/reports", icon: FileText },
];

const LaboratoryDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [testRequests, setTestRequests] = useState<any[]>([]);
  const [resultForm, setResultForm] = useState<{ [key: string]: string }>({});
  const { toast } = useToast();

  // 🔹 Load test requests from Firestore
  useEffect(() => {
    const fetchData = async () => {
      const snap = await getDocs(collection(db, "labOrders"));
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTestRequests(data);
    };
    fetchData();
  }, []);

  const handleRequestSelect = (request: any) => {
    setSelectedRequest(request);
    setResultForm({}); // reset
    setActiveTab("upload");
  };

  // 🔹 Save results → New collection "LabResults"
  const handleResultSubmit = async () => {
    if (!selectedRequest) return;

    try {
      // 1. Save into LabResults
      await addDoc(collection(db, "LabResults"), {
        orderId: selectedRequest.id,
        patientId: selectedRequest.patientId,
        patientName: selectedRequest.patientName,
        doctorId: selectedRequest.doctorId,
        doctorName: selectedRequest.doctorName,
        mrn: selectedRequest.mrn,
        tests: selectedRequest.tests,
        results: resultForm, // key:value pairs of results
        remarks: resultForm["remarks"] || "",
        createdAt: serverTimestamp(),
        completedAt: serverTimestamp(),
      });

      // 2. Update status in labOrders
      const orderRef = doc(db, "labOrders", selectedRequest.id);
      await updateDoc(orderRef, {
        status: "completed",
        completedAt: serverTimestamp(),
      });

      toast({
        title: "Results Saved",
        description: `Test results for ${selectedRequest.patientName} stored in LabResults`,
      });

      setResultForm({});
      setSelectedRequest(null);
      setActiveTab("overview");
    } catch (err) {
      console.error(err);
    }
  };

  // 🔹 Change status (pending → in-progress)
  const updateTestStatus = async (requestId: string, newStatus: string) => {
    const ref = doc(db, "labOrders", requestId);
    await updateDoc(ref, { status: newStatus, updatedAt: serverTimestamp() });
    toast({ title: "Status Updated", description: `Changed to ${newStatus}` });
  };

  return (
    <DashboardLayout role="Laboratory Technician" userName="Lab Staff" navigation={navigation}>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold text-primary">Laboratory Dashboard</h1>
        <p className="text-muted-foreground">Manage test requests and upload results</p>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Test Requests</TabsTrigger>
            <TabsTrigger value="upload">Upload Results</TabsTrigger>
            <TabsTrigger value="completed">Completed Tests</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Incoming Test Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>MRN</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Tests</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {testRequests.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell>{req.mrn}</TableCell>
                        <TableCell>{req.patientName}</TableCell>
                        <TableCell>{req.doctorName}</TableCell>
                        <TableCell>
                          {req.tests.map((t: string, i: number) => (
                            <div key={i} className="text-sm">{t}</div>
                          ))}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={req.status}>{req.status}</StatusBadge>
                        </TableCell>
                        <TableCell>
                          {req.status === "pending" && (
                            <Button size="sm" variant="outline" onClick={() => updateTestStatus(req.id, "in-progress")}>Start</Button>
                          )}
                          {req.status === "in-progress" && (
                            <Button size="sm" variant="outline" onClick={() => handleRequestSelect(req)}>Enter Results</Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Upload Results */}
          <TabsContent value="upload">
            {selectedRequest ? (
              <Card>
                <CardHeader>
                  <CardTitle>Upload Test Results</CardTitle>
                  <CardDescription>MRN: {selectedRequest.mrn}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedRequest.tests.map((test: string, i: number) => (
                    <div key={i} className="space-y-2">
                      <Label>{test} Result</Label>
                      <Input
                        value={resultForm[test] || ""}
                        onChange={(e) => setResultForm({ ...resultForm, [test]: e.target.value })}
                      />
                    </div>
                  ))}

                  <Label>Remarks</Label>
                  <Textarea
                    value={resultForm["remarks"] || ""}
                    onChange={(e) => setResultForm({ ...resultForm, remarks: e.target.value })}
                  />

                  <div className="flex gap-4">
                    <Button className="flex-1" onClick={handleResultSubmit}>
                      <Upload className="w-4 h-4 mr-2" /> Save Results
                    </Button>
                    <Button variant="outline" onClick={() => setSelectedRequest(null)}>Cancel</Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card><CardContent className="p-6">No Test Selected</CardContent></Card>
            )}
          </TabsContent>

          {/* Completed */}
          <TabsContent value="completed">
            <Card>
              <CardHeader><CardTitle>Completed Tests</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>MRN</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Tests</TableHead>
                      <TableHead>Completion</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {testRequests.filter(r => r.status === "completed").map(r => (
                      <TableRow key={r.id}>
                        <TableCell>{r.mrn}</TableCell>
                        <TableCell>{r.patientName}</TableCell>
                        <TableCell>{r.tests.join(", ")}</TableCell>
                        <TableCell>{r.completedAt?.toDate?.().toLocaleString() || ""}</TableCell>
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

export default LaboratoryDashboard;
