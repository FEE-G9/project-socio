import React, { useState, useRef, useEffect } from "react";
import {
  Menu,
  X,
  Bell,
  User,
  LogOut,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Settings,
  LayoutDashboard,
  MapPin,
  Radio,
  Globe,
  Check,
  HelpCircle,
} from "lucide-react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";


import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import UserAvatar from "../ui/UserAvatar";
import CitizenSOSModal from "../ui/CitizenSOSModal";

const navbarNotifications = [
  { title: "Water supply maintenance", detail: "Service resumes at 4:00 PM", color: "bg-blue-500" },
  { title: "Community meeting", detail: "RWA meeting starts tomorrow at 6:30 PM", color: "bg-emerald-500" },
  { title: "Security update", detail: "Visitor verification is now active", color: "bg-amber-500" },
];

const Navbar = ({
  links = [],
  user = null,
  userMenu = [],
  onLogout,
  showNotifications = false,
  notificationCount = 0,
  onNotificationClick,
  showBrand = true,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const languageMenuRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();

  const {
    theme,
    toggleTheme,
  } = useTheme();
  const { language, setLanguage, languages, currentLanguageObj } = useLanguage();

  const getLanguageLabel = (lang) => lang?.nativeName || lang?.name || lang?.uppercase || "English";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (languageMenuRef.current && !languageMenuRef.current.contains(event.target)) {
        setLanguageMenuOpen(false);
      }
    };
    if (languageMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [languageMenuOpen]);

  const isActive = (href) => {
    if (href === "/") {
      return location.pathname === "/";
    }

    if (href === "/authority" || href === "/authority/home") {
      return location.pathname === "/authority" || location.pathname === "/authority/home";
    }

    return (
      location.pathname === href ||
      location.pathname.startsWith(`${href}/`)
    );
  };

  const handleNavigation = (href) => {
    setMobileOpen(false);
    navigate(href);
  };

  const handleProfileNavigation = (href) => {
    setProfileOpen(false);
    navigate(href);
  };

  const settingsPath = location.pathname.startsWith("/authority")
    ? "/authority/profile"
    : "/citizen/settings";
  const profilePath = location.pathname.startsWith("/authority")
    ? "/authority/profile"
    : "/citizen/profile";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-slate-800 dark:bg-slate-950/95">

      <div className="mx-auto flex h-16 w-full min-w-0 items-center justify-between pr-3 sm:pr-6 lg:pr-8">

        {/* BRAND */}
        {showBrand && (
          <button
            onClick={() => navigate("/")}
            className="group flex min-w-0 items-center gap-2 px-4 md:w-[260px] md:justify-center md:px-0"
            aria-label="Go to home"
          >
            <img
              src="/logo_main.png"
              alt="SocioSphere"
              className="h-10 w-10 object-contain transition-transform duration-200 group-hover:scale-105"
            />

            <span className="truncate text-lg font-bold text-slate-900 dark:text-white">
              Socio
              <span className="text-emerald-600">
                Sphere
              </span>
            </span>
          </button>
        )}

        {/* RIGHT SIDE */}
        <div className="hidden items-center gap-2 md:flex">

          {/* CITIZEN SOS BUTTON */}
          {!location.pathname.startsWith('/authority') && (
            <button
              onClick={() => setSosModalOpen(true)}
              className="group relative flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 px-3.5 py-2 text-xs font-black tracking-wider text-white shadow-md shadow-red-600/30 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-red-600/40 active:scale-95 animate-pulse"
              title="Emergency SOS Dispatch"
              aria-label="Emergency SOS Dispatch"
            >
              <Radio size={15} className="text-white shrink-0" />
              <span>SOS EMERGENCY</span>
            </button>
          )}

          {/* THEME */}
          <button
            onClick={toggleTheme}
            className="rounded-xl p-2.5 text-slate-500 transition-all duration-200 hover:scale-105 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Toggle theme"
            title={
              theme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
            }
          >
            {theme === "dark" ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>

          {/* LANGUAGE PICKER DROPDOWN */}
          <div className="relative" ref={languageMenuRef}>
            <button
              type="button"
              onClick={() => setLanguageMenuOpen((prev) => !prev)}
              className="group flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition-all hover:bg-slate-100 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Select language"
              aria-expanded={languageMenuOpen}
              title={`Selected language: ${getLanguageLabel(currentLanguageObj)}`}
            >
              <span className="text-lg leading-none select-none">{currentLanguageObj?.flag || "🇬🇧"}</span>
              <span className="text-sm font-bold tracking-wide text-slate-700 dark:text-slate-200 select-none">
                {getLanguageLabel(currentLanguageObj)}
              </span>
              <span className="text-[10px] text-slate-700 dark:text-slate-300 select-none">
                {languageMenuOpen ? <ChevronUp size={12} className="inline" /> : <ChevronDown size={12} className="inline" />}
              </span>
            </button>

            {languageMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-800 dark:bg-slate-900 z-50">
                <div className="max-h-72 overflow-y-auto divide-y-0 py-0.5">
                  {languages.map((lang) => {
                    const isSelected = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          setLanguage(lang.code);
                          setLanguageMenuOpen(false);
                        }}
                        className={`group flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 ${
                          isSelected ? "bg-slate-50/80 dark:bg-slate-800/50" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg leading-none select-none">{lang.flag}</span>
                          <span className={`text-xs font-bold tracking-wider ${
                            isSelected ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-300"
                          }`}>
                            {getLanguageLabel(lang)}
                          </span>
                        </div>
                        {isSelected && (
                          <Check size={16} className="text-emerald-600 dark:text-emerald-400 stroke-[3] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* NOTIFICATIONS */}
          {showNotifications && (
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  onNotificationClick?.();
                }}
                className="relative rounded-xl p-2.5 text-slate-500 transition-all duration-200 hover:scale-105 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={20} />

                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {notificationCount || navbarNotifications.length}
                </span>
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="px-3 py-2 text-sm font-bold text-slate-900 dark:text-white">Notifications</div>
                  {navbarNotifications.map((notification) => (
                    <div key={notification.title} className="flex gap-3 rounded-xl px-3 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.color}`} />
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{notification.title}</p>
                        <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{notification.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE */}
          <div className="relative">

            <button
              onClick={() =>
                setProfileOpen((prev) => !prev)
              }
              className="group flex items-center gap-2 rounded-xl px-2 py-1.5 transition-all duration-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open profile menu"
            >

              {/* AVATAR */}
              <UserAvatar
                user={user}
                className="h-9 w-9 ring-2 ring-transparent transition-all duration-200 group-hover:ring-emerald-500/40"
                iconSize={18}
              />

              {/* NAME */}
              <div className="hidden text-left lg:block">
                <p className="max-w-28 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {user?.name || "Citizen"}
                </p>

                <p className="text-[10px] text-slate-400">
                  {user?.role || "Citizen"}
                </p>
              </div>

              <ChevronDown
                size={16}
                className={`text-slate-400 transition-transform duration-200 ${
                  profileOpen
                    ? "rotate-180"
                    : ""
                }`}
              />
            </button>

            {/* PROFILE DROPDOWN */}
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">

                {/* PROFILE HEADER */}
                <div className="mb-2 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">

                  <UserAvatar user={user} className="h-10 w-10" iconSize={18} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                      {user?.name || "Citizen"}
                    </p>
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {user?.role || "Citizen"}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5 mb-1">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate">
                        {user?.society || user?.communityName || "Gandhi Colony"}
                      </span>
                      <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/30 shrink-0">
                        {user?.societyCode || "GC-101"}
                      </span>
                    </div>
                    
                    {(user?.email || user?.phone) && (
                      <div className="space-y-0.5 mt-1 border-t border-slate-200/60 dark:border-slate-700/60 pt-1">
                        {user?.email && <p className="text-[10px] text-slate-500 truncate">{user.email}</p>}
                        {user?.phone && <p className="text-[10px] text-slate-500 truncate">{user.phone}</p>}
                      </div>
                    )}
                    
                    {(user?.block || user?.residence) && (
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                        <MapPin size={10} className="shrink-0" />
                        <span className="truncate">
                          {user.block && `${user.block}`}
                          {user.block && user.residence && ', '}
                          {user.residence && `Res: ${user.residence}`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* PROFILE */}
                <button
                  onClick={() => handleProfileNavigation(profilePath)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <User size={16} />
                  Profile
                </button>

                {location.pathname.startsWith('/authority') && (
                  <button
                    onClick={() => handleProfileNavigation("/authority/home")}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <LayoutDashboard size={16} />
                    Dashboard
                  </button>
                )}

                {/* SETTINGS */}
                <button
                  onClick={() => handleProfileNavigation(settingsPath)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Settings size={16} />
                  Account settings
                </button>

                {/* HELP & FAQS */}
                <button
                  onClick={() => handleProfileNavigation("/faqs")}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <HelpCircle size={16} />
                  Help & FAQs
                </button>

                <div className="my-2 border-t border-slate-200 dark:border-slate-700" />

                {/* LOGOUT */}
                {onLogout && (
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-rose-600 transition-all duration-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          onClick={() =>
            setMobileOpen((prev) => !prev)
          }
          className="rounded-xl p-2 text-slate-600 transition-all duration-200 hover:scale-105 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <X size={22} />
          ) : (
            <Menu size={22} />
          )}
        </button>
      </div>

      {/* MOBILE MENU */}
      {mobileOpen && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 md:hidden">

          <nav className="space-y-2">

            {/* MOBILE SOS BUTTON */}
            {!location.pathname.startsWith('/authority') && (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setSosModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-600/30 hover:from-red-500 hover:to-rose-500 transition-all animate-pulse"
              >
                <Radio size={18} />
                TRIGGER EMERGENCY SOS
              </button>
            )}

            {/* MOBILE LANGUAGE */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <Globe size={14} className="text-emerald-500" />
                  <span>Language / भाषा</span>
                </div>
                <span className="max-w-[11rem] truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {currentLanguageObj?.flag} {getLanguageLabel(currentLanguageObj)}
                </span>
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {languages.map((lang) => {
                  const isSelected = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code);
                        setMobileOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        isSelected
                          ? "bg-emerald-500 text-white font-extrabold shadow-sm"
                          : "bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base leading-none select-none">{lang.flag}</span>
                        <span>{getLanguageLabel(lang)}</span>
                      </div>
                      {isSelected && <Check size={15} className="text-white stroke-[3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MOBILE THEME */}
            <button
              onClick={toggleTheme}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <>
                  <Sun size={18} />
                  Switch to Light Mode
                </>
              ) : (
                <>
                  <Moon size={18} />
                  Switch to Dark Mode
                </>
              )}
            </button>

            {/* MOBILE PROFILE */}
            {showNotifications && (
              <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"><Bell size={16} /> Notifications</p>
                <div className="space-y-2">
                  {navbarNotifications.map((notification) => (
                    <div key={notification.title} className="flex gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${notification.color}`} />
                      <span>{notification.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => handleProfileNavigation(profilePath)}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <User size={18} />
              Profile
            </button>

            <button
              onClick={() => handleProfileNavigation(settingsPath)}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings size={18} />
              Settings
            </button>

            <button
              onClick={() => handleProfileNavigation("/faqs")}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <HelpCircle size={18} />
              Help & FAQs
            </button>

            {/* MOBILE LOGOUT */}
            {onLogout && (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-rose-600 transition-all duration-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <LogOut size={18} />
                Logout
              </button>
            )}
          </nav>
        </div>
      )}

      {/* CITIZEN SOS MODAL */}
      <CitizenSOSModal
        isOpen={sosModalOpen}
        onClose={() => setSosModalOpen(false)}
      />
    </header>
  );
};

export default Navbar;
