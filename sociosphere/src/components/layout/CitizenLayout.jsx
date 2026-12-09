import React from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  CalendarDays,
  LayoutDashboard,
  FileWarning,
  ShieldAlert,
  User,
  PackageSearch,
  Users,
  PhoneCall,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import BottomNav from "./BottomNav";
import ScrollReveal from "../ui/ScrollReveal";
import CitizenSOSActiveBanner from "../ui/CitizenSOSActiveBanner";
import SocioBot from "../assistant/SocioBot";

const CitizenLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();

  // Route protection: redirect unauthenticated visitors to login
  if (!user || !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  const links = [
    {
      label: "Home",
      href: "/citizen/home",
      icon: Home,
    },
    {
      label: "Dashboard",
      href: "/citizen/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Report Issue",
      href: "/citizen/report",
      icon: FileWarning,
    },
    {
      label: "Report Crime",
      href: "/citizen/report-crime",
      icon: ShieldAlert,
    },
    {
      label: "Community Hub",
      href: "/citizen/community",
      icon: Users,
    },
    {
      label: "Events",
      href: "/citizen/events",
      icon: CalendarDays,
    },
    {
      label: "Lost & Found",
      href: "/citizen/lost-found",
      icon: PackageSearch,
    },
    {
      label: "Emergency",
      href: "/citizen/emergency",
      icon: PhoneCall,
    },
    {
      label: "Profile",
      href: "/citizen/profile",
      icon: User,
    },
    {
      label: "Help & FAQs",
      href: "/citizen/faqs",
      icon: HelpCircle,
    },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <CitizenSOSActiveBanner />
      <Navbar
        links={links}
        showBrand={true}
        showNotifications={true}
        notificationCount={3}
        onLogout={handleLogout}
        user={user || {
          name: "Citizen",
          role: "Resident",
        }}
      />

      <div className="flex">
        <Sidebar links={links} />

        <main className="min-w-0 flex-1 pb-24 md:pb-0">
          <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 sm:py-6 lg:px-10">
            <ScrollReveal key={location.pathname} className="w-full">
              <Outlet />
            </ScrollReveal>
          </div>
        </main>
       </div>

       <BottomNav links={links} />
       <SocioBot />
    </div>
  );
};

export default CitizenLayout;
