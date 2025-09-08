import { useState } from "react";
import { MainmakeRequest } from "../../utils/utiil";
import { useNavigate } from "react-router";
import { useUserAuth } from "../../hooks/useUserContext";

export default function LoginPage() {
  const [email, setEmail] = useState("rajneesh@extensioncrm.com");
  const [password, setPassword] = useState("Rajneesh@123");
  const navigate = useNavigate();
  const { setUser, refreshUser } = useUserAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // 1️⃣ Call Frappe login API
      await MainmakeRequest({
        additionalUrl: "/api/method/frappe.auth.get_logged_user",
        body: {
          usr: email,
          pwd: password,
        },
        method: "POST",
      });

      // 2️⃣ Get logged-in user info
      const loggedIn = await refreshUser();
      if (loggedIn?.message) {
        setUser(loggedIn.message);
      }

      console.log("✅ Login success:", loggedIn);
      alert("Login successful 🎉");

      // 3️⃣ Redirect
      return navigate("/");
    } catch (err) {
      console.error("❌ Login failed:", err);
      alert("Invalid credentials ❌");
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gray-100">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white rounded-lg shadow-lg p-6 space-y-4"
      >
        <h2 className="text-xl font-bold text-center">Login</h2>

        <div>
          <label className="block text-sm mb-1">Email</label>
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded px-3 py-2 outline-none focus:ring"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded px-3 py-2 outline-none focus:ring"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          Login
        </button>
      </form>
    </div>
  );
}
