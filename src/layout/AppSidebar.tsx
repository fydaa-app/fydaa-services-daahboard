"use client";
import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { deleteCookie } from "cookies-next";
import { useSidebar } from "../context/SidebarContext";

type SubItem = {
  name: string;
  path: string;
  pro?: boolean;
  new?: boolean;
};

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: SubItem[];
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const iconProps = {
  className: "w-[18px] h-[18px]",
  fill: "none",
  viewBox: "0 0 24 24",
  stroke: "currentColor",
  strokeWidth: 1.85,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        name: "Dashboard",
        path: "/",
        icon: (
          <svg {...iconProps}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        ),
      },
      {
        name: "Pending Action",
        path: "/pending-action",
        icon: (
          <svg {...iconProps}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "CRM & Users",
    items: [
      {
        name: "Users",
        path: "/userlist",
        icon: (
          <svg {...iconProps}>
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
          </svg>
        ),
        subItems: [
          { name: "All Users", path: "/userlist" },
          { name: "Fydaa Users", path: "/fydaauserlist" },
          { name: "Savestment Users", path: "/savestmentuserlist" },
          { name: "Mapped Users", path: "/mappeduserlist" },
          { name: "Unmapped Users", path: "/unmappeduserlist" },
          { name: "External Users", path: "/externaluserlist" },
          { name: "Old Users", path: "/olduserlist" },
          { name: "Filter Users", path: "/filteruserlist" },
        ],
      },
      {
        name: "Partners",
        path: "/partners",
        icon: (
          <svg {...iconProps}>
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
            <path d="M2 13h20" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "Payments & Ledger",
    items: [
      {
        name: "Payments",
        path: "/payment-list",
        icon: (
          <svg {...iconProps}>
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <path d="M2 10h20" />
            <path d="M6 15h4" />
          </svg>
        ),
      },
      {
        name: "Account Ledger",
        path: "/account-ledger",
        icon: (
          <svg {...iconProps}>
            <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
            <path d="M8 7h8M8 11h6" />
          </svg>
        ),
      },
      {
        name: "Payment Approval",
        path: "/payment-approval",
        icon: (
          <svg {...iconProps}>
            <path d="M9 12l2 2 4-4" />
            <circle cx="12" cy="12" r="9" />
          </svg>
        ),
      },
      {
        name: "Subsequent Payment Approvals",
        path: "/payment-approval/subsequent-payment",
        icon: (
          <svg {...iconProps}>
            <path d="M9 11l3 3L22 4" />
            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
          </svg>
        ),
      },
      {
        name: "Payouts",
        path: "/payouts",
        icon: (
          <svg {...iconProps}>
            <path d="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2v-3" />
            <path d="M16 12h6m-3-3l3 3-3 3" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "Investments & Products",
    items: [
      {
        name: "Portfolio",
        path: "/portfolio",
        icon: (
          <svg {...iconProps}>
            <path d="M21.21 15.89A10 10 0 118 2.83" />
            <path d="M22 12A10 10 0 0012 2v10z" />
          </svg>
        ),
      },
      {
        name: "Portfolio New",
        path: "/portfolio-new",
        icon: (
          <svg {...iconProps}>
            <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
            <path d="M12 11v6M9 14h6" />
          </svg>
        ),
      },
      {
        name: "Stocks",
        path: "/stock",
        icon: (
          <svg {...iconProps}>
            <path d="M3 3v18h18" />
            <path d="M7 14l4-4 3 3 6-6" />
            <path d="M17 7h3v3" />
          </svg>
        ),
      },
      {
        name: "Recommended Stocks",
        path: "/recommended-stock",
        icon: (
          <svg {...iconProps}>
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        ),
      },
      {
        name: "My Mutual Fund",
        path: "/my-mutual-fund",
        icon: (
          <svg {...iconProps}>
            <ellipse cx="12" cy="5" rx="8" ry="3" />
            <path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
            <path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
          </svg>
        ),
      },
      {
        name: "Mutual Fund",
        path: "/mutual-fund",
        icon: (
          <svg {...iconProps}>
            <path d="M3 21h18" />
            <path d="M5 21V7l7-4 7 4v14" />
            <path d="M9 21v-4h6v4" />
            <path d="M9 10h.01M15 10h.01M9 14h.01M15 14h.01" />
          </svg>
        ),
      },
      {
        name: "Asset Class Templates",
        path: "/asset-class-templates",
        icon: (
          <svg {...iconProps}>
            <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
          </svg>
        ),
      },
      {
        name: "Goals",
        path: "/goal",
        icon: (
          <svg {...iconProps}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "Operations & Config",
    items: [
      {
        name: "Email & Message Tracker",
        path: "/email-message-tracker",
        icon: (
          <svg {...iconProps}>
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
        ),
      },
      {
        name: "Packages",
        path: "/packages",
        icon: (
          <svg {...iconProps}>
            <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
            <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
          </svg>
        ),
      },
      {
        name: "Services",
        path: "/package-service",
        icon: (
          <svg {...iconProps}>
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 12l10 5 10-5" />
            <path d="M2 17l10 5 10-5" />
          </svg>
        ),
      },
      {
        name: "PaRRVA Compliance",
        path: "/parrva-compliance",
        icon: (
          <svg {...iconProps}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        ),
      },
      {
        name: "Corporate Actions",
        path: "/corporate-actions",
        icon: (
          <svg {...iconProps}>
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <path d="M14 2v6h6M9 13h6M9 17h4" />
          </svg>
        ),
      },
      {
        name: "Manual Orders",
        path: "/manual-orders",
        icon: (
          <svg {...iconProps}>
            <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M9 14l2 2 4-4" />
          </svg>
        ),
      },
      {
        name: "Currency",
        path: "/currency",
        icon: (
          <svg {...iconProps}>
            <circle cx="12" cy="12" r="9" />
            <path d="M14.8 9A2 2 0 0013 8h-2a2 2 0 000 4h2a2 2 0 010 4h-2a2 2 0 01-1.8-1" />
            <path d="M12 6v2m0 8v2" />
          </svg>
        ),
      },
      {
        name: "Settings",
        path: "/settings",
        icon: (
          <svg {...iconProps}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        ),
      },
    ],
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  const router = useRouter();
  const [openSubMenu, setOpenSubMenu] = useState<string | null>(null);
  const [menuSearch, setMenuSearch] = useState("");

  const showText = isExpanded || isHovered || isMobileOpen;

  const isActive = (path: string) => pathname === path;
  const hasActiveSubItem = (subItems?: { path: string }[]) =>
    subItems?.some((item) => pathname === item.path) ||
    (subItems && pathname.startsWith("/user/"));

  // Auto-open submenu when navigating to one of its routes
  useEffect(() => {
    for (const section of navSections) {
      for (const item of section.items) {
        if (item.subItems && hasActiveSubItem(item.subItems)) {
          setOpenSubMenu(item.name);
          return;
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleSignOut = () => {
    deleteCookie("authToken");
    deleteCookie("employeeData");
    router.push("/signin");
  };

  const toggleSubMenu = (navName: string) => {
    setOpenSubMenu(openSubMenu === navName ? null : navName);
  };

  const filteredSections = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return navSections;
    return navSections
      .map((section) => {
        const matchedItems = section.items
          .map((item) => {
            const matchesParent = item.name.toLowerCase().includes(q);
            const matchedSubs = item.subItems?.filter((s) =>
              s.name.toLowerCase().includes(q)
            );
            if (matchesParent) return item;
            if (matchedSubs && matchedSubs.length > 0) {
              return { ...item, subItems: matchedSubs };
            }
            return null;
          })
          .filter(Boolean) as NavItem[];
        return { ...section, items: matchedItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [menuSearch]);

  const renderMenuItems = (items: NavItem[]) => (
    <ul className="flex flex-col gap-1">
      {items.map((nav) => {
        const isItemActive = nav.path ? isActive(nav.path) : false;
        const hasActiveSub = Boolean(hasActiveSubItem(nav.subItems));
        const active = isItemActive || hasActiveSub;
        const isSubOpen = openSubMenu === nav.name || Boolean(menuSearch.trim());

        const iconBoxClass = `flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-all duration-200 ${
          active
            ? "bg-white/20 text-white dark:bg-gray-900/15 dark:text-gray-900"
            : "bg-slate-100/90 dark:bg-gray-800/90 text-slate-500 dark:text-gray-400 group-hover:bg-gray-200/80 dark:group-hover:bg-gray-800 group-hover:text-gray-900 dark:group-hover:text-white"
        }`;

        return (
          <li key={nav.name} className="relative">
            {nav.subItems ? (
              <div>
                <button
                  onClick={() => toggleSubMenu(nav.name)}
                  title={!showText ? nav.name : undefined}
                  className={`w-full flex items-center rounded-xl transition-all duration-200 group relative ${
                    showText ? "gap-3 px-2.5 py-2" : "justify-center p-1.5"
                  } ${
                    hasActiveSub
                      ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-md shadow-gray-900/15"
                      : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-gray-800/60"
                  }`}
                >
                  {hasActiveSub && showText && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-white/90 dark:bg-gray-900" />
                  )}
                  <span className={iconBoxClass}>{nav.icon}</span>
                  {showText && (
                    <>
                      <span className="font-medium text-[13.5px] whitespace-nowrap truncate flex-1 text-left">
                        {nav.name}
                      </span>
                      <svg
                        className={`w-4 h-4 shrink-0 opacity-70 transition-transform duration-200 ${
                          isSubOpen ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </>
                  )}
                </button>
                {showText && isSubOpen && (
                  <div className="ml-5 mt-1 pl-3 border-l border-slate-200 dark:border-gray-800 space-y-0.5 animate-in slide-in-from-top-2 duration-200">
                    {nav.subItems.map((subItem) => {
                      const subActive = isActive(subItem.path);
                      return (
                        <Link
                          key={subItem.path}
                          href={subItem.path}
                          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-all duration-150 ${
                            subActive
                              ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white font-semibold"
                              : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-gray-800/60"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              subActive ? "bg-gray-900 dark:bg-white" : "bg-current opacity-35"
                            }`}
                          />
                          <span className="truncate">{subItem.name}</span>
                          {subItem.new && (
                            <span className="ml-auto px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500 text-white rounded-full">
                              New
                            </span>
                          )}
                          {subItem.pro && (
                            <span className="ml-auto px-1.5 py-0.5 text-[10px] font-semibold bg-purple-500 text-white rounded-full">
                              Pro
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  title={nav.name}
                  className={`flex items-center rounded-xl transition-all duration-200 group relative ${
                    showText ? "gap-3 px-2.5 py-2" : "justify-center p-1.5"
                  } ${
                    isItemActive
                      ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-md shadow-gray-900/15"
                      : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-gray-800/60"
                  }`}
                >
                  {isItemActive && showText && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-white/90 dark:bg-gray-900" />
                  )}
                  <span className={iconBoxClass}>{nav.icon}</span>
                  {showText && (
                    <span className="font-medium text-[13.5px] whitespace-nowrap truncate">
                      {nav.name}
                    </span>
                  )}
                </Link>
              )
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 left-0 bg-white dark:bg-gray-900 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-slate-200/90 dark:border-gray-800 shadow-xs
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo Header */}
      <div
        className={`h-[74px] shrink-0 flex items-center border-b border-slate-100 dark:border-gray-800 ${
          showText ? "px-5 justify-between" : "px-3 justify-center"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/images/logo/logo2.png"
            alt="Logo"
            width={showText ? 136 : 42}
            height={36}
            className="object-contain transition-all duration-200 dark:invert"
          />
        </Link>
        {showText && (
          <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-[10px] font-bold uppercase tracking-wider border border-gray-200 dark:border-gray-700">
            CRM
          </span>
        )}
      </div>

      {/* Quick Menu Search */}
      {showText && (
        <div className="px-3.5 pt-3 pb-1 shrink-0">
          <div className="relative">
            <svg
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Quick jump..."
              className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-gray-800 bg-slate-50/80 dark:bg-gray-800/60 text-slate-700 dark:text-gray-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
            />
            {menuSearch && (
              <button
                type="button"
                onClick={() => setMenuSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-gray-200 text-xs font-bold"
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}

      {/* Categorized Navigation */}
      <div className="flex-1 flex flex-col overflow-y-auto px-3 py-3 custom-scrollbar">
        <nav className="flex-1 space-y-5">
          {filteredSections.length > 0 ? (
            filteredSections.map((section, idx) => (
              <div key={section.title}>
                {showText ? (
                  <p className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500">
                    {section.title}
                  </p>
                ) : (
                  idx > 0 && (
                    <div className="mx-3 mb-2 border-t border-slate-100 dark:border-gray-800" />
                  )
                )}
                {renderMenuItems(section.items)}
              </div>
            ))
          ) : (
            <div className="text-center py-8 px-3">
              <p className="text-xs text-slate-400 dark:text-gray-500">
                No menu matching &ldquo;{menuSearch}&rdquo;
              </p>
            </div>
          )}
        </nav>
      </div>

      {/* Footer Sign Out */}
      <div className="p-3 border-t border-slate-100 dark:border-gray-800 bg-white dark:bg-gray-900 shrink-0">
        <button
          onClick={handleSignOut}
          title={!showText ? "Sign Out" : undefined}
          className={`w-full flex items-center rounded-xl text-slate-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all duration-200 group ${
            showText ? "gap-3 px-2.5 py-2" : "justify-center p-1.5"
          }`}
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-slate-100/90 dark:bg-gray-800/90 text-slate-500 dark:text-gray-400 group-hover:bg-red-100 dark:group-hover:bg-red-900/40 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
            <svg {...iconProps}>
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </span>
          {showText && (
            <span className="font-medium text-[13.5px] whitespace-nowrap">
              Sign Out
            </span>
          )}
        </button>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(15, 23, 42, 0.25);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(15, 23, 42, 0.55);
        }

        @keyframes slide-in-from-top-2 {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-in {
          animation-duration: 200ms;
        }

        .slide-in-from-top-2 {
          animation-name: slide-in-from-top-2;
        }
      `}</style>
    </aside>
  );
};

export default AppSidebar;
