// import { useEffect, useMemo, useState } from "react";
// import { DashboardLayout } from "@/components/Layout/DashboardLayout";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { Badge } from "@/components/ui/badge";
// import { useToast } from "@/hooks/use-toast";
// import { UserCog, Users, Stethoscope, Pill, Settings, Plus, Edit, Trash2, AlertTriangle } from "lucide-react";

// // 🔥 Firebase
// import { db } from "@/lib/firebase";
// import {
//   addDoc,
//   collection,
//   deleteDoc,
//   doc,
//   onSnapshot,
//   orderBy,
//   query,
//   serverTimestamp,
//   setDoc,
//   updateDoc,
//   where,
//   getDocs,
// } from "firebase/firestore";

// const navigation = [
//   { name: "Dashboard", href: "/admin", icon: UserCog, current: true },
//   { name: "Doctors", href: "/admin/doctors", icon: Stethoscope },
//   { name: "Medicines", href: "/admin/medicines", icon: Pill },
//   { name: "Users", href: "/admin/user", icon: Users },
//   { name: "Settings", href: "/admin/settings", icon: Settings },
// ];

// const AdminDashboard = () => {
//   const [activeTab, setActiveTab] = useState("overview");
//   const { toast } = useToast();

//   // Firestore-backed state
//   const [doctors, setDoctors] = useState<any[]>([]);
//   const [medicines, setMedicines] = useState<any[]>([]);
//   const [usersCount, setUsersCount] = useState<number>(0);

//   // Realtime subscriptions (keep UI identical)
//   useEffect(() => {
//     // doctors live
//     const unsubDocs = onSnapshot(
//       query(collection(db, "users"), where("role", "==", "doctor")),
//       (snap) => {
//         setDoctors(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
//       }
//     );

//     // medicines live
//     const unsubMeds = onSnapshot(collection(db, "medicines"), (snap) => {
//       setMedicines(snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[]);
//     });

//     // users count (all users)
//     const unsubUsers = onSnapshot(collection(db, "users"), (snap) => setUsersCount(snap.size));

//     return () => {
//       unsubDocs();
//       unsubMeds();
//       unsubUsers();
//     };
//   }, []);

//   // ----------- Stats derived from Firestore -----------
//   const stats = useMemo(() => {
//     const totalDoctors = doctors.length;
//     const activeMeds = medicines.filter((m: any) => m.status !== "out-of-stock").length; // in-stock + low-stock
//     const lowStock = medicines.filter((m: any) => m.status === "low-stock" || (typeof m.stock === "number" && m.stock <= 10)).length;
//     const systemUsers = usersCount;
//     return { totalDoctors, activeMeds, lowStock, systemUsers };
//   }, [doctors, medicines, usersCount]);

//   // ----------- Utilities -----------
//   const parseExpiry = (iso: string) => {
//     try { return new Date(iso); } catch { return null as any; }
//   };
//   const daysUntil = (date: Date) => Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

//   // Expiry within 30 days and low stock list for alerts
//   const expiringSoon = useMemo(() => {
//     const now = new Date();
//     return medicines.filter((m: any) => {
//       if (!m.expiry) return false;
//       const d = parseExpiry(m.expiry);
//       if (!d || isNaN(d.getTime())) return false;
//       const diff = daysUntil(d);
//       return diff >= 0 && diff <= 30;
//     });
//   }, [medicines]);


//   const handleAddDoctor = () => {
//     window.location.href = "/admin/user";
//   };
  

//   const handleEditDoctor = async (d: any) => {
//     const name = window.prompt("Doctor name?", d.name) ?? d.name;
//     const specialization = window.prompt("Specialization?", d.specialization) ?? d.specialization;
//     const phone = window.prompt("Contact phone?", d.phone || d.contact || "") ?? d.phone;
//     try {
//       await updateDoc(doc(db, "users", d.id), { name, specialization, phone });
//       toast({ title: "Doctor updated" });
//     } catch (e: any) {
//       toast({ title: "Failed to update", description: e.message, variant: "destructive" });
//     }
//   };

//   const handleDeleteDoctor = async (d: any) => {
//     if (!confirm(`Delete ${d.name}?`)) return;
//     try {
//       await deleteDoc(doc(db, "users", d.id));
//       toast({ title: "Doctor removed" });
//     } catch (e: any) {
//       toast({ title: "Failed to delete", description: e.message, variant: "destructive" });
//     }
//   };

