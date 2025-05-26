import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import { styled, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Sidebar from "./components/sidebar/Sidebar";
import AppBarComponent from "./components/appbar/Appbar";
import Home from "./pages/Dashboard/home";
import SignIn from "./pages/SignIn";
import UserProfileTesting from "./pages/Profile";
import UserManagement from "./pages/User_Management/UserManagement";
import UserProfile from "./components/User/UserProfile/UserProfile";
import AddDestination from "./pages/DestinationsManagement/AddDestination";
import AddCulturalEvent from './pages/AddData/AddCulturalEvent';
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Destinations from "./pages/DestinationsManagement/Destinations";
import NewStaff from "./pages/AddNewStaff";
import { useAuth } from "./context/AuthContext";
import RoutePlanner from "./pages/RoutePlanner/RoutePlanner";
import ViewDestination from "./pages/DestinationsManagement/ViewDestination";
import "leaflet/dist/leaflet.css";
import AddCyclingRoute from './pages/AddCyclingRoute';
import SuperAdminSetup from "./components/SuperAdminSetup/SuperAdminSetup";
import { checkSuperAdminExists } from "./api/auth";
import { CircularProgress, Typography } from "@mui/material";
import AttractionManagement from "./pages/AttractionManagement/AttractionManagement";
import AddEditAttraction from "./pages/AttractionManagement/AddEditAttraction";
import ViewAttraction from "./pages/AttractionManagement/ViewAttraction";

const DrawerHeader = styled("div")(({ theme }) => ({
  ...theme.mixins.toolbar,
}));

const App = () => {
  const { isLoggedIn, logout, loading } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [open, setOpen] = useState(!isMobile);
  const [superAdminExists, setSuperAdminExists] = useState(null);
  const [checkingSetup, setCheckingSetup] = useState(true);

  const handleDrawerOpen = () => setOpen(true);
  const handleDrawerClose = () => setOpen(false);

  // Close sidebar on mobile when route changes
  useEffect(() => {
    if (isMobile) {
      setOpen(false);
    } else {
      setOpen(true);
    }
  }, [isMobile]);

  useEffect(() => {
    checkSetupStatus();
  }, []);

  const checkSetupStatus = async () => {
    try {
      const result = await checkSuperAdminExists();
      setSuperAdminExists(result.exists);
    } catch (error) {
      console.error("Error checking superadmin status:", error);
      toast.error("Failed to check setup status");
    } finally {
      setCheckingSetup(false);
    }
  };

  const handleSuperAdminSetupComplete = () => {
    setSuperAdminExists(true);
    toast.success("SuperAdmin created successfully! Please sign in.");
  };

  if (loading || checkingSetup) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          flexDirection: "column",
        }}
      >
        <CircularProgress color="primary" size={60} />
        <Typography sx={{ mt: 2 }}>Loading...</Typography>
      </Box>
    );
  }

  if (superAdminExists === false) {
    return (
      <Router>
        <ToastContainer />
        <SuperAdminSetup onComplete={handleSuperAdminSetupComplete} />
      </Router>
    );
  }

  return (
    <Router>
      <ToastContainer />
      <Routes>
        <Route path="/login" element={<SignIn />} />

        {isLoggedIn ? (
          <Route
            path="*"
            element={
              <Box sx={{ display: "flex", width: "100%" }}>
                <CssBaseline />
                <AppBarComponent
                  open={open}
                  handleDrawerOpen={handleDrawerOpen}
                  handleLogout={logout}
                />
                <Sidebar
                  open={open}
                  handleDrawerClose={handleDrawerClose}
                  handleLogout={logout}
                />
                <Box 
                  component="main" 
                  sx={{ 
                    width: "100%", 
                    flexGrow: 1, 
                    p: { xs: 2, md: 3 },
                    transition: theme.transitions.create('margin', {
                      easing: theme.transitions.easing.sharp,
                      duration: theme.transitions.duration.leavingScreen,
                    }),
                  }}
                >
                  <DrawerHeader />
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/dashboard" element={<Home />} />
                    <Route path="/profile" element={<UserProfileTesting />} /> 
                    <Route path="/user-management" element={<UserManagement />} />
                    <Route path="/user-management/profile/:id" element={<UserProfile />} />
                    <Route path="/routePlanner" element={<RoutePlanner />} />
                    <Route path="/destinations" element={<Destinations />} />
                    <Route path="/addDestination" element={<AddDestination />} />
                    <Route path="/viewDestination/:destinationId" element={<ViewDestination />} />
                    <Route path="/addCyclingRoute" element={<AddCyclingRoute />} />
                    <Route path="/add-cycling-route" element={<AddCyclingRoute />} />
                    <Route path="/add-cultural-event" element={<AddCulturalEvent />} />
                    <Route path="/addNewStaff" element={<NewStaff />} />
                    <Route path="/attractions" element={<AttractionManagement />} />
                    <Route path="/attractions/add" element={<AddEditAttraction />} />
                    <Route path="/attractions/edit/:id" element={<AddEditAttraction />} />
                    <Route path="/attractions/view/:id" element={<ViewAttraction />} />
                  </Routes>
                </Box>
              </Box>
            }
          />
        ) : (
          <Route path="*" element={<Navigate to="/login" replace />} />
        )}
      </Routes>
    </Router>
  );
};

export default App;
