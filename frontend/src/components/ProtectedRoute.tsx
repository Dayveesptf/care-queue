import { Navigate, Outlet } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8f8] px-5">
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] bg-[#082f35] shadow-xl shadow-teal-900/15">
            <HeartPulse
              size={36}
              className="animate-pulse text-teal-300"
            />
          </div>

          <h2 className="mt-6 text-lg font-extrabold tracking-tight text-slate-900">
            CareQueue
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Preparing your workspace...
          </p>

          <div className="mx-auto mt-6 h-1.5 w-40 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-teal-600" />
          </div>
        </div>
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}