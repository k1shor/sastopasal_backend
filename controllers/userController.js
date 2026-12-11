const UserModel = require("../models/userModel")
const TokenModel = require("../models/tokenModel")
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const { emailSender } = require("../middlewares/emailSender")
const saltRound = 10
const jwt = require('jsonwebtoken')

//register
exports.register = async (req, res) => {
    //destructuring req.body
    const {username, email, password, accountType } = req.body

    const role = accountType === "seller" ? 2 : 0;

    if (!["customer", "seller"].includes(accountType)) {
            return res.status(400).json({
                error: "Select Customer or Seller account type"
            });
        }

    //check if username ia availabe or not
    let userNameExists = await UserModel.findOne({username})
    if(userNameExists){
        return res.status(400).json({error: "Username not available"})
    }

    // check if email is already registered
    let emailExists = await UserModel.findOne({email})
    if(emailExists){
        return res.status(400).json({error: "Email already registered"})
    }

    //  encrypt password
    let salt = await bcrypt.genSalt(saltRound)
    let hashpassword = await bcrypt.hash(password, salt)

    // add user
    let userToRegister = await UserModel.create({
        username,
        email,
        password: hashpassword,
        role: role,
        sellerStatus: accountType === "seller"
                ? "pending"
                : "not_applicable"

    })
    if(!userToRegister){
        return res.status(400).json({error: "Failed to register"})
    }

    // generatee verification token 
    const tokenObj = await TokenModel.create({
        token: crypto.randomBytes(16).toString('hex'),
        user: userToRegister._id
    })

    // send it in email
    const URL = `http://localhost:5000/api/verify/${tokenObj.token}`

    emailSender({
        from: 'noreply@something.com',
        to: email,
        subject: 'Verfication email',
        text: `Click on the following link to verify your account
        .${URL}`,
        html: `<a href = '${URL}'> <button>Verify Now</button> </a>`
    })
  
    // send message to user without exposing password
    const { password: _, ...safeUser } = userToRegister.toObject();

    res.status(201).json({
        user: safeUser,
        message: "User Registered Successfully",
        success: true
    });
}

//verify account
exports.verifyAccout = async(req, res) =>{
    //check if token is valid or not 
    let tokenObj = await TokenModel.findOne({token: req.params.token})
    if(!tokenObj){
        return res.status(400).json({error: "Invalid token or token may have expired"})
    }

    //find user associated with token
    let userToVerify = await UserModel.findById(tokenObj.user)
    if(!userToVerify){
              return res.status(400).json({error: "User not found"})
    }

    //check if user is already verified
    if(userToVerify.isVerified){
              return res.status(400).json({error: "User already verified"})
    }

    //verify user and save
    userToVerify.isVerified = true
    userToVerify = await userToVerify.save()
    if(!userToVerify){
         return res.status(400).json({error: "Failed to verify"})
    }

    //send message to user
     res.send({message: "User verified sucessfully"})
}

//resend verfication
exports.resendVerification = async(req, res) =>{
    //check if email is registered or not
    let user = await UserModel.findOne({email: req.body.email})
    if(!user){
        return res.status(400).json({error: "Email not registered"})
    }

    //check if user is already verified
    if(user.isVerified){
        return res.status(400).json({error: "User already verified"})
    }

    //generate verification token
     const tokenObj = await TokenModel.create({
        token: crypto.randomBytes(16).toString('hex'),
        user: user._id
    })
    if(!tokenObj){
         return res.status(400).json({error: "Something went wrong"})
    }

    //send token in email
    const URL = `http://localhost:5000/api/verify/${tokenObj.token}`

    emailSender({
        from: 'noreply@something.com',
        to: user.email,
        subject: 'Re-Verfication email',
        text: `Click on the following link to verify your account
        .${URL}`,
        html: `<a href = '${URL}'> <button>Re-Verify Now</button> </a>`
    })

    //send message to user
     res.send({message: "Email verification link has been sent to your email"})
}


// get all users
exports.getAllUsers = async (req, res) => {
    try {
        let users = await UserModel.find().select("-password");

        if (!users) {
            return res.status(400).json({
                error: "Something went wrong"
            });
        }

        res.status(200).json(users);

    } catch (error) {
        return res.status(500).json({
            error: "Something went wrong"
        });
    }
};

// get user details
exports.getUserDetails = async (req, res) => {
    try {
        let user = await UserModel.findById(req.params.id)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        return res.status(500).json({
            error: "Something went wrong"
        });
    }
};



