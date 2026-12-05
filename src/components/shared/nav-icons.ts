import {
  BarChart3,
  BookOpen,
  Calendar,
  Camera,
  ClipboardCheck,
  Clock,
  GraduationCap,
  LayoutDashboard,
  School,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { NavIconKey } from "@/lib/navigation";

export const NAV_ICONS: Record<NavIconKey, LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "graduation-cap": GraduationCap,
  school: School,
  "book-open": BookOpen,
  clock: Clock,
  calendar: Calendar,
  wallet: Wallet,
  camera: Camera,
  "clipboard-check": ClipboardCheck,
  "bar-chart": BarChart3,
  user: User,
};
