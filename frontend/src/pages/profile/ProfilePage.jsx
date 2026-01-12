import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import Posts from "../../components/common/Posts";
import ProfileHeaderSkeleton from "../../components/skeletons/ProfileHeaderSkeleton";
import EditProfileModal from "./EditProfileModal";

import { FaArrowLeft, FaCheckCircle } from "react-icons/fa";
import { MdEdit } from "react-icons/md";

const TABS = ["posts", "replies", "likes"];

const ProfilePage = () => {
  const { username } = useParams();
  const queryClient = useQueryClient();

  const [coverImgPreview, setCoverImgPreview] = useState(null);
  const [profileImgPreview, setProfileImgPreview] = useState(null);
  const [activeTab, setActiveTab] = useState("posts");

  const coverImgRef = useRef(null);
  const profileImgRef = useRef(null);

  /* ================= AUTH USER ================= */
  const { data: authUser } = useQuery({
    queryKey: ["authUser"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.status === 401) return null;
      return res.json();
    },
  });

  /* ================= PROFILE USER ================= */
  const { data: user, isLoading } = useQuery({
    queryKey: ["profileUser", username],
    queryFn: async () => {
      const res = await fetch(`/api/users/profile/${username}`, { credentials: "include" });
      if (!res.ok) throw new Error("User not found");
      return res.json();
    },
    enabled: !!username,
  });

  const isMyProfile = authUser?._id === user?._id;
  const isFollowing = user?.followers?.includes(authUser?._id);

  /* ================= IMAGE HANDLER ================= */
  const handleImgChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      type === "cover" ? setCoverImgPreview(reader.result) : setProfileImgPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  /* ================= UPDATE PROFILE ================= */
  const { mutate: updateProfile, isLoading: isProfileUpdating } = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      if (coverImgRef.current?.files[0]) formData.append("coverImg", coverImgRef.current.files[0]);
      if (profileImgRef.current?.files[0]) formData.append("profileImg", profileImgRef.current.files[0]);

      const res = await fetch("/api/users/update", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      return data;
    },
    onSuccess: () => {
      toast.success("Profile updated");
      setCoverImgPreview(null);
      setProfileImgPreview(null);
      queryClient.invalidateQueries(["authUser"]);
      queryClient.invalidateQueries(["profileUser", username]);
    },
    onError: (err) => toast.error(err.message || "Something went wrong"),
  });

  /* ================= FOLLOW / UNFOLLOW ================= */
  const { mutate: toggleFollow, isLoading: isFollowLoading } = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("User not found");
      const res = await fetch(`/api/users/follow/${user._id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to follow/unfollow");
      return data;
    },
    onMutate: () => {
      queryClient.setQueryData(["profileUser", username], (old) => {
        if (!old) return old;
        if (isFollowing) {
          return { ...old, followers: old.followers.filter((id) => id !== authUser._id) };
        } else {
          return { ...old, followers: [...old.followers, authUser._id] };
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["profileUser", username]);
      queryClient.invalidateQueries(["authUser"]);
    },
    onError: (err) => toast.error(err.message || "Something went wrong"),
  });

  if (isLoading) return <ProfileHeaderSkeleton />;
  if (!user) return <p className="text-center mt-10">User not found</p>;

  return (
    <div className="flex-[4_4_0] border-r border-gray-800 min-h-screen">
      {/* HEADER */}
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur border-b border-gray-800">
        <div className="flex items-center gap-6 px-4 py-2">
          <Link to="/"><FaArrowLeft /></Link>
          <div>
            <p className="font-bold">{user.fullName}</p>
            <p className="text-xs text-gray-500">{user.postsCount || 0} posts</p>
          </div>
        </div>
      </div>

      {/* COVER */}
      <div className="relative">
        <img src={coverImgPreview || user.coverImg || "/cover.png"} className="h-52 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        {isMyProfile && (
          <>
            <MdEdit
              className="absolute top-4 right-4 text-white bg-black/60 p-1 rounded-full cursor-pointer"
              size={22}
              onClick={() => coverImgRef.current.click()}
            />
            <input hidden ref={coverImgRef} type="file" accept="image/*" onChange={(e) => handleImgChange(e, "cover")} />
          </>
        )}
      </div>

      {/* AVATAR */}
      <div className="relative px-4">
        <div className="absolute -top-16">
          <div className="relative w-32 h-32 rounded-full border-4 border-black bg-black">
            <img src={profileImgPreview || user.profileImg || "/avatar-placeholder.png"} className="w-full h-full rounded-full object-cover" />
            {isMyProfile && (
              <>
                <MdEdit
                  className="absolute bottom-1 right-1 text-white bg-black/70 p-1 rounded-full cursor-pointer"
                  size={18}
                  onClick={() => profileImgRef.current.click()}
                />
                <input hidden ref={profileImgRef} type="file" accept="image/*" onChange={(e) => handleImgChange(e, "profile")} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex justify-end px-4 mt-20 gap-3">
        {isMyProfile ? (
          <>
            <EditProfileModal />
            {(coverImgPreview || profileImgPreview) && (
              <button onClick={updateProfile} className="px-5 py-1.5 rounded-full bg-[#1d9bf0] text-white text-sm font-semibold">
                {isProfileUpdating ? "Saving..." : "Save"}
              </button>
            )}
          </>
        ) : (
          <button
            onClick={() => toggleFollow()}
            disabled={isFollowLoading}
            className={`px-5 py-1.5 rounded-full text-sm font-semibold ${
              isFollowing ? "border border-gray-600 hover:bg-red-500/10" : "bg-white text-black"
            }`}
          >
            {isFollowLoading ? "Processing..." : isFollowing ? "Following" : "Follow"}
          </button>
        )}
      </div>

      {/* INFO */}
      <div className="px-4 mt-4">
        <div className="flex items-center gap-1">
          <p className="text-xl font-extrabold">{user.fullName}</p>
          {user.isVerified && <FaCheckCircle className="text-[#1d9bf0]" />}
        </div>
        <p className="text-gray-500">@{user.username}</p>
        {user.bio && <p className="mt-3 text-sm max-w-md">{user.bio}</p>}

        <div className="flex gap-6 mt-4 text-sm">
          <span className="hover:underline cursor-pointer">
            <b>{user.following.length}</b> <span className="text-gray-500">Following</span>
          </span>
          <span className="hover:underline cursor-pointer">
            <b>{user.followers.length}</b> <span className="text-gray-500">Followers</span>
          </span>
        </div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-gray-800 mt-6">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-3 text-sm font-semibold capitalize ${
              activeTab === tab ? "border-b-4 border-[#1d9bf0]" : "text-gray-500 hover:bg-white/5"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* POSTS FEED */}
      <Posts feedType={activeTab} username={user.username} />
    </div>
  );
};

export default ProfilePage;
