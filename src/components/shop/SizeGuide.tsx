"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Size guide for one product — shoulder / chest / length in cm, per
 * size. There is NO confirmed measurement data in the repo yet (no
 * size data in the schema, seed, constants or DESIGN.md), so the panel
 * shows an honest "not set yet" state instead of invented numbers.
 *
 * When measurements exist, pass them as `measurements` — one entry per
 * size, e.g. { S: { shoulderCm: 42, chestCm: 96, lengthCm: 66 } } — and
 * the guide renders as a table. The data's future home is a
 * `size_guide` field on the product (see the report: exactly what is
 * needed is shoulder / chest / length in cm for every size of every
 * product).
 */
export interface SizeMeasurements {
  shoulderCm: number;
  chestCm: number;
  lengthCm: number;
}

export function SizeGuide({
  measurements,
}: {
  measurements?: Record<string, SizeMeasurements> | null;
}) {
  const [open, setOpen] = useState(false);
  const sizes = measurements ? Object.keys(measurements) : [];

  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Ruler />
        Size guide
      </Button>
      {open && (
        <div className="mt-2 rounded-[20px] border border-ink/10 bg-white p-4 text-sm">
          {sizes.length === 0 ? (
            <>
              <p className="font-bold">Size guide</p>
              <p className="mt-1 text-muted-foreground">
                ဤပစ္စည်းအတွက် တိုင်းတာချက် မသတ်မှတ်ရသေးပါ — size
                measurements are not set yet for this product.
              </p>
              <p className="mt-1 text-muted-foreground">
                Size တိုင်းအတွက် ပခုံ (shoulder)၊ ရင်ဘတ် (chest)၊ အရှည်
                (length) ကို cm ဖြင့် တိုင်းတာပြီးမှ ဤနေရာတွင် ပြပါမည်။
              </p>
            </>
          ) : (
            <table className="w-full text-left text-sm">
              <caption className="pb-2 text-left font-bold">
                Size guide (cm)
              </caption>
              <thead>
                <tr className="border-b border-ink/10 text-muted-foreground">
                  <th className="py-2 pr-2 font-bold">Size</th>
                  <th className="py-2 pr-2 font-bold">ပခုံ</th>
                  <th className="py-2 pr-2 font-bold">ရင်ဘတ်</th>
                  <th className="py-2 font-bold">အရှည်</th>
                </tr>
              </thead>
              <tbody>
                {sizes.map((size) => {
                  const m = measurements![size];
                  return (
                    <tr key={size} className="border-b border-ink/10 last:border-b-0">
                      <td className="py-2 pr-2 font-bold">{size}</td>
                      <td className="py-2 pr-2">{m.shoulderCm} cm</td>
                      <td className="py-2 pr-2">{m.chestCm} cm</td>
                      <td className="py-2">{m.lengthCm} cm</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
