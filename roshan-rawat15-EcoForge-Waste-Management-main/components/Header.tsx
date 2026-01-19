// @ts-nocheck
"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Menu,
  Coins,
  Leaf,
  Search,
  Bell,
  User,
  ChevronDown,
  LogIn,
  LogOut,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ClerkProvider, useUser, SignInButton, SignOutButton } from "@clerk/nextjs";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  createUser,
  getUnreadNotifications,
  markNotificationAsRead,
  getUserByEmail,
  getUserBalance,
} from "@/utils/db/actions";

// Clerk publishable key
const CLERK_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// Drizzle local storage data
const drizzleLocalStorage = {
  "drizzle-version": "2.0.1",
  "drizzle-neon": {
    "state": {
      "database": {
        "id": "br-fragrant-dust-a5ywlf1i-waste",
        "name": "waste"
      }
    },
    "version": 0
  },
  "drizzle-global": {
    "state": {
      "showCounts": false,
      "flatSchemas": false,
      "dataFormats": null,
      "expandSubviews": false,
      "paginationType": "limit-offset"
    },
    "version": 0
  },
  "drizzle-db-br-fragrant-dust-a5ywlf1i-waste": {
    "state": {
      "currentPage": "main",
      "filterViews": {},
      "isSidebarOpen": true,
      "isShowSidebarContent": true,
      "filtersVisible": false,
      "sidebarWidth": 268,
      "currentSchemaName": "public",
      "currentTable": {
        "id": "public.users",
        "type": "table",
        "name": "users",
        "schema": "public",
        "createdRecords": [],
        "editedFields": [],
        "filters": [],
        "pagination": {
          "limit": 50,
          "offset": 0
        },
        "records": [],
        "sort": null,
        "columnSettings": {},
        "historyId": "rrdWzi03fpRVGJBXb4aSk",
        "executionTime": 235.80000000074506
      }
    },
    "version": 1
  }
};

interface HeaderProps {
  onMenuClick: () => void;
  totalEarnings: number;
}

function HeaderContent({ onMenuClick, totalEarnings }: HeaderProps) {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [schemas, setSchemas] = useState<string[]>([]); // To store database schemas
  const pathname = usePathname();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const [balance, setBalance] = useState(0);

  const { isLoaded, user } = useUser();

  // Simulate fetching schemas (replace with actual database query logic)
  useEffect(() => {
    const fetchSchemas = async () => {
      try {
        // This is a mock implementation. Replace with actual database client query
        // Example SQL: SELECT n.nspname as name FROM pg_catalog.pg_namespace n WHERE n.nspname NOT LIKE 'pg\_%' AND n.nspname != 'information_schema' ORDER BY n.nspname;
        const schemaResult = ["public"]; // Mock result; replace with real query result
        setSchemas(schemaResult);
      } catch (error) {
        console.error("Error fetching schemas:", error);
      }
    };

    fetchSchemas();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      setLoading(false);
      if (user && user.primaryEmailAddress) {
        localStorage.setItem("userEmail", user.primaryEmailAddress.emailAddress);
        try {
          createUser(
            user.primaryEmailAddress.emailAddress,
            user.fullName || "Anonymous User"
          );
        } catch (error) {
          console.error("Error creating user:", error);
        }
      }
    }
  }, [isLoaded, user]);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (user && user.primaryEmailAddress) {
        const dbUser = await getUserByEmail(user.primaryEmailAddress.emailAddress);
        if (dbUser) {
          const unreadNotifications = await getUnreadNotifications(dbUser.id);
          setNotifications(unreadNotifications);
        }
      }
    };

    if (isLoaded && user) {
      fetchNotifications();
      const notificationInterval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(notificationInterval);
    }
  }, [isLoaded, user]);

  useEffect(() => {
    const fetchUserBalance = async () => {
      if (user && user.primaryEmailAddress) {
        const dbUser = await getUserByEmail(user.primaryEmailAddress.emailAddress);
        if (dbUser) {
          const userBalance = await getUserBalance(dbUser.id);
          setBalance(userBalance);
        }
      }
    };

    if (isLoaded && user) {
      fetchUserBalance();
      const handleBalanceUpdate = (event: CustomEvent) => {
        setBalance(event.detail);
      };

      window.addEventListener("balanceUpdated", handleBalanceUpdate as EventListener);
      return () => {
        window.removeEventListener("balanceUpdated", handleBalanceUpdate as EventListener);
      };
    }
  }, [isLoaded, user]);

  const handleNotificationClick = async (notificationId: number) => {
    await markNotificationAsRead(notificationId);
    setNotifications((prevNotifications) =>
      prevNotifications.filter((notification) => notification.id !== notificationId)
    );
  };

  if (!isLoaded || loading) {
    return <div>Loading...</div>;
  }

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            className="mr-2 md:mr-4"
            onClick={onMenuClick}
          >
            <Menu className="h-6 w-6" />
          </Button>
          <Link href="/" className="flex items-center">
            <Leaf className="h-6 w-6 md:h-8 md:w-8 text-green-500 mr-1 md:mr-2" />
            <div className="flex flex-col">
              <span className="font-bold text-base md:text-lg text-gray-800">
                EcoForge
              </span>
              <span className="text-[8px] md:text-[10px] text-gray-500 -mt-1">
                Sustainable Future
              </span>
            </div>
          </Link>
        </div>
        {!isMobile && (
          <div className="flex-1 max-w-xl mx-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="w-full px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        )}
        <div className="flex items-center">
          {isMobile && (
            <Button variant="ghost" size="icon" className="mr-2">
              <Search className="h-5 w-5" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-2 relative">
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <Badge className="absolute -top-1 -right-1 px-1 min-w-[1.2rem] h-5">
                    {notifications.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              {notifications.length > 0 ? (
                notifications.map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification.id)}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{notification.type}</span>
                      <span className="text-sm text-gray-500">
                        {notification.message}
                      </span>
                    </div>
                  </DropdownMenuItem>
                ))
              ) : (
                <DropdownMenuItem>No new notifications</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="mr-2 md:mr-4 flex items-center bg-gray-100 rounded-full px-2 md:px-3 py-1">
            <Coins className="h-4 w-4 md:h-5 md:w-5 mr-1 text-green-500" />
            <span className="font-semibold text-sm md:text-base text-gray-800">
              {balance.toFixed(2)}
            </span>
          </div>
          {!user ? (
            <SignInButton mode="modal">
              <Button
                className="bg-green-600 hover:bg-green-700 text-white text-sm md:text-base"
              >
                Login
                <LogIn className="ml-1 md:ml-2 h-4 w-4 md:h-5 md:w-5" />
              </Button>
            </SignInButton>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="flex items-center"
                >
                  <User className="h-5 w-5 mr-1" />
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  {user.fullName || "User"}
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/settings">Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
                <DropdownMenuItem>
                  <SignOutButton>
                    <span className="flex items-center">Sign Out</span>
                  </SignOutButton>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}

export default function Header(props: HeaderProps) {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
      <HeaderContent {...props} />
    </ClerkProvider>
  );
}