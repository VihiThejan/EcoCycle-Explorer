import jwt from "jsonwebtoken";
import nodemailer from 'nodemailer';
import smtpTransport from 'nodemailer-smtp-transport';

// MARK: Token
export const generateToken = (user) => {
    const payload = {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        mobile: user.mobile,
        email: user.email,
    };
    const options = {
        expiresIn: "365d",
        issuer: "jk",
    };
    return jwt.sign(payload, process.env.JWT_SECRET, options);
};

// MARK: Email
export const sendEmail = async (emailAddress, subject, content) => {
  try{
    if (!emailAddress || typeof emailAddress !== 'string' || emailAddress.trim() === '') {
      console.error("❌ Invalid email address provided to sendEmail:", emailAddress);
      throw new Error("No valid email address provided");
    }
  
    console.log("📨 Sending email to:", emailAddress);
  
    const transporter = nodemailer.createTransport(
      smtpTransport({
        service: 'gmail',
        host: 'smtp.gmail.com',
        port: 587,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS, 
        },
        secure: true,
        connectionTimeout: 20000, // 10 seconds
        socketTimeout: 15000,    // 15 seconds
        greetingTimeout: 10000     // 5 seconds
      }),
    );
  
    const mail = 'janithkbusiness@gmail.com'
  
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: `${emailAddress}`,
      subject: subject,
      html: content,
    };
  
    const info = await transporter.sendMail(mailOptions);
    console.log("📧 Email sent, response:", info.response);
  
    if (info.response) {
      return { message: 'Verification OTP email sent!' };
    } else {
      return { message: 'Verification OTP email not sent!' };
    }

  }catch(error){
    console.log("error in mail:"+error.message);
  }
};

//bot testing



