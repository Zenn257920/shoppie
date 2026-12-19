"use client";
import dynamic from "next/dynamic";
// Chat widget is not needed for first paint — load it after the shop.
const ShopAgent = dynamic(
  () => import("./ShopAgent").then((m) => m.ShopAgent),
  { ssr: false },
);
export function ShopAgentLazy() { return <ShopAgent />; }
