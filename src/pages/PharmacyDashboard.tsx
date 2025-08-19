import { useEffect, useState } from "react";
import { db } from "@/lib/firebase"; // make sure firebase is initialized in this file
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  addDoc,
  serverTimestamp
} from "firebase/firestore";

import { DashboardLayout } from "@/components/Layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Pill, ShoppingCart, Package, AlertTriangle, DollarSign, Receipt
} from "lucide-react";

// Navigation
const navigation = [
  { name: "Dashboard", href: "/pharmacy", icon: Pill, current: true },
  { name: "Prescriptions", href: "/pharmacy/prescriptions", icon: ShoppingCart },
  { name: "Inventory", href: "/pharmacy/inventory", icon: Package },
  { name: "Sales", href: "/pharmacy/sales", icon: DollarSign },
];

const PharmacyDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [selectedPrescription, setSelectedPrescription] = useState<any>(null);
  const [saleData, setSaleData] = useState({
    paymentMethod: "cash",
    discount: 0,
    customerNotes: ""
  });

  const { toast } = useToast();

  // 🔹 Fetch prescriptions from Firestore
  useEffect(() => {
    const fetchPrescriptions = async () => {
      const snapshot = await getDocs(collection(db, "pharmacyOrders"));
      const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPrescriptions(orders);
    };

    const fetchInventory = async () => {
      const snapshot = await getDocs(collection(db, "medicines"));
      const meds = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setInventory(meds);
    };

    fetchPrescriptions();
    fetchInventory();
  }, []);

  // 🔹 Calculate totals
  const calculateTotal = (medicines: any[]) => {
    return medicines.reduce((total, med) => {
      // if medicine exists in inventory, get price
      const inv = inventory.find(i => i.id === med.id);
      const price = inv?.price || 0;
      return total + price * (med.quantity || 1);
    }, 0);
  };

  // 🔹 Select Prescription
  const handlePrescriptionSelect = (prescription: any) => {
    setSelectedPrescription(prescription);
    setActiveTab("billing");
  };

  // 🔹 Complete Sale
  const handleSaleComplete = async () => {
    if (!selectedPrescription) return;

    const total = calculateTotal(selectedPrescription.medicines);
    const finalAmount = total - (total * saleData.discount / 100);

    // ✅ Update order status in Firestore
    await updateDoc(doc(db, "pharmacyOrders", selectedPrescription.id), {
      status: "completed"
    });

    // ✅ Add sales record
    await addDoc(collection(db, "sales"), {
      orderId: selectedPrescription.id,
      patientName: selectedPrescription.patientName,
      doctorName: selectedPrescription.doctorName,
      amount: finalAmount,
      paymentMethod: saleData.paymentMethod,
      discount: saleData.discount,
      notes: saleData.customerNotes,
      createdAt: serverTimestamp()
    });

    toast({
      title: "Sale Completed",
      description: `Total: $${finalAmount.toFixed(2)} - Receipt saved`,
    });

    // Reset selection
    setSelectedPrescription(null);
    setSaleData({ paymentMethod: "cash", discount: 0, customerNotes: "" });
    setActiveTab("overview");

    // Refresh orders
    const snapshot = await getDocs(collection(db, "pharmacyOrders"));
    setPrescriptions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  // 🔹 Inventory helpers
  const getStockStatus = (item: any) => {
    if (item.stock === 0) return "out";
    if (item.stock <= 5) return "low";
    return "good";
  };

  const getStockBadgeVariant = (status: string) => {
    switch (status) {
      case "out": return "destructive";
      case "low": return "secondary";
      default: return "default";
    }
  };

  return (
    <DashboardLayout role="Pharmacist" userName="Pharmacy Staff" navigation={navigation}>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold text-primary">Pharmacy Dashboard</h1>
        <p className="text-muted-foreground">Manage prescriptions and inventory</p>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Prescriptions</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="sales">Sales History</TabsTrigger>
          </TabsList>

          {/* 🔹 Prescriptions */}
          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Incoming Prescriptions</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>MRN</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Medicines</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prescriptions.map((pres) => (
                      <TableRow key={pres.id}>
                        <TableCell>{pres.mrn}</TableCell>
                        <TableCell>{pres.patientName}</TableCell>
                        <TableCell>{pres.doctorName}</TableCell>
                        <TableCell>
                          {pres.medicines?.map((m: any, idx: number) => (
                            <div key={idx}>{m.name} x{m.quantity}</div>
                          ))}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={pres.status}>{pres.status}</StatusBadge>
                        </TableCell>
                        <TableCell>
                          {pres.status === "pending" && (
                            <Button onClick={() => handlePrescriptionSelect(pres)} size="sm">
                              Process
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

          {/* 🔹 Billing */}
          <TabsContent value="billing">
            {selectedPrescription ? (
              <Card>
                <CardHeader>
                  <CardTitle>Billing for {selectedPrescription.patientName}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>Total: ${calculateTotal(selectedPrescription.medicines).toFixed(2)}</p>
                  <Button onClick={handleSaleComplete} className="mt-4">
                    Complete Sale
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <p>No Prescription Selected</p>
            )}
          </TabsContent>

          {/* 🔹 Inventory */}
          <TabsContent value="inventory">
            <Card>
              <CardHeader>
                <CardTitle>Medicine Inventory</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.category}</TableCell>
                        <TableCell>{item.stock}</TableCell>
                        <TableCell>${item.price}</TableCell>
                        <TableCell>
                          <Badge variant={getStockBadgeVariant(getStockStatus(item))}>
                            {getStockStatus(item)}
                          </Badge>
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

export default PharmacyDashboard;