//   const handleAddMedicine = async () => {
//     const name = window.prompt("Medicine name?");
//     if (!name) return;
//     const category = window.prompt("Category?", "General") || "General";
//     const price = parseFloat(window.prompt("Price?", "0") || "0");
//     const stock = parseInt(window.prompt("Stock?", "0") || "0", 10);
//     const expiry = window.prompt("Expiry (YYYY-MM-DD)?", "2026-12-31") || "2026-12-31";
//     const status = stock === 0 ? "out-of-stock" : stock <= 10 ? "low-stock" : "in-stock";

//     try {
//       await addDoc(collection(db, "medicines"), { name, category, price, stock, expiry, status, createdAt: serverTimestamp() });
//       toast({ title: "Medicine added", description: name });
//     } catch (e: any) {
//       toast({ title: "Failed to add medicine", description: e.message, variant: "destructive" });
//     }
//   };

//   const handleEditMedicine = async (m: any) => {
//     const name = window.prompt("Medicine name?", m.name) ?? m.name;
//     const category = window.prompt("Category?", m.category) ?? m.category;
//     const price = parseFloat(window.prompt("Price?", String(m.price ?? 0)) || String(m.price ?? 0));
//     const stock = parseInt(window.prompt("Stock?", String(m.stock ?? 0)) || String(m.stock ?? 0), 10);
//     const expiry = window.prompt("Expiry (YYYY-MM-DD)?", m.expiry) ?? m.expiry;
//     const status = stock === 0 ? "out-of-stock" : stock <= 10 ? "low-stock" : "in-stock";

//     try {
//       await updateDoc(doc(db, "medicines", m.id), { name, category, price, stock, expiry, status });
//       toast({ title: "Medicine updated" });
//     } catch (e: any) {
//       toast({ title: "Failed to update", description: e.message, variant: "destructive" });
//     }
//   };

//   const handleDeleteMedicine = async (m: any) => {
//     if (!confirm(`Delete ${m.name}?`)) return;
//     try {
//       await deleteDoc(doc(db, "medicines", m.id));
//       toast({ title: "Medicine deleted" });
//     } catch (e: any) {
//       toast({ title: "Failed to delete", description: e.message, variant: "destructive" });
//     }
//   };

//   // ------------- UI (identical layout & classes) -------------
//   return (
//     <DashboardLayout role="Administrator" userName="Admin User" navigation={navigation}>
//       <div className="space-y-8">
//         <div>
//           <h1 className="text-3xl font-bold text-primary">Admin Dashboard</h1>
//           <p className="text-muted-foreground">Manage your medical center operations</p>
//         </div>

//         {/* Stats Cards */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//           <Card className="bg-gradient-card shadow-soft">
//             <CardContent className="p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm font-medium text-muted-foreground">Total Doctors</p>
//                   <p className="text-2xl font-bold text-medical-blue">{stats.totalDoctors}</p>
//                 </div>
//                 <Stethoscope className="w-8 h-8 text-medical-blue" />
//               </div>
//             </CardContent>
//           </Card>

//           <Card className="bg-gradient-card shadow-soft">
//             <CardContent className="p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm font-medium text-muted-foreground">Active Medicines</p>
//                   <p className="text-2xl font-bold text-medical-green">{stats.activeMeds}</p>
//                 </div>
//                 <Pill className="w-8 h-8 text-medical-green" />
//               </div>
//             </CardContent>
//           </Card>

//           <Card className="bg-gradient-card shadow-soft">
//             <CardContent className="p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm font-medium text-muted-foreground">Low Stock Items</p>
//                   <p className="text-2xl font-bold text-medical-orange">{stats.lowStock}</p>
//                 </div>
//                 <AlertTriangle className="w-8 h-8 text-medical-orange" />
//               </div>
//             </CardContent>
//           </Card>

//           <Card className="bg-gradient-card shadow-soft">
//             <CardContent className="p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm font-medium text-muted-foreground">System Users</p>
//                   <p className="text-2xl font-bold text-medical-purple">{stats.systemUsers}</p>
//                 </div>
//                 <Users className="w-8 h-8 text-medical-purple" />
//               </div>
//             </CardContent>
//           </Card>
//         </div>

//         {/* Main Content Tabs */}
//         <Tabs value={activeTab} onValueChange={setActiveTab}>
//           <TabsList className="grid w-full grid-cols-3">
//             <TabsTrigger value="overview">Overview</TabsTrigger>
//             <TabsTrigger value="doctors">Doctors</TabsTrigger>
//             <TabsTrigger value="medicines">Medicines</TabsTrigger>
//           </TabsList>

