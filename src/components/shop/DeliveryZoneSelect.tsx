"use client";

import { formatKs } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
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
  const { t } = useLanguage();
  const zone = getDeliveryZone(value);
  const isOther = value === OTHER_AREA_ID;
  return (
    <div>
      <label
        htmlFor="delivery-zone"
        className="mb-1 block text-sm font-medium"
      >
        {t("zone.label")}
      </label>
      <Select value={value ?? undefined} onValueChange={onChange}>
        <SelectTrigger id="delivery-zone" aria-label={t("zone.label")}>
          <SelectValue placeholder={t("zone.placeholder")} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>{t("zone.yangonGroup")}</SelectLabel>
            {DELIVERY_ZONES.filter((z) => z.group === "yangon").map((z) => (
              <SelectItem key={z.id} value={z.id}>
                {z.name} ({z.nameEn})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>{t("zone.citiesGroup")}</SelectLabel>
            {DELIVERY_ZONES.filter((z) => z.group === "city").map((z) => (
              <SelectItem key={z.id} value={z.id}>
                {z.name} ({z.nameEn})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>{t("zone.otherGroup")}</SelectLabel>
            <SelectItem value={OTHER_AREA_ID}>
              {t("zone.otherOption")}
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
            {t("zone.fee", { fee: formatKs(zone.feeKyats) })}
          </span>
          {/* ETA from t(), not zone.eta — the config strings are
              Burmese-only, so EN mode needs its own pair. */}
          <span className="block">
            {t(
              zone.group === "yangon"
                ? "delivery.etaYangon"
                : "delivery.etaOther",
            )}
          </span>
        </p>
      )}
      {!zone && !isOther && (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("zone.pickToSeeFee")}
        </p>
      )}
      {isOther && (
        <p className="mt-2 text-sm font-bold text-destructive">
          {t("zone.undeliverable")}
        </p>
      )}
    </div>
  );
}
