import React from "react";
import { Box, Typography, Paper, Grid } from "@mui/material";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const DashboardCharts = () => {
  const userGrowthData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "New Users",
        data: [65, 89, 120, 151, 189, 234],
        borderColor: "#1e3a8a",
        backgroundColor: "rgba(30, 58, 138, 0.1)",
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const routeUsageData = {
    labels: ["Coastal", "Mountain", "Urban", "Forest", "Cultural"],
    datasets: [
      {
        label: "Route Usage",
        data: [45, 32, 28, 38, 25],
        backgroundColor: [
          "#1e3a8a",
          "#0284c7",
          "#059669",
          "#7c3aed",
          "#dc2626",
        ],
        borderWidth: 0,
      },
    ],
  };

  const monthlyActivityData = {
    labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
    datasets: [
      {
        label: "Active Users",
        data: [120, 145, 167, 189],
        backgroundColor: "rgba(30, 58, 138, 0.8)",
        borderColor: "#1e3a8a",
        borderWidth: 1,
        borderRadius: 8,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          padding: 15,
          usePointStyle: true,
          font: {
            size: 12,
          },
        },
      },
    },
    scales: {
      y: {
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
        ticks: {
          font: {
            size: 11,
          },
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: {
            size: 11,
          },
        },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          padding: 10,
          usePointStyle: true,
          font: {
            size: 11,
          },
        },
      },
    },
    cutout: "65%",
  };

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} md={8}>
        <Paper 
          sx={{ 
            p: 2, 
            borderRadius: "12px", 
            height: "300px"
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#1e293b", fontSize: "1rem" }}>
            User Growth Trend
          </Typography>
          <Box sx={{ height: "240px" }}>
            <Line data={userGrowthData} options={chartOptions} />
          </Box>
        </Paper>
      </Grid>

      <Grid item xs={12} md={4}>
        <Paper 
          sx={{ 
            p: 2, 
            borderRadius: "12px", 
            height: "300px"
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#1e293b", fontSize: "1rem" }}>
            Route Popularity
          </Typography>
          <Box sx={{ height: "240px" }}>
            <Doughnut data={routeUsageData} options={doughnutOptions} />
          </Box>
        </Paper>
      </Grid>

      <Grid item xs={12}>
        <Paper 
          sx={{ 
            p: 2, 
            borderRadius: "12px", 
            height: "280px"
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#1e293b", fontSize: "1rem" }}>
            Weekly Activity
          </Typography>
          <Box sx={{ height: "220px" }}>
            <Bar data={monthlyActivityData} options={chartOptions} />
          </Box>
        </Paper>
      </Grid>
    </Grid>
  );
};

export default DashboardCharts;