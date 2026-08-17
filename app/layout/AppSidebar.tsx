"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";
import { useAuth } from "@/context/AuthContext";
import { ChevronDownIcon, HorizontaLDots } from "../icons/index";
import { navItems, type NavItem } from "./navigation";

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, toggleMobileSidebar } = useSidebar();
  const { can } = useAuth();
  const pathname = usePathname();

  const isAllowed = useCallback(
    (permission?: string) => {
      if (!permission) return true;
      return can(permission);
    },
    [can]
  );

  const visibleMenuItems = useCallback(
    (items: NavItem[]) =>
      items
        .filter((nav) => isAllowed(nav.permission))
        .map((nav) => {
          if (!nav.subItems) return nav;

          const subItems = nav.subItems.filter((subItem) => isAllowed(subItem.permission));
          return { ...nav, subItems };
        })
        .filter((nav) => !nav.subItems || nav.subItems.length > 0),
    [isAllowed]
  );

  const renderMenuItems = (
    items: NavItem[],
    menuType: "main" | "others"
  ) => (
    <ul className="flex flex-col gap-4">
      {visibleMenuItems(items).map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${!isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"}`}
            >
              <span
                className={`${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto h-5 w-5 transition-transform duration-200 ${
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? "rotate-180 text-brand-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"}`}
              >
                <span className={isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}>
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
              </Link>
            )
          )}

          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(element) => {
                subMenuRefs.current[`${menuType}-${index}`] = element;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="relative ml-9 mt-2 space-y-1 before:absolute before:left-[-15px] before:top-2 before:bottom-4 before:w-[2px] before:bg-gray-200 dark:before:bg-gray-800">
                {nav.subItems.map((subItem, idx, arr) => {
                  const activeIndex = arr.findIndex((s) => isActive(s.path));
                  return (
                  <li key={subItem.name} className="relative">
                    {idx < activeIndex && (
                      <div className={`absolute left-[-15px] w-[2px] bg-brand-500 z-10 ${idx === 0 ? 'top-2 bottom-0' : 'top-[-4px] bottom-0'}`} />
                    )}
                    {idx === activeIndex && (
                      <div className={`absolute left-[-15px] w-[15px] rounded-bl-xl border-b-[2px] border-l-[2px] border-brand-500 z-10 ${idx === 0 ? 'top-2 h-[calc(50%-8px)]' : 'top-[-4px] h-[calc(50%+4px)]'}`}>
                        <div className="absolute -right-[3px] bottom-[-3.5px] border-y-[3px] border-l-[4px] border-y-transparent border-l-brand-500" />
                      </div>
                    )}
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path) ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {subItem.name}
                      <span className="ml-auto flex items-center gap-1">
                        {subItem.new && (
                          <span
                            className={`menu-dropdown-badge ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            }`}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`menu-dropdown-badge ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            }`}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isActive = useCallback((path: string) => path === pathname, [pathname]);

  useEffect(() => {
    let submenuMatched = false;

    ["main"].forEach((menuType) => {
      const items = visibleMenuItems(navItems);

      items.forEach((nav, index) => {
        nav.subItems?.forEach((subItem) => {
          if (isActive(subItem.path)) {
            setOpenSubmenu({ type: menuType as "main" | "others", index });
            submenuMatched = true;
          }
        });
      });
    });

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [isActive, pathname, visibleMenuItems]);

  useEffect(() => {
    if (!openSubmenu) return;

    const key = `${openSubmenu.type}-${openSubmenu.index}`;
    if (!subMenuRefs.current[key]) return;

    setSubMenuHeight((current) => ({
      ...current,
      [key]: subMenuRefs.current[key]?.scrollHeight || 0,
    }));
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((current) => {
      if (current && current.type === menuType && current.index === index) {
        return null;
      }

      return { type: menuType, index };
    });
  };

  return (
    <aside
      className={`fixed left-0 top-0 z-[60] box-border flex h-screen flex-col border-r border-gray-200 bg-white px-5 pt-0 text-gray-900 transition-all duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900
        ${isExpanded || isMobileOpen ? "w-[270px]" : isHovered ? "w-[270px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`relative flex py-8 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
        {isMobileOpen && (
          <button
            onClick={toggleMobileSidebar}
            className="absolute right-0 top-2 p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 lg:hidden"
            aria-label="Close Sidebar"
          >
            <X size={24} />
          </button>
        )}
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <div className="flex max-w-md flex-col items-center">
              <h1 className="pb-2 text-xl font-semibold text-warning-400 dark:text-warning-500">
                SportBook <span className="text-black dark:text-white">Engine</span>
              </h1>
              <h2 className="text-md font-semibold uppercase text-black dark:text-white/90">Global Admin</h2>
            </div>
          ) : (
            <div className="mx-auto hidden max-w-md flex-col items-center dark:block">
              <h1 className="pb-2 text-sm font-semibold text-warning-400 dark:text-warning-500">
                SportBook <span className="text-black dark:text-white">Engine</span>
              </h1>
              <h2 className="text-xs font-semibold uppercase text-black dark:text-white/90">Global Admin</h2>
            </div>
          )}
        </Link>
      </div>

      <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 flex text-xs uppercase leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? "Menu" : <HorizontaLDots />}
              </h2>
              {renderMenuItems(navItems, "main")}
            </div>

          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
