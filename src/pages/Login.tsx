// "use client";

// import { useState } from "react";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { useToast } from "@/hooks/use-toast";
// import { Stethoscope, UserCog, Users, FlaskConical, Pill, User } from "lucide-react";

// import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
// import { db } from "@/lib/firebase";
// import { doc, getDoc } from "firebase/firestore";

// const roles = [
//   { value: "admin", label: "Admin", icon: UserCog, route: "/admin" },
//   { value: "receptionist", label: "Receptionist", icon: Users, route: "/receptionist" },
//   { value: "doctor", label: "Doctor", icon: Stethoscope, route: "/doctor" },
//   { value: "laboratory", label: "Laboratory", icon: FlaskConical, route: "/laboratory" },
//   { value: "pharmacy", label: "Medicine Store", icon: Pill, route: "/pharmacy" },
//   { value: "patient", label: "Patient", icon: User, route: "/patient" },
// ];

// const Login = () => {
//   const [selectedRole, setSelectedRole] = useState("");
//   const [credentials, setCredentials] = useState({ email: "", password: "" });
//   const { toast } = useToast();
//   const auth = getAuth();

//   const handleLogin = async (e: React.FormEvent) => {
//     e.preventDefault();

//     if (!selectedRole) {
//       toast({ title: "Error", description: "Please select a role", variant: "destructive" });
//       return;
//     }

//     if (!credentials.email || !credentials.password) {
//       toast({
//         title: "Error",
//         description: "Please enter email and password",
//         variant: "destructive",
//       });
//       return;
//     }

//     try {
//       // Sign in with Firebase Auth
//       const userCredential = await signInWithEmailAndPassword(auth, credentials.email, credentials.password);
//       const user = userCredential.user;

//       // Fetch role info from Firestore
//       const userDocRef = doc(db, "users", user.uid);
//       const userSnap = await getDoc(userDocRef);

//       if (!userSnap.exists()) {
//         toast({ title: "Login Failed", description: "User profile not found", variant: "destructive" });
//         return;
//       }

//       const userData = userSnap.data() as any;

//       if (userData.role !== selectedRole) {
//         toast({ title: "Login Failed", description: `User is not a ${selectedRole}`, variant: "destructive" });
//         return;
//       }

//       // Redirect to role route
//       const roleConfig = roles.find((r) => r.value === userData.role);
//       if (roleConfig) {
//         toast({ title: "Welcome", description: `Hello ${userData.name} (${userData.role})` });
//         window.location.href = roleConfig.route;
//       }

//     } catch (error: any) {
//       toast({ title: "Login Failed", description: error.message, variant: "destructive" });
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-accent p-4">
//       <Card className="w-full max-w-md shadow-strong">
//         <CardHeader className="text-center space-y-4">
//           <div className="mx-auto w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center">
//             <Stethoscope className="w-8 h-8 text-white" />
//           </div>
//           <div>
//             <CardTitle className="text-2xl font-bold text-primary">MedCenter Portal</CardTitle>
//             <CardDescription className="text-muted-foreground">
//               Medical Center Management System
//             </CardDescription>
//           </div>
//         </CardHeader>
//         <CardContent>
//           <form onSubmit={handleLogin} className="space-y-6">
//             <div className="space-y-2">
//               <Label htmlFor="role">Select Role</Label>
//               <Select value={selectedRole} onValueChange={setSelectedRole}>
//                 <SelectTrigger>
//                   <SelectValue placeholder="Choose your role" />
//                 </SelectTrigger>
//                 <SelectContent>
//                   {roles.map((role) => {
//                     const Icon = role.icon;
//                     return (
//                       <SelectItem key={role.value} value={role.value}>
//                         <div className="flex items-center gap-2">
//                           <Icon className="w-4 h-4" />
//                           {role.label}
//                         </div>
//                       </SelectItem>
//                     );
//                   })}
//                 </SelectContent>
//               </Select>
//             </div>

//             {selectedRole && (
//               <>
//                 <div className="space-y-2">
//                   <Label htmlFor="email">Email</Label>
//                   <Input
//                     id="email"
//                     type="email"
//                     value={credentials.email}
//                     onChange={(e) => setCredentials((prev) => ({ ...prev, email: e.target.value }))}
//                     placeholder="Enter your email"
//                     required
//                   />
//                 </div>

//                 <div className="space-y-2">
//                   <Label htmlFor="password">Password</Label>
//                   <Input
//                     id="password"
//                     type="password"
//                     value={credentials.password}
//                     onChange={(e) => setCredentials((prev) => ({ ...prev, password: e.target.value }))}
//                     placeholder="Enter your password"
//                     required
//                   />
//                 </div>