//           <TabsContent value="overview" className="space-y-6">
//             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//               <Card className="shadow-soft">
//                 <CardHeader>
//                   <CardTitle>Recent Activity</CardTitle>
//                 </CardHeader>
//                 <CardContent>
//                   <div className="space-y-4">
//                     <div className="flex items-center gap-3">
//                       <div className="w-2 h-2 bg-medical-green rounded-full"></div>
//                       <span className="text-sm">{doctors[0]?.name || "Doctor"} added new patient record</span>
//                     </div>
//                     <div className="flex items-center gap-3">
//                       <div className="w-2 h-2 bg-medical-blue rounded-full"></div>
//                       <span className="text-sm">Medicine inventory updated ({medicines.length})</span>
//                     </div>
//                     <div className="flex items-center gap-3">
//                       <div className="w-2 h-2 bg-medical-orange rounded-full"></div>
//                       <span className="text-sm">Low stock alert: {stats.lowStock} item(s)</span>
//                     </div>
//                   </div>
//                 </CardContent>
//               </Card>

//               <Card className="shadow-soft">
//                 <CardHeader>
//                   <CardTitle>System Alerts</CardTitle>
//                 </CardHeader>
//                 <CardContent>
//                   <div className="space-y-4">
//                     <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
//                       <p className="text-sm font-medium text-warning">Low Stock Alert</p>
//                       <p className="text-xs text-muted-foreground">{stats.lowStock} medicines are running low</p>
//                     </div>
//                     <div className="p-3 bg-medical-red/10 border border-medical-red/20 rounded-lg">
//                       <p className="text-sm font-medium text-medical-red">Expiry Notice</p>
//                       <p className="text-xs text-muted-foreground">{expiringSoon.length} medicines expire within 30 days</p>
//                     </div>
//                   </div>
//                 </CardContent>
//               </Card>
//             </div>
//           </TabsContent>

//           <TabsContent value="doctors" className="space-y-6">
//             <div className="flex justify-between items-center">
//               <h2 className="text-xl font-semibold">Doctor Management</h2>
//               <Button onClick={handleAddDoctor} className="bg-gradient-primary hover:bg-primary-hover">
//                 <Plus className="w-4 h-4 mr-2" />
//                 Add Doctor
//               </Button>
//             </div>

//             <Card className="shadow-soft">
//               <CardContent className="p-0">
//                 <Table>
//                   <TableHeader>
//                     <TableRow>
//                       <TableHead>Name</TableHead>
//                       <TableHead>Specialization</TableHead>
//                       <TableHead>Contact</TableHead>
//                       <TableHead>Status</TableHead>
//                       <TableHead>Actions</TableHead>
//                     </TableRow>
//                   </TableHeader>
//                   <TableBody>
//                     {doctors.map((doctor: any) => (
//                       <TableRow key={doctor.id}>
//                         <TableCell className="font-medium">{doctor.name}</TableCell>
//                         <TableCell>{doctor.specialization}</TableCell>
//                         <TableCell>{doctor.phone || doctor.contact || "-"}</TableCell>
//                         <TableCell>
//                           <Badge variant={doctor.status === "active" ? "default" : "secondary"}>
//                             {doctor.status || "active"}
//                           </Badge>
//                         </TableCell>
//                         <TableCell>
//                           <div className="flex gap-2">
//                             <Button variant="ghost" size="sm" onClick={() => handleEditDoctor(doctor)}>
//                               <Edit className="w-4 h-4" />
//                             </Button>
//                             <Button variant="ghost" size="sm" onClick={() => handleDeleteDoctor(doctor)}>
//                               <Trash2 className="w-4 h-4" />
//                             </Button>
//                           </div>
//                         </TableCell>
//                       </TableRow>
//                     ))}
//                     {!doctors.length && (
//                       <TableRow>
//                         <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No doctors found.</TableCell>
//                       </TableRow>
//                     )}
//                   </TableBody>
//                 </Table>
//               </CardContent>
//             </Card>
//           </TabsContent>

//           <TabsContent value="medicines" className="space-y-6">
//             <div className="flex justify-between items-center">
//               <h2 className="text-xl font-semibold">Medicine Inventory</h2>
//               <Button onClick={handleAddMedicine} className="bg-gradient-primary hover:bg-primary-hover">
//                 <Plus className="w-4 h-4 mr-2" />
//                 Add Medicine
//               </Button>
//             </div>

