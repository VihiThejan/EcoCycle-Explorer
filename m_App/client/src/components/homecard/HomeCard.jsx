import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { styled } from "@mui/material/styles";

const StyledCard = styled(Box)(({ theme, gradient }) => ({
  background: gradient || "linear-gradient(135deg, #04bd4e 0%, #02a644 100%)",
  color: "#fff",
  borderRadius: "16px",
  padding: "24px",
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  minWidth: "280px",
  height: "120px",
  boxShadow: "0 8px 32px rgba(4, 189, 78, 0.3)",
  transition: "all 0.3s ease",
  position: "relative",
  overflow: "hidden",
  "&:hover": {
    transform: "translateY(-4px)",
    boxShadow: "0 12px 40px rgba(4, 189, 78, 0.4)",
  },
  "&::before": {
    content: '""',
    position: "absolute",
    top: 0,
    right: 0,
    width: "100px",
    height: "100px",
    background: "rgba(255, 255, 255, 0.1)",
    borderRadius: "50%",
    transform: "translate(30px, -30px)",
  },
}));

const IconContainer = styled(Box)({
  fontSize: "48px",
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
          variant="h6" 
          sx={{ 
            fontWeight: 600, 
            marginBottom: "8px",
            opacity: 0.9,
            fontSize: "0.875rem"
          }}
        >
          {title}
        </Typography>
        <Typography 
          variant="h4" 
          sx={{ 
            fontWeight: 700,
            fontSize: "2rem"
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
