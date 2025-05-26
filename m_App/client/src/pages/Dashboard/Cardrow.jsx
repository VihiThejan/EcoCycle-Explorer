import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import CardComponent from "../../components/homecard/HomeCard";
import GroupIcon from "@mui/icons-material/Group";
import RouteIcon from "@mui/icons-material/Route";
import BeachAccessIcon from "@mui/icons-material/BeachAccess";
import EventIcon from "@mui/icons-material/Event";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

const CardRow = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRoutes: 0,
    totalDestinations: 0,
    totalEvents: 0,
    totalStaff: 0,
    activeUsers: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      setTimeout(() => {
        setStats({
          totalUsers: 1247,
          totalRoutes: 89,
          totalDestinations: 156,
          totalEvents: 24,
          totalStaff: 12,
          activeUsers: 234,
        });
      }, 1000);
    };

    fetchStats();
  }, []);

  const cardData = [
    {
      title: "Total Users",
      amount: stats.totalUsers.toLocaleString(),
      icon: <GroupIcon />,
      gradient: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
    },
    {
      title: "Active Users",
      amount: stats.activeUsers.toLocaleString(),
      icon: <TrendingUpIcon />,
      gradient: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
    },
    {
      title: "Cycling Routes",
      amount: stats.totalRoutes,
      icon: <RouteIcon />,
      gradient: "linear-gradient(135deg, #059669 0%, #047857 100%)",
    },
    {
      title: "Destinations",
      amount: stats.totalDestinations,
      icon: <BeachAccessIcon />,
      gradient: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
    },
    {
      title: "Cultural Events",
      amount: stats.totalEvents,
      icon: <EventIcon />,
      gradient: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
    },
    {
      title: "Staff Members",
      amount: stats.totalStaff,
      icon: <AdminPanelSettingsIcon />,
      gradient: "linear-gradient(135deg, #475569 0%, #334155 100%)",
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, 1fr)",
          md: "repeat(3, 1fr)",
          lg: "repeat(4, 1fr)",
          xl: "repeat(6, 1fr)",
        },
        gap: "16px",
        margin: "0 0 20px 0",
      }}
    >
      {cardData.map((data, index) => (
        <CardComponent
          key={index}
          title={data.title}
          amount={data.amount}
          icon={data.icon}
          gradient={data.gradient}
        />
      ))}
    </Box>
  );
};

export default CardRow;
