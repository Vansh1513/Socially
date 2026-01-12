import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

const EditProfileModal = () => {
	const queryClient = useQueryClient();

	/* ================= AUTH USER ================= */
	const { data: authUser } = useQuery({
		queryKey: ["authUser"],
		queryFn: async () => {
			const res = await fetch("/api/auth/me", { credentials: "include" });
			if (!res.ok) return null;
			return res.json();
		},
	});

	const [formData, setFormData] = useState({
		fullName: "",
		username: "",
		email: "",
		bio: "",
		link: "",
		currentPassword: "",
		newPassword: "",
	});

	/* ================= PREFILL ================= */
	useEffect(() => {
		if (authUser) {
			setFormData({
				fullName: authUser.fullName || "",
				username: authUser.username || "",
				email: authUser.email || "",
				bio: authUser.bio || "",
				link: authUser.link || "",
				currentPassword: "",
				newPassword: "",
			});
		}
	}, [authUser]);

	const handleChange = (e) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	/* ================= UPDATE MUTATION ================= */
	const { mutate, isPending } = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/users/update", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(formData),
			});

			const data = await res.json();
			if (!res.ok) throw new Error(data.error);
			return data;
		},
		onSuccess: () => {
			toast.success("Profile updated successfully");
			queryClient.invalidateQueries({ queryKey: ["authUser"] });
			queryClient.invalidateQueries({ queryKey: ["profileUser"] });
			document.getElementById("edit_profile_modal").close();
		},
		onError: (err) => toast.error(err.message),
	});

	return (
		<>
			<button
				className="btn btn-outline rounded-full btn-sm"
				onClick={() => document.getElementById("edit_profile_modal").showModal()}
			>
				Edit profile
			</button>

			<dialog id="edit_profile_modal" className="modal">
				<div className="modal-box border border-gray-700">
					<h3 className="font-bold text-lg mb-4">Update Profile</h3>

					<form
						className="flex flex-col gap-3"
						onSubmit={(e) => {
							e.preventDefault();
							mutate();
						}}
					>
						<input
							name="fullName"
							value={formData.fullName}
							onChange={handleChange}
							placeholder="Full Name"
							className="input input-bordered"
						/>

						<input
							name="username"
							value={formData.username}
							onChange={handleChange}
							placeholder="Username"
							className="input input-bordered"
						/>

						<input
							name="email"
							type="email"
							value={formData.email}
							onChange={handleChange}
							placeholder="Email"
							className="input input-bordered"
						/>

						<textarea
							name="bio"
							value={formData.bio}
							onChange={handleChange}
							placeholder="Bio"
							className="textarea textarea-bordered"
						/>

						<input
							name="link"
							value={formData.link}
							onChange={handleChange}
							placeholder="Link"
							className="input input-bordered"
						/>

						<input
							type="password"
							name="currentPassword"
							value={formData.currentPassword}
							onChange={handleChange}
							placeholder="Current Password"
							className="input input-bordered"
						/>

						<input
							type="password"
							name="newPassword"
							value={formData.newPassword}
							onChange={handleChange}
							placeholder="New Password"
							className="input input-bordered"
						/>

						<button
							className="btn btn-primary mt-2"
							disabled={isPending}
						>
							{isPending ? "Updating..." : "Update"}
						</button>
					</form>
				</div>

				<form method="dialog" className="modal-backdrop">
					<button>close</button>
				</form>
			</dialog>
		</>
	);
};

export default EditProfileModal;
