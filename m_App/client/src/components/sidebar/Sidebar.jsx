import React, { useState } from "react";
import { styled, useTheme } from "@mui/material/styles";
import { useNavigate, useLocation } from "react-router-dom";
import Box from "@mui/material/Box";
import MuiDrawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Collapse from "@mui/material/Collapse";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DashboardIcon from "@mui/icons-material/Dashboard";
import RouteIcon from "@mui/icons-material/Route";
import HotelIcon from "@mui/icons-material/Hotel";
import EngineeringIcon from "@mui/icons-material/Engineering";
import PersonIcon from "@mui/icons-material/Person";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import LogoutIcon from "@mui/icons-material/Logout";
import BeachAccessIcon from '@mui/icons-material/BeachAccess';
import EventIcon from '@mui/icons-material/Event';
import GroupIcon from '@mui/icons-material/Group';
import SettingsIcon from '@mui/icons-material/Settings';
import AssessmentIcon from '@mui/icons-material/Assessment';

const drawerWidth = 280;

const openedMixin = (theme) => ({
  width: drawerWidth,
  transition: theme.transitions.create("width", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen,
  }),
  overflowX: "hidden",
});

const closedMixin = (theme) => ({
  transition: theme.transitions.create("width", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  overflowX: "hidden",
  width: `calc(${theme.spacing(7)} + 1px)`,
  [theme.breakpoints.up("sm")]: {
    width: `calc(${theme.spacing(8)} + 1px)`,
  }
});

const DrawerHeader = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: theme.spacing(0, 2),
  background: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
  color: "white",
  minHeight: "64px",
}));

const Drawer = styled(MuiDrawer)(({ theme, open }) => ({
  width: drawerWidth,
  flexShrink: 0,
  whiteSpace: "nowrap",
  boxSizing: "border-box",
  "& .MuiDrawer-paper": {
    background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
    borderRight: "1px solid #e2e8f0",
  },
  ...(open && {
    ...openedMixin(theme),
    "& .MuiDrawer-paper": {
      ...openedMixin(theme),
      background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
      borderRight: "1px solid #e2e8f0",
    },
  }),
  ...(!open && {
    ...closedMixin(theme),
    "& .MuiDrawer-paper": {
      ...closedMixin(theme),
      background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
      borderRight: "1px solid #e2e8f0",
    },
  }),
}));

const StyledListItemButton = styled(ListItemButton)(({ theme, active }) => ({
  margin: "4px 8px",
  borderRadius: "12px",
  transition: "all 0.3s ease",
  "&:hover": {
    backgroundColor: "#e0f2fe",
    transform: "translateX(4px)",
  },
  ...(active && {
    backgroundColor: "rgba(30, 58, 138, 0.1)",
    borderLeft: "4px solid #1e3a8a",
    "& .MuiListItemIcon-root": {
      color: "#1e3a8a",
    },
    "& .MuiListItemText-primary": {
      color: "#1e3a8a",
      fontWeight: 600,
    },
  }),
}));

const SectionHeader = styled(Typography)(({ theme }) => ({
  padding: "16px 16px 8px 16px",
  color: "#64748b",
  fontSize: "0.75rem",
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.5px",
}));

