"use client";

import { persisted } from "./persisted";

export type RepairBooking = {
  id: string;
  name: string;
  phone: string;
  device: string;
  problem: string;
  price: number;
  method: "walkin" | "pickup";
  address?: string;
  /** Local date of the slot, YYYY-MM-DD. */
  day: string;
  slot: string;
  ready: string;
  bookedAt: string;
};

const NONE: RepairBooking[] = [];
export const repairStore = persisted<RepairBooking[]>("volt.repairs.v1", NONE);