//                 <Button type="submit" className="w-full bg-gradient-primary hover:bg-primary-hover">
//                   Sign In
//                 </Button>
//               </>
//             )}
//           </form>
//         </CardContent>
//       </Card>
//     </div>
//   );
// };

// export default Login;

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Stethoscope, UserCog, Users, FlaskConical, Pill, User } from "lucide-react";

import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";

type UserDoc = {
  name: string;
  email?: string;
  password?: string;
  role: string;
  mrn?: string;
  phone?: string;
};

const roles = [
  { value: "admin", label: "Admin", icon: UserCog, route: "/admin" },
  { value: "receptionist", label: "Receptionist", icon: Users, route: "/receptionist" },
  { value: "doctor", label: "Doctor", icon: Stethoscope, route: "/doctor" },
  { value: "laboratory", label: "Laboratory", icon: FlaskConical, route: "/laboratory" },
  { value: "pharmacy", label: "Medicine Store", icon: Pill, route: "/pharmacy" },
  { value: "patient", label: "Patient", icon: User, route: "/patient" },
];

const Login = () => {
  const [selectedRole, setSelectedRole] = useState("");
  const [credentials, setCredentials] = useState({ identifier: "", password: "" });
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRole) {
      toast({ title: "Error", description: "Please select a role", variant: "destructive" });
      return;
    }

    if (!credentials.identifier || !credentials.password) {
      toast({
        title: "Error",
        description: "Please enter all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      let emailToUse = credentials.identifier;

      // For patients, identifier is MRN. Fetch email from Firestore first.
      if (selectedRole === "patient") {
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("mrn", "==", credentials.identifier));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
          toast({ title: "Login Failed", description: "Patient not found", variant: "destructive" });
          return;
        }

        const patient = snapshot.docs[0].data() as UserDoc;
        emailToUse = patient.email || ""; // use email to authenticate
        if (!emailToUse) {
          toast({ title: "Login Failed", description: "No email registered for this patient", variant: "destructive" });
          return;
        }
      }

      // Firebase Auth login
      const userCredential = await signInWithEmailAndPassword(auth, emailToUse, credentials.password);
      const user = userCredential.user;

      // Fetch user document from Firestore
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", emailToUse));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        toast({ title: "Login Failed", description: "User profile not found", variant: "destructive" });
        return;
      }

      const userData = snapshot.docs[0].data() as UserDoc;

      if (userData.role !== selectedRole) {
        toast({ title: "Login Failed", description: `User is not a ${selectedRole}`, variant: "destructive" });
        return;
      }

      // Store user info in localStorage for dashboard
      localStorage.setItem("currentUser", JSON.stringify({
        uid: user.uid,
        name: userData.name,
        role: userData.role,
        email: userData.email,
        mrn: userData.mrn || null
      }));

      toast({ title: "Welcome", description: `Hello ${userData.name} (${userData.role})` });

      // Redirect based on role
      const roleConfig = roles.find((r) => r.value === userData.role);
      if (roleConfig) window.location.href = roleConfig.route;

    } catch (err: any) {
      console.error(err);
      toast({ title: "Login Failed", description: err.message || "Invalid credentials", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-accent p-4">
      <Card className="w-full max-w-md shadow-strong">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-primary">MedCenter Portal</CardTitle>
            <CardDescription className="text-muted-foreground">
              Medical Center Management System
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="role">Select Role</Label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose your role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => {
                    const Icon = role.icon;
                    return (
                      <SelectItem key={role.value} value={role.value}>
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          {role.label}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {selectedRole && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="identifier">
                    {selectedRole === "patient" ? "MRN (Medical Record Number)" : "Email"}
                  </Label>
                  <Input
                    id="identifier"
                    type="text"
                    value={credentials.identifier}
                    onChange={(e) => setCredentials((prev) => ({ ...prev, identifier: e.target.value }))}
                    placeholder={selectedRole === "patient" ? "Enter your MRN" : "Enter your email"}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">{selectedRole === "patient" ? "Password" : "Password"}</Label>
                  <Input
                    id="password"
                    type="password"
                    value={credentials.password}
                    onChange={(e) => setCredentials((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="Enter password"
                    required
                  />
                </div>

                <Button type="submit" className="w-full bg-gradient-primary hover:bg-primary-hover">
                  Sign In
                </Button>
              </>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
