import jwt from "jsonwebtoken";

export const generateTokenAndSetCookie=(userId,res)=>{
      console.log("🔐 generateToken using secret:", process.env.JWT_SECRET);

    const token=jwt.sign({userId},process.env.JWT_SECRET,{
        expiresIn:'15d'
    })
    res.cookie("jwt",token,{
        maxAge:15*24*60*60*1000, //in milli-seconds
        httpOnly:true,  //prevents XSS attacks cross-site scripting attacks
        sameSite:"strict",  //CSRF attacks cross-site request forgery attacks
        secure:process.env.NODE_ENV !=="development",
    });
      console.log("✅ Token generated:", token);
}