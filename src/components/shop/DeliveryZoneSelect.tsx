"use client";

import { formatKs } from "@/lib/utils";
import {
  DELIVERY_ZONES,
  OTHER_AREA_ID,
  getDeliveryZone,
} from "@/lib/delivery-zones";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Delivery-area picker (cart summary + checkout). The value is a zone
 * id from src/lib/delivery-zones.ts, or "other" when the buyer's area
 * is not listed — "other" is NOT deliverable, so the caller blocks the
 * order when it is picked. A null value means nothing picked yet.
 *
 * Under the dropdown, the picked zone's fee + ETA show (or the
 * undeliverable message for "other"). The fee is per order, never per
 * item — see delivery-zones.ts.
 */
export function DeliveryZoneSelect({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string) => void;
}) {
  const zone = getDeliveryZone(value);
  const isOther = value === OTHER_AREA_ID;
  return (
    <div>
      <label
        htmlFor="delivery-zone"
        className="mb-1 block text-sm font-medium"
      >
        ပို့မည့်ဒေသ
      </label>
      <Select value={value ?? undefined} onValueChange={onChange}>
        <SelectTrigger id="delivery-zone" aria-label="ပို့မည့်ဒေသ">
          <SelectValue placeholder="ပို့မည့်ဒေသ ရွေးပါ" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>ရန်ကုန်မြို့တွင်း</SelectLabel>
            {DELIVERY_ZONES.filter((z) => z.group === "yangon").map((z) => (
              <SelectItem key={z.id} value={z.id}>
                {z.name} ({z.nameEn})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>အခြားမြို့ကြီးများ</SelectLabel>
            {DELIVERY_ZONES.filter((z) => z.group === "city").map((z) => (
              <SelectItem key={z.id} value={z.id}>
                {z.name} ({z.nameEn})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>အခြားဒေသ</SelectLabel>
            <SelectItem value={OTHER_AREA_ID}>
              အခြားဒေသ (စာရင်းတွင်မပါသော)
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      {zone && (
        <p className="mt-2 text-sm text-muted-foreground">
          {/* Fee and ETA on separate lines: the old single line
              wrapped the ETA mid-phrase ("…၁ ပတ် / အတွင်း") in the
              narrow cart aside, even on desktop. */}
          <span className="whitespace-nowrap">
            ပို့ခ {formatKs(zone.feeKyats)}
          </span>
          <span className="block">{zone.eta}</span>
        </p>
      )}
      {!zone && !isOther && (
        <p className="mt-2 text-sm text-muted-foreground">
          ပို့ခတွက်ရန် ပို့မည့်ဒေသကို ရွေးပါ
        </p>
      )}
      {isOther && (
        <p className="mt-2 text-sm font-bold text-destructive">
          ဤဒေသသို့ လောလောဆယ် မပို့ဆောင်နိုင်သေးပါ။
        </p>
      )}
    </div>
  );
}