// update user
exports.updateUser = async (req, res) => {
    try {
        const { username, address, phone, role, verify } = req.body;

        // Only Admin can change role or verification status
        if (
            (role !== undefined || verify !== undefined) &&
            req.user.role !== 1
        ) {
            return res.status(403).json({
                error: "Only Admin can change role or verification status"
            });
        }

        // Validate role if provided
        if (role !== undefined && ![0, 1, 2].includes(Number(role))) {
            return res.status(400).json({
                error: "Invalid role. Use 0 for Customer, 1 for Admin, or 2 for Seller"
            });
        }

        let user = await UserModel.findByIdAndUpdate(
            req.params.id,
            {
                username,
                address,
                phone,
                ...(role !== undefined && { role: Number(role) }),
                ...(verify !== undefined && { isVerified: verify })
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        return res.status(500).json({
            error: "Something went wrong"
        });
    }
};


// delete user
exports.deleteUser = async (req, res) => {
    try {
        let deletedUser = await UserModel.findByIdAndDelete(req.params.id)
            .select("-password");

        if (!deletedUser) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        res.status(200).json({
            message: "User deleted successfully",
            deletedUser,
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            error: "Something went wrong"
        });
    }
};

//forget password
exports.forgetPassword = async(req, res) => {
    //check if email is registered or not
    let user = await UserModel.findOne({email: req.body.email})
    if(!user){
     return res.status(400).json({error:"Email not found"})
    }

    //generate token to reset password
    let tokenObj = await TokenModel.create({
        token: crypto.randomBytes(24).toString('hex'),
        user: user._id
    })
    if(!tokenObj){
        return res.status(400).json({error:"Something went wrong"})
    }

    //send token in email
    const URL = `http://localhost:5000/api/resetpassword/${tokenObj.token}`
    emailSender({
        from: 'noreply@something.com',
        to: user.email,
        subject: 'Password reset email',
        text: `Click on the following link to rest your account.${URL}`,
        html: `<a href = '${URL}'> <button>Reset password</button> </a>`
    })


    //send message to user
      res.send({message:"Password reset link has been sent to your email"})
}

//reset password
exports.resetPassword = async(req, res)=>{
    //check if token is valid or not
    let tokenObj = await TokenModel.findOne({token: req.params.token})

    if(!tokenObj){
        return res.status(400).json({error:"Invalid token or token may have expired"})
    }

    //find user
    let user = await UserModel.findById(tokenObj.user)
    if(!user){
         return res.status(400).json({error:"User not found"})
    }

    //encrypt password
    let salt = await bcrypt.genSalt(saltRound)
    let hashedPassword = await bcrypt.hash(req.body.password, salt)

    //update password and save user
    user.password = hashedPassword
    user = await user.save()
    if(!user){
        return res.status(400).json({error:"User not found"})
    }

    //send message to user
    res.send({message: "Password reset successfully"})
}



// login
exports.login = async (req, res) => {

    const { email, password } = req.body;

    // Check if email is registered
    let user = await UserModel.findOne({ email });

    if (!user) {
        return res.status(400).json({
            error: "Email not registered"
        });
    }

    // Check if password is correct
    let passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
        return res.status(400).json({
            error: "Email and password do not match"
        });
    }

    // Check if user is verified
    if (!user.isVerified) {
        return res.status(400).json({
            error: "User not verified"
        });
    }

    // Generate login token
    let token = jwt.sign({
        username: user.username,
        email: user.email,
        role: user.role,
        _id: user._id,
        sellerStatus: user.sellerStatus
    }, process.env.JWT_SECRET, {
        expiresIn: "24h"
    });

    // Send login token and user information to frontend
    res.status(200).json({
        token,
        message: "Login Successful",
        user: {
            _id: user._id,
            username: user.username,
            role: user.role,
            email: user.email,
            sellerStatus: user.sellerStatus
        }
    });
};


// Get pending seller applications
exports.getPendingSellerApplications = async (req, res) => {
    try {
        const sellers = await UserModel.find({
            role: 2,
            sellerStatus: "pending"
        })
        .select("-password")
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: sellers.length,
            sellers
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve seller applications"
        });
    }
};


// Approve or reject seller application
exports.updateSellerApplicationStatus = async (req, res) => {
    try {
        const { sellerStatus } = req.body;

        if (!["approved", "rejected"].includes(sellerStatus)) {
            return res.status(400).json({
                success: false,
                message: "Seller status must be approved or rejected"
            });
        }

        const seller = await UserModel.findOne({
            _id: req.params.id,
            role: 2
        });

        if (!seller) {
            return res.status(404).json({
                success: false,
                message: "Seller not found"
            });
        }

        if (seller.sellerStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This seller application is not pending"
            });
        }

        if (sellerStatus === "approved" && !seller.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Seller must verify their email before approval"
            });
        }

        seller.sellerStatus = sellerStatus;
        await seller.save();

        const { password, ...safeSeller } = seller.toObject();

        res.status(200).json({
            success: true,
            message: `Seller application ${sellerStatus} successfully`,
            seller: safeSeller
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update seller application",
            error: error.message
        });
    }
};