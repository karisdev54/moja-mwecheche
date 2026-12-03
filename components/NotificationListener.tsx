"use client";
import { useNotifications } from "@/lib/notifications";
import { useRole } from "@/lib/role";

function Live() {
  useNotifications();
  return null;
}

export default function NotificationListener() {
  const role = useRole();
  if (role !== "customer" && role !== "driver") return null; // admins have their own alerts
  return <Live />;
}