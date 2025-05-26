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
        borderColor: "#04bd4e",
        backgroundColor: "rgba(4, 189, 78, 0.1)",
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
          "#04bd4e",
          "#2196F3",
          "#FF9800",
          "#9C27B0",
          "#E91E63",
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
        backgroundColor: "rgba(4, 189, 78, 0.8)",
        borderColor: "#04bd4e",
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
          padding: 20,
          usePointStyle: true,
        },
      },
    },
    scales: {
      y: {
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
      },
      x: {
        grid: {
          display: false,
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
          padding: 15,
          usePointStyle: true,
        },
      },
    },
    cutout: "60%",
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={8}>
        <Paper 
          sx={{ 
            p: 3, 
            borderRadius: "16px", 
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
            height: "400px"
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#333" }}>
            User Growth Trend
          </Typography>
          <Box sx={{ height: "320px" }}>
            <Line data={userGrowthData} options={chartOptions} />
          </Box>
        </Paper>
      </Grid>

      <Grid item xs={12} md={4}>
        <Paper 
          sx={{ 
            p: 3, 
            borderRadius: "16px", 
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
            height: "400px"
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#333" }}>
            Route Popularity
          </Typography>
          <Box sx={{ height: "320px" }}>
            <Doughnut data={routeUsageData} options={doughnutOptions} />
          </Box>
        </Paper>
      </Grid>

      <Grid item xs={12}>
        <Paper 
          sx={{ 
            p: 3, 
            borderRadius: "16px", 
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
            height: "350px"
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: "#333" }}>
            Weekly Activity
          </Typography>
          <Box sx={{ height: "270px" }}>
            <Bar data={monthlyActivityData} options={chartOptions} />
          </Box>
        </Paper>
      </Grid>
    </Grid>
  );
};

export default DashboardCharts;