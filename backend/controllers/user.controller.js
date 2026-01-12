import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

// models
import Notification from "../models/notification.model.js";
import User from "../models/user.model.js";

export const getUserProfile = async (req, res) => {
	const { username } = req.params;

	try {
		const user = await User.findOne({ username }).select("-password");
		if (!user) return res.status(404).json({ message: "User not found" });

		res.status(200).json(user);
	} catch (error) {
		console.log("Error in getUserProfile: ", error.message);
		res.status(500).json({ error: error.message });
	}
};

export const followUnfollowUser = async (req, res) => {
	try {
		const { id } = req.params;

		// ✅ SAFETY CHECK
		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({ error: "Invalid user id" });
		}

		if (id === req.user._id.toString()) {
			return res.status(400).json({ error: "You can't follow/unfollow yourself" });
		}

		const userToModify = await User.findById(id);
		const currentUser = await User.findById(req.user._id);

		if (!userToModify || !currentUser) {
			return res.status(404).json({ error: "User not found" });
		}

		const isFollowing = currentUser.following.includes(id);

		if (isFollowing) {
			// Unfollow
			await User.findByIdAndUpdate(id, {
				$pull: { followers: req.user._id },
			});
			await User.findByIdAndUpdate(req.user._id, {
				$pull: { following: id },
			});

			return res.status(200).json({ message: "User unfollowed successfully" });
		} else {
			// Follow
			await User.findByIdAndUpdate(id, {
				$push: { followers: req.user._id },
			});
			await User.findByIdAndUpdate(req.user._id, {
				$push: { following: id },
			});

			await Notification.create({
				type: "follow",
				from: req.user._id,
				to: userToModify._id,
			});

			return res.status(200).json({ message: "User followed successfully" });
		}
	} catch (error) {
		console.log("Error in followUnfollowUser:", error.message);
		return res.status(500).json({ error: "Internal Server Error" });
	}
};

export const getSuggestedUsers = async (req, res) => {
	try {
		const userId = req.user._id;

		const usersFollowedByMe = await User.findById(userId).select("following");

		const users = await User.aggregate([
			{
				$match: {
					_id: { $ne: userId },
				},
			},
			{ $sample: { size: 10 } },
		]);

		// 1,2,3,4,5,6,
		const filteredUsers = users.filter((user) => !usersFollowedByMe.following.includes(user._id));
		const suggestedUsers = filteredUsers.slice(0, 4);

		suggestedUsers.forEach((user) => (user.password = null));

		res.status(200).json(suggestedUsers);
	} catch (error) {
		console.log("Error in getSuggestedUsers: ", error.message);
		res.status(500).json({ error: error.message });
	}
};

export const updateUser = async (req, res) => {
	try {
		const userId = req.user._id;

		const {
			fullName,
			username,
			email,
			bio,
			link,
			currentPassword,
			newPassword,
		} = req.body;

		const user = await User.findById(userId);
		if (!user) return res.status(404).json({ error: "User not found" });

		// 🔐 Password change
		if (currentPassword && newPassword) {
			const isMatch = await bcrypt.compare(currentPassword, user.password);
			if (!isMatch) {
				return res.status(400).json({ error: "Current password incorrect" });
			}
			user.password = await bcrypt.hash(newPassword, 10);
		}

		// ☁️ Images from Cloudinary
		if (req.files?.profileImg) {
			user.profileImg = req.files.profileImg[0].path;
		}

		if (req.files?.coverImg) {
			user.coverImg = req.files.coverImg[0].path;
		}

		// ✏️ Update text fields
		user.fullName = fullName || user.fullName;
		user.username = username || user.username;
		user.email = email || user.email;
		user.bio = bio || user.bio;
		user.link = link || user.link;

		await user.save();

		user.password = undefined;
		res.status(200).json(user);
	} catch (error) {
		console.log("Error in updateUser:", error.message);
		res.status(500).json({ error: error.message });
	}
};
