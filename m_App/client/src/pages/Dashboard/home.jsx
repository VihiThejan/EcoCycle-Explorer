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
  backgroundColor: "#f8fffe",
  padding: "24px",
  gap: "24px",
}));

const WelcomeSection = styled(Paper)(({ theme }) => ({
  background: "linear-gradient(135deg, #04bd4e 0%, #02a644 100%)",
  color: "white",
  borderRadius: "20px",
  padding: "32px",
  marginBottom: "24px",
  position: "relative",
  overflow: "hidden",
  "&::before": {
    content: '""',
    position: "absolute",
    top: "-50px",
    right: "-50px",
    width: "200px",
    height: "200px",
    background: "rgba(255, 255, 255, 0.1)",
    borderRadius: "50%",
  },
  "&::after": {
    content: '""',
    position: "absolute",
    bottom: "-100px",
    left: "-100px",
    width: "300px",
    height: "300px",
    background: "rgba(255, 255, 255, 0.05)",
    borderRadius: "50%",
  },
}));

const QuickStatsCard = styled(Paper)(({ theme }) => ({
  padding: "20px",
  borderRadius: "16px",
  textAlign: "center",
  boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
  transition: "transform 0.3s ease",
  "&:hover": {
    transform: "translateY(-4px)",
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
      icon: <PeopleIcon sx={{ fontSize: 32, color: "#04bd4e" }} />,
      trend: "+12%",
    },
    {
      title: "New Routes Created",
      value: "8",
      icon: <RouteIcon sx={{ fontSize: 32, color: "#2196F3" }} />,
      trend: "+5%",
    },
    {
      title: "Upcoming Events",
      value: "12",
      icon: <EventIcon sx={{ fontSize: 32, color: "#FF9800" }} />,
      trend: "+3%",
    },
    {
      title: "Growth Rate",
      value: "18%",
      icon: <TrendingUpIcon sx={{ fontSize: 32, color: "#9C27B0" }} />,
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
          }}
        >
          Welcome to EcoCycle Explorer Admin
        </Typography>
        <Typography
          variant="h6"
          sx={{
            opacity: 0.9,
            marginBottom: "16px",
            position: "relative",
            zIndex: 1,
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
          }}
        >
          Monitor your platform's performance, manage users and content, and track the growth of the EcoCycle Explorer community.
        </Typography>
      </WelcomeSection>

      {/* Main Stats Cards */}
      <CardRow />

      {/* Quick Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {quickStats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <QuickStatsCard>
              {stat.icon}
              <Typography variant="h4" sx={{ fontWeight: 700, my: 1, color: "#333" }}>
                {stat.value}
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                {stat.title}
              </Typography>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: "#04bd4e", 
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                }}
              >
                <TrendingUpIcon sx={{ fontSize: 16 }} />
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
          p: 3, 
          borderRadius: "16px", 
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)" 
        }}
      >
        <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#333" }}>
          Recent Activity Summary
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <Typography variant="h3" sx={{ color: "#04bd4e", fontWeight: 700 }}>
                47
              </Typography>
              <Typography variant="body2" color="textSecondary">
                New users this week
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <Typography variant="h3" sx={{ color: "#2196F3", fontWeight: 700 }}>
                23
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Routes created today
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <Typography variant="h3" sx={{ color: "#FF9800", fontWeight: 700 }}>
                156
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Total destinations
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </StyledContainer>
  );
};

export default Home;
