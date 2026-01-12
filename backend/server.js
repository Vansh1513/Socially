import express from "express";
import path from "path";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import {v2 as cloudinary} from "cloudinary"; 

import authRoutes from './routes/auth.route.js';
import connectMongoDB from "./db/connectMongoDB.js";
import userRoutes from './routes/user.route.js';
import postRoutes from './routes/post.route.js';
import notificationRoutes from './routes/notification.route.js';

import cors from "cors";


dotenv.config();
cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET,
});
const app=express();
const PORT=process.env.PORT || 5000;
const __dirname=path.resolve();

app.use(express.json({limit:"5mb"}));
app.use(express.urlencoded({extended:true}));  //use to parse form data encoded
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

app.use("/api/auth",authRoutes);
app.use("/api/users",userRoutes);
app.use("/api/posts",postRoutes);
app.use("/api/notifications",notificationRoutes);
//Production Block
if (process.env.NODE_ENV === "production") {
  const frontendDist = path.join(__dirname, "frontend", "dist");

  // Serve static files
  app.use(express.static(frontendDist));

  // Catch-all route
  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"), (err) => {
      if (err) {
        console.error(err);
        res.status(500).send(err);
      }
    });
  });
}


app.listen(PORT,()=>{
    console.log(`Server is running on port:${PORT}`);
    connectMongoDB();
});