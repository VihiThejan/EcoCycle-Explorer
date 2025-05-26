/* eslint-disable no-unused-vars */
import React from "react";
import { Typography, Box, Paper, Grid } from "@mui/material";
import { styled } from "@mui/material/styles";
import CardRow from "./Cardrow";
import DashboardCharts from "../../components/charts/DashboardCharts";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import PeopleIcon from "@mui/icons-material/People";
import RouteIcon from "@mui/icons-material/Route";
import EventIcon from "@mui/icons-material/Event";

const StyledContainer = styled(Box)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  width: "100%",
  minHeight: "100vh",
  backgroundColor: "#f8fafc",
  padding: "20px",
  gap: "20px",
  [theme.breakpoints.down('md')]: {
    padding: "16px",
    gap: "16px",
  },
}));

const WelcomeSection = styled(Paper)(({ theme }) => ({
  background: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
  color: "white",
  borderRadius: "16px",
  padding: "24px",
  marginBottom: "16px",
  position: "relative",
  overflow: "hidden",
  [theme.breakpoints.down('md')]: {
    padding: "20px",
  },
  "&::before": {
    content: '""',
    position: "absolute",
    top: "-40px",
    right: "-40px",
    width: "160px",
    height: "160px",
    background: "rgba(255, 255, 255, 0.1)",
    borderRadius: "50%",
  },
  "&::after": {
    content: '""',
    position: "absolute",
    bottom: "-80px",
    left: "-80px",
    width: "240px",
    height: "240px",
    background: "rgba(255, 255, 255, 0.05)",
    borderRadius: "50%",
  },
}));

const QuickStatsCard = styled(Paper)(({ theme }) => ({
  padding: "16px",
  borderRadius: "12px",
  textAlign: "center",
  transition: "transform 0.3s ease",
  "&:hover": {
    transform: "translateY(-2px)",
  },
}));

const Home = () => {
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const quickStats = [
    {
      title: "Today's Active Users",
      value: "234",
      icon: <PeopleIcon sx={{ fontSize: 28, color: "#1e3a8a" }} />,
      trend: "+12%",
    },
    {
      title: "New Routes Created",
      value: "8",
      icon: <RouteIcon sx={{ fontSize: 28, color: "#0284c7" }} />,
      trend: "+5%",
    },
    {
      title: "Upcoming Events",
      value: "12",
      icon: <EventIcon sx={{ fontSize: 28, color: "#059669" }} />,
      trend: "+3%",
    },
    {
      title: "Growth Rate",
      value: "18%",
      icon: <TrendingUpIcon sx={{ fontSize: 28, color: "#7c3aed" }} />,
      trend: "+2%",
    },
  ];

  return (
    <StyledContainer>
      {/* Welcome Section */}
      <WelcomeSection elevation={0}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            marginBottom: "8px",
            position: "relative",
            zIndex: 1,
            fontSize: { xs: "1.75rem", md: "2.125rem" },
          }}
        >
          Welcome to EcoCycle Explorer Admin
        </Typography>
        <Typography
          variant="h6"
          sx={{
            opacity: 0.9,
            marginBottom: "12px",
            position: "relative",
            zIndex: 1,
            fontSize: { xs: "1rem", md: "1.25rem" },
          }}
        >
          {currentDate}
        </Typography>
        <Typography
          variant="body1"
          sx={{
            opacity: 0.8,
            maxWidth: "600px",
            position: "relative",
            zIndex: 1,
            fontSize: { xs: "0.875rem", md: "1rem" },
          }}
        >
          Monitor your platform's performance, manage users and content, and track the growth of the EcoCycle Explorer community.
        </Typography>
      </WelcomeSection>

      {/* Main Stats Cards */}
      <CardRow />

      {/* Quick Stats */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {quickStats.map((stat, index) => (
          <Grid item xs={6} sm={3} key={index}>
            <QuickStatsCard>
              {stat.icon}
              <Typography variant="h5" sx={{ fontWeight: 700, my: 1, color: "#1e293b", fontSize: { xs: "1.25rem", md: "1.5rem" } }}>
                {stat.value}
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom sx={{ fontSize: "0.75rem" }}>
                {stat.title}
              </Typography>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: "#059669", 
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                  fontSize: "0.7rem",
                }}
              >
                <TrendingUpIcon sx={{ fontSize: 14 }} />
                {stat.trend}
              </Typography>
            </QuickStatsCard>
          </Grid>
        ))}
      </Grid>

      {/* Charts Section */}
      <DashboardCharts />

      {/* Recent Activity Summary */}
      <Paper 
        sx={{ 
          p: { xs: 2, md: 3 }, 
          borderRadius: "12px",
          mt: 2,
        }}
      >
        <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#1e293b", fontSize: "1.1rem" }}>
          Recent Activity Summary
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <Typography variant="h3" sx={{ color: "#1e3a8a", fontWeight: 700, fontSize: { xs: "1.75rem", md: "3rem" } }}>
                47
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ fontSize: "0.8rem" }}>
                New users this week
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <Typography variant="h3" sx={{ color: "#0284c7", fontWeight: 700, fontSize: { xs: "1.75rem", md: "3rem" } }}>
                23
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ fontSize: "0.8rem" }}>
                Routes created today
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <Typography variant="h3" sx={{ color: "#059669", fontWeight: 700, fontSize: { xs: "1.75rem", md: "3rem" } }}>
                156
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ fontSize: "0.8rem" }}>
                Total destinations
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Platform Insights */}
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, borderRadius: "12px", height: "200px" }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#1e293b", fontSize: "1rem" }}>
              Platform Health
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">Server Uptime</Typography>
                <Typography variant="body2" sx={{ color: "#059669", fontWeight: 600 }}>99.9%</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">API Response Time</Typography>
                <Typography variant="body2" sx={{ color: "#0284c7", fontWeight: 600 }}>120ms</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">Active Sessions</Typography>
                <Typography variant="body2" sx={{ color: "#1e3a8a", fontWeight: 600 }}>1,247</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">Error Rate</Typography>
                <Typography variant="body2" sx={{ color: "#dc2626", fontWeight: 600 }}>0.1%</Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, borderRadius: "12px", height: "200px" }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#1e293b", fontSize: "1rem" }}>
              User Engagement
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">Daily Active Users</Typography>
                <Typography variant="body2" sx={{ color: "#1e3a8a", fontWeight: 600 }}>892</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">Average Session Time</Typography>
                <Typography variant="body2" sx={{ color: "#059669", fontWeight: 600 }}>24m</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">Routes Completed</Typography>
                <Typography variant="body2" sx={{ color: "#7c3aed", fontWeight: 600 }}>156</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" color="textSecondary">User Satisfaction</Typography>
                <Typography variant="body2" sx={{ color: "#0284c7", fontWeight: 600 }}>4.8/5</Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </StyledContainer>
  );
};

export default Home;