const Sidebar = ({ open, handleDrawerClose, handleLogout }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedSections, setExpandedSections] = useState({
    management: true,
    content: false,
    system: false,
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const mainRoutes = [
    { text: "Dashboard", icon: <DashboardIcon />, path: "/" },
    { text: "Analytics", icon: <AssessmentIcon />, path: "/analytics" },
  ];

  const managementRoutes = [
    { text: "User Management", icon: <PersonIcon />, path: "/user-management" },
    { text: "Staff Management", icon: <AdminPanelSettingsIcon />, path: "/addNewStaff" },
    { text: "Route Planner", icon: <RouteIcon />, path: "/addCyclingRoute" },
  ];

  const contentRoutes = [
    { text: "Attractions", icon: <BeachAccessIcon />, path: "/attractions" },
    { text: "Destinations", icon: <BeachAccessIcon />, path: "/destinations" },
    { text: "Cultural Events", icon: <EventIcon />, path: "/add-cultural-event" },
    { text: "Hotels", icon: <HotelIcon />, path: "/hotel-management" },
    { text: "Services", icon: <EngineeringIcon />, path: "/service-management" },
  ];

  const systemRoutes = [
    { text: "Settings", icon: <SettingsIcon />, path: "/settings" },
    { text: "Admin Management", icon: <AdminPanelSettingsIcon />, path: "/admin-management" },
  ];

  const isActive = (path) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path === "/" && location.pathname === "/dashboard") return true;
    return location.pathname === path;
  };

  const renderRoutes = (routes) => (
    routes.map(({ text, icon, path }) => (
      <ListItem key={text} disablePadding sx={{ display: "block" }}>
        <Tooltip title={!open ? text : ""} placement="right">
          <StyledListItemButton
            active={isActive(path)}
            sx={{ 
              justifyContent: open ? "initial" : "center",
              px: 2.5,
            }}
            onClick={() => navigate(path)}
          >
            <ListItemIcon sx={{ 
              minWidth: 0, 
              mr: open ? 3 : "auto", 
              justifyContent: "center",
              color: isActive(path) ? "#1e3a8a" : "#64748b",
            }}>
              {icon}
            </ListItemIcon>
            <ListItemText 
              primary={text} 
              sx={{ 
                opacity: open ? 1 : 0,
                "& .MuiListItemText-primary": {
                  fontSize: "0.875rem",
                  fontWeight: isActive(path) ? 600 : 400,
                }
              }} 
            />
          </StyledListItemButton>
        </Tooltip>
      </ListItem>
    ))
  );

  const renderExpandableSection = (title, routes, sectionKey) => (
    <>
      {open && <SectionHeader>{title}</SectionHeader>}
      <ListItem disablePadding sx={{ display: "block" }}>
        {open ? (
          <>
            <StyledListItemButton onClick={() => toggleSection(sectionKey)}>
              <ListItemIcon sx={{ minWidth: 0, mr: 3, justifyContent: "center", color: "#64748b" }}>
                <GroupIcon />
              </ListItemIcon>
              <ListItemText 
                primary={title}
                sx={{
                  "& .MuiListItemText-primary": {
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    color: "#334155",
                  }
                }}
              />
              {expandedSections[sectionKey] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </StyledListItemButton>
            <Collapse in={expandedSections[sectionKey]} timeout="auto" unmountOnExit>
              <List component="div" disablePadding sx={{ pl: 2 }}>
                {renderRoutes(routes)}
              </List>
            </Collapse>
          </>
        ) : (
          renderRoutes(routes)
        )}
      </ListItem>
    </>
  );

  return (
    <Drawer variant="permanent" open={open}>
      <DrawerHeader>
        {open && (
          <Typography variant="h6" sx={{ fontWeight: 600, color: "white" }}>
            EcoCycle Admin
          </Typography>
        )}
        <IconButton onClick={handleDrawerClose} sx={{ color: "white" }}>
          {theme.direction === "rtl" ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </IconButton>
      </DrawerHeader>
      
      <Box sx={{ overflow: "auto", flex: 1 }}>
        <List sx={{ pt: 2 }}>
          {renderRoutes(mainRoutes)}
        </List>
        
        <Divider sx={{ my: 2, mx: 2, backgroundColor: "#e2e8f0" }} />
        
        <List>
          {renderExpandableSection("Management", managementRoutes, "management")}
        </List>
        
        <Divider sx={{ my: 1, mx: 2, backgroundColor: "#e2e8f0" }} />
        
        <List>
          {renderExpandableSection("Content", contentRoutes, "content")}
        </List>
        
        <Divider sx={{ my: 1, mx: 2, backgroundColor: "#e2e8f0" }} />
        
        <List>
          {renderExpandableSection("System", systemRoutes, "system")}
        </List>
      </Box>

      <Box sx={{ borderTop: "1px solid #e2e8f0", p: 1 }}>
        <ListItem disablePadding>
          <Tooltip title={!open ? "Logout" : ""} placement="right">
            <StyledListItemButton 
              onClick={handleLogout} 
              sx={{ 
                justifyContent: open ? "initial" : "center",
                color: "#dc2626",
                "&:hover": {
                  backgroundColor: "#fef2f2",
                }
              }}
            >
              <ListItemIcon sx={{ 
                minWidth: 0, 
                mr: open ? 3 : "auto", 
                justifyContent: "center",
                color: "#dc2626",
              }}>
                <LogoutIcon />
              </ListItemIcon>
              <ListItemText 
                primary="Logout" 
                sx={{ opacity: open ? 1 : 0 }}
              />
            </StyledListItemButton>
          </Tooltip>
        </ListItem>
      </Box>
    </Drawer>
  );
};

export default Sidebar;