import React from "react";
import { styled } from "@mui/material/styles";
import MuiAppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import MenuIcon from "@mui/icons-material/Menu";
import Button from "@mui/material/Button";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import NotificationsIcon from "@mui/icons-material/Notifications";
import Badge from "@mui/material/Badge";
import { useAuth } from "../../context/AuthContext";

const AppBarStyled = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== "open",
})(({ theme, open }) => ({
  zIndex: theme.zIndex.drawer + 1,
  background: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
  boxShadow: "0 4px 20px 0 rgba(30, 58, 138, 0.15)",
  transition: theme.transitions.create(["width", "margin"], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  ...(open && {
    marginLeft: 280,
    width: `calc(100% - 280px)`,
    transition: theme.transitions.create(["width", "margin"], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  }),
}));

const AppBarComponent = ({ open, handleDrawerOpen, handleLogout }) => {
  const { user } = useAuth();

  return (
    <AppBarStyled position="fixed" open={open}>
      <Toolbar>
        <IconButton
          color="inherit"
          aria-label="open drawer"
          onClick={handleDrawerOpen}
          edge="start"
          sx={{ 
            marginRight: 5, 
            ...(open && { display: "none" }),
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
            }
          }}
        >
          <MenuIcon />
        </IconButton>
        
        <Typography variant="h6" noWrap sx={{ flexGrow: 1, fontWeight: 600 }}>
          EcoCycle Explorer - Admin Panel
        </Typography>
        
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <IconButton
            color="inherit"
            sx={{
              "&:hover": {
                backgroundColor: "rgba(255, 255, 255, 0.1)",
              }
            }}
          >
            <Badge badgeContent={3} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
          
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Avatar 
              sx={{ 
                width: 32, 
                height: 32, 
                bgcolor: "rgba(255, 255, 255, 0.2)",
                fontSize: "0.875rem"
              }}
            >
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </Avatar>
            <Typography variant="body2" sx={{ display: { xs: "none", sm: "block" } }}>
              {user?.name || "Admin"}
            </Typography>
          </Box>
          
          <Button 
            color="inherit" 
            onClick={handleLogout}
            sx={{
              borderRadius: "20px",
              px: 3,
              "&:hover": {
                backgroundColor: "rgba(255, 255, 255, 0.1)",
              }
            }}
          >
            Logout
          </Button>
        </Box>
      </Toolbar>
    </AppBarStyled>
  );
};

export default AppBarComponent;
