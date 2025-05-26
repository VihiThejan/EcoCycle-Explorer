import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { styled } from "@mui/material/styles";

const StyledCard = styled(Box)(({ theme, gradient }) => ({
  background: gradient || "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
  color: "#fff",
  borderRadius: "16px",
  padding: "20px",
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  minWidth: "240px",
  height: "100px",
  boxShadow: "0 4px 20px rgba(30, 58, 138, 0.15)",
  transition: "all 0.3s ease",
  position: "relative",
  overflow: "hidden",
  "&:hover": {
    transform: "translateY(-2px)",
    boxShadow: "0 8px 25px rgba(30, 58, 138, 0.2)",
  },
  "&::before": {
    content: '""',
    position: "absolute",
    top: 0,
    right: 0,
    width: "80px",
    height: "80px",
    background: "rgba(255, 255, 255, 0.1)",
    borderRadius: "50%",
    transform: "translate(25px, -25px)",
  },
}));

const IconContainer = styled(Box)({
  fontSize: "40px",
  color: "rgba(255, 255, 255, 0.9)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1,
});

const ContentContainer = styled(Box)({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  flex: 1,
  zIndex: 1,
});

const CardComponent = ({ title, amount, icon, gradient }) => {
  return (
    <StyledCard gradient={gradient}>
      <ContentContainer>
        <Typography 
          variant="body2" 
          sx={{ 
            fontWeight: 500, 
            marginBottom: "4px",
            opacity: 0.8,
            fontSize: "0.75rem"
          }}
        >
          {title}
        </Typography>
        <Typography 
          variant="h4" 
          sx={{ 
            fontWeight: 700,
            fontSize: "1.75rem"
          }}
        >
          {amount}
        </Typography>
      </ContentContainer>
      <IconContainer>
        {icon}
      </IconContainer>
    </StyledCard>
  );
};

export default CardComponent;