//             <Card className="shadow-soft">
//               <CardContent className="p-0">
//                 <Table>
//                   <TableHeader>
//                     <TableRow>
//                       <TableHead>Medicine</TableHead>
//                       <TableHead>Category</TableHead>
//                       <TableHead>Price</TableHead>
//                       <TableHead>Stock</TableHead>
//                       <TableHead>Expiry</TableHead>
//                       <TableHead>Status</TableHead>
//                       <TableHead>Actions</TableHead>
//                     </TableRow>
//                   </TableHeader>
//                   <TableBody>
//                     {medicines.map((medicine: any) => (
//                       <TableRow key={medicine.id}>
//                         <TableCell className="font-medium">{medicine.name}</TableCell>
//                         <TableCell>{medicine.category}</TableCell>
//                         <TableCell>${Number(medicine.price || 0).toFixed(2)}</TableCell>
//                         <TableCell>{medicine.stock}</TableCell>
//                         <TableCell>{medicine.expiry}</TableCell>
//                         <TableCell>
//                           <Badge
//                             variant={
//                               medicine.status === "in-stock"
//                                 ? "default"
//                                 : medicine.status === "low-stock"
//                                 ? "secondary"
//                                 : "destructive"
//                             }
//                           >
//                             {medicine.status}
//                           </Badge>
//                         </TableCell>
//                         <TableCell>
//                           <div className="flex gap-2">
//                             <Button variant="ghost" size="sm" onClick={() => handleEditMedicine(medicine)}>
//                               <Edit className="w-4 h-4" />
//                             </Button>
//                             <Button variant="ghost" size="sm" onClick={() => handleDeleteMedicine(medicine)}>
//                               <Trash2 className="w-4 h-4" />
//                             </Button>
//                           </div>
//                         </TableCell>
//                       </TableRow>
//                     ))}
//                     {!medicines.length && (
//                       <TableRow>
//                         <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">No medicines found.</TableCell>
//                       </TableRow>
//                     )}
//                   </TableBody>
//                 </Table>
//               </CardContent>
//             </Card>
//           </TabsContent>
//         </Tabs>
//       </div>
//     </DashboardLayout>
//   );
// };

// export default AdminDashboard;


import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/Layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  UserCog,
  Users,
  Stethoscope,
  Pill,
  Settings,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
} from "lucide-react";

// 🔥 Firebase
import { db } from "@/lib/firebase";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

const navigation = [
  { name: "Dashboard", href: "/admin", icon: UserCog, current: true },
  { name: "Doctors", href: "/admin/doctors", icon: Stethoscope },
  { name: "Medicines", href: "/admin/medicines", icon: Pill },
  { name: "Users", href: "/admin/user", icon: Users },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();

  // Firestore-backed state
  const [doctors, setDoctors] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [labTests, setLabTests] = useState<any[]>([]);
  const [usersCount, setUsersCount] = useState<number>(0);

  // Realtime subscriptions
  useEffect(() => {
    const unsubDocs = onSnapshot(
      query(collection(db, "users"), where("role", "==", "doctor")),
      (snap) => setDoctors(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    const unsubMeds = onSnapshot(collection(db, "medicines"), (snap) =>
      setMedicines(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    const unsubUsers = onSnapshot(collection(db, "users"), (snap) =>
      setUsersCount(snap.size)
    );

    const unsubTests = onSnapshot(collection(db, "labTests"), (snap) =>
      setLabTests(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubDocs();
      unsubMeds();
      unsubUsers();
      unsubTests();
    };
  }, []);

  // ----------- Stats -----------
  const stats = useMemo(() => {
    const totalDoctors = doctors.length;
    const activeMeds = medicines.filter((m: any) => m.status !== "out-of-stock").length;
    const lowStock = medicines.filter(
      (m: any) =>
        m.status === "low-stock" || (typeof m.stock === "number" && m.stock <= 10)
    ).length;
    const systemUsers = usersCount;
    return { totalDoctors, activeMeds, lowStock, systemUsers };
  }, [doctors, medicines, usersCount]);

  // ----------- Utils -----------
  const parseExpiry = (iso: string) => {
    try {
      return new Date(iso);
    } catch {
      return null as any;
    }
  };
  const daysUntil = (date: Date) =>
    Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  const expiringSoon = useMemo(() => {
    return medicines.filter((m: any) => {
      if (!m.expiry) return false;
      const d = parseExpiry(m.expiry);
      if (!d || isNaN(d.getTime())) return false;
      const diff = daysUntil(d);
      return diff >= 0 && diff <= 30;
    });
  }, [medicines]);

  // -------- Doctors --------
  const handleAddDoctor = () => (window.location.href = "/admin/user");
  const handleEditDoctor = async (d: any) => {
    const name = window.prompt("Doctor name?", d.name) ?? d.name;
    const specialization = window.prompt("Specialization?", d.specialization) ?? d.specialization;
    const phone = window.prompt("Contact phone?", d.phone || d.contact || "") ?? d.phone;
    try {
      await updateDoc(doc(db, "users", d.id), { name, specialization, phone });
      toast({ title: "Doctor updated" });
    } catch (e: any) {
      toast({ title: "Failed to update", description: e.message, variant: "destructive" });
    }
  };
  const handleDeleteDoctor = async (d: any) => {
    if (!confirm(`Delete ${d.name}?`)) return;
    try {
      await deleteDoc(doc(db, "users", d.id));
      toast({ title: "Doctor removed" });
    } catch (e: any) {
      toast({ title: "Failed to delete", description: e.message, variant: "destructive" });
    }
  };

  // -------- Medicines --------
  const handleAddMedicine = async () => {
    const name = window.prompt("Medicine name?");
    if (!name) return;
    const category = window.prompt("Category?", "General") || "General";
    const price = parseFloat(window.prompt("Price?", "0") || "0");
    const stock = parseInt(window.prompt("Stock?", "0") || "0", 10);
    const expiry = window.prompt("Expiry (YYYY-MM-DD)?", "2026-12-31") || "2026-12-31";
    const status = stock === 0 ? "out-of-stock" : stock <= 10 ? "low-stock" : "in-stock";
    try {
      await addDoc(collection(db, "medicines"), {
        name, category, price, stock, expiry, status, createdAt: serverTimestamp(),
      });
      toast({ title: "Medicine added", description: name });
    } catch (e: any) {
      toast({ title: "Failed to add medicine", description: e.message, variant: "destructive" });
    }
  };
  const handleEditMedicine = async (m: any) => {
    const name = window.prompt("Medicine name?", m.name) ?? m.name;
    const category = window.prompt("Category?", m.category) ?? m.category;
    const price = parseFloat(window.prompt("Price?", String(m.price ?? 0)) || String(m.price ?? 0));
    const stock = parseInt(window.prompt("Stock?", String(m.stock ?? 0)) || String(m.stock ?? 0), 10);
    const expiry = window.prompt("Expiry (YYYY-MM-DD)?", m.expiry) ?? m.expiry;
    const status = stock === 0 ? "out-of-stock" : stock <= 10 ? "low-stock" : "in-stock";
    try {
      await updateDoc(doc(db, "medicines", m.id), { name, category, price, stock, expiry, status });
      toast({ title: "Medicine updated" });
    } catch (e: any) {
      toast({ title: "Failed to update", description: e.message, variant: "destructive" });
    }
  };
  const handleDeleteMedicine = async (m: any) => {
    if (!confirm(`Delete ${m.name}?`)) return;
    try {
      await deleteDoc(doc(db, "medicines", m.id));
      toast({ title: "Medicine deleted" });
    } catch (e: any) {
      toast({ title: "Failed to delete", description: e.message, variant: "destructive" });
    }
  };

  // -------- Lab Tests --------
  const handleAddLabTest = async () => {
    const testName = window.prompt("Test Name?");
    if (!testName) return;
    try {
      await addDoc(collection(db, "labTests"), {
        name: testName,
        fields: [],
        createdAt: serverTimestamp(),
      });
      toast({ title: "Lab Test added", description: testName });
    } catch (e: any) {
      toast({ title: "Failed to add lab test", description: e.message, variant: "destructive" });
    }
  };
  const handleDeleteLabTest = async (t: any) => {
    if (!confirm(`Delete ${t.name}?`)) return;
    try {
      await deleteDoc(doc(db, "labTests", t.id));
      toast({ title: "Lab Test deleted" });
    } catch (e: any) {
      toast({ title: "Failed to delete", description: e.message, variant: "destructive" });
    }
  };

  // -------- UI --------
  return (
    <DashboardLayout role="Administrator" userName="Admin User" navigation={navigation}>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your medical center operations</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card><CardContent className="p-6"><div className="flex justify-between">
            <div><p className="text-sm text-muted-foreground">Total Doctors</p><p className="text-2xl font-bold">{stats.totalDoctors}</p></div>
            <Stethoscope className="w-8 h-8" />
          </div></CardContent></Card>

          <Card><CardContent className="p-6"><div className="flex justify-between">
            <div><p className="text-sm text-muted-foreground">Active Medicines</p><p className="text-2xl font-bold">{stats.activeMeds}</p></div>
            <Pill className="w-8 h-8" />
          </div></CardContent></Card>

          <Card><CardContent className="p-6"><div className="flex justify-between">
            <div><p className="text-sm text-muted-foreground">Low Stock Items</p><p className="text-2xl font-bold">{stats.lowStock}</p></div>
            <AlertTriangle className="w-8 h-8" />
          </div></CardContent></Card>

          <Card><CardContent className="p-6"><div className="flex justify-between">
            <div><p className="text-sm text-muted-foreground">System Users</p><p className="text-2xl font-bold">{stats.systemUsers}</p></div>
            <Users className="w-8 h-8" />
          </div></CardContent></Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="doctors">Doctors</TabsTrigger>
            <TabsTrigger value="medicines">Medicines</TabsTrigger>
            <TabsTrigger value="labtests">Lab Tests</TabsTrigger>
          </TabsList>

          {/* Doctors */}
          <TabsContent value="doctors">
            <div className="flex justify-between"><h2>Doctor Management</h2>
              <Button onClick={handleAddDoctor}><Plus className="w-4 h-4 mr-2" />Add Doctor</Button></div>
            <Card><CardContent className="p-0">
              <Table><TableHeader><TableRow>
                <TableHead>Name</TableHead><TableHead>Specialization</TableHead><TableHead>Contact</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {doctors.map((d) => (
                  <TableRow key={d.id}><TableCell>{d.name}</TableCell><TableCell>{d.specialization}</TableCell>
                    <TableCell>{d.phone || "-"}</TableCell>
                    <TableCell><Badge>{d.status || "active"}</Badge></TableCell>
                    <TableCell><div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEditDoctor(d)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteDoctor(d)}><Trash2 className="w-4 h-4" /></Button>
                    </div></TableCell></TableRow>
                ))}
              </TableBody></Table></CardContent></Card>
          </TabsContent>

          {/* Medicines */}
          <TabsContent value="medicines">
            <div className="flex justify-between"><h2>Medicine Inventory</h2>
              <Button onClick={handleAddMedicine}><Plus className="w-4 h-4 mr-2" />Add Medicine</Button></div>
            <Card><CardContent className="p-0">
              <Table><TableHeader><TableRow>
                <TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Price</TableHead><TableHead>Stock</TableHead><TableHead>Expiry</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {medicines.map((m) => (
                  <TableRow key={m.id}><TableCell>{m.name}</TableCell><TableCell>{m.category}</TableCell>
                    <TableCell>${Number(m.price).toFixed(2)}</TableCell><TableCell>{m.stock}</TableCell>
                    <TableCell>{m.expiry}</TableCell>
                    <TableCell><Badge>{m.status}</Badge></TableCell>
                    <TableCell><div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEditMedicine(m)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteMedicine(m)}><Trash2 className="w-4 h-4" /></Button>
                    </div></TableCell></TableRow>
                ))}
              </TableBody></Table></CardContent></Card>
          </TabsContent>

          {/* Lab Tests */}
          <TabsContent value="labtests">
            <div className="flex justify-between"><h2>Lab Tests</h2>
              <Button onClick={handleAddLabTest}><Plus className="w-4 h-4 mr-2" />Add Test</Button></div>
            <Card><CardContent className="p-0">
              <Table><TableHeader><TableRow>
                <TableHead>Test Name</TableHead><TableHead>Fields</TableHead><TableHead>Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {labTests.map((t) => (
                  <TableRow key={t.id}><TableCell>{t.name}</TableCell>
                    <TableCell>{t.fields?.length ? t.fields.map((f: any, i: number) => (
                      <div key={i} className="text-xs">{f.name} ({f.type})</div>
                    )) : <span className="text-muted-foreground text-xs">No fields</span>}</TableCell>
                    <TableCell><div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={async () => {
                        const fieldName = window.prompt("Field Name?");
                        if (!fieldName) return;
                        const type = window.prompt("Field Type? (string/number)", "string") || "string";
                        const updatedFields = [...(t.fields || []), { name: fieldName, type }];
                        await updateDoc(doc(db, "labTests", t.id), { fields: updatedFields });
                        toast({ title: "Field added", description: `${fieldName} (${type})` });
                      }}><Plus className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteLabTest(t)}><Trash2 className="w-4 h-4" /></Button>
                    </div></TableCell></TableRow>
                ))}
              </TableBody></Table></CardContent></Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
